"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeftRight,
  Columns2,
  Download,
  ImagePlus,
  Layers3,
  Minus,
  Plus,
  Maximize,
  Upload,
  FileJson,
  FileCode2, Undo2,Redo2,WandSparkles,
  LoaderCircle,
  ScanLine,
  PanelRight,
  Keyboard,
  Play,
  X,
} from "lucide-react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { motion } from "motion/react";
import { Brand, Theme } from "../shell";
import { Compare, examples } from "../gallery";
import { Primitive, saveFile } from "../diagram";
import type { Result } from "../types";
import { useEditor } from "./store";
import { Inspector, Language, Layers } from "./panels";
import {useGestures} from "./gestures";
import {useActions} from "./actions";
import {exportDiagram,reopen,type Format} from "./files";
const API = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
export default function Studio() {
  const { file, result, elements, selected, select, choose, past,future,step,duplicate,remove,background,language,explanation,evidence } = useEditor();
  const [preview, show] = useState(""),
    [lang, setLang] = useState("Hindi"),
    [error, warn] = useState("");
  const [busy, setBusy] = useState(false),
    [drag, setDrag] = useState(false);
  const saved = examples.some((example) => example.data === result);
  const [zoom, setZoom] = useState(100),
    [split, resize] = useState(50),
    [compare, toggle] = useState(false);
  const [layers, left] = useState(true),
    [props, right] = useState(true),
    [keys, help] = useState(false);
  const [status,setStatus]=useState("");
  const input = useRef<HTMLInputElement>(null),
    svg = useRef<SVGSVGElement>(null),
    board = useRef<HTMLDivElement>(null);
  const request = useRef<AbortController | null>(null);
  const edited =
    result && (elements.length!==result.scene.elements.length||elements.some((e, i) => e !== result.scene.elements[i]));
  const project=file?.name.toLowerCase().endsWith(".json");
  const {events,overlay}=useGestures(svg,compare||busy,()=>right(true));
  const {checks,action,report}=useActions(svg,compare,lang,run);
  async function run(name:string,work:(signal:AbortSignal)=>Promise<void>){
   if(busy||request.current)return;
   setStatus(name);warn("");setBusy(true);
   const controller=new AbortController();request.current=controller;
   const timer=setTimeout(()=>controller.abort(),150000);
   try{await work(controller.signal)}catch(e){warn(controller.signal.aborted?"Request stopped. Remote processing may continue.":e instanceof Error?e.message:"Operation failed.")}
   finally{clearTimeout(timer);request.current=null;setBusy(false);setStatus("")}
  }
  function load(f: File, data?: Result) {
   if(f.name.toLowerCase().endsWith(".json")){
    if(edited&&!confirm("Discard current edits and open the project?"))return;
    void run("Opening project",async()=>{
      const {data,current}=await reopen(f);choose(f,data,current);setZoom(100);toggle(false);setLang(data.language);
    });return;
   }
    if (
      !["image/png", "image/webp", "image/jpeg"].includes(f.type) ||
      !f.size ||
      f.size > 8388608
    ) {
      warn("Choose a PNG, JPEG or WebP image up to 8 MB.");
      return;
    }
    if (edited && !confirm("Discard current edits and change diagrams?"))
      return;
    choose(f, data);
    warn("");
    setZoom(100);
    toggle(false);
    resize(50);
  }
  async function sample(id?: string, signal?: AbortSignal) {
    setBusy(true);
    try {
      const example = examples.find((x) => x.id === id);
      const r = await fetch(example?.src || "/sample.png", { signal });
      if (!r.ok) throw Error();
      const blob = await r.blob();
      if (!signal?.aborted) {
        load(
          new File([blob], "sample.png", { type: "image/png" }),
          example?.data,
        );
        setLang(example?.data.language || "Hindi");
      }
    } catch {
      if (!signal?.aborted)
        warn("Sample unavailable. Upload an image or try again.");
    } finally {
      if (!signal?.aborted) setBusy(false);
    }
  }
  useEffect(() => {
    const params = new URLSearchParams(location.search),
      id = params.get("example");
    const controller = new AbortController();
    if (params.has("sample") || id)
      void sample(id ?? undefined, controller.signal);
    if (window.innerWidth < 900) {
      left(false);
      right(false);
    }
    return () => {
      controller.abort();
      request.current?.abort();
    };
  }, []);
  useEffect(() => {
    if (!file||project){show("");return;}
    const u = URL.createObjectURL(file);
    show(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  async function reconstruct() {
    if (!file || busy || project || request.current) return;
    if (edited && !confirm("Replace current edits if reconstruction succeeds?"))
      return;
    const controller = new AbortController();
    request.current = controller;
    const timeout = setTimeout(() => controller.abort(), 150000);
    setBusy(true);
    warn("");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("language", lang);
      const response = await fetch(API + "/api/reconstruct", {
        method: "POST",
        body: form,
        signal: controller.signal,
      });
      const data = await response.json();
      if (!response.ok)
        throw Error(
          typeof data.detail === "string"
            ? data.detail
            : "Request failed. Check the file and language.",
        );
      if (!data.scene?.elements?.length)
        throw Error("No scene returned. Try a clearer image.");
      choose(file, data);
      setZoom(100);
      toggle(false);
    } catch (e) {
      warn(
        controller.signal.aborted
          ? "Request stopped. Gemini may still process the image."
          : e instanceof TypeError
            ? "Cannot reach the API. Check the backend and retry."
            : e instanceof Error
              ? e.message
              : "Reconstruction failed.",
      );
    } finally {
      clearTimeout(timeout);
      request.current = null;
      setBusy(false);
    }
  }
  async function download(format:Format){
    if(!result||!svg.current)return;
    try{await exportDiagram(format,svg.current,{...result,evidence},useEditor.getState(),checks)}
    catch(e){warn(e instanceof Error?e.message:"Download failed.")}
  }
  function scale(by: number) {
    setZoom((z) => Math.min(300, Math.max(50, z + by)));
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLElement &&
        e.target.closest("textarea,input,select,[role=menu]")
      )
        return;
      if(busy)return;
      if(e.ctrlKey||e.metaKey){
        if(e.key.toLowerCase()==="z"){e.preventDefault();step(!e.shiftKey)}
        if(e.key.toLowerCase()==="y"){e.preventDefault();step(false)}
        if(e.key.toLowerCase()==="d"&&selected){e.preventDefault();duplicate()}
        return;
      }
      if(e.altKey)return;
      if(e.key==="Delete"&&selected)remove();
      if (e.key === "Escape") {
        help(false);
        select("");
      }
      if (e.key === "+" || e.key === "=") scale(25);
      if (e.key === "-") scale(-25);
      if (e.key === "0") setZoom(100);
      if (e.key === "l") left((x) => !x);
      if (e.key === "?") help((x) => !x);
      if (e.key === "c" && result) toggle((x) => !x);
      if (e.key === "o" && !busy) input.current?.click();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [busy,result,select,selected,step,duplicate,remove]);
  const image = result?.normalized_image || preview;
  const vector = result && (
    <svg
      className="diagram" {...events}
      ref={svg}
      viewBox={`0 0 ${result.width} ${result.height}`}
      aria-label="Editable reconstructed diagram"
    >
      <desc>{explanation||[background?"Hybrid artwork with editable labels.":"Editable vector diagram.",...elements.filter(e=>e.kind==="text").map(e=>e.text)].join(" ")}</desc>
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
      <rect width={result.width} height={result.height} fill="white" />
      {background&&<image href={background} width={result.width} height={result.height}/>}
      {elements.map((e) => (
        <Primitive
          key={e.id}
          selected={!compare && selected === e.id}
          e={e}
          onSelect={() => {
            select(e.id);
            right(true);
          }}
        />
      ))}
      {overlay}
    </svg>
  );
  const upload = () => input.current?.click();
  return (
    <main
      className={"studio" + (drag ? " dragging" : "")}
      onDragOver={(e) => {
        e.preventDefault();
        if (!busy) setDrag(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setDrag(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        if (!busy && e.dataTransfer.files[0]) load(e.dataTransfer.files[0]);
      }}
    >
      <header className="studioTop bar">
        <Brand />
        <span className="filename">
          {file?.name || "Untitled diagram"}
          {saved && " · Saved example"}
          {edited && " · Edited"}
        </span>
        <div className="flex items-center gap-2">
          <button
            className="icon"
            aria-label="Keyboard shortcuts"
            aria-expanded={keys}
            onClick={() => help(!keys)}
          >
            <Keyboard />
          </button>
          <Theme />
          <Menu.Root>
            <Menu.Trigger className="btn small" disabled={!result || busy}>
              <Download />
              Export
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Content className="pop" align="end" sideOffset={6}>
                {(["SVG", "JSON","PNG","PDF","Labels"] as const).map((format) => (
                  <Menu.Item key={format} onSelect={() => download(format)}>
                    {format === "SVG" ? <FileCode2 /> : <FileJson />}Export{" "}
                    {format}
                  </Menu.Item>
                ))}
              </Menu.Content>
            </Menu.Portal>
          </Menu.Root>
        </div>
      </header>
      {keys && (
        <div className="notice">
          Ctrl Z / Shift Z Undo / Redo · Ctrl D Duplicate · Delete Remove · Middle drag Pan · O Upload · L Layers · C Compare · + / − Zoom · 0 Fit · Esc Deselect ·
          ? Shortcuts{" "}
          <button aria-label="Close shortcuts" onClick={() => help(false)}>
            <X />
          </button>
        </div>
      )}
      <div className="tools">
        <input
          ref={input}
          type="file"
          accept="image/png,image/jpeg,image/webp,.json"
          hidden
          disabled={busy}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) load(f);
            e.target.value = "";
          }}
        />
        <button
          className="icon"
          aria-label="Layers"
          aria-pressed={layers}
          onClick={() => left(!layers)}
        >
          <Layers3 />
        </button>
        <button className="btn small" disabled={busy} onClick={upload}>
          <Upload />
          Upload
        </button>
        <button disabled={busy} className="sampleBtn" onClick={() => sample()}>
          Use sample
        </button>
        {result&&<>
        <button className="icon" aria-label="Undo" title="Undo" disabled={busy||!past.length} onClick={()=>step(true)}><Undo2/></button>
        <button className="icon" aria-label="Redo" title="Redo" disabled={busy||!future.length} onClick={()=>step(false)}><Redo2/></button></>}
        <div className="grow" />
        <fieldset disabled={busy}>
          <Language lang={lang} set={setLang} />
        </fieldset>
        <button
          className="btn small primary"
          onClick={result&&(lang!==language||project)?()=>action("translate"):reconstruct}
          disabled={!file || busy||(project&&lang===language)}
        >
          {busy ? <LoaderCircle className="animate-spin" /> : <Play />}
          {result&&(lang!==language||project)?"Translate":"Reconstruct"}
        </button>
        <button
          className="icon"
          aria-label="Properties and verification"
          aria-pressed={props}
          onClick={() => right(!props)}
        >
          <PanelRight />
        </button>
      </div>
      {error && (
        <div className="notice error" role="alert">
          {error}
          <button aria-label="Dismiss error" onClick={() => warn("")}>
            <X />
          </button>
        </div>
      )}
      {busy && (
        <div className="notice" role="status">
          {request.current
            ? (status||"Waiting for Gemini reconstruction")+"…"
            : "Loading sample…"}
          {request.current && (
            <button onClick={() => request.current?.abort()}>Cancel</button>
          )}
          <div className="progress" />
        </div>
      )}
      <div className="workspace">
        {layers && <Layers />}
        <section className="desk">
          <div className="views">
            <button
              className="icon"
              aria-label="Side by side"
              aria-pressed={!compare}
              onClick={() => toggle(false)}
            >
              <Columns2 />
            </button>
            <button
              className="icon"
              aria-label="Compare"
              disabled={!result||project}
              aria-pressed={compare}
              onClick={() => toggle(true)}
            >
              <ArrowLeftRight />
            </button>
            {result&&<button className="btn small fix" disabled={busy} onClick={()=>{right(true);action("layout")}}><WandSparkles/>Auto-Fix Layout</button>}
            <div className="grow" />
            <button
              className="icon"
              aria-label="Zoom out"
              disabled={zoom <= 50}
              onClick={() => scale(-25)}
            >
              <Minus />
            </button>
            <output aria-label="Zoom">{zoom}%</output>
            <button
              className="icon"
              aria-label="Zoom in"
              disabled={zoom >= 300}
              onClick={() => scale(25)}
            >
              <Plus />
            </button>
            <button
              className="icon"
              aria-label="Fit to panel"
              onClick={() => setZoom(100)}
            >
              <Maximize />
            </button>
          </div>
          <div className="board" ref={board}>
            {!compare && !project && (
              <>
                <section className="pane" style={{ width: split + "%" }}>
                  <h3>
                    Original{" "}
                    <span>{file?.type.split("/")[1].toUpperCase()}</span>
                  </h3>
                  <div className="paper">
                    {file && image ? (
                      <img
                        alt="Selected diagram"
                        style={{ width: zoom + "%" }}
                        src={image}
                      />
                    ) : (
                      <button
                        className="drop empty"
                        disabled={busy}
                        onClick={upload}
                      >
                        <ImagePlus />
                        <strong>Drop an image here</strong>
                        <span>or click to browse</span>
                        <small>PNG, JPEG, WebP · 8 MB or project JSON</small>
                      </button>
                    )}
                  </div>
                </section>
                <div
                  role="separator"
                  aria-orientation="vertical"
                  aria-label="Resize canvases"
                  aria-valuemin={25}
                  aria-valuemax={75}
                  aria-valuenow={Math.round(split)}
                  tabIndex={0}
                  className="divider"
                  onPointerDown={(e) =>
                    e.currentTarget.setPointerCapture(e.pointerId)
                  }
                  onPointerMove={(e) => {
                    if (
                      e.currentTarget.hasPointerCapture(e.pointerId) &&
                      board.current
                    ) {
                      const b = board.current.getBoundingClientRect();
                      resize(
                        Math.max(
                          25,
                          Math.min(75, (100 * (e.clientX - b.left)) / b.width),
                        ),
                      );
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowLeft") resize(Math.max(25, split - 5));
                    if (e.key === "ArrowRight") resize(Math.min(75, split + 5));
                  }}
                />
              </>
            )}
            <section className="pane grow">
              <h3>
                {compare ? "Original / SVG" : "Reconstruction"}{" "}
                <span>{background?"Hybrid · raster + text · ":""}{language}</span>
              </h3>
              <div className="paper">
                {result ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    style={{ width: zoom + "%" }}
                  >
                    {compare ? <Compare src={image}>{vector}</Compare> : vector}
                  </motion.div>
                ) : busy ? (
                  <div className="skeleton" />
                ) : (
                  <div className="empty">
                    <ScanLine />
                    <strong>Editable SVG</strong>
                    <span>
                      {file
                        ? "Choose a language and select Reconstruct."
                        : "Your reconstructed diagram will appear here."}
                    </span>
                  </div>
                )}
              </div>
            </section>
          </div>
          <small className="privacy">
            {background&&<strong>Hybrid · raster artwork with editable labels. </strong>}Reconstruct sends images to Gemini. Translation, AI repair and explanations send diagram data. Review before export.
          </small>
        </section>
        {props && <Inspector checks={checks} action={action} report={report} busy={busy} project={!!project} lang={lang}/>}
      </div>
      {drag && <div className="dragTarget">Drop to open diagram</div>}
    </main>
  );
}
