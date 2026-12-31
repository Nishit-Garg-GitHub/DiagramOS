import os, time, base64, hashlib, asyncio
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Request
from fastapi.responses import JSONResponse
from fastapi.concurrency import run_in_threadpool
from fastapi.exceptions import RequestValidationError
from pydantic import ValidationError
from fastapi.middleware.cors import CORSMiddleware
from .schema import LANGUAGES, Scene
from .imaging import prepare, MAX_BYTES
from .gemini import extract, GeminiError
from .verify import inspect

load_dotenv(Path(__file__).resolve().parents[1]/".env")
from .translation import router
from .evidence import analyze, hybrid
from .limits import limits

app = FastAPI(title="DiagramOS API", version="0.1.0")
app.include_router(router)
pending = set()

PROVIDER_POST_PATHS = {
    "/api/reconstruct",
    "/api/translate",
    "/api/repair",
    "/api/explain",
}

@app.exception_handler(RequestValidationError)
async def invalid_request(request: Request, exc: RequestValidationError):
    return JSONResponse({"detail":"Check the required fields, language and scene format."}, 422)

@app.middleware("http")
async def limit_request(request: Request, call_next):
    if request.method == "POST":
        size = request.headers.get("content-length", "")
        if not size.isdigit() or len(size)>10:
            return JSONResponse({"detail":"Content-Length required."}, 411)
        if int(size) > MAX_BYTES + 512 * 1024:
            return JSONResponse({"detail":"Request too large."}, 413)
    if request.method == "POST" and request.url.path in PROVIDER_POST_PATHS:
        forwarded = request.headers.get("x-forwarded-for", "")
        client = forwarded.split(",", 1)[0].strip()
        if not client:
            client = request.client.host if request.client else "unknown"
        error = limits.check(client)
        if error:
            return JSONResponse({"detail": error}, 429)
    return await call_next(request)
app.add_middleware(CORSMiddleware,
    allow_origins=[
        origin.strip().rstrip("/")
        for origin in os.getenv("ALLOWED_ORIGINS",
                                os.getenv("ALLOWED_ORIGIN",
                                          "http://localhost:3000")).split(",")
        if origin.strip()
    ],
    allow_credentials=False, allow_methods=["GET","POST"],allow_headers=["Content-Type"])

@app.get("/health")
def health():
    return {"status":"ok","key_configured":bool(os.getenv("GEMINI_API_KEY","").strip()),
            "model":os.getenv("GEMINI_MODEL","")}

@app.get("/ready")
def readiness():
    key = os.getenv("GEMINI_API_KEY", "").strip()
    model = os.getenv("GEMINI_MODEL", "").strip().removeprefix("models/")
    configured = bool(key and model)
    return JSONResponse(
        status_code=200 if configured else 503,
        content={
            "status": "ready" if configured else "not_ready",
            "provider_configured": configured,
        },
    )

async def read_image(file: UploadFile):
    try:
        raw = await file.read(MAX_BYTES+1)
        return await run_in_threadpool(prepare, raw)
    except ValueError as exc:
        raise HTTPException(400,str(exc)) from exc
    finally:
        await file.close()

def png_url(data: bytes):
    return "data:image/png;base64," + base64.b64encode(data).decode("ascii")

@app.post("/api/verify")
async def verify_image(file: UploadFile = File(...), scene: str = Form(...), mask: bool = Form(False)):
    try:
        parsed = Scene.model_validate_json(scene)
    except ValidationError as exc:
        raise HTTPException(422, "Invalid scene.") from exc
    image, width, height, _ = await read_image(file)
    evidence = await run_in_threadpool(analyze, image, width, height, parsed)
    response = {"evidence": evidence}
    if mask:
        background, ids = await run_in_threadpool(hybrid, image, width, height, parsed, evidence)
        if not ids:
            raise HTTPException(422, "No labels could be safely masked. Keep the vector version.")
        response.update(background=png_url(background), editable_ids=ids)
    return response

@app.post("/api/reconstruct")
async def reconstruct(file: UploadFile = File(...), language: str = Form("Hindi")):
    if language not in LANGUAGES:
        raise HTTPException(422,"Unsupported target language.")
    started = time.perf_counter()
    image, width, height, sharpness = await read_image(file)
    key = (hashlib.sha256(image).digest(), language)
    if key in pending:
        raise HTTPException(409, "This image is already being processed.")
    if len(pending) >= 4:
        raise HTTPException(429, "Reconstruction is busy. Try later.")
    pending.add(key)
    try:
        scene, model, usage = await asyncio.wait_for(extract(image,width,height,language), 125)
        evidence = await run_in_threadpool(analyze, image, width, height, scene)
    except asyncio.TimeoutError as exc:
        raise HTTPException(504, "Gemini timed out. Try a smaller diagram.") from exc
    except GeminiError as exc:
        raise HTTPException(502,str(exc)) from exc
    finally:
        pending.discard(key)
    return {"width":width,"height":height,"language":language,"scene":scene,
            "model":model,"elapsed_ms":round((time.perf_counter()-started)*1000),
            "sharpness":sharpness,"usage":usage,"verification":inspect(scene,width,height),
            "normalized_image":png_url(image),"evidence":evidence}
