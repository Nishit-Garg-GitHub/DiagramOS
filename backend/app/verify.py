from .schema import Scene

def inspect(scene: Scene, width: int, height: int):
    outside, labels, overlaps = [], [], []
    for e in scene.elements:
        if e.kind in ("rect", "ellipse"):
            right, bottom = e.x+e.a, e.y+e.b
        elif e.kind in ("line", "arrow"):
            right, bottom = max(e.x,e.a), max(e.y,e.b)
        else:
            # Explicitly heuristic; font shaping is checked in the browser/manual review later.
            right, bottom = e.x+len(e.text)*e.font_size*.60, e.y
            labels.append((e.id, e.x, e.y-e.font_size, right, bottom))
        if right > width or bottom > height or (e.kind == "text" and e.y-e.font_size < 0):
            outside.append(e.id)
    for i, (id1,x1,y1,r1,b1) in enumerate(labels):
        for id2,x2,y2,r2,b2 in labels[i+1:]:
            if min(r1,r2)>max(x1,x2) and min(b1,b2)>max(y1,y2):
                overlaps.append([id1,id2])
    return {"element_count":len(scene.elements),"label_count":len(labels),
            "protected_count":sum(e.kind=="text" and e.protected for e in scene.elements),
            "estimated_outside_ids":outside,"estimated_overlaps":overlaps,
            "method":"Approximate text bounds; not source fidelity or translation accuracy."}
