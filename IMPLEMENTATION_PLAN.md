# Implementation plan — checkpointed, not a time guarantee

| Phase | Deliverable | Exit gate | Rough focused effort |
|---|---|---|---|
| 0 | Local setup + live baseline | boot backend/frontend, unit tests, live smoke on sample, export validation | 1–2h |
| 1 | Independent visual evidence | OCR boxes and CV line/shape detection; compare against annotated source | 3–5h |
| 2 | Stable scene + translation | persistent ids, anchors, protected span round-trip, no geometry changes across languages | 2–4h |
| 3 | Collision-aware layout + editing | measured text, bounded candidate placements, reset/undo; objective demonstrably improves | 2–4h |
| 4 | Verification & bounded correction | source mismatch flags, before/after diff, failure handling, one opt-in repair | 2–4h |
| 5 | Benchmark and deliverable | frozen dataset, real results and artifacts, tests, known failure demo | 3–5h |
| 6 | Optional polish/deploy | secure deployment, PNG, drag, demo walkthrough | 2–5h |

Actual time depends on account access, iteration and quality of inputs. Start with Phase 0 instructions in prompts/PHASES.md. Each phase: implement minimally, add tests, test original and unseen input, update docs, commit if user approves. If deadline is today: complete Phase 0 and prioritize stable translation + real measured results on a small set; do not fake the remaining phases.

## Engineering details
Phase 1: use OCR provider (PaddleOCR or Tesseract; select based on verified OS install), record boxes and source text. Build CV detector for rectangles/lines and retain evidence. Synthetic ground truth first, then unseen licensed images. Avoid blindly treating contours as semantic shapes.
Phase 2: introduce Scene V2 and versioned serialization. Unit-test stable IDs, formula placeholders, missing extra IDs, mixed labels with units/symbols.
Phase 3: compare baseline overlap count and cumulative normalized displacement. Implement finite layout candidates, preserve source anchors, use text bounding boxes after fonts load. No auto fix if worse; user can revert.
Phase 4: independent evidence checks for omissions, graph edges and translated labels. Model self-review is advisory only. Log count and changes, retain old version on invalid corrections. Limit max calls and display uncertainty.
Phase 5: use EVALUATION.md; record errors and failures in denominator, avoid cherry picking. Demo on new input, inspect SVG in browser/vector editor.
