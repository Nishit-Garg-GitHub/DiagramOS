"use client";
import { useState } from "react";
import { ArrowRight, ChevronsLeftRight } from "lucide-react";
import Link from "next/link";
import water from "./data/water.json";
import { Primitive } from "./diagram";
import type { Result } from "./types";
export const examples = [
  {
    id: "water",
    title: "Water treatment process",
    src: "/sample.png",
    data: { ...water, normalized_image: "/sample.png", usage: {} } as Result,
  },
];
export function Compare({
  src,
  children,
}: {
  src: string;
  children: React.ReactNode;
}) {
  const [split, set] = useState(66);
  return (
    <div className="compare">
      {children}
      <img
        alt="Original diagram"
        src={src}
        style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
      />
      <span className="handle" style={{ left: split + "%" }}>
        <ChevronsLeftRight />
      </span>
      <input
        type="range"
        min="0"
        max="100"
        value={split}
        onChange={(e) => set(+e.target.value)}
        aria-label="Original image percentage"
      />
    </div>
  );
}
export function Gallery() {
  return (
    <div className="gallery">
      {examples.map(({ id, title, src, data }) => (
        <article key={id} className="card overflow-hidden">
          <div className="bar">
            <strong>{title}</strong>
            <span className="tag">Saved Gemini run</span>
          </div>
          <div className="samplegrid">
            <div className="samplepaper">
              <div className="bar">
                <span>Original · English</span>
                <span>SVG · {data.language}</span>
              </div>
              <Compare src={src}>
                <svg
                  viewBox={`0 0 ${data.width} ${data.height}`}
                  aria-label="Saved Hindi reconstruction"
                >
                  <defs>
                    <marker
                      id="arrow"
                      markerWidth="9"
                      markerHeight="7"
                      refX="8"
                      refY="3.5"
                      orient="auto"
                      markerUnits="userSpaceOnUse"
                    >
                      <path d="M0 0L9 3.5L0 7Z" fill="context-stroke" />
                    </marker>
                  </defs>
                  {data.scene.elements.map((e) => (
                    <Primitive key={e.id} e={e} onSelect={() => {}} />
                  ))}
                </svg>
              </Compare>
            </div>
          </div>
          <div className="bar">
            <span>
              {data.scene.elements.length} elements ·{" "}
              {data.verification.label_count} labels ·{" "}
              {(data.elapsed_ms / 1000).toFixed(1)} s
            </span>
            <Link className="textlink" href={"/studio?example=" + id}>
              Edit saved example <ArrowRight />
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}
