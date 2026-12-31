# Deployment guide

## Architecture

- Vercel hosts `frontend/` as a Next.js application.
- Render or Railway hosts `backend/` from `backend/Dockerfile`.
- The browser sends multipart reconstruction requests directly to the public backend URL.
- `GEMINI_API_KEY` exists only in backend environment variables.

## Backend environment

Required:

- `GEMINI_API_KEY`
- `GEMINI_MODEL`
- `ALLOWED_ORIGINS`

Recommended quota limits:

- `DEMO_REQUESTS_PER_MINUTE=6`
- `DEMO_DAILY_LIMIT=100`
- `DEMO_GLOBAL_DAILY_LIMIT=500`

`ALLOWED_ORIGINS` accepts comma-separated exact HTTPS origins. Do not include a path or trailing slash.

Health endpoints:

- `/health`: process and local configuration status
- `/ready`: 200 only when key and model are configured

## Render

1. Create a Docker Web Service.
2. Choose `backend/Dockerfile` as the Dockerfile path.
3. Use repository root as the Docker build context.
4. Set the environment variables above.
5. Set `ALLOWED_ORIGINS=https://<vercel-project>.vercel.app`.
6. Verify `/health` and `/ready` over HTTPS.

The image uses the Python 3.12 Debian Bookworm slim variant so the Tesseract and Leptonica runtime package names stay consistent. The build stage installs compiler headers needed if `tesserocr` must compile from source. The runtime stage retains OpenCV's headless shared libraries, Tesseract/Leptonica, bundled English OCR data from `tessdata.fast-eng`, and Noto fonts.

The container listens on `0.0.0.0` and uses `${PORT}` when supplied by the platform (falling back to 10000). Render's health check is `/health`; provider configuration can additionally be checked at `/ready`.

The repository includes `render.yaml` as a starting service configuration. The backend reads the frontend allowlist from `ALLOWED_ORIGINS` (comma-separated); it also supports the older `ALLOWED_ORIGIN` single-origin variable.

## Railway

1. Create a service from this GitHub repository.
2. Set `RAILWAY_DOCKERFILE_PATH=backend/Dockerfile`.
3. Set the backend environment variables.
4. Verify the generated public URL.

The repository includes `railway.json`. Railway Dockerfile configuration follows the Dockerfile path setting described in its official documentation.

## Vercel

1. Import the repository.
2. Set the project root to `frontend`.
3. Set `NEXT_PUBLIC_API_URL=https://<backend-host>`.
4. Deploy.
5. Confirm the final frontend origin, then update `ALLOWED_ORIGINS` on the backend.

The repository includes `frontend/vercel.json`.

## Final verification

- Upload the sample through the public studio.
- Use an explicit real Gemini call only with approved quota.
- Inspect `/ready`.
- Verify CORS from the public frontend.
- Test an invalid image and provider-error recovery.
- Test SVG/JSON/PNG/PDF export.
- Review browser network traffic: no Gemini key or provider body should appear in the frontend.
- Confirm the deployment disables unintended local fallback URLs.
