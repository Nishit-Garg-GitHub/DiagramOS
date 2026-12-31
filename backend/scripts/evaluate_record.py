import argparse
import json
import unicodedata
from pathlib import Path


def iou(a, b):
    ax, ay, aw, ah = a
    bx, by, bw, bh = b
    ix = max(0, min(ax + aw, bx + bw) - max(ax, bx))
    iy = max(0, min(ay + ah, by + bh) - max(ay, by))
    inter = ix * iy
    union = aw * ah + bw * bh - inter
    return inter / union if union else 0.0


def normalize(text):
    return "".join(unicodedata.normalize("NFC", text).lower().split())


def levenshtein(a, b):
    previous = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        current = [i]
        for j, cb in enumerate(b, 1):
            current.append(min(
                current[-1] + 1,
                previous[j] + 1,
                previous[j - 1] + (ca != cb),
            ))
        previous = current
    return previous[-1]


def overlap_count(scene):
    labels = [e for e in scene["elements"] if e["kind"] == "text"]
    boxes = []
    for label in labels:
        width = len(label["text"]) * label["font_size"] * 0.60
        boxes.append((label["id"], (
            label["x"],
            label["y"] - label["font_size"],
            width,
            label["font_size"],
        )))
    overlaps = 0
    for i, (id_a, a) in enumerate(boxes):
        ax, ay, aw, ah = a
        for id_b, b in boxes[i + 1:]:
            bx, by, bw, bh = b
            if min(ax + aw, bx + bw) > max(ax, bx) and min(ay + ah, by + bh) > max(ay, by):
                overlaps += 1
    return overlaps


def main():
    parser = argparse.ArgumentParser(description="Evaluate one saved DiagramOS live or smoke record.")
    parser.add_argument("record", type=Path)
    parser.add_argument("ground_truth", type=Path)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()

    record = json.loads(args.record.read_text(encoding="utf-8"))
    truth = json.loads(args.ground_truth.read_text(encoding="utf-8"))

    scene = record["scene"]
    predicted_text = [e for e in scene["elements"] if e["kind"] == "text"]
    truth_text = truth["labels"]
    matched_labels = 0
    used = set()
    for i, expected in enumerate(truth_text):
        expected_name = normalize(expected["text"])
        for j, actual in enumerate(predicted_text):
            if j in used:
                continue
            if normalize(actual["source"]) == expected_name:
                matched_labels += 1
                used.add(j)
                break

    predicted_shapes = [e for e in scene["elements"] if e["kind"] in ("rect", "ellipse")]
    shape_matches = 0
    used_shapes = set()
    for expected in truth["shapes"]:
        eb = expected["bbox"]
        for j, actual in enumerate(predicted_shapes):
            if j in used_shapes or actual["kind"] != expected["kind"]:
                continue
            ab = [actual["x"], actual["y"], actual["a"], actual["b"]]
            if iou(eb, ab) >= 0.5:
                shape_matches += 1
                used_shapes.add(j)
                break

    protected_expected = truth["protected"]
    protected_actual = [
        e["source"] for e in predicted_text if e.get("protected")
    ]
    protected_exact = sum(
        1 for value in protected_expected
        if value in protected_actual
        and next((e for e in predicted_text if e["source"] == value), {}).get("text") == value
    )

    edges_expected = truth["edges"]
    edges_actual = record.get("evidence", {}).get("edges", [])
    edge_matches = sum(
        1 for edge in edges_actual
        if edge.get("directed")
        and any(
            edge["from"] == expected["from"] and edge["to"] == expected["to"]
            for expected in edges_expected
        )
    )

    ocr_labels = record.get("evidence", {}).get("ocr", {}).get("labels", [])
    ocr_matched = 0
    ocr_edits = 0
    ocr_characters = 0
    used_ocr = set()
    for expected in truth_text:
        eb = expected["bbox"]
        for j, actual in enumerate(ocr_labels):
            if j in used_ocr:
                continue
            ab = actual.get("bbox")
            if not isinstance(ab, list) or len(ab) != 4:
                continue
            if iou(eb, ab) < 0.5:
                continue
            expected_text = normalize(expected["text"])
            actual_text = normalize(actual["text"])
            ocr_edits += levenshtein(expected_text, actual_text)
            ocr_characters += len(expected_text)
            ocr_matched += 1
            used_ocr.add(j)
            break
    ocr_cer = round(ocr_edits / ocr_characters, 4) if ocr_characters else None

    translations = [e for e in predicted_text if e["text"] and e["text"] != e["source"]]
    completeness = sum(
        1 for e in predicted_text
        if e["source"] != e["text"] or e.get("protected")
    )

    report = {
        "image_id": truth["image_id"],
        "split": truth["split"],
        "development_only": truth["split"] == "development",
        "status": "ok",
        "language": record["language"],
        "model": record["model"],
        "latency_ms": record["elapsed_ms"],
        "usage": record.get("usage", {}),
        "ground_truth": {
            "labels": len(truth_text),
            "shapes": len(truth["shapes"]),
            "edges": len(edges_expected),
            "protected": len(protected_expected),
        },
        "measured": {
            "label_source_matches": matched_labels,
            "label_precision": round(matched_labels / max(1, len(predicted_text)), 3),
            "label_recall": round(matched_labels / max(1, len(truth_text)), 3),
            "shape_matches": shape_matches,
            "shape_precision": round(shape_matches / max(1, len(predicted_shapes)), 3),
            "shape_recall": round(shape_matches / max(1, len(truth["shapes"])), 3),
            "edge_matches": edge_matches,
            "edge_precision": round(edge_matches / max(1, len(edges_actual)), 3),
            "edge_recall": round(edge_matches / max(1, len(edges_expected)), 3),
            "protected_exact": protected_exact,
            "protected_recall": round(protected_exact / max(1, len(protected_expected)), 3),
            "translation_entries_completed": completeness,
            "translation_bilingual_review": "not_run",
            "ocr_matched_labels": ocr_matched,
            "ocr_character_error_rate": ocr_cer,
            "estimated_layout_overlaps": overlap_count(scene),
            "layout_baseline_comparison": "not_available",
            "baseline_overlap_count": None,
            "improved_overlap_count": None,
        },
        "limitations": [
            "One development image; not a held-out accuracy benchmark.",
            "OCR evidence and shape matching are reported separately from label matching.",
            "Translation semantics require bilingual human review.",
            "No billing cost was inferred.",
        ],
    }

    rendered = json.dumps(report, ensure_ascii=False, indent=2)
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(rendered + "\n", encoding="utf-8")
    print(rendered)


if __name__ == "__main__":
    main()
