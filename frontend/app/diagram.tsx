import type { DiagramElement } from "./types";
export function Primitive({
  e,
  onSelect,
  selected,
}: {
  e: DiagramElement;
  onSelect: () => void;
  selected?: boolean;
}) {
  const attrs = {
    fill: e.fill,
    stroke: e.stroke,
    strokeWidth: e.stroke_width,
    onClick: onSelect,
    "data-element-id": e.id,
    className: selected ? "primitive chosen" : "primitive",
  };
  switch (e.kind) {
    case "rect":
      return <rect {...attrs} x={e.x} y={e.y} width={e.a} height={e.b} />;
    case "ellipse":
      return (
        <ellipse
          {...attrs}
          cx={e.x + e.a / 2}
          cy={e.y + e.b / 2}
          rx={e.a / 2}
          ry={e.b / 2}
        />
      );
    case "line":
    case "arrow":
      return (
        <line
          {...attrs}
          x1={e.x}
          y1={e.y}
          x2={e.a}
          y2={e.b}
          markerEnd={e.kind === "arrow" ? "url(#arrow)" : undefined}
        />
      );
    case "text":
      return (
        <text
          {...attrs}
          x={e.x}
          y={e.y}
          fontSize={e.font_size}
          fontFamily="Arial, Noto Sans, Noto Sans Devanagari, Noto Sans Arabic, Nirmala UI, sans-serif"
          fontWeight={e.bold ? 700 : 400}
          fontStyle={e.italic ? "italic" : "normal"}
          fill={e.fill === "none" ? "#172033" : e.fill}
          stroke="none"
          direction={/^[^a-zA-Z]*[\u0590-\u08ff]/.test(e.text) ? "rtl" : "ltr"}
          textAnchor={/^[^a-zA-Z]*[\u0590-\u08ff]/.test(e.text) ? "end" : "start"}
          unicodeBidi="isolate"
        >
          {e.text.includes("\n") ? e.text.split("\n").map((line,i)=><tspan key={i} x={e.x} dy={i?"1.2em":0}>{line}</tspan>) : e.text}
        </text>
      );
  }
}
export function saveFile(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
