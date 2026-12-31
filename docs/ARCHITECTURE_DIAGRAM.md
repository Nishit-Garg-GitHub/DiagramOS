# DiagramOS architecture

```text
Browser / Next.js
  |  multipart image or JSON text scene
  v
FastAPI backend
  |-- image normalization: Pillow + OpenCV
  |-- independent evidence: Tesseract OCR + CV
  |-- Gemini REST: reconstruction or text-only translation
  |-- Pydantic: strict scene validation
  |-- verification: geometry, formula and evidence checks
  v
React SVG editor
  |-- native primitives
  |-- browser getBBox layout checks
  |-- bounded auto-layout
  |-- undo/redo and project state
  v
Exports: SVG / PNG / PDF / JSON / labels
```

The source raster is returned only for original/comparison display. It is not embedded in the normal reconstructed SVG.

Hybrid mode is a separate mode: a locally masked PNG background can remain behind editable text elements. It is not represented as a fully vectorized complex illustration.
