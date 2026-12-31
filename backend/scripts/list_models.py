from pathlib import Path
import os, httpx
from dotenv import load_dotenv
load_dotenv(Path(__file__).resolve().parents[1]/".env")
key=os.getenv("GEMINI_API_KEY","").strip()
if not key:
    raise SystemExit("Set GEMINI_API_KEY first.")
url="https://generativelanguage.googleapis.com/v1beta/models"
params={"pageSize":100}
try:
    while True:
        r=httpx.get(url, headers={"x-goog-api-key":key},params=params,timeout=20)
        if r.status_code != 200:
            raise SystemExit(f"Model listing failed: HTTP {r.status_code}")
        d=r.json()
        for m in d.get("models",[]):
            if "generateContent" in m.get("supportedGenerationMethods",[]):
                print(m["name"].removeprefix("models/"))
        if not d.get("nextPageToken"): break
        params["pageToken"]=d["nextPageToken"]
except httpx.RequestError:
    raise SystemExit("Model listing network failure.")
