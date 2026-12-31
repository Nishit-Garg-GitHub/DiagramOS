# DiagramOS

DiagramOS is a local-first, multilingual educational diagram reconstruction studio. It converts authorized PNG, JPEG or WebP diagrams into an editable scene of native SVG primitives, preserves scientific notation, translates labels and exports reviewable files.

The provider path is real: Gemini responses are validated and provider failures are returned as explicit errors. Test doubles are used only in contract tests.

## Features

- Real Gemini multimodal reconstruction and text translation
- Pillow and OpenCV normalization
- Independent English OCR and contour/line/arrow evidence
- Pydantic scene validation
- Native SVG text, rectangle, ellipse, line and arrow primitives
- Stable element IDs and inferred label anchors/connectors
- Formula, unit and chemical-symbol protection
- 26 target language names
- Selection, drag, resize, style editing, grouping, undo and redo
- Browser-measured collision and clipping checks
- Bounded automatic layout correction
- Verification findings and optional AI repair
- Hybrid masking when safe local OCR evidence corroborates a label
- SVG, PNG, PDF, JSON and label exports
- Genuine saved development example

## Local setup

### Backend

Requires Python 3.12.

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Set `GEMINI_API_KEY` and `GEMINI_MODEL` only in `backend/.env`, then start:

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Use `python -m scripts.list_models` to inspect models exposed to the configured key. Listing alone does not prove an image request will succeed.

### Frontend

Requires Node.js 22 or newer.

```powershell
cd frontend
npm ci
npm run dev
```

Open `http://localhost:3000/studio`.

`NEXT_PUBLIC_API_URL` is local by default. Set it to the public HTTPS backend for deployment.

## Quality checks

```powershell
cd backend
.\.venv\Scripts\python.exe -m unittest discover -s tests -v

cd ..\frontend
npm run typecheck
npm run build
```

Existing browser tests are in `tests/` and use Playwright-compatible browsers. Run with the local Playwright browser setup documented in `DEVELOPMENT_LOG.md`.

Live smoke:

```powershell
cd backend
.\.venv\Scripts\python.exe -m scripts.smoke
```

This is a real Gemini call and uses quota. It writes an ignored record under `results/`.

## API

- `GET /health` - process and local configuration status
- `GET /ready` - provider configuration readiness
- `POST /api/reconstruct` - image reconstruction and translation
- `POST /api/verify` - OCR and CV evidence
- `POST /api/translate` - text-only language switching
- `POST /api/repair` - bounded label repair
- `POST /api/explain` - explicit accessible explanation

FastAPI also exposes interactive documentation at `http://127.0.0.1:8000/docs` locally.

## Deployment

- Vercel: deploy `frontend/`
- Render or Railway: use `backend/Dockerfile`
- Set `GEMINI_API_KEY` only in backend environment variables
- Set `ALLOWED_ORIGINS` or `ALLOWED_ORIGIN` to the exact frontend origin
- Set `DEMO_REQUESTS_PER_MINUTE`, `DEMO_DAILY_LIMIT`, and `DEMO_GLOBAL_DAILY_LIMIT`

Detailed instructions are in [DEPLOYMENT.md](DEPLOYMENT.md).

## Limits

DiagramOS is a research and hiring-demo prototype. It is not a scientific authority or a pixel-perfect vectorization engine. Translation, OCR, arrows, mathematical content and complex illustrations require human review. A collision count is a layout heuristic, not a diagram-accuracy score.

No public deployment URL or repository URL is claimed until the credentials and platform access are verified.
