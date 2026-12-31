# DiagramOS development log

## 2026-12-31 · Phase 1 · Frontend and live sample verification

The updated brief assigns Phase 1 to frontend design. Independent OCR and geometry evidence remain future work. This entry supersedes the missing-key status in the original Phase 0 record.

### Gemini and credentials

The key was in the shareable template. Moved it to the empty ignored backend/.env and cleared the template. The same value reappeared in the template during work and was removed again. No credential was printed or committed. The backend reloaded, GET /health showed key_configured true and `python -m scripts.list_models` exited 0 with gemini-3-flash-preview available. A local value comparison confirmed no copy in frontend/app, frontend/public or frontend/.next/static.

Three genuine image requests used the included sample and Hindi, including two explicitly approved additional attempts. The first two `python -m scripts.smoke` runs exited 1 with HTTP 502 invalid or incomplete scene data. The earlier worker was still reloading around the second attempt. The exact rejected field was not available. Added explicit JSON Schema numeric bounds and an unused font-size instruction consistent with the existing Pydantic contract. Errors now include a known field and validation code without provider content. Kept strict validation.

The final run used a fresh backend Python process with httpx.ASGITransport(app=app) and POST /api/reconstruct against the actual FastAPI handler, multipart sample.png and language Hindi. Only the local network hop was bypassed. The handler called Google over HTTPS with no provider substitution. Exit 0, 21,766 ms of backend time. Saved results/live-smoke-1798696157591473100.json locally and copied only the development result without usage metadata or raster to frontend/app/data/water.json. This is a saved example, never a runtime fallback.

All seven visible source strings matched the sample, three rectangles and two rightward arrows were present, and Q = A v was preserved exactly. Browser review showed lighter title weight, thinner arrows, minor color and position differences and Hindi labels left of center. Translation terminology needs bilingual review. No held-out scores or billing figures were inferred. Two failures followed by one success leave reliability uncertain.

### Product changes

- Replaced the single-page interface with six App Router pages, Geist, Tailwind, Lucide, Motion, a Radix export menu and in-memory Zustand editor state. No authentication or deployment changes. The prism is an original hand-authored illustration. The gallery compares the raster and genuine saved SVG.
- Added file drop, searchable language choice, adjustable divider, comparison, collapsible panels, zoom, keyboard controls, protected text, reset, error recovery and browser layout checks. Request progress is indeterminate because the API has no streamed stages. Stopping the browser wait cannot guarantee cancellation upstream. Failed retries preserve the current scene.
- The evaluation page reads CSV or JSON logs locally, includes failed runs and excludes missing latency from the median. There is no bundled benchmark dataset. Technology and docs explain the current endpoints and gaps.
- Updated README, ARCHITECTURE and ROADMAP. Updated frontend/package.json and package-lock.json. No commit or public deployment was performed.

### Verification

Used the D: temp/cache settings and NODE_PATH from the earlier entry. C: continued to report zero free bytes. No user files were removed.

| Command | Observed outcome |
|---|---|
| Frontend npm.cmd install with --no-audit --no-fund for lucide-react motion geist zustand @radix-ui/react-dropdown-menu, then -D tailwindcss @tailwindcss/postcss, csv-parse and -D prettier in separate installs | 0, npm lock updated |
| Backend `python -m unittest discover -s tests -v` | 0, 18/18, no skips, 0.623 s. Existing Starlette TestClient deprecation warning remains. |
| Frontend `npm.cmd run typecheck` and `npm.cmd run build` | Both 0. Six public routes generated, compile 2.7 s. |
| Root `node tests/editor.cjs` | Initial overlap check failed, fixed by converting SVG bounds to DOMRect. Chrome download path failed with canceled. With ALLOW_BLOB_ONLY=1 exit 0 for SVG parsing, JSON edits, protection and reset using a test-only scene. |
| Root `node tests/routes.cjs` | Chrome with ALLOW_BLOB_ONLY=1 exit 0. All routes, saved run, light/dark, comparison, CSV test input, technology interaction and download contents. Screenshots at 1440, 1280, 1024 and 390 px. No document overflow detected. |
| Root `node tests/workspace.cjs` | Chrome exit 0. Mobile navigation, keyboard resize, layers, drop, blocked network recovery and edit retention. No quota used. |
| Root `node results/browser/node_modules/playwright-core/cli.js install firefox` | 0 with PLAYWRIGHT_BROWSERS_PATH on D:. |
| Root `node tests/editor.cjs` and `node tests/routes.cjs` with FIREFOX=1 and ALLOW_BLOB_ONLY unset | Initially timed out on controls before hydration. Added readiness waits. Both passed with actual disk downloads and readback, including the genuine saved scene. |

Chrome and Edge also canceled a minimal independent file download on this machine. The exact cause remains unconfirmed. Chrome content checks explicitly report the fallback and do not verify saving to disk. Firefox completed both. Screenshots and browser tooling live in ignored results/. To reproduce Firefox checks after the browser setup below, set `$env:PLAYWRIGHT_BROWSERS_PATH="D:\DiagramOS\results\browser\browsers"` and `$env:FIREFOX="1"`. For Chrome content-only fallback set `$env:ALLOW_BLOB_ONLY="1"` and unset FIREFOX.

