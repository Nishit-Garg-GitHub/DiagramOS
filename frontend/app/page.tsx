import Link from "next/link";
import {
  ArrowRight,
  Upload,
  ScanLine,
  Languages,
  PenTool,
  BookOpen,
} from "lucide-react";
import { Prism } from "./prism";
import { Gallery } from "./gallery";
export default function Home() {
  return (
    <main>
      <section className="hero">
        <div className="wrap heroInner">
          <div>
            <div className="eyebrow">
              <span /> Multilingual diagram studio
            </div>
            <h1>
              Every diagram.
              <br />
              <em>Every language.</em>
            </h1>
            <p>
              Turn textbook images into editable vector diagrams. Translate
              labels, refine the layout and export a scalable SVG.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link className="btn primary" href="/studio">
                <Upload /> Upload diagram
              </Link>
              <Link className="btn" href="/studio?sample=1">
                Try a sample <ArrowRight />
              </Link>
            </div>
            <small>PNG, JPG or WebP · Up to 8 MB</small>
          </div>
          <Prism />
        </div>
      </section>
      <section className="wrap section demonstration">
        <div>
          <div className="eyebrow">Before &amp; after</div>
          <h2>See what changes.</h2>
          <p>
            Slide across the water treatment diagram to compare the English
            source with a saved Hindi reconstruction.
          </p>
          <Link href="/examples" className="textlink">
            Explore examples <ArrowRight />
          </Link>
        </div>
        <Gallery />
      </section>
      <section className="band">
        <div className="wrap section">
          <div className="eyebrow">How it works</div>
          <h2>From image to editable SVG</h2>
          <div className="steps">
            {[
              [
                ScanLine,
                "Prepare the image",
                "Pillow corrects orientation and OpenCV scales large images while preserving proportions.",
              ],
              [
                Languages,
                "Reconstruct and translate",
                "Gemini estimates shapes, transcribes labels and translates them into one of 26 languages.",
              ],
              [
                PenTool,
                "Review and export",
                "Adjust text and geometry, check for collisions and download SVG or JSON.",
              ],
            ].map(([Icon, title, desc]) => {
              const Glyph = Icon as typeof ScanLine;
              return (
                <div key={String(title)}>
                  <Glyph />
                  <h3>{String(title)}</h3>
                  <p>{String(desc)}</p>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-6">
            <Link className="textlink" href="/technology">
              Explore technology <ArrowRight />
            </Link>
            <Link href="/docs" className="textlink">
              <BookOpen /> API docs
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
