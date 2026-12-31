# Product requirements — DiagramOS
Status: provisional until original problem statement is obtained. Target: credible internship demonstration, not production textbook conversion.

## Problem and outcome
Educational images contain text, scientific symbols, arrows and spatial context inseparably in pixels. Translation often discards geometry or creates unreadable overlays. Convert supported raster diagrams into native editable SVG primitives and language-dependent labels while retaining visual meaning and exposing limitations. A teacher/localization editor should review and export without redrawing every component.

## User journey
1. Select authorized PNG/JPEG/WebP input (including synthetic sample).
2. Choose target language; explain external API processing before action.
3. Run reconstruction; display stage/error or wait. Do not show invented output.
4. Compare original and output at the same aspect ratio, inspect labels and shapes, correct text and positions.
5. Review notation, overlaps, out-of-canvas elements and model warnings. Export vector and structured data.
6. Assess actual fidelity with benchmark and manual rubric.

## Priorities / acceptance
| ID | Priority | Requirement | Acceptance |
|---|---|---|---|
| R1 | P0 | Upload & normalization | validate bytes, format and dimensions; preserve orientation and aspect; invalid input rejected |
| R2 | P0 | Real multimodal analysis | verified Gemini call returns schema-validated scene or actionable error; no fake fallback |
| R3 | P0 | Editable vector primitives | SVG contains separate rect/ellipse/line/arrow/text nodes, no original raster hidden in output |
| R4 | P0 | Translation | exact transcribed source kept; target labels editable; formula-only labels protected |
| R5 | P0 | Inspector/export | edit text/geometry, zoom, export SVG/JSON reflecting edits; XML parsed and no script injection |
| R6 | P0 | Review | actual label counts, geometric flags, model notes; no fabricated accuracy |
| R7 | P1 | Hybrid extraction | independent OCR + CV line/rectangle candidates linked to model scene; report unmatched candidates |
| R8 | P1 | Language switching | translate stable IDs separately without re-extracting/reconstructing shapes; protect tokens |
| R9 | P1 | Layout | font-measured candidate placement preserving anchor relation; improve overlaps without unacceptable drift |
| R10 | P1 | Verification | compare source evidence, geometry, label/edge matches; one bounded correction with before/after checks |
| R11 | P1 | Tests/benchmark | 12+ diverse held-out images, ground truth, failure rate, latency and manual ratings |
| R12 | P2 | Demo polish | drag editing, undo, PNG, progress, auto-layout toggles, mobile experience |
| R13 | P2 | Deployment | auth or rate limits, privacy, secrets, upload limit before parse, abuse controls; only if time permits |

## Scope
Initial input: clean flat scientific schematics and flowcharts, visible labels, 3–30 elements. Six listed target languages are selectable; correctness requires review. Later support chart axes and labels, curves, connector graphs, complex illustrations as hybrid raster/vector only if visibly labeled. No promises for arbitrary photos/anatomical drawings, OCR of illegible scans, or guaranteed mathematical correctness. No database, user account, or public endpoint in starter.

## Demonstration definition of done
Live run on a previously unseen schematic, one language change after stable extraction, visible editing, valid scalable export, actual test results and honest failure case. Source fidelity should improve in measured hybrid pipeline against baseline. Do not present planned features as complete. Include an evaluation summary with small sample size and limitations. Hiring-person criteria unknown; targets here are engineering proposals.
