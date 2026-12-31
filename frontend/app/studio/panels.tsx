import { useState, useEffect, useRef } from "react";
import {
  ChevronDown,
  Languages,
  RotateCcw,
  Type,
  Shapes,
  LockKeyhole,
  Check,
  Search,
} from "lucide-react";
import { useEditor } from "./store";
import type {Op} from "./actions";
import type {Checks} from "./layoutEngine";
const languages="Hindi English Spanish French German Arabic Bengali Gujarati Kannada Malayalam Marathi Punjabi Tamil Telugu Urdu Assamese Odia Nepali Chinese Japanese Korean Portuguese Russian Italian Indonesian Turkish".split(" ");
export function Language({
  lang,
  set,
}: {
  lang: string;
  set: (l: string) => void;
}) {
  const [open, show] = useState(false),
    [q, search] = useState("");
  const options = languages.filter((l) =>
    l.toLowerCase().includes(q.toLowerCase()),
  );
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) show(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  return (
    <div
      className="relative"
      ref={root}
      onKeyDown={(e) => {
        if (e.key === "Escape") show(false);
      }}
    >
      <button
        className="btn small"
        aria-expanded={open}
        aria-label={"Target language: " + lang}
        onClick={() => {
          show(!open);
          search("");
        }}
      >
        <Languages />
        {lang}
        <ChevronDown />
      </button>
      {open && (
        <div className="pop lang">
          <label className="flex gap-2 items-center">
            <Search />
            <input
              autoFocus
              placeholder="Find language"
              aria-label="Find language"
              value={q}
              onChange={(e) => search(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && options[0]) {
                  set(options[0]);
                  show(false);
                }
              }}
            />
          </label>
          {options.map((l) => (
            <button
              key={l}
              onClick={() => {
                set(l);
                show(false);
              }}
            >
              {l}
              {lang === l && <Check />}
            </button>
          ))}
          {!options.length && <p>No matches</p>}
        </div>
      )}
    </div>
  );
}
export function Layers() {
  const { elements, selected, select } = useEditor();
  return (
    <aside className="layers">
      <h3>
        Layers <span>{elements.length}</span>
      </h3>
      {!elements.length && (
        <p>Shapes and labels will appear here after reconstruction.</p>
      )}
      {elements.map((e) => (
        <button
          key={e.id}
          aria-pressed={e.id === selected}
          onClick={() => select(e.id)}
        >
          {e.kind === "text" ? <Type /> : <Shapes />}
          <span>{e.source || e.id}</span>
          {e.protected && <LockKeyhole />}
        </button>
      ))}
    </aside>
  );
}

