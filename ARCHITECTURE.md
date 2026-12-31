# Architecture
## v0.1: real minimal vertical slice
Browser (Next.js/React/TypeScript) ⇄ FastAPI localhost ⇢ image decode/normalize (Pillow + OpenCV) ⇢ Gemini REST (image + prompt + JSON schema) ⇢ Pydantic validation, formula guard ⇢ deterministic geometric checks ⇢ editable SVG React components ⇢ client export.

The key lives exclusively on the Python server. Browser request is multipart. No DB, persistence or background jobs. The normalized image is returned for comparison; no original bitmap embedded in reconstructed SVG.

## File map
- backend/app/main.py routes, dotenv, CORS, errors.
- imaging.py input bounds/EXIF/alpha normalization, OpenCV resize and Laplacian variance (not calibrated quality).
- gemini.py one actual provider call, configurable model, strict JSON output, sanitized errors.
- schema.py Pydantic types and conservative formula-only detection.
- verify.py approximate geometry flags; browser uses actual getBBox for rendered labels (not a truth score).
- frontend/app/page.tsx introduction and hand-authored prism illustration. gallery.tsx renders an explicitly saved development result from data/water.json. Only the editor example link loads this scene. Uploads always use the live API on Reconstruct.
- frontend/app/studio/page.tsx real fetch, comparison, checks and export. studio/store.ts keeps the source result and working edits in memory with Zustand. studio/panels.tsx contains the language selector, layers and inspector.
- frontend/app/evaluation/page.tsx parses user-selected CSV or JSON locally. It has no default measurements. The technology and docs routes describe the current pipeline.
- diagram.tsx native primitives and downloads. No generated SVG executed.
- backend/scripts/list_models.py capability discovery; smoke.py real live test, results ignored in git.

## Contract
GET /health -> status, key_configured, model; not live provider test.
POST /api/reconstruct multipart file, language ∈ English/Hindi/Spanish/French/German/Arabic. Max 8 MB, 20 megapixels, 32×32 minimum; processed longest side ≤1600. HTTP 400 invalid input, 422 unsupported input language, 502 provider/config/network/invalid response. Frontend displays error.
Response: width, height, language, scene {elements[],notes[]}, model, elapsed_ms, sharpness, usage, verification, normalized_image.
Element {id,kind,x,y,a,b,stroke,fill,stroke_width,font_size,source,text,protected}. Coordinate system: pixels of normalized image, top-left origin, fixed SVG viewBox. rect/ellipse x,y top-left a,b size; line/arrow x,y start a,b end; text x,y baseline a,b=0. All fields present. Colors constrained to hex or none. Text is escaped by React.
Export JSON includes edited scene and separates generation-time checks from current browser checks; normalized raster omitted.

Normalization rejects aspect ratios that would round a side to zero pixels. Model numbers and booleans are checked without string coercion. Labels must be XML-compatible and model notes are limited to 20 entries of 1,000 characters each. Malformed provider candidates and parts produce a sanitized 502. Smoke records use exclusive creation under a timestamped filename.

## Planned v0.2+ architecture
Split image extraction and translation into independent endpoints:
- POST /api/analyze → immutable source scene with element ids, bbox/points, source label, provenance (OCR/CV/model/manual), graph edges {from,to,type,anchor}.
- POST /api/translate {scene, target, glossary} → maps stable label ids to translated text only. Strict ID reconciliation; formula/unit spans placeholders round-trip exact; rejected results flag for review rather than inventing translation.
- POST /api/verify {source evidence, candidate scene} → missing/extra labels, shape and connector mismatches, actual measured layout flags; distinguish heuristic/model/human evidence. Limit correction to one opt-in call and preserve previous scene.
- SVG scene is local source-of-truth after edit; browser measures shaped text and tries bounded candidate offsets. Preserve paired leader line endpoints; minimize overlap, clipping, displacement; reject candidates that worsen objective. No shape geometry changes for translation.
- Hybrid evidence: OpenCV contour and Hough line segments, OCR bboxes and confidence where available; Gemini resolves semantic roles. Compare independent evidence before accepting/correcting. Keep unresolved elements. Support slanted and curved components later; do not silently simplify meaningful geometry.
- Cache only with explicit design: hash image bytes + model + prompt/schema version; do not persist private images by default.

## Security / cost
Localhost only; CORS is not authentication. Reject invalid format/decompression bombs and cap decoded size. Upload read cap is not an upstream request-body cap (harden before hosting). No provider error body or API key exposed. API uses header authentication, timeouts, no automatic retry. Image sent externally once per reconstruction. Add rate limiting, reverse-proxy upload caps, authentication, privacy/deletion policy and restricted origins before exposing service. No request logging of private diagram content. Model listing call does not imply model availability for actual vision request. Use safe SVG construction and escaped labels.