Next prompt — Add independent OCR and OpenCV evidence, measure against annotations, and review live failures on authorized unseen diagrams within an agreed quota. Before any public release, address pre-parse limits, access controls, retention and abuse prevention.

## 2026-12-31 · Phase 0 · Windows, D:\DiagramOS

**Local checks passed. Live reconstruction remains blocked by missing credentials.** No Gemini generation, billed run, translation assessment or benchmark took place. The earlier Linux record in docs/VERIFICATION.md is separate.

### Audit and decisions

Reviewed the repository instructions, all design, evaluation and demo documents, application code, scripts, tests, editor settings, manifests and sample. All 72 package-lock entries have integrity fields and npm registry URLs. The extracted directory had no Git history. Ran `git init` and `git check-ignore -v backend/.env` (both 0). The latter matched .gitignore line 1. Created the absent local .env from .env.example with an empty key. No staging, commit or remote. Git status shows the complete project as untracked and excludes credentials, results, venv and dependency trees.

The browser sends a multipart upload to FastAPI. Pillow validates and normalizes the raster. OpenCV resizes it and computes Laplacian variance. Gemini receives a PNG and JSON schema. Pydantic checks the returned primitives, then the server applies a formula guard and approximate bounds checks. React keeps edits separate from the in-memory original, measures native SVG nodes and serializes downloads. There is no database.

Kept that architecture. Fixed a zero-sized OpenCV resize for very wide inputs, guarded malformed provider envelopes, rejected coerced field types and illegal XML label characters, and bounded individual notes. Smoke output now creates a unique file exclusively to preserve previous runs. README setup preserves existing credentials. Added three unit tests and a browser test. Next dev generated frontend/AGENTS.md and refreshed next-env.d.ts. No production dependency or lockfile changes.

### Setup and results

Windows default `python --version` was 3.7.9. `py -0p` also found 3.11 and 3.12. Used Python 3.12.8, Node 24.16.0, npm 11.13.0 and Git 2.56.1. C: reported zero free bytes. The initial venv creation failed (1, ensurepip out of space). Used process-local settings on D: for subsequent Python setup, browser tools and servers. No user files were cleared.

```powershell
# From the project root in each new shell if C: is still full
$env:TEMP = "D:\DiagramOS\results\tmp"
New-Item -ItemType Directory -Force $env:TEMP | Out-Null
$env:TMP = $env:TEMP
$env:TMPDIR = $env:TEMP
$env:npm_config_cache = "D:\DiagramOS\results\npm-cache"
$env:NEXT_TELEMETRY_DISABLED = "1"
```

From backend, `python` below means `.\.venv\Scripts\python.exe`. From frontend, npm used the Windows npm.cmd executable.

| Command | Result |
| --- | --- |
| `py -3.12 -m venv .venv` then `python -m pip install --no-cache-dir -r requirements.txt` | 0 each on D: |
| `python -m pip check` | 0 after install |
| `npm.cmd ci --no-audit --no-fund` and `npm.cmd ls --depth=0` | 0 each, 28 packages installed |
| `npm.cmd run typecheck` | 0, route generation and strict TypeScript |
| `npm.cmd run build` | 0, / and /_not-found, compilation 2.6 s |
| `python -m unittest discover -s tests -v` | Early run during install exited 1 with two import errors. After install 0, 17/17 passed in 1.079 s, no skips. Starlette warns about deprecated httpx TestClient support. |
| `npm.cmd run dev` | Running on http://localhost:3000 |
| `python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload` | First worker started before FastAPI finished installing and failed to import. Reload after install succeeded on http://127.0.0.1:8000. Both servers left running. |
| `python -m scripts.list_models` | 1, missing key, stopped locally |
| `python -m scripts.smoke` | Skipped, missing key |

Installed direct backend packages include FastAPI 0.170.8, uvicorn 0.58.0, python-multipart 0.0.37, Pydantic 2.14.4, python-dotenv 1.2.5, httpx 0.29.0, opencv-python-headless 4.14.0.94, NumPy 2.6.0 and Pillow 12.3.0. Frontend uses Next 16.5.3, React and React DOM 19.3.1, TypeScript 5.9.3 and Node/React type definitions. Python requirements use ranges, so future installs may differ.

### Running application checks

From root, `backend\.venv\Scripts\python.exe results/endpoints.py` (local diagnostic, 0) verified HTTP 200 on /health, /openapi.json, /docs, /docs/oauth2-redirect, /redoc, frontend / and byte-identical /sample.png. CORS preflight allowed localhost:3000 (200) and rejected localhost:3001 (400). POST /api/reconstruct returned 422 for a missing file or unsupported language, 400 for corrupt and oversized uploads, and 502 for the real sample with no key. No error returned a scene.

For Chrome with the frontend running, from root:

