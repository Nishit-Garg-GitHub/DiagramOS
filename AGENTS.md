# DiagramOS — repository instructions for Codex

## Mission
Build a credible, reproducible internship prototype for scalable translatable textbook diagrams. Make actual progress in fidelity, editability and internationalization, not a flashy fake demo. Validate the original hiring brief once Nishit supplies it. Preserve visible diagram semantics; never invent data, claims, or benchmark results.

## Read first
PRD.md, ARCHITECTURE.md, IMPLEMENTATION_PLAN.md, EVALUATION.md, docs/DEMO.md, prompts/PHASES.md. They distinguish starter from roadmap. If code disagrees with a planned interface, code is current; update contracts and docs together.

## Workflow
- Work on one phase at a time; identify touched files, acceptance checks and risks.
- Preserve existing user changes. Do not overwrite .env, user images, ground truth or benchmark run files.
- Use small reviewed diffs; no unrelated refactor. Update dependency manifests and commit generated lock files after successful installation. Never silently add a paid service.
- Execute backend tests, frontend typecheck/build, and relevant manual smoke. Record exact commands, exit codes, failures, skips. If an environment prevents testing say so. Never report mocked runs as live AI.
- Never make arbitrary provider responses look successful; return errors clearly. No canned runtime scenes, fabricated confidence, hidden hardcoded sample reconstruction, fake latency, OCR claims without actual OCR, or hidden raster under vector output.
- Use test doubles only in tests. A sample input/ground truth is okay, clearly identified.
- Do not log key, base64 images, raw headers, user uploads, full provider bodies. Credentials only in backend/.env. Never add Gemini key to NEXT_PUBLIC variables or client code. Check gitignore before commits. Respect model quota; ask before extensive paid or batch calls.
- Model output is untrusted data. Validate schema, constrain lengths/coordinates/colors, no SVG markup from LLM, no arbitrary external links, scripts, HTML injection or eval. Use React SVG or safe serialization. Keep image size/type limits, timeouts, CORS restrictions. Localhost until public deployment is hardened.
- Report approximations and uncertainty; don't replace scientific content on guesses. Protected notation must stay exact. Source transcription is distinct from translation. Keep original immutable.
- Prefer deterministic geometry and measurable improvements over agent chains. Avoid needless infrastructure. First support flat scientific schematics, block diagrams, simple graphs and labelled line art.
- Evaluate across held-out images, include the bad results. Document human review, cost and run configuration. Never misrepresent AI-assisted development or contributions to hiring evaluators.

## Commands
Backend from backend: python -m unittest discover -s tests -v; python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload.
Frontend from frontend: npm run typecheck; npm run build; npm run dev.
Use appropriate venv Python. Live test explicitly: python -m scripts.smoke (one provider call). Read key presence via health without printing key.
At phase end, summarize what changed, what tests actually ran, outstanding issues and next prompt.
