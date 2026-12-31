"""Local measurements in normalized image pixels. Evidence never mutates the scene."""
from __future__ import annotations

import math
import re
import unicodedata
from typing import Any

import cv2
import numpy as np
from PIL import Image

from .schema import Element, Scene


def _iou(a, b) -> float:
    x, y, w, h = a
    u, v, s, t = b
    intersection = max(0, min(x+w, u+s)-max(x, u)) * max(0, min(y+h, v+t)-max(y, v))
    return intersection / max(1, w*h + s*t - intersection)


def _shapes(gray: np.ndarray) -> list[dict]:
    """Trace large, closed, axis-aligned contours. Collapse repeated stroke edges."""
    edges = cv2.Canny(gray, 40, 120)
    contours, _ = cv2.findContours(edges, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
    items = []
    for contour in sorted(contours, key=cv2.contourArea, reverse=True)[:500]:
        x, y, w, h = box = cv2.boundingRect(contour)
        if min(w, h) < 20 or w*h < max(800, gray.size*.0008):
            continue
        if w*h > .98*gray.size:
            continue
        fill = cv2.contourArea(contour)/(w*h)
        polygon = cv2.approxPolyDP(contour, .018*cv2.arcLength(contour, True), True)
        if len(polygon) == 4 and fill > .87:
            kind = "rect"
        elif len(polygon) >= 7 and .69 < fill < .84:
            coords = (contour[:, 0, :] - [x+w/2, y+h/2]) / [w/2, h/2]
            if np.percentile(abs(np.linalg.norm(coords, axis=1)-1), 90) > .14:
                continue
            kind = "ellipse"
        else:
            continue
        if any(_iou(s["bbox"], box) > .72 for s in items):
            continue
        items.append({"kind": kind, "bbox": list(box)})
        if len(items) == 100:
            break
    return items


def _arrows(ink: np.ndarray, shapes: list[dict]) -> list[list[int]]:
    """Look for a thin, continuous shaft and a single wider head along its PCA axis."""
    mask = ink.copy()
    for shape in shapes:
        x, y, w, h = shape["bbox"]
        if shape["kind"] == "rect":
            cv2.rectangle(mask, (x, y), (x+w-1, y+h-1), 0, 7)
        else:
            cv2.ellipse(mask, (x+w//2, y+h//2), (w//2, h//2), 0, 0, 360, 0, 7)
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    arrows = []
    for contour in sorted(contours, key=len, reverse=True)[:500]:
        pts = contour[:, 0].astype(float)
        if len(pts) < 48 or max(np.ptp(pts, axis=0)) < 28:
            continue
        mean, axes = cv2.PCACompute(pts, mean=None)
        u, v = ((pts-mean) @ axes.T).T
        length = float(np.ptp(u))
        if np.ptp(v) > .48*length:
            continue
        pos = (u-u.min())/length
        middle = v[(pos > .34) & (pos < .66)]
        if len(middle) < 3:
            continue
        shaft = max(1., float(np.ptp(middle)))
        head1 = np.ptp(v[pos < .33])
        head2 = np.ptp(v[pos > .67])
        if min(head1, head2) > shaft+2 or max(head1, head2) < max(6, shaft*2):
            continue
        ends = np.array([u.min(), u.max()])[:, None]*axes[0]+mean+np.median(middle)*axes[1]
        if head1 > head2:
            ends = ends[::-1]
        arrows.append(np.rint(ends).astype(int).ravel().tolist())
    return arrows[:100]


def _lines(ink: np.ndarray) -> list[list[int]]:
    length = max(28, int(max(ink.shape)*.04))
    lines = cv2.HoughLinesP(ink, 1, np.pi/180, threshold=length//2,
                            minLineLength=length, maxLineGap=2)
    if lines is None:
        return []
    kept = []
    for x, y, u, v in sorted(lines[:, 0].tolist(), key=lambda l: math.dist(l[:2], l[2:]), reverse=True)[:500]:
        if any(math.dist((x,y), a[:2]) < 7 and math.dist((u,v), a[2:]) < 7 for a in kept):
            continue
        kept.append([x, y, u, v])
        if len(kept) == 200:
            break
    return kept


def _read(ink: np.ndarray, arrows: list[list[int]]) -> dict:
    result = {"engine": "Tesseract (English)", "status": "unavailable", "labels": []}
    try:
        from tesserocr import PyTessBaseAPI, PSM, RIL
        import tessdata

        # Suppress straight rulings on the OCR copy only. Avoiding the source RGB
        # image here also removes flat pale fills surrounding text in boxes.
        clean = ink.copy()
        for size in ((35, 1), (1, 35)):
            rule = cv2.morphologyEx(ink, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, size))
            clean[rule > 0] = 0
        for x, y, u, v in arrows:
            cv2.line(clean, (x, y), (u, v), 0, 7)
        scale = 2 if max(ink.shape) <= 1000 else 1
        if scale == 2:
            clean = cv2.resize(clean, None, fx=2, fy=2, interpolation=cv2.INTER_LINEAR)
        with PyTessBaseAPI(path=tessdata.data_path(), lang="eng", psm=PSM.SPARSE_TEXT) as api:
            api.SetImage(Image.fromarray(255-clean))
            if not api.Recognize(timeout=8000):
                result["status"] = "timeout"
                return result
            it = api.GetIterator()
            level = RIL.TEXTLINE
            while it and len(result["labels"]) < 250:
                bounds = it.BoundingBox(level)
                if bounds:
                    content = (it.GetUTF8Text(level) or "").strip()[:400]
                    if content:
                        x, y, x2, y2 = [round(p/scale) for p in bounds]
                        confidence = round(it.Confidence(level), 2)
                        if confidence >= 25 or y2-y >= 7:
                            result["labels"].append({
                                "text": content, "bbox": [x, y, x2-x, y2-y],
                                "confidence": confidence,
                            })
                if not it.Next(level):
                    break
        result["status"] = "ok"
    except (ImportError, OSError, RuntimeError, UnicodeError):
        result["labels"] = []
    return result


def _normal(s: str) -> str:
    # Case and subscripts distinguish chemical species. Ignore spacing only.
    return "".join(unicodedata.normalize("NFC", s).split())


def _match_labels(labels: list[Element], ocr: dict, issues: list[dict]) -> None:
    if ocr["status"] != "ok":
        issues.append({"message": "Independent OCR " + ocr["status"] + ". Check labels manually."})
        return
    candidates = []
    for i, reading in enumerate(ocr["labels"]):
        x, y, w, h = reading["bbox"]
        for label in labels:
            near = math.hypot(label.x-x, label.y-(y+h)) / max(label.font_size, h)
            same = _normal(reading["text"]) == _normal(label.source)
            if near <= (4 if same else 1.5):
                candidates.append((not same, near, i, label.id))
    used = set()
    for different, distance, i, id_ in sorted(candidates):
        reading = ocr["labels"][i]
        if "element_id" in reading or id_ in used:
            continue
        reading["element_id"] = id_
        reading["agrees"] = not different
        used.add(id_)
        if different:
            issues.append({"message": "OCR and model transcription differ. Inspect the source.", "element_id": id_})
        if distance > 1:
            issues.append({"message": "Text appears displaced from OCR position.", "element_id": id_})
    for reading in ocr["labels"]:
        if "element_id" not in reading and reading["confidence"] >= 50:
            x,y,*_ = reading["bbox"]
            issues.append({"message": f"Possible missing OCR label near ({x}, {y})."})
    for label in labels:
        if label.id not in used:
            issues.append({"message": "No nearby English OCR evidence for this label.", "element_id": label.id})


def _encloses(shape: Element, x: float, y: float) -> bool:
    a, b = (x-shape.x)/shape.a, (y-shape.y)/shape.b
    return (0 <= a <= 1 and 0 <= b <= 1 and
            (shape.kind == "rect" or (a-.5)**2+(b-.5)**2 <= .25))


def _near_boundary(shapes: list[Element], x: float, y: float, limit: float) -> str | None:
    best = None
    for s in shapes:
        dx, dy = abs(x-s.x-s.a/2), abs(y-s.y-s.b/2)
        if s.kind == "ellipse":
            ratio = math.hypot(2*dx/s.a, 2*dy/s.b)
            distance = abs(1-1/ratio)*math.hypot(dx,dy) if ratio else min(s.a,s.b)/2
        else:
            dx, dy = dx-s.a/2, dy-s.b/2
            distance = math.hypot(max(0,dx),max(0,dy)) if max(dx,dy)>0 else -max(dx,dy)
        if distance <= limit:
            best, limit = s.id, distance
    return best


def _classify(labels: list[Element], edges: list, shapes: list) -> str:
    content = " ".join(label.source.casefold() for label in labels)
    for kind, pattern in (
        ("Biological illustration", r"\b(cell|chloroplast|mitochondria|nucleus|artery|neuron|anatomy|organism)\b"),
        ("Chemical process", r"\b(reactor|distillation|fractionator|condenser|reagent|molecule|catalyst)\b"),
        ("Physics diagram", r"\b(voltage|resistor|force|velocity|acceleration|prism|magnet|lens)\b"),
        ("Graph", r"\b(axis|axes|frequency|histogram|plot|graph)\b"),
    ):
        if re.search(pattern, content):
            return kind
    if len(shapes) >= 2 and any(e["directed"] and e["from"] and e["to"] for e in edges):
        return "Flowchart or block diagram"
    if any(l.protected for l in labels):
        return "Mathematical schematic"
    return "Labelled diagram" if labels else "Unclassified diagram"


def _match_geometry(shapes: list[Element], detected: list[dict], issues: list[dict]) -> None:
    used = set()
    candidates = []
    for i, item in enumerate(detected):
        for shape in shapes:
            if item["kind"] == shape.kind:
                overlap = _iou(item["bbox"], (shape.x, shape.y, shape.a, shape.b))
                if overlap >= .5:
                    candidates.append((overlap, i, shape.id))
    for overlap, i, id_ in sorted(candidates, reverse=True):
        if id_ in used or "element_id" in detected[i]:
            continue
        detected[i].update(element_id=id_, iou=round(overlap, 3))
        used.add(id_)
        if overlap < .75:
            issues.append({"message": "Shape differs from the OpenCV contour.", "element_id": id_})
    for item in detected:
        if "element_id" not in item:
            x, y, *_ = item["bbox"]
            issues.append({"message": f"Unmatched {item['kind']} contour near ({x}, {y})."})
    for shape in shapes:
        if shape.id not in used:
            issues.append({"message": "No matching closed contour. Review shape.", "element_id": shape.id})


def _graph(scene: Scene, shapes: list[Element], limit: float, arrows: list, issues: list) -> list:
    edges = []
    used = set()
    for line in scene.elements:
        if line.kind not in ("line", "arrow"):
            continue
        start, end = (line.x, line.y), (line.a, line.b)
        origin = _near_boundary(shapes, *start, limit)
        destination = _near_boundary(shapes, *end, limit)
        directed = line.kind == "arrow"
        edges.append({"id": line.id, "from": origin, "to": destination, "directed": directed})
        if not directed:
            continue
        if len(shapes) >= 2 and (not origin or not destination or origin == destination):
            issues.append({"message": "Arrow may not connect distinct shapes.", "element_id": line.id})
        options = []
        for i, arrow in enumerate(arrows):
            if i not in used:
                for reversed_, (a,b) in enumerate(((start,end),(end,start))):
                    distance = max(math.dist(arrow[:2],a), math.dist(arrow[2:],b))
                    if distance <= max(limit, math.dist(a,b)*.15):
                        options.append((distance, reversed_, i))
        if not options:
            issues.append({"message": "Arrow direction unconfirmed by OpenCV.", "element_id": line.id})
            continue
        _, reversed_, i = min(options)
        used.add(i)
        if reversed_:
            issues.append({"message": "Arrow direction conflicts with the detected head.", "element_id": line.id})
    for i, a in enumerate(arrows):
        if i not in used:
            issues.append({"message": f"Possible missing arrow near ({a[0]}, {a[1]})."})
    return edges


def analyze(image: bytes, width: int, height: int, scene: Scene) -> dict[str, Any]:
    """Infer topology and compare source-only measurements with the validated scene."""
    labels = [e for e in scene.elements if e.kind == "text"]
    shapes = sorted((e for e in scene.elements if e.kind in ("rect", "ellipse")), key=lambda s: s.a*s.b)
    issues: list[dict] = []
    detected, lines, arrows = [], [], []
    gray = cv2.imdecode(np.frombuffer(image, np.uint8), cv2.IMREAD_GRAYSCALE) if image else None
    if gray is None or gray.shape != (height, width) or min(gray.shape) < 8:
        ocr = {"engine": "Tesseract (English)", "status": "unavailable", "labels": []}
        issues.append({"message": "No usable image for independent OpenCV checks."})
    else:
        _, ink = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV | cv2.THRESH_OTSU)
        if np.count_nonzero(ink) > ink.size * .5:
            ink = 255-ink
        detected = _shapes(gray)
        lines = _lines(ink)
        arrows = _arrows(ink, detected)
        ocr = _read(ink, arrows)
        _match_geometry(shapes, detected, issues)
    _match_labels(labels, ocr, issues)
    anchors = {}
    for label in labels:
        for shape in shapes:
            if _encloses(shape, label.x, label.y-.35*label.font_size):
                anchors[label.id] = shape.id
                break
    edges = _graph(scene, shapes, max(12., .02*max(width,height)), arrows, issues)
    return {
        "classification": _classify(labels, edges, shapes),
        "method": "Heuristic classification, inferred relationships and source evidence. Review uncertain matches.",
        "ocr": ocr, "shapes": detected, "lines": lines, "arrows": arrows,
        "anchors": anchors, "edges": edges, "issues": issues,
    }


def hybrid(image: bytes, width: int, height: int, scene: Scene, evidence: dict) -> tuple[bytes, list[str]]:
    """Mask text only on locally uniform backgrounds with corroborating OCR.

    The caller must display this as raster artwork with editable labels and
    preserve unmasked labels in the raster instead of drawing over them.
    """
    canvas = cv2.imdecode(np.frombuffer(image, np.uint8), cv2.IMREAD_COLOR) if image else None
    if canvas is None or canvas.shape[:2] != (height, width):
        return image, []
    labels = {e.id: e for e in scene.elements if e.kind == "text"}
    kept = []
    for item in evidence["ocr"]["labels"]:
        label = labels.get(item.get("element_id"))
        if not label or not item.get("agrees") or item["confidence"] < 65:
            continue
        x, y, w, h = item["bbox"]
        if min(w,h) < 3 or math.dist((x,y+h),(label.x,label.y)) > max(h,label.font_size):
            continue
        # Require an intact margin and reject regions touching nearby strokes.
        if x < 3 or y < 3 or x+w+3 > width or y+h+3 > height:
            continue
        tile = canvas[y-3:y+h+3, x-3:x+w+3]
        border = np.vstack((tile[0],tile[-1],tile[:,0],tile[:,-1]))
        color = np.median(border, axis=0)
        if np.max(np.abs(border-color)) > 16:
            continue
        ink_ratio = np.mean(np.max(abs(tile-color), axis=2) > 30)
        if not .025 < ink_ratio < .6:
            continue
        tile[1:-1,1:-1] = color.astype(np.uint8)
        kept.append(label.id)
    if not kept:
        return image, []
    ok, encoded = cv2.imencode(".png", canvas)
    if not ok:
        return image, []
    return encoded.tobytes(), kept

