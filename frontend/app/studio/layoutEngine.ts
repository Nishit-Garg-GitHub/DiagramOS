import type { DiagramElement as Element } from "../types";

export type Checks = {
  overlap: string[][];
  outside: string[];
  issues: { message: string; element_id?: string }[];
  score: number;
};

type Item = { e: Element; box: DOMRect; node: SVGGraphicsElement };
type Scene = {
  canvas: DOMRect;
  labels: Item[];
  objects: Item[];
  anchors: Map<string, string>;
};
type Conflict = { key: string; message: string; cost: number; other?: string };

function intersection(a: DOMRect, b: DOMRect) {
  return (
    Math.max(0, Math.min(a.right, b.right) - Math.max(a.x, b.x)) *
    Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y))
  );
}

function contains(frame: DOMRect, box: DOMRect) {
  return (
    box.x >= frame.x &&
    box.y >= frame.y &&
    box.right <= frame.right &&
    box.bottom <= frame.bottom
  );
}

function insideShape(item: Item, box: DOMRect) {
  const frame = item.box;
  if (!contains(frame, box)) return false;
  if (item.e.kind !== "ellipse") return true;
  // The most distant corner determines whether all four corners fit.
  const dx =
    Math.abs(2 * (box.x - frame.x) + box.width - frame.width) + box.width;
  const dy =
    Math.abs(2 * (box.y - frame.y) + box.height - frame.height) + box.height;
  return (dx / frame.width) ** 2 + (dy / frame.height) ** 2 <= 1;
}

// The nearest point on the text box must reach the actual ellipse, not just
// its axis-aligned bounds. Otherwise labels at empty corners get moved.
function touchesEllipse(frame: DOMRect, box: DOMRect) {
  const x = frame.x + frame.width / 2;
  const y = frame.y + frame.height / 2;
  const dx = Math.max(box.x - x, x - box.right, 0);
  const dy = Math.max(box.y - y, y - box.bottom, 0);
  return ((2 * dx) / frame.width) ** 2 + ((2 * dy) / frame.height) ** 2 < 1;
}

// Clip the actual connector segment to the label, avoiding the large false
// positives that arise from testing a diagonal line's bounding box.
function crosses(line: Element, box: DOMRect) {
  const pad = line.stroke_width / 2;
  let lo = 0,
    hi = 1;
  for (const [start, end, min, max] of [
    [line.x, line.a, box.x - pad, box.right + pad],
    [line.y, line.b, box.y - pad, box.bottom + pad],
  ]) {
    if (start === end) {
      if (start < min || start > max) return false;
      continue;
    }
    const t1 = (min - start) / (end - start),
      t2 = (max - start) / (end - start);
    lo = Math.max(lo, Math.min(t1, t2));
    hi = Math.min(hi, Math.max(t1, t2));
    if (hi < lo) return false;
  }
  return true;
}

function readScene(
  svg: SVGSVGElement,
  elements: Element[],
  width: number,
  height: number,
  anchors: Record<string, string>,
): Scene {
  const nodes = new Map(
    Array.from(
      svg.querySelectorAll<SVGGraphicsElement>("[data-element-id]"),
      (node) => [node.dataset.elementId, node],
    ),
  );
  const scene: Scene = {
    canvas: new DOMRect(0, 0, width, height),
    labels: [],
    objects: [],
    anchors: new Map(Object.entries(anchors)),
  };
  for (const e of elements) {
    const node = nodes.get(e.id);
    if (!node) continue;
    const box = DOMRect.fromRect(node.getBBox());
    (e.kind === "text" ? scene.labels : scene.objects).push({ e, box, node });
  }
  // Older projects may lack graph evidence. Infer the smallest container
  // containing the text origin, and hold that relationship fixed during search.
  for (const { e } of scene.labels) {
    if (scene.anchors.has(e.id)) continue;
    const origin = new DOMRect(e.x + 1, e.y - e.font_size * 0.4, 0, 0);
    const frame = scene.objects
      .filter(
        (item) =>
          (item.e.kind === "rect" || item.e.kind === "ellipse") &&
          insideShape(item, origin),
      )
      .sort(
        (a, b) => a.box.width * a.box.height - b.box.width * b.box.height,
      )[0];
    if (frame) scene.anchors.set(e.id, frame.e.id);
  }
  return scene;
}

