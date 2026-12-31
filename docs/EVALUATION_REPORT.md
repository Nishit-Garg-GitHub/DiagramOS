# Evaluation report

## Current evidence

One real Gemini reconstruction was run on the original synthetic water-treatment sample on 2026-12-31.

- Status: successful provider response
- Target language: Hindi
- Model: `gemini-3-flash-preview`
- Backend elapsed time: 25.876 seconds
- Provider total token count: 7,657
- Development ground truth: 7 labels, 3 shapes, 2 directed edges, 1 protected formula

Explicit current matches:

| Measure | Result |
|---|---:|
| Source labels | 7 / 7 |
| Closed shapes with IoU >= 0.5 | 3 / 3 |
| Directed edges | 2 / 2 |
| Protected formula exact match | 1 / 1 |
| OCR labels matched | 6 / 7 |
| OCR character error rate | 0.000 over 6 matched labels |
| Estimated layout overlap count | 0 |
| Baseline versus improved layout | Not available |
| Translation bilingual semantic review | Not run |
| Held-out accuracy | Not established |

The source label, shape and connector values were measured against one development sample. They are not a held-out accuracy benchmark and must not be presented as general precision or recall.

The live report is available at [frontend/public/evaluation-live-sample.json](../frontend/public/evaluation-live-sample.json). The evaluation page loads it when available.

## Reproducible runner

`backend/scripts/evaluate_record.py` evaluates a saved smoke record against a JSON ground-truth file:

```powershell
cd backend
.\.venv\Scripts\python.exe -m scripts.evaluate_record `
  ..\results\live-smoke-<timestamp>.json `
  ..\evaluation\ground-truth\synthetic-water.json `
  --output ..\frontend\public\evaluation-live-sample.json
```

The runner reports actual matching only. It does not infer accuracy, translation quality or provider cost.
