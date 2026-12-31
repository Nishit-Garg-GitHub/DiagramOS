# Technical interview preparation

## Explain the system

The frontend sends a multipart request to FastAPI. The backend normalizes the raster, calls Gemini with a strict response schema and validates Pydantic types. Independent OCR and OpenCV evidence compare labels, contours and connectors with the provider scene. React renders the primitives and uses SVG DOM bounds for layout checks.

## Defensible claims

- Gemini is a real provider, not a runtime mock.
- OCR and CV are independent local checks.
- Formula-only labels are protected against accidental rewriting.
- The layout engine measures rendered browser text and rejects candidates that worsen measured checks.
- Exported SVG is generated from React primitives and excludes editor controls.
- One live development sample was measured; no held-out accuracy claim exists.

## Known weaknesses

- Geometry is model-estimated, not pixel-perfect tracing.
- English OCR is not independent multilingual OCR.
- Complex curves and illustrations are not reconstructed as a complete native vector.
- Long Hindi/Arabic labels depend on viewer font support.
- Provider latency is not controlled by the client.
- In-process rate limits reset on worker restart and should be backed by platform/global controls in public deployment.
- Public deployment can require account configuration and quota approval.