function conflicts(
  scene: Scene,
  id: string,
  box: DOMRect,
  labelLimit = scene.labels.length,
) {
  const result: Conflict[] = [];
  const area = Math.max(1, box.width * box.height);
  const anchor = scene.anchors.get(id);
  if (!contains(scene.canvas, box))
    result.push({
      key: "clip",
      message: `${id} extends outside the canvas`,
      cost: 3 + (area - intersection(scene.canvas, box)) / area,
    });
  for (let i = 0; i < labelLimit; i++) {
    const other = scene.labels[i];
    if (other.e.id === id) continue;
    const shared = intersection(box, other.box);
    if (shared > 0)
      result.push({
        key: "overlap:" + other.e.id,
        other: other.e.id,
        message: `${other.e.id} overlaps ${id}`,
        cost:
          1 +
          shared /
            Math.max(1, Math.min(area, other.box.width * other.box.height)),
      });
  }
  let found = false;
  for (const item of scene.objects) {
    const shape = item.e;
    if (shape.kind === "arrow" || shape.kind === "line") {
      if (crosses(shape, box))
        result.push({
          key: "cross:" + shape.id,
          message: `${id} crosses ${shape.kind} ${shape.id}`,
          cost: 1,
        });
      continue;
    }
    if (shape.id === anchor) found = true;
    const shared =
      shape.kind === "ellipse" && !touchesEllipse(item.box, box)
        ? 0
        : intersection(box, item.box);
    if (!shared && shape.id !== anchor) continue;
    if (insideShape(item, box)) continue;
    if (shape.id === anchor) {
      result.push({
        key: "anchor:" + shape.id,
        message: shared
          ? `${id} overflows ${shape.id}`
          : `${id} is detached from ${shape.id}`,
        cost: 2 + (area - shared) / area,
      });
    } else {
      result.push({
        key: "object:" + shape.id,
        message: `${id} intersects the boundary of ${shape.id}`,
        cost: 1 + shared / area,
      });
    }
  }
  if (anchor && !found)
    result.push({
      key: "missing:" + anchor,
      message: `${id} has a missing anchor ${anchor}`,
      cost: 2,
    });
  return result;
}

function summarize(scene: Scene): Checks {
  const checks: Checks = { overlap: [], outside: [], issues: [], score: 0 };
  for (const { e, box } of scene.objects) {
    if (contains(scene.canvas, box)) continue;
    checks.outside.push(e.id);
    checks.issues.push({
      message: `${e.id} extends outside the canvas`,
      element_id: e.id,
    });
    checks.score += 3;
  }
  scene.labels.forEach(({ e, box }, i) => {
    for (const issue of conflicts(scene, e.id, box, i)) {
      if (issue.other) checks.overlap.push([issue.other, e.id]);
      if (issue.key === "clip") checks.outside.push(e.id);
      checks.issues.push({ message: issue.message, element_id: e.id });
      checks.score += issue.cost;
    }
  });
  return checks;
}

/** Call after document.fonts.ready. All distances are SVG user units, independent of zoom. */
export function measure(...args: Parameters<typeof readScene>): Checks {
  return summarize(readScene(...args));
}

