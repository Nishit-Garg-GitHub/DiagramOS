# DiagramOS roadmap

The hiring demo must let a reviewer upload an unseen authorized textbook diagram, compare the original with an editable translation, check notation and relationships, and download usable files independently. Start with flat schematics, flowcharts, simple graphs and labelled line art. Confirm the original hiring brief and deadline before freezing acceptance criteria.

## Phase 0 · Local baseline — sample reviewed

Implemented locally are image validation and normalization, one Gemini image-to-scene request with translation, five SVG primitives, inspector edits, zoom, layout warnings and SVG/JSON downloads. Model estimates and formula detection are experimental. See [the run log](DEVELOPMENT_LOG.md).

One verified Gemini sample is available in the gallery after two rejected responses. Keep this development sample out of held-out scores.

## Phase 1 · Product experience

Six local routes cover the introduction, interactive studio, recorded examples, benchmark file inspection, technology and API documentation. The saved sample is editable without a new provider request. Public hosting and independent evaluation remain pending.

## Next engineering milestone · Classification and independent evidence

Classify diagram type and expose uncertainty or unsupported content. Add an independent local OCR adapter and OpenCV line, rectangle and connector candidates. Retain input coordinates, transforms, provenance and unmatched evidence. Show optional evidence overlays separately from the reconstruction. Compare against annotations on the sample and unseen inputs using predefined matching tolerances.

## Phase 2 · Semantic graph and scientific translation

Version the scene, freeze source geometry and transcription, and store editable changes separately. Add stable IDs, anchors, directed edges and evidence links. Split analysis from translation. Reconcile IDs exactly, preserve numbers, units, formulas and chemical symbols, and support reviewed terminology. Test switching languages without moving shapes, losing edits or repeating extraction. Include Hindi, Arabic and long translations.

## Phase 3 · Layout, editing and export

Measure shaped text after fonts load. Try bounded placements near anchors, reject worse overlap or clipping, and report displacement. Add drag, keyboard controls, undo and reset. Verify RTL reading order, zoom and font fallback. Add PNG and PDF alongside SVG and JSON. Reopen all formats and compare edits, dimensions, arrow direction and glyphs. Keep SVG independently editable.

## Phase 4 · Independent verification and bounded correction

Compare labels, notation, shapes and connector direction with source evidence. Separate heuristic warnings from human judgments. Permit one explicit repair attempt within a time and cost budget. Preserve the prior scene, show differences, and reject invalid or worse candidates. Exercise omissions, provider failures and rollback.

## Phase 5 · Evaluation dashboard and submission evidence

Freeze licensed held-out cases before tuning. Follow [EVALUATION.md](EVALUATION.md) for the proposed 12+ cases, matching rules, bilingual review and baseline comparison. Show denominators, failures, measured latency, token usage, cost methodology and uncertainty. Include run configuration, adverse examples and AI assistance disclosure. Obtain approval before batch API use.

## Phase 6 · Public hiring demo

Public deployment is required for the expanded goal. Keep the service local until request limits before parsing, quota controls, authentication or abuse protection, restricted origins, secret storage, privacy and deletion policies are verified. Deploy frontend and backend over HTTPS. Test cold starts, timeouts, mobile and desktop layouts, error recovery and downloads. Have an independent reviewer complete a fresh upload through export without developer help. Share the verified URL and limitations with the hiring manager only when authorized.
