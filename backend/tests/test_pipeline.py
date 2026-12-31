"""Exercise the actual ASGI routes without making external provider calls."""
import asyncio
import base64
import io
import json
import os
import unittest
from pathlib import Path
from unittest.mock import patch

import httpx
from PIL import Image, ImageChops

from app import main, translation
from app.schema import Scene


ROOT = Path(__file__).resolve().parents[2]
SAMPLE = (ROOT / "frontend/public/sample.png").read_bytes()
SCENE = json.loads((ROOT / "frontend/app/data/water.json").read_text(encoding="utf-8"))["scene"]
FILES = {"file": ("sample.png", SAMPLE, "image/png")}


class PipelineTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.client = httpx.AsyncClient(
            transport=httpx.ASGITransport(app=main.app), base_url="http://localhost"
        )
        self.addAsyncCleanup(self.client.aclose)
        env = patch.dict(os.environ, {
            "GEMINI_API_KEY": "test-only-api-credential", "GEMINI_MODEL": "test-model"
        })
        env.start()
        self.addCleanup(env.stop)
        translation._cache.clear()
        self.addCleanup(translation._cache.clear)

    async def test_verify_real_multipart_saved_scene(self):
        with patch.object(main, "extract") as extract:
            r = await self.client.post("/api/verify", files=FILES, data={
                "scene": json.dumps(SCENE), "mask": "false",
            })
            extract.assert_not_called()
        self.assertEqual(r.status_code, 200)
        payload = r.json()
        self.assertNotIn("background", payload)
        self.assertIsInstance(payload["evidence"]["issues"], list)
        self.assertIsInstance(payload["evidence"]["edges"], list)
        self.assertIn("classification", payload["evidence"])
        self.assertEqual(len(payload["evidence"]["edges"]), 2)

    async def test_hybrid_result_contains_changed_pixels_and_matching_ids(self):
        with patch.object(main, "extract") as extract:
            r = await self.client.post("/api/verify", files=FILES, data={
                "scene": json.dumps(SCENE), "mask": "true",
            })
            extract.assert_not_called()
        if r.status_code == 422:
            self.assertIn("safely masked", r.json()["detail"])
            self.skipTest("No independently confirmed labels for hybrid masking.")
        self.assertEqual(r.status_code, 200)
        payload = r.json()
        ids = {e["id"] for e in SCENE["elements"] if e["kind"] == "text"}
        self.assertTrue(payload["editable_ids"])
        self.assertTrue(set(payload["editable_ids"]) <= ids)
        prefix, encoded = payload["background"].split(",", 1)
        self.assertEqual(prefix, "data:image/png;base64")
        original = Image.open(io.BytesIO(SAMPLE)).convert("RGB")
        masked = Image.open(io.BytesIO(base64.b64decode(encoded, validate=True))).convert("RGB")
        self.assertEqual(masked.size, original.size)
        self.assertIsNotNone(ImageChops.difference(original, masked).getbbox())

    async def test_verify_rejects_invalid_scene_image_and_unsafe_mask(self):
        r = await self.client.post("/api/verify", files=FILES, data={"scene": "invalid"})
        self.assertEqual(r.status_code, 422)
        r = await self.client.post("/api/verify", files={"file": ("bad.png", b"bad")},
                                   data={"scene": json.dumps(SCENE)})
        self.assertEqual(r.status_code, 400)
        with (
            patch.object(main, "analyze", return_value={}),
            patch.object(main, "hybrid", return_value=(SAMPLE, [])),
        ):
            r = await self.client.post("/api/verify", files=FILES, data={
                "scene": json.dumps(SCENE), "mask": "true",
            })
            self.assertEqual(r.status_code, 422)
            self.assertNotIn("background", r.json())

    async def test_duplicate_upload_does_not_generate_twice(self):
        started, release = asyncio.Event(), asyncio.Event()

        async def delayed(*args):
            started.set()
            await asyncio.wait_for(release.wait(), 10)
            return Scene.model_validate(SCENE), "test-model", {}

        with (
            patch.object(main, "extract", side_effect=delayed) as extract,
            patch.object(main, "analyze", return_value={"issues": []}),
        ):
            active = asyncio.create_task(self.client.post("/api/reconstruct", files=FILES))
            try:
                await asyncio.wait_for(started.wait(), 10)
                duplicate = await self.client.post("/api/reconstruct", files=FILES)
                self.assertEqual(duplicate.status_code, 409)
                extract.assert_awaited_once()
            finally:
                release.set()
                first = await active
            self.assertEqual(first.status_code, 200)
            self.assertEqual(first.json()["evidence"], {"issues": []})
            self.assertFalse(main.pending)

    async def test_timeout_releases_inflight_slot(self):
        with patch.object(main, "extract", side_effect=asyncio.TimeoutError):
            r = await self.client.post("/api/reconstruct", files=FILES)
        self.assertEqual(r.status_code, 504)
        self.assertNotIn("scene", r.json())
        self.assertFalse(main.pending)

    async def test_request_limit_precedes_multipart_work(self):
        with patch.object(main, "read_image") as read_image:
            r = await self.client.post("/api/reconstruct", files=FILES, headers={
                "Content-Length": str(main.MAX_BYTES + 512 * 1024 + 1),
            })
            self.assertEqual(r.status_code, 413)
            read_image.assert_not_called()

    async def test_invalid_translation_and_credential_hygiene(self):
        health = await self.client.get("/health")
        self.assertTrue(health.json()["key_configured"])
        self.assertNotIn("test-only-api-credential", health.text)
        invalid = {"language": "invalid", "elements": SCENE["elements"]}
        with patch.object(translation, "_generate") as generate:
            r = await self.client.post("/api/translate", json=invalid)
            self.assertEqual(r.status_code, 422)
            self.assertNotIn("Water treatment process", r.text)
            self.assertNotIn("test-only-api-credential", r.text)
            generate.assert_not_called()

    async def test_mixed_scientific_spans_and_tampering(self):
        label = next(e for e in SCENE["elements"] if e["kind"] == "text")
        text = "NaCl at 37 °C"
        payload = {"language": "French", "elements": [dict(label, source=text, text=text)]}
        with patch.object(translation, "_generate") as generate:
            def output(value):
                return json.dumps({"source_language": "English", "labels": [
                    {"id": label["id"], "text": value},
                ]})

            generate.return_value = output("__KEEP_0__ à 38 °C")
            r = await self.client.post("/api/translate", json=payload)
            self.assertEqual(r.status_code, 502)
            self.assertNotIn("translations", r.json())
            generate.return_value = output("__KEEP_0__ à __KEEP_1__")
            r = await self.client.post("/api/translate", json=payload)
            self.assertEqual(r.status_code, 200)
            self.assertEqual(r.json()["translations"], {label["id"]: "NaCl à 37 °C"})
            self.assertEqual(generate.await_count, 2)
