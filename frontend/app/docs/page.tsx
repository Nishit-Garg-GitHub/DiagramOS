import Link from "next/link";
export default function Docs() {
  return (
    <main className="wrap section narrow docs">
      <div className="eyebrow">Developer documentation</div>
      <h1>DiagramOS API</h1>
      <p>
        The local FastAPI service runs at <code>http://127.0.0.1:8000</code>.
        The studio connects from <code>http://localhost:3000</code>. Interactive
        request schemas are available at <code>/docs</code> on the API server.
      </p>
      <h2>Local setup</h2>
      <p>
        Use Python 3.12 and Node.js 22 or newer. In PowerShell, start from the
        project root.
      </p>
      <pre>{String.raw`cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
if (!(Test-Path .env)) { Copy-Item .env.example .env }`}</pre>
      <p>
        Set GEMINI_API_KEY and GEMINI_MODEL in backend/.env only. Use a model
        with image input and structured output. Restart the backend after
        changing configuration. Independent English OCR uses tesserocr and the
        bundled English language package. If your platform lacks a compatible
        wheel, install the native Tesseract and Leptonica development libraries
        before building tesserocr.
      </p>
      <pre>{String.raw`.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload`}</pre>
      <p>In a second terminal from the project root run</p>
      <pre>
        cd frontend{"\n"}npm ci{"\n"}npm run dev
      </pre>
      <h2>GET /health</h2>
      <p>
        Returns status (string), key_configured (boolean) and model (string).
        This checks local configuration only.
      </p>
      <h2>POST /api/reconstruct</h2>
      <p>
        One request sends the image to Google Gemini and can consume quota. Use
        authorized material only. Send multipart/form-data with file (PNG, JPEG
        or WebP) and language (Hindi by default). Run this example from the
        project root.
      </p>
      <pre>
        {
          'curl.exe -F "file=@frontend/public/sample.png" -F "language=Hindi" http://127.0.0.1:8000/api/reconstruct'
        }
      </pre>
      <h3>Response schema</h3>
      <pre>{`width, height, elapsed_ms, sharpness: number
language, model, normalized_image: string
usage: provider metadata object
evidence: {classification, ocr, shapes, lines, arrows,
  anchors, edges, issues}
verification: {element_count, label_count, protected_count,
  estimated_outside_ids, estimated_overlaps, method}
scene: {elements: Element[], notes: string[]}
Element: {id, kind, x, y, a, b, stroke, fill,
  stroke_width, font_size, source, text, protected}`}</pre>
      <p>
        Coordinates are normalized pixels from the top left. For rect and
        ellipse, a and b are dimensions. For line and arrow, they are endpoints.
        Text uses x and y as its baseline origin. Source holds the
        transcription. Protected labels are read-only. Colors are six-digit hex
        or none. The normalized image is a PNG data URL.
      </p>
      <h2>POST /api/verify</h2>
      <p>
        Submit the original file and a JSON string in the multipart field{" "}
        <code>scene</code>. Use only the elements and notes from the
        reconstruction scene. The server compares OCR and geometry evidence with
        this scene locally. It returns <code>evidence</code> with possible
        mismatches, label anchors and connector relationships.
      </p>
      <pre>
        {
          'curl.exe -F "file=@frontend/public/sample.png" -F "scene=<scene.json" -F "mask=false" http://127.0.0.1:8000/api/verify'
        }
      </pre>
      <p>
        Optional <code>mask=true</code> requests a PNG background with matched
        labels removed and returns <code>background</code> and{" "}
        <code>editable_ids</code>. If no label can be masked, the API returns
        HTTP 422. Check for leftover text and damaged artwork before exporting.
      </p>
      <h2>Text operations</h2>
      <p>
        Send application/json with the original API element fields and a target
        language. Omit client-only styles and grouping metadata. These
        operations can send text to Gemini and consume quota without uploading
        the image again.
      </p>
      <pre>{`{
  "elements": [{
    "id": "label_1", "kind": "text", "x": 24, "y": 40,
    "a": 0, "b": 0, "stroke": "none", "fill": "#172033",
    "stroke_width": 0, "font_size": 18,
    "source": "Water", "text": "Water", "protected": false
  }],
  "language": "Spanish"
}`}</pre>
      <h3>POST /api/translate</h3>
      <p>
        Supply <code>selected_id</code> to target one label. The response
        contains a <code>translations</code> map keyed by element ID and an
        estimated <code>source_language</code>, which can be Unknown. The
        backend caches up to 64 validated translation results per worker for 15
        minutes. Geometry stays in the editor.
      </p>
      <p>
        The API accepts 26 target names. Use Hindi, English, Spanish, French,
        German, Arabic, Bengali, Gujarati, Kannada, Malayalam, Marathi, Punjabi,
        Tamil, Telugu, Urdu, Assamese, Odia, Nepali, Chinese, Japanese, Korean,
        Portuguese, Russian, Italian, Indonesian or Turkish.
      </p>
      <h3>POST /api/repair</h3>
      <p>
        Add <code>issues</code>, an array of 1–50 review messages of up to 500
        characters each. One request proposes revised label translations in the
        same response format. Review these suggestions against the source. This
        operation cannot recover missing artwork or reconnect arrows.
      </p>
      <h3>POST /api/explain</h3>
      <p>
        The example JSON above also requests a description in the target
        language. The response field <code>explanation</code> contains text
        inferred from labels and spatial relationships. The model cannot see
        artwork omitted from the scene.
      </p>
      <h2>Studio exports</h2>
      <p>
        Use SVG for editable graphics, JSON to reopen the project or a text file
        for source and translated labels. PNG renders at twice the canvas
        dimensions. PDF embeds that flattened image. Hybrid SVG and JSON include
        a raster background, so check them for sensitive content before sharing.
        Keep the original input separately for verification.
      </p>
      <h2>Limits and errors</h2>
      <p>
        8 MB, 20 megapixels, minimum 32 pixels per side and at most 250
        elements. POST requests require Content-Length. HTTP 400 indicates an
        invalid image, 411 a missing length, 413 an oversized request and 422
        invalid fields or an unavailable mask. HTTP 409 indicates work already
        in progress. For 429, wait and check quota. For 502 or 504, inspect the
        error detail and provider configuration before retrying.
      </p>
      <p>
        Review dense diagrams, mathematical notation, translations and font
        rendering manually. This local prototype has no public authentication or
        per-user quota controls. Keep it on localhost until hosting safeguards
        are in place.
      </p>
      <Link className="textlink" href="/technology">
        Explore the processing stages →
      </Link>
    </main>
  );
}
