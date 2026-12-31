"""Contract tests with a mocked HTTP transport; no real provider or quota use."""
import json, os, unittest
from unittest.mock import patch
import httpx
from app.gemini import extract, GeminiError

def label():
    return dict(id="formula",kind="text",x=10,y=30,a=0,b=0,stroke="none",fill="#123456",
                stroke_width=0,font_size=20,source="Q = A v",text="changed",protected=False)

class ProviderTests(unittest.IsolatedAsyncioTestCase):
    async def call(self, handler):
        real_client=httpx.AsyncClient
        def factory(*args,**kwargs):
            return real_client(transport=httpx.MockTransport(handler),*args,**kwargs)
        with patch.dict(os.environ,{"GEMINI_API_KEY":"test-only","GEMINI_MODEL":"test-model"}),patch("app.gemini.httpx.AsyncClient",side_effect=factory):
            return await extract(b"test-image",100,100,"Hindi")
    async def test_rest_contract_and_formula_guard(self):
        def handler(req):
            self.assertEqual(req.headers["x-goog-api-key"],"test-only")
            self.assertNotIn("test-only",str(req.url))
            p=json.loads(req.content)
            self.assertEqual(p["generationConfig"]["responseMimeType"],"application/json")
            self.assertEqual(p["contents"][0]["parts"][1]["inlineData"]["mimeType"],"image/png")
            return httpx.Response(200,json={"candidates":[{"finishReason":"STOP","content":{"parts":[{"text":json.dumps({"elements":[label()],"notes":[]})}]}}]})
        scene,model,usage=await self.call(handler)
        self.assertEqual(model,"test-model")
        self.assertEqual(scene.elements[0].text,"Q = A v")
        self.assertTrue(scene.elements[0].protected)
    async def test_invalid_provider_response(self):
        with self.assertRaises(GeminiError):
            await self.call(lambda req:httpx.Response(200,json={"candidates":[{"finishReason":"STOP","content":{"parts":[{"text":"invalid JSON"}]}}]}))
    async def test_malformed_candidate_or_part(self):
        for candidate in (None, {"finishReason":"STOP","content":{"parts":[None]}}):
            with self.assertRaisesRegex(GeminiError, "invalid or incomplete"):
                await self.call(lambda req: httpx.Response(200, json={"candidates":[candidate]}))
    async def test_invalid_font_size_reports_field_only(self):
        def handler(req):
            schema = json.loads(req.content)["generationConfig"]["responseJsonSchema"]
            font = schema["properties"]["elements"]["items"]["properties"]["font_size"]
            self.assertEqual((font["minimum"], font["maximum"]), (8, 100))
            item = dict(label(), font_size=0, source="private transcription")
            body = json.dumps({"elements": [item], "notes": []})
            return httpx.Response(200, json={"candidates": [
                {"finishReason":"STOP", "content":{"parts":[{"text":body}]}}]})
        with self.assertRaisesRegex(GeminiError, "font_size") as error:
            await self.call(handler)
        self.assertNotIn("private transcription", str(error.exception))
    async def test_status_no_secret_or_raw_body(self):
        with self.assertRaises(GeminiError) as err:
            await self.call(lambda req:httpx.Response(429,text="test-only private provider details"))
        self.assertIn("429",str(err.exception))
        self.assertNotIn("test-only",str(err.exception))