// Only break plain prose at a space. Leave formulae, units, protected text and
// manual line breaks alone. Candidate widths use browser shaping, not character counts.
function variants(item: Item) {
  const { e, node, box } = item;
  const options = [{ text: e.text, font_size: e.font_size, box }];
  const texts = [e.text];
  if (!e.protected && /^[\p{L}\p{M} ,.'’-]+$/u.test(e.text)) {
    const gap = Array.from(e.text.matchAll(/ /g), (m) => m.index!)
      .filter((i) => i > 0 && i < e.text.length - 1)
      .sort(
        (a, b) =>
          Math.abs(a - e.text.length / 2) - Math.abs(b - e.text.length / 2),
      )[0];
    if (gap !== undefined)
      texts.push(e.text.slice(0, gap) + "\n" + e.text.slice(gap + 1));
  }
  const probe = node.cloneNode(false) as SVGTextElement;
  probe.removeAttribute("data-element-id");
  probe.setAttribute("visibility", "hidden");
  node.parentNode!.appendChild(probe);
  try {
    for (const text of texts) {
      probe.replaceChildren();
      text.split("\n").forEach((line, i) => {
        const t = document.createElementNS(
          "http://www.w3.org/2000/svg",
          "tspan",
        );
        t.setAttribute("x", String(e.x));
        t.setAttribute("dy", i ? "1.2em" : "0");
        t.textContent = line;
        probe.appendChild(t);
      });
      for (const scale of [1, 0.9, 0.8]) {
        const font_size =
          scale === 1
            ? e.font_size
            : Math.max(10, Math.round(e.font_size * scale));
        if (
          font_size > e.font_size ||
          options.some((v) => v.text === text && v.font_size === font_size)
        )
          continue;
        probe.setAttribute("font-size", String(font_size));
        options.push({
          text,
          font_size,
          box: DOMRect.fromRect(probe.getBBox()),
        });
      }
    }
  } finally {
    probe.remove();
  }
  return options;
}

export function optimize(...args: Parameters<typeof readScene>): Element[] {
  const scene = readScene(...args);
  const original = args[1],
    before = summarize(scene);
  if (!before.issues.length) return original;
  const changed = new Map<string, Element>();
  for (const item of scene.labels) {
    const { e, box } = item;
    const initial = conflicts(scene, e.id, box);
    if (!initial.length) continue;
    const anchor = scene.objects.find(
      (o) => o.e.id === scene.anchors.get(e.id),
    )?.box;
    const unrelated = scene.objects.filter(
      (o) =>
        (o.e.kind === "ellipse" || o.e.kind === "rect") &&
        o.e.id !== scene.anchors.get(e.id) &&
        !insideShape(o, box),
    );
    const oldCosts = new Map(initial.map((c) => [c.key, c.cost]));
    const total = (items: Conflict[]) => items.reduce((s, c) => s + c.cost, 0);
    let best = total(initial);
    const limit = Math.max(20, e.font_size * 3);
    for (const variant of variants(item)) {
      const b = variant.box;
      const fit = anchor ?? scene.canvas;
      const dx = Math.max(
        fit.x + 2 - b.x,
        Math.min(0, fit.right - 2 - b.right),
      );
      const dy = Math.max(
        fit.y + 2 - b.y,
        Math.min(0, fit.bottom - 2 - b.bottom),
      );
      const offsets = [
        [0, 0],
        [dx, dy],
      ];
      if (anchor)
        offsets.push([
          anchor.x + (anchor.width - b.width) / 2 - b.x,
          anchor.y + (anchor.height - b.height) / 2 - b.y,
        ]);
      for (const step of [0.5, 1.25, 2]) {
        const d = e.font_size * step;
        offsets.push([dx, dy + d], [dx, dy - d], [dx + d, dy], [dx - d, dy]);
      }
      for (const [x, y] of offsets) {
        const distance = Math.hypot(x, y);
        if (distance > limit || e.x + x < 0 || e.y + y < 0) continue;
        const moved = new DOMRect(b.x + x, b.y + y, b.width, b.height);
        // A label must not appear to belong to a different node after repair.
        if (unrelated.some((o) => insideShape(o, moved))) continue;
        const next = conflicts(scene, e.id, moved);
        // No new collision partners, clipping, broken anchors or worse existing conflicts.
        if (next.some((c) => c.cost > (oldCosts.get(c.key) ?? 0))) continue;
        const penalty =
          (0.18 * distance) / limit +
          0.75 * (1 - variant.font_size / e.font_size) +
          (variant.text === e.text ? 0 : 0.1);
        const cost = total(next) + penalty;
        if (cost >= best) continue;
        best = cost;
        item.box = moved;
        changed.set(e.id, {
          ...e,
          x: e.x + x,
          y: e.y + y,
          font_size: variant.font_size,
          text: variant.text,
        });
      }
    }
  }
  const after = summarize(scene);
  if (after.issues.length > before.issues.length || after.score >= before.score)
    return original;
  return original.map((e) => changed.get(e.id) ?? e);
}