export function Inspector({checks,action,report,busy,project,lang}:{checks:Checks;action:(op:Op)=>void;report:string;busy:boolean;project:boolean;lang:string}){
 const {select,past,apply,background,duplicate,remove,restore,explanation,evidence,sourceLanguage,language,action:last}=useEditor();
  const { result, elements, selected, update } = useEditor();
  const e = elements.find((item) => item.id === selected);
  const line = e?.kind === "line" || e?.kind === "arrow";
  return (
    <aside className="props">
      <h3>Properties</h3>
 {result&&<div className="operations">
 <button disabled={busy||language==="Original"} onClick={()=>action("original")}>Source text</button>
 <button disabled={busy} onClick={restore}>Restore scene</button>
 </div>}
 <fieldset disabled={busy}>
      {!e || !result ? (
        <p>Select a layer or an element on the canvas to edit it.</p>
      ) : (
        <div className="grid gap-3">
          <strong>
            {e.kind} · {e.id}
          </strong>
          {e.kind === "text" && (
            <>
              <label>
                Original label
                <textarea readOnly value={e.source} />
              </label>
              <label>
                Translated label
                <textarea
                  id="edit-label" dir="auto"
                  readOnly={e.protected}
                  value={e.text}
                  maxLength={400}
                  onChange={(event) => update({ text: event.target.value })}
                />
              </label>
              {!e.protected&&<button className="btn small translateOne" onClick={()=>action("selected")}>Translate label · {lang}</button>}
              {e.protected && <span className="tag">Protected notation</span>}
            </>
          )}
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                "x",
                "y",
                ...(e.kind === "text" ? ["font_size"] : ["a", "b"]),
              ] as ("x" | "y" | "a" | "b" | "font_size")[]
            ).map((k) => {
              const min =
                  k === "font_size"
                    ? 8
                    : !line && (k === "a" || k === "b")
                      ? 1
                      : 0,
                max = k === "font_size" ? 100 : 3000;
              return (
                <label key={k}>
                  {
                    {
                      x: "X",
                      y: "Y",
                      a: line ? "End X" : "Width",
                      b: line ? "End Y" : "Height",
                      font_size: "Font size",
                    }[k]
                  }
                  <input
                    type="number"
                    step="any"
                    min={min}
                    max={max}
                    value={e[k]}
                    onChange={(event) => {
                      const n = +event.target.value;
                      if (Number.isFinite(n))
                        update({ [k]: Math.min(max, Math.max(min, n)) });
                    }}
                  />
                </label>
              );
            })}
          </div>
          <div className="operations">
          {e.kind==="text"&&<>
          <button aria-pressed={!!e.bold} onClick={()=>update({bold:!e.bold})}><b>Bold</b></button>
          <button aria-pressed={!!e.italic} onClick={()=>update({italic:!e.italic})}><i>Italic</i></button></>}
          {e.kind!=="line"&&e.kind!=="arrow"&&<label>{e.kind==="text"?"Text color":"Fill"}<input type="color" value={e.fill==="none"?"#172033":e.fill} onChange={ev=>update({fill:ev.target.value})}/></label>}
          {e.kind!=="text"&&<><label>Stroke<input type="color" value={e.stroke==="none"?"#172033":e.stroke} onChange={ev=>update({stroke:ev.target.value})}/></label>
          <label>Stroke width<input type="number" min="0" max="20" value={e.stroke_width} onChange={ev=>update({stroke_width:Math.min(20,Math.max(0,+ev.target.value))})}/></label>
          {e.kind!=="arrow"&&e.kind!=="line"&&<button onClick={()=>update({fill:"none"})}>No fill</button>}</>}
          <button disabled={elements.length>=250} onClick={duplicate}>Duplicate</button>
          <button disabled={elements.length<=1} onClick={remove}>Delete</button>
          </div>
          <label>Move with layer<select value="" onChange={ev=>{
          const id=ev.target.value,group=elements.find(o=>o.id===id)?.group||crypto.randomUUID();
          if(id==="none")update({group:undefined});else if(id)apply({elements:elements.map(o=>o.id===id||o.id===e.id?{...o,group}:o)},"Grouped layers")
          }}><option value="">{e.group?"Grouped · change":"Choose layer"}</option><option value="none">Ungroup</option>{elements.filter(o=>o.id!==selected).map(o=><option key={o.id} value={o.id}>{o.source||o.id}</option>)}</select></label>
          <button className="btn small" disabled={!result.scene.elements.some(o=>o.id===selected)} onClick={()=>{const original=result.scene.elements.find(o=>o.id===selected);if(original)apply({elements:elements.map(o=>o.id===selected?original:o)},"Reset element")}}>
            <RotateCcw />Reset selected
          </button>
        </div>
      )}</fieldset>
      <h3 className="verify">Verification</h3>
      {!result ? (
        <p>Layout checks run when an SVG is available.</p>
      ) : (
        <>
          <p>
            {elements.length} elements ·{" "}
            {elements.filter((e) => e.kind === "text").length} labels
          </p>
          <div aria-live="polite">
            <p>
              Overlaps:{" "}
              {checks.overlap.map((pair) => pair.join(" / ")).join(", ") ||
                "None"}
            </p>
            <p>Outside canvas: {checks.outside.join(", ") || "None"}</p>
          </div>
          {report&&<p role="status" className="pass">{report}{report.startsWith("Layout ·")&&" Now "+checks.issues.length+" issues."}</p>}
          <div className="operations">
          {!project&&!background&&<><button disabled={busy} onClick={()=>action("verify")}>Verify source</button><button disabled={busy} onClick={()=>action("hybrid")}>Hybrid mode</button></>}
          <button disabled={busy||!checks.issues.length||language==="Mixed"||language==="Original"} onClick={()=>action("repair")}>AI repair</button>
          <button disabled={busy} onClick={()=>action("explain")}>Explain</button></div>
          {explanation&&<p>{explanation}</p>}
          {sourceLanguage&&<small>Detected language · {sourceLanguage}</small>}
          {evidence&&<p>{evidence.classification} · OCR {evidence.ocr.status} ({evidence.ocr.labels.length} labels) · {evidence.shapes.length} shape candidates · {evidence.lines.length} segments · {evidence.arrows.length} arrows · {evidence.edges.length} links</p>}
          <p>Layout now · {checks.issues.length} flags. Source checks reflect the last analysis. Findings are heuristic.</p>
          {[...checks.issues,...(evidence?.issues||[])].map((issue,i)=><button key={i} className="finding" disabled={!elements.some(o=>o.id===issue.element_id)} onClick={()=>select(issue.element_id||"")}>{issue.message}</button>)}
          <details><summary>History · {past.length}</summary>{[...past.map(item=>item.action),last].reverse().map((a,i)=><small key={i}>{a}</small>)}</details>
          <p>AI repair tries local layout first, then one label revision if needed. Undo reverses accepted edits.</p>
          <strong>Model notes</strong>
          {result.scene.notes.map((note, i) => (
            <p key={i}>{note}</p>
          ))}
          <small>
            {result.model} · {(result.elapsed_ms / 1000).toFixed(1)} s
          </small>
        </>
      )}
    </aside>
  );
}
