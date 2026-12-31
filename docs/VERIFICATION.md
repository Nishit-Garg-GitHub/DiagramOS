# Verification record — starter delivery (2026-12-31)

This is a local code verification record, not an AI output benchmark.

Environment: Linux, Python 3.12.16, Node.js 24.24.0, npm 11.21.3. Fresh temporary Python venv installed backend requirements; observed OpenCV 4.14.0, FastAPI 0.170.8, Pydantic 2.14.4, httpx 0.29.0, NumPy 2.6.0, Pillow 12.3.0, uvicorn 0.58.0. Next.js 16.5.3 resolved in package-lock.json.

| Check | Actual result |
|---|---|
| Install Python requirements in fresh venv | PASS |
| npm install (created package-lock.json) | PASS |
| python -m unittest discover -s tests -v | PASS, 14/14, no skipped tests in venv |
| npm run typecheck | PASS, including next type generation |
| npm run build | PASS, production build generated / and /_not-found |
| Boot actual uvicorn and production Next server | PASS |
| GET /health | PASS, configured=false (no real key) |
| GET / on frontend | PASS, HTML contains studio heading |
| GET /sample.png | PASS, bytes match generated sample |
| Actual multipart upload of sample without key | PASS: HTTP 502 explicit missing configuration, no scene |
| Real Gemini API call | NOT RUN: user key deliberately not provided |
| Model translation/source fidelity | NOT EVALUATED |
| Browser interactive edits/export visual verification | NOT RUN: manual acceptance tests in EVALUATION.md |
| Windows-specific execution | NOT RUN: Windows setup commands supplied |

Provider HTTP responses were test doubles only in unit/contract tests; the application itself has no simulated result or fallback. The OpenCV image test used the actual sample PNG. Passing contract tests does not imply model compatibility or visual accuracy. The model is configured as a preview example and may differ depending on your account; select an enabled image-input model supporting structured output. The HTTP test client emitted a non-blocking Starlette deprecation warning; npm emitted a proxy configuration warning. No credentials included.

Next: follow Phase 0 to run real smoke and validate a downloaded SVG and edited JSON manually. Record scores only from actual measured benchmark runs. Do not submit this starter as a completed product.
