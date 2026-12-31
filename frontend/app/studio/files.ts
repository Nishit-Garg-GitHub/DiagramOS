import {z} from "zod";
import {saveFile} from "../diagram";
import type {Result} from "../types";
import type {Snapshot} from "./store";
import type {Checks} from "./layoutEngine";
const id=z.string().regex(/^[a-zA-Z0-9_-]{1,48}$/),color=z.string().regex(/^(none|#[0-9a-fA-F]{6})$/),point=z.number().min(0).max(3000);
const text=z.string().max(400).regex(/^[^\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]*$/);
const element=z.object({id,kind:z.enum(["rect","ellipse","line","arrow","text"]),x:point,y:point,a:point,b:point,stroke:color,fill:color,stroke_width:z.number().min(0).max(20),font_size:z.number().min(8).max(100),text,source:text,protected:z.boolean(),bold:z.boolean().optional(),italic:z.boolean().optional(),group:id.optional()}).refine(e=>e.kind==="text"?!!e.source.trim()&&(!e.protected||e.text===e.source):!e.text&&!e.source&&(!["rect","ellipse"].includes(e.kind)||e.a>0&&e.b>0));
const elements=z.array(element).min(1).max(250).refine(a=>new Set(a.map(e=>e.id)).size===a.length);
const size=z.number().int().min(1).max(1600);
const project=z.object({width:size,height:size,language:z.string().max(60),model:z.string().max(100),elapsed_ms:z.number().nonnegative(),sharpness:z.number().optional(),scene:z.object({elements,notes:z.array(z.string().max(1000)).max(20)}),original:elements.optional(),initial_language:z.string().max(60).optional(),background:z.string().regex(/^data:image\/png;base64,[a-zA-Z0-9+/]+=*$/).optional(),evidence:z.object({classification:z.string(),anchors:z.record(id,id),issues:z.array(z.object({message:z.string(),element_id:id.nullish()})),edges:z.array(z.unknown()),ocr:z.object({engine:z.string(),status:z.string(),labels:z.array(z.unknown())}),shapes:z.array(z.unknown()),lines:z.array(z.unknown()),arrows:z.array(z.unknown())}).optional()});
export async function reopen(f:File){
 if(f.size>16000000)throw Error("Project is larger than 16 MB.");
 const parsed=project.safeParse(JSON.parse(await f.text()));
 if(!parsed.success)throw Error("Invalid DiagramOS project. Check element types, colors and dimensions.");
 const d=parsed.data;
 if(d.background){
 const header=atob(d.background.split(",")[1].slice(0,32));
 const view=new DataView(Uint8Array.from(header,c=>c.charCodeAt(0)).buffer);
 if(view.getUint32(0)!==0x89504e47||view.getUint32(16)!==d.width||view.getUint32(20)!==d.height)throw Error("Invalid hybrid background.");
 const image=new Image();image.src=d.background;await image.decode()
 }
 const data={...d,language:d.initial_language??d.language,sharpness:d.sharpness??0,normalized_image:"",usage:{},verification:{},scene:{...d.scene,elements:d.original??d.scene.elements}} as Result;
 return {data,current:{language:d.language,elements:d.scene.elements,background:d.background,action:"Opened project"}}
}
export type Format="SVG"|"JSON"|"PNG"|"PDF"|"Labels";
export async function exportDiagram(format:Format,svg:SVGSVGElement,r:Result,s:Snapshot,checks:Checks){
 const {width,height}=r;
 if(format==="JSON"){
 const {normalized_image,verification,...meta}=r;void normalized_image;
 const out={...meta,version:2,language:s.language,initial_language:r.language,background:s.background,original:r.scene.elements,scene:{...r.scene,elements:s.elements},verification_at_generation:verification,current_browser_checks:checks};
 return saveFile("diagram.json",new Blob([JSON.stringify(out,null,2)],{type:"application/json"}))
 }
 if(format==="Labels")return saveFile("labels.txt",new Blob([s.elements.filter(e=>e.kind==="text").map(e=>e.source+" → "+e.text).join("\n")],{type:"text/plain;charset=utf-8"}));
 await document.fonts.ready;
 const copy=svg.cloneNode(true) as SVGSVGElement;
 copy.setAttribute("width",String(width));copy.setAttribute("height",String(height));copy.removeAttribute("style");
 copy.removeAttribute("class");copy.querySelectorAll("[data-editor]").forEach(n=>n.remove());
 copy.querySelectorAll("[class]").forEach(n=>n.removeAttribute("class"));
 const blob=new Blob([new XMLSerializer().serializeToString(copy)],{type:"image/svg+xml;charset=utf-8"});
 if(format==="SVG")return saveFile("diagram.svg",blob);
 const url=URL.createObjectURL(blob);
 try{
 const img=new Image();img.src=url;await img.decode();
 const canvas=document.createElement("canvas");canvas.width=width*2;canvas.height=height*2;
 const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas unavailable.");
 ctx.drawImage(img,0,0,canvas.width,canvas.height);
 const png=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("PNG export failed."))));
 if(format==="PNG")return saveFile("diagram.png",png);
 const {PDFDocument}=await import("pdf-lib");const doc=await PDFDocument.create();
 const page=doc.addPage([width,height]);page.drawImage(await doc.embedPng(await png.arrayBuffer()),{x:0,y:0,width,height});
 saveFile("diagram.pdf",new Blob([new Uint8Array(await doc.save())],{type:"application/pdf"}))
 }finally{URL.revokeObjectURL(url)}
}