```powershell
npm.cmd install --prefix results/browser playwright-core@1.66.1 --no-audit --no-fund --fetch-retries=1
$env:NODE_PATH = "D:\DiagramOS\results\browser\node_modules"
node tests/editor.cjs
```

Installed the above resolved version without a version specifier (0). The browser test initially timed out finding the element selector (1). Using its accessible role fixed the test (0). A test-only intercepted response exercised editing, immutable transcription, protected notation, overlap reporting, zoom interaction, reset, SVG XML parsing, escaped markup, no raster/script nodes and JSON round-trip. Separately, `node results/browser/local.cjs` against both real servers initially matched an empty framework alert (1), then passed with the application alert selector (0). Verified sample preview, missing-key error, absent scene and corrupt-file error. The two results/ diagnostics are local ignored files.

### Open issues and next check

Health reported key_configured false. [Google's model reference](https://ai.google.dev/gemini-api/docs/models/gemini-3-flash-preview) lists image inputs and structured output for gemini-3-flash-preview. Account access, schema acceptance, latency, usage and reconstruction quality are unknown. The sample source has seven labels, three boxes and two directed arrows. No output exists to compare.

The model currently estimates geometry and translates in one step. No independent OCR, shape detection, semantic edges, mixed-notation guarantee, automatic placement, source verification or public hosting controls exist. Fonts depend on the viewer. Rerunning clears edits, including on failure. Multipart parsing precedes the application byte cap. Keep both services local. Restore system drive space before relying on default temp locations.

Next prompt — After setting GEMINI_API_KEY locally in backend/.env, restart the backend, verify model access, run one sample smoke, inspect its saved scene and compare it with the original. Record failures and limitations before starting Phase 1. Proposed initial commit after review — Establish DiagramOS local baseline and validate input, provider and export contracts.

## 2026-12-31 · Production hardening and core completion verification

### Live provider

A real Gemini reconstruction succeeded on the original synthetic sample. The provider returned 12 elements, seven source labels and one protected formula. Independent OCR and OpenCV found three matching shapes and two matching directed edges with no issue in the returned evidence. Backend elapsed time was 25.876 seconds. Provider usage reported 7,657 total tokens. The result is recorded locally under `results/` and is not a benchmark.

The result was evaluated explicitly against the original synthetic ground truth:

- 7 / 7 source labels matched
- 3 / 3 shapes matched at IoU >= 0.5
- 2 / 2 directed edges matched
- 1 / 1 protected formula matched exactly
- bilingual translation semantics were not reviewed

No held-out or general accuracy is claimed.

### Tests and builds

- Backend: 39 unittest checks passed.
- Frontend: strict TypeScript typecheck passed.
- Frontend: Next.js production build passed.
- Firefox route and responsive suite passed across six routes and four viewport widths.
- Firefox core suite passed for saved sample, comparison, theme and export flows.
- Firefox editor suite passed for drag, resize, undo/redo, auto-layout, SVG/PNG/PDF/JSON/labels exports and project reopen.
- One retry was required for an editor page navigation timeout; a second complete run passed.

### Production preparation

Added:

- Docker backend packaging and multilingual/system dependencies
- `/ready` readiness endpoint
- comma-separated production CORS configuration
- in-process per-client minute limits and per-client/global daily limits
- Render and Railway configuration starts
- Vercel frontend configuration
- local evaluation report and reproducible saved-record evaluator
- deployment, architecture, demo and interview documents
- favicon and evaluation live-result card

Docker itself is not installed in this execution environment, so the container image could not be built locally. GitHub publishing and Vercel/Render/Railway deployment require account authentication and repository credentials unavailable in this session.

### Remaining work

- Build and run the Docker image on a machine with Docker.
- Create or link GitHub, Vercel and backend-platform accounts.
- Set the public frontend origin and HTTPS backend URL.
- Replace in-process limits with shared platform or Redis-backed limits for multiple workers.
- Add a held-out licensed dataset and bilingual review.
- Run more live reconstruction and translation calls within approved quota.

## 2026-12-31 · Final public-readiness verification

- Restarted a clean local backend and confirmed `GET /health` and `GET /ready`.
- Ran a real text-only Gemini translation from the saved sample scene: English source title translated to `Proceso de tratamiento de agua` in Spanish; provider source language returned `English`.
- Ran the local `/api/verify` endpoint against the saved scene and sample: HTTP 200 and classification `Flowchart or block diagram`.
- Backend suite: 39 tests passed.
- Frontend strict typecheck and production build passed.
- Firefox routes passed for all six routes.
- Firefox core editor/export suite passed for drag, resize, undo/redo, auto-layout, SVG/PNG/PDF/JSON/labels and project reopen.
- Firefox workspace suite passed for mobile navigation and layout controls.
- Expanded the reproducible evaluator to include OCR character error, layout overlap estimate and explicit unavailable baseline comparisons.
- Added GitHub Actions CI configuration for backend unittest and frontend typecheck/build.
- Docker, GitHub CLI and platform deployment CLIs were unavailable or unauthenticated in this environment. No repository or public URL is claimed.
