"use client";
import { useState } from "react";
import {
  Image as ImageIcon,
  Scan,
  Braces,
  ShieldCheck,
  PenTool,
  ChevronRight,
} from "lucide-react";
const stages = [
  {
    icon: ImageIcon,
    title: "Upload",
    tool: "Next.js → FastAPI",
    body: "The browser previews the file locally. Reconstruct submits an image and target language as multipart form data. FastAPI checks the language and limits the upload to 8 MB.",
  },
  {
    icon: Scan,
    title: "Normalize",
    tool: "Pillow + OpenCV",
    body: "Pillow verifies the format, corrects orientation and composites transparency onto white. OpenCV limits the longest side to 1,600 pixels and measures Laplacian variance. That value describes sharpness only.",
  },
  {
    icon: Braces,
    title: "Interpret",
    tool: "Gemini · generateContent",
    body: "Gemini estimates geometry, transcribes labels and translates them into the requested language. Pydantic validates the scene. A separate text service can translate one label or the full set into any of 26 target languages while keeping geometry and IDs fixed.",
  },
  {
    icon: ShieldCheck,
    title: "Validate",
    tool: "Tesseract OCR + OpenCV",
    body: "English OCR reads text independently. OpenCV looks for shapes, lines and arrows. The service compares these candidates with the scene, infers label anchors and connector links, and suggests a diagram category. Review flagged differences against the original.",
  },
  {
    icon: PenTool,
    title: "Edit",
    tool: "React SVG + browser bounds",
    body: "The browser measures rendered SVG text. Auto-Fix Layout tries nearby positions, smaller fonts and two-line labels while checking for new conflicts. Edit individual elements, reopen a JSON project or export SVG, a 2× PNG or a flattened PDF.",
  },
];
export default function Technology() {
  const [active, set] = useState(2);
  return (
    <main className="wrap section">
      <div className="eyebrow">Technology</div>
      <h1>Inside the pipeline</h1>
      <p>Select a stage to follow an image through the current system.</p>
      <div className="card pipeline">
        <div className="flow">
          {stages.map(({ icon: Icon, title }, i) => (
            <div key={title}>
              <button aria-pressed={i === active} onClick={() => set(i)}>
                <Icon />
                {title}
              </button>
              {i < 4 && <ChevronRight />}
            </div>
          ))}
        </div>
        <div className="detail" aria-live="polite">
          <div className="eyebrow">Stage 0{active + 1}</div>
          <h3>{stages[active].tool}</h3>
          <p>{stages[active].body}</p>
        </div>
      </div>
      <h3>When to use hybrid mode</h3>
      <p>
        Detailed artwork can exceed the five supported SVG primitives. Hybrid
        mode keeps the artwork as a raster background and overlays editable
        labels where masking is possible. Inspect the result for residual text
        and damage near lines.
      </p>
      <h3>What still needs review</h3>
      <p>
        OCR can miss small symbols and non-English text. Connector direction,
        scientific notation and terminology need human review. A lower collision
        count measures layout only. Held-out evaluation and public deployment
        remain pending.
      </p>
    </main>
  );
}
