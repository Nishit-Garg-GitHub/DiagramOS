import { Gallery } from "../gallery";
export default function Examples() {
  return (
    <main className="wrap section narrow">
      <div className="eyebrow">Example library</div>
      <h1>Processed diagrams</h1>
      <p>
        Compare a genuine Gemini result with its source. Opening a saved run
        uses no API quota.
      </p>
      <Gallery />
      <p className="note">
        Development sample · The title lost its bold weight and some translated
        labels sit left of center. This example is excluded from benchmarks.
      </p>
    </main>
  );
}
