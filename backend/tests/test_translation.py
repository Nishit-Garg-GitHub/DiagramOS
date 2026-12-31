"""Gemini test doubles are confined to these local contract tests."""
import asyncio
import json
import os
import unittest
from unittest.mock import patch

import httpx
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app import translation as service
from app.schema import LANGUAGES, is_formula, notation_preserved


def element(source="Flow rate", identity="label"):
    return dict(id=identity, kind="text", x=10, y=30, a=0, b=0, stroke="none",
                fill="#123456", stroke_width=0, font_size=20, source=source,
                text=source, protected=False)


def response(rows):
    return json.dumps({"source_language": "English", "labels": [
        {"id": key, "text": text} for key, text in rows
    ]})


class NotationTests(unittest.TestCase):
    def test_examples_and_mixed_prose(self):
        for label in ("Q = Av", "H₂SO₄", "NaCl", "F = ma", "ΔH", "CO₂", "m/s²",
                      "37 °C", "Q = A v", "N₂ + 3H₂ → 2NH₃", "0.25 mg/mL"):
            self.assertTrue(is_formula(label), label)
            source = "Measure " + label
            self.assertFalse(is_formula(source), label)
            masked, spans = service._mask(source)
            output = service._restore(masked.replace("Measure", "Mesurer"), source, spans)
            self.assertEqual(output, "Mesurer " + label)
        self.assertFalse(notation_preserved("Salt NaCl", "Sel NaCI"))
        self.assertFalse(notation_preserved("Gas CO₂, CO₂", "Gas CO₂"))
        self.assertGreaterEqual(len(set(LANGUAGES)), 20)


class RouteTests(unittest.TestCase):
    def setUp(self):
        service._cache.clear()
        app = FastAPI()
        app.include_router(service.router)
        self.client = TestClient(app)
        self.env = patch.dict(os.environ, {"GEMINI_API_KEY": "test-only", "GEMINI_MODEL": "test-model"})
        self.env.start()
        self.addCleanup(self.env.stop)
        self.addCleanup(service._cache.clear)

    def request(self, elements, path="translate", **kwargs):
        return self.client.post("/api/" + path, json={
            "language": "French", "elements": elements, **kwargs,
        })

    def test_protected_only_no_call(self):
        with patch.object(service, "_generate") as generate:
            r = self.request([element("CO₂")])
            self.assertEqual(r.json()["translations"], {"label": "CO₂"})
            self.assertEqual(r.json()["source_language"], "Unknown")
            generate.assert_not_called()

    def test_cache_dedup_and_selection(self):
        rows = [element("At 37 °C"), element("At 37 °C", "again"), element("NaCl", "salt")]
        with patch.object(service, "_generate", return_value=response([("label", "À __KEEP_0__")])) as generate:
            result = self.request(rows).json()
            self.assertEqual(result["translations"], {"label": "À 37 °C", "again": "À 37 °C", "salt": "NaCl"})
            self.assertEqual(result["source_language"], "English")
            rows[0].update(x=90, text="User edit")
            self.assertEqual(self.request(rows).json(), result)
            self.assertEqual(generate.await_count, 1)
            subset = self.request(rows, selected_id="label").json()
            self.assertEqual(subset["translations"], {"label": "À 37 °C"})
            self.assertEqual(generate.await_count, 2)
            self.assertEqual(self.request(rows, selected_id="unknown").status_code, 422)

    def test_reject_missing_extra_or_changed_data(self):
        with patch.object(service, "_generate") as generate:
            for rows in ([], [("missing", "test")], [("label", "x"), ("label", "y")],
                         [("label", "Temperature")], [("label", "a __KEEP_0__ __KEEP_0__")],
                         [("label", "a __KEEP_0__"), ("extra", "x")]):
                generate.return_value = response(rows)
                self.assertEqual(self.request([element("At 37 °C")]).status_code, 502)
            self.assertFalse(service._cache)
            self.assertEqual(self.request([element(), element()]).status_code, 422)

    def test_repair_and_explanation(self):
        with patch.object(service, "_generate", return_value=response([("label", "Débit")])) as generate:
            r = self.request([element()], "repair", issues=["Label overflow"])
            self.assertEqual(r.json()["translations"], {"label": "Débit"})
            generate.assert_awaited_once()
            self.assertFalse(service._cache)
            self.assertEqual(self.request([element()], "repair", issues=[]).status_code, 422)
            generate.return_value = '{"explanation":"Débit du liquide."}'
            self.assertEqual(self.request([element()], "explain").json(), {"explanation": "Débit du liquide."})
            generate.return_value = '{"explanation":" "}'
            self.assertEqual(self.request([element()], "explain").status_code, 502)

    def test_real_request_shape_and_quota_handling(self):
        attempts = []
        def handler(request):
            attempts.append(request)
            self.assertEqual(request.headers["x-goog-api-key"], "test-only")
            self.assertNotIn("test-only", str(request.url))
            self.assertNotIn("inlineData", json.loads(request.content)["contents"][0]["parts"][0])
            if len(attempts) == 1:
                return httpx.Response(429, text="private provider body")
            return httpx.Response(200, json={"candidates": [{"finishReason": "STOP", "content": {
                "parts": [{"text": response([("label", "Débit")])}]}}]})
        real_client = httpx.AsyncClient
        def make_client(**kwargs):
            return real_client(transport=httpx.MockTransport(handler), **kwargs)
        with patch.object(service.httpx, "AsyncClient", side_effect=make_client):
            r = self.request([element()])
            self.assertEqual(r.status_code, 429)
            self.assertNotIn("private", r.text)
            self.assertEqual(len(attempts), 1)
            self.assertEqual(self.request([element()]).json()["translations"]["label"], "Débit")


class ConcurrentTests(unittest.IsolatedAsyncioTestCase):
    async def test_one_inflight_call(self):
        service._cache.clear()
        self.addCleanup(service._cache.clear)
        request = service.TranslateRequest(elements=[element()], language="French")
        with patch.object(service, "_config", return_value=("test-only", "test-model")), \
             patch.object(service, "_generate", return_value=response([("label", "Débit")])) as generate:
            a, b = await asyncio.gather(service.translate(request), service.translate(request))
            self.assertEqual(a, b)
            generate.assert_awaited_once()
            self.assertFalse(service._pending)
