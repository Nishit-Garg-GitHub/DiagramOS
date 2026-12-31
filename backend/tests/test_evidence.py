"""Exercise independent OCR, pixel geometry and masking without a provider call."""
import json
import unittest
from pathlib import Path

import cv2
import numpy as np

from app.evidence import analyze, hybrid, _arrows, _shapes, _normal
from app.schema import Scene


class EvidenceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        frontend = Path(__file__).resolve().parents[2] / "frontend"
        cls.image = (frontend / "public/sample.png").read_bytes()
        sample = json.loads((frontend / "app/data/water.json").read_text(encoding="utf-8"))
        cls.scene = Scene.model_validate(sample["scene"])
        cls.evidence = analyze(cls.image, 900, 480, cls.scene)

    def test_real_ocr_and_directed_graph(self):
        evidence = self.evidence
        json.dumps(evidence, allow_nan=False)
        self.assertEqual(evidence["ocr"]["status"], "ok")
        matched = {r["text"] for r in evidence["ocr"]["labels"] if r.get("agrees")}
        self.assertTrue({"Water treatment process", "Filtration", "Clean water"} <= matched)
        self.assertEqual(evidence["anchors"]["txt2"], "box2")
        self.assertEqual([(e["from"], e["to"]) for e in evidence["edges"]],
                         [("box1", "box2"), ("box2", "box3")])
        self.assertEqual(len(evidence["shapes"]), 3)
        self.assertTrue(evidence["lines"])
        self.assertEqual(len(evidence["arrows"]), 2)
        self.assertTrue(all(a[0] < a[2] for a in evidence["arrows"]))
        self.assertEqual(evidence["classification"], "Flowchart or block diagram")

    def test_reversed_arrow_and_missing_labels(self):
        scene = self.scene.model_copy(deep=True)
        arrow = next(e for e in scene.elements if e.id == "arr1")
        arrow.x, arrow.a = arrow.a, arrow.x
        scene.elements = [e for e in scene.elements if e.id not in ("box3", "txt2")]
        checks = analyze(self.image, 900, 480, scene)
        self.assertTrue(any("conflicts" in i["message"] and i["element_id"] == "arr1"
                            for i in checks["issues"]))
        self.assertTrue(any("missing OCR" in i["message"] for i in checks["issues"]))
        self.assertTrue(any("Unmatched rect" in i["message"] for i in checks["issues"]))

    def test_hybrid_preserves_connectors_and_unconfirmed_labels(self):
        evidence = {**self.evidence, "ocr": {**self.evidence["ocr"],
                    "labels": [r for r in self.evidence["ocr"]["labels"] if r.get("element_id") != "txt1"]}}
        masked, ids = hybrid(self.image, 900, 480, self.scene, evidence)
        self.assertNotIn("txt1", ids)
        self.assertIn("txt2", ids)
        original, output = [cv2.imdecode(np.frombuffer(raw, np.uint8), cv2.IMREAD_COLOR)
                            for raw in (self.image, masked)]
        np.testing.assert_array_equal(original[175:270, 50:335], output[175:270, 50:335])
        self.assertFalse(np.array_equal(original[205:230, 395:505], output[205:230, 395:505]))

    def test_unreliable_ocr_cannot_erase_content(self):
        evidence = {"ocr": {"labels": [{**r, "confidence": 3} for r in self.evidence["ocr"]["labels"]]}}
        self.assertEqual(hybrid(self.image, 900, 480, self.scene, evidence), (self.image, []))
        self.assertNotEqual(_normal("CO"), _normal("Co"))
        self.assertNotEqual(_normal("CO₂"), _normal("CO2"))

    def test_unseen_geometry(self):
        mono = np.zeros((180, 180), np.uint8)
        cv2.ellipse(mono, (90,90), (50,30), 0, 0, 360, 255, 2)
        self.assertEqual(_shapes(255-mono)[0]["kind"], "ellipse")
        for start, end in (((110,40), (20,40)), ((40,110), (40,20)), ((120,120), (30,30))):
            mono.fill(0)
            cv2.arrowedLine(mono, start, end, 255, 3, tipLength=.16)
            arrow = _arrows(mono, [])[0]
            np.testing.assert_allclose(arrow, [*start, *end], atol=3)
