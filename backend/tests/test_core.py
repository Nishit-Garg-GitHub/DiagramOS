import io, os, json, unittest, importlib.util
from unittest.mock import patch
from pathlib import Path
from PIL import Image
from pydantic import ValidationError
from fastapi.testclient import TestClient
from app.schema import Scene, Element, is_formula, provider_schema
from app.verify import inspect
from app.imaging import prepare, MAX_BYTES
from app.main import app

def element(**kw):
    v=dict(id="label",kind="text",x=10,y=30,a=0,b=0,stroke="none",fill="#123456",
           stroke_width=0,font_size=20,source="Flow",text="प्रवाह",protected=False)
    v.update(kw);return v

class CoreTests(unittest.TestCase):
    def test_schema_fields_match(self):
        self.assertEqual(set(provider_schema()["properties"]["elements"]["items"]["required"]),set(Element.model_fields))
    def test_invalid_color(self):
        with self.assertRaises(ValidationError): Scene(elements=[element(fill="url(javascript:bad)")],notes=[])
    def test_duplicate_id(self):
        with self.assertRaises(ValidationError): Scene(elements=[element(),element()],notes=[])
    def test_invalid_geometry(self):
        with self.assertRaises(ValidationError): Scene(elements=[element(x=-1)],notes=[])
    def test_reject_invalid_provider_fields(self):
        for item in (element(x=True), element(text="bad\x00label"), element(protected="false")):
            with self.assertRaises(ValidationError):
                Scene(elements=[item], notes=[])
        with self.assertRaises(ValidationError):
            Scene(elements=[element()], notes=["x" * 1001])
    def test_extreme_aspect_ratio(self):
        buf = io.BytesIO()
        Image.new("L", (110000, 32)).save(buf, format="PNG")
        with self.assertRaisesRegex(ValueError, "aspect ratio"):
            prepare(buf.getvalue())
    def test_protected_notation(self):
        with self.assertRaises(ValidationError): Scene(elements=[element(protected=True,source="Q = A v")],notes=[])
        self.assertTrue(is_formula("Q = A v"))
        self.assertFalse(is_formula("Flow rate"))
    def test_overlap_and_clipping(self):
        scene=Scene(elements=[element(),element(id="second",x=12),element(id="outside",x=98)],notes=[])
        result=inspect(scene,100,100)
        self.assertEqual(result["label_count"],3)
        self.assertIn(["label","second"],result["estimated_overlaps"])
        self.assertIn("outside",result["estimated_outside_ids"])
    def test_unsafe_or_corrupt_image(self):
        with self.assertRaises(ValueError): prepare(b"<svg onload='alert(1)'/>")
        with self.assertRaises(ValueError): prepare(b"x"*(MAX_BYTES+1))
    @unittest.skipUnless(importlib.util.find_spec("cv2"),"OpenCV not installed")
    def test_real_preprocessing(self):
        sample=Path(__file__).resolve().parents[2]/"frontend/public/sample.png"
        data,w,h,sharpness=prepare(sample.read_bytes())
        self.assertEqual((w,h),(900,480))
        self.assertGreater(sharpness,0)
        self.assertTrue(data.startswith(b"\x89PNG"))
    def test_health_and_bad_language(self):
        client=TestClient(app)
        self.assertEqual(client.get("/health").status_code,200)
        self.assertIn(client.get("/ready").status_code,(200,503))
        r=client.post("/api/reconstruct",files={"file":("invalid.png",b"bad","image/png")},data={"language":"fake"})
        self.assertEqual(r.status_code,422)
    def test_missing_key_fails_closed(self):
        client=TestClient(app)
        with patch.dict(os.environ,{"GEMINI_API_KEY":""}),patch("app.main.prepare",return_value=(b"test",100,100,2.0)):
            r=client.post("/api/reconstruct",files={"file":("test.png",b"test","image/png")})
        self.assertEqual(r.status_code,502)
        self.assertNotIn("scene",r.json())
    def test_api_shape_with_test_double(self):
        # This validates wiring, not model quality. Never used by production.
        s=Scene(elements=[element()],notes=["test fixture"])
        with patch("app.main.prepare",return_value=(b"test",100,100,2.0)),patch("app.main.extract",return_value=(s,"test-model",{})):
            r=TestClient(app).post("/api/reconstruct",files={"file":("test.png",b"test","image/png")},data={"language":"Hindi"})
        self.assertEqual(r.status_code,200)
        self.assertEqual(r.json()["verification"]["label_count"],1)
        self.assertEqual(r.json()["scene"]["elements"][0]["text"],"प्रवाह")

if __name__=="__main__": unittest.main()
