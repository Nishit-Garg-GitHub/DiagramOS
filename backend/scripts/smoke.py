"""Explicit live API smoke test. Uses one Gemini request, saves raw evidence locally."""
import json, sys, time
from pathlib import Path
import httpx
root=Path(__file__).resolve().parents[2]
path=Path(sys.argv[1]) if len(sys.argv)>1 else root/"frontend/public/sample.png"
lang=sys.argv[2] if len(sys.argv)>2 else "Hindi"
if not path.is_file(): raise SystemExit("Image not found")
start=time.perf_counter()
with path.open("rb") as file:
    r=httpx.post("http://127.0.0.1:8000/api/reconstruct",files={"file":(path.name,file)},data={"language":lang},timeout=150)
if r.status_code!=200:
    raise SystemExit(f"FAIL {r.status_code}: {r.json().get('detail','Unknown error')}")
data=r.json()
data.pop("normalized_image",None)
target=root/"results"/f"live-smoke-{time.time_ns()}.json";target.parent.mkdir(exist_ok=True)
with target.open("x", encoding="utf-8") as record:
    json.dump(data, record, ensure_ascii=False, indent=2)
assert data["scene"]["elements"],"Empty scene"
print(f"PASS API contract: {len(data['scene']['elements'])} elements; model {data['model']}; {time.perf_counter()-start:.1f}s")
print(f"Saved results/{target.name}. Human review is still required.")
