import {useEffect,useState,type RefObject} from "react";
import {baseElements,useEditor,labels} from "./store";
import {measure,optimize,type Checks} from "./layoutEngine";
import type {DiagramElement as E} from "../types";
export const API=process.env.NEXT_PUBLIC_API_URL||"http://127.0.0.1:8000";
export type Op="translate"|"selected"|"repair"|"explain"|"verify"|"hybrid"|"original"|"layout";
const empty:Checks={outside:[],overlap:[],issues:[],score:0};
export function useActions(svg:RefObject<SVGSVGElement|null>,compare:boolean,lang:string,run:(name:string,work:(signal:AbortSignal)=>Promise<void>)=>void){
 const {result,elements,selected,apply,language,file,cache,evidence,background}=useEditor();
 const [checks,check]=useState<Checks>(empty),[report,say]=useState("");
 const anchors=background?{}:evidence?.anchors??{};
 useEffect(()=>{say("")},[result]);
 useEffect(()=>{
 if(!svg.current||!result)return;
 let cancelled=false;
 const refresh=()=>{if(!cancelled&&svg.current){
 const next=measure(svg.current,elements,result.width,result.height,anchors);
 for(const e of elements.filter(e=>e.kind==="text")){
 if(!e.text.trim())next.issues.push({element_id:e.id,message:"Empty translation"});
 if(e.protected&&e.text!==e.source)next.issues.push({element_id:e.id,message:"Protected notation changed"});
 }
 check(next)
 }};
 refresh();document.fonts.ready.then(refresh);return()=>{cancelled=true}
 },[elements,result,compare,evidence,background,svg]);
 function action(op:Op){
 if(!result||!svg.current||!file)return;
 const root=svg.current;
 const {width,height}=result;
 const text=elements.filter(e=>e.kind==="text");
 const make=(map:Record<string,string>)=>elements.map(e=>e.kind==="text"&&!e.protected&&Object.hasOwn(map,e.id)?{...e,text:map[e.id]}:e);
 say("");
 if(op==="original"){apply({elements:elements.map(e=>e.kind==="text"?{...e,text:e.source}:e),language:"Original"},"Restored source text");return}
 if(op==="translate"&&language===lang){say("Already displaying "+lang+".");return}
 if(op==="translate"&&cache[lang]&&text.every(e=>Object.hasOwn(cache[lang],e.id))){
 apply({elements:make(cache[lang]),language:lang},"Switched to "+lang);say("Loaded from this project’s cache.");return
 }
 const describe={layout:"Measuring labels",repair:"Checking a Gemini repair",verify:"Running OCR and geometry checks",hybrid:"Checking label masks",translate:"Translating labels",selected:"Translating selected label",explain:"Generating explanation"};
 run(describe[op],async signal=>{
 await document.fonts.ready;
 const current=()=>{if(signal.aborted||elements!==useEditor.getState().elements)throw Error("Scene changed. Run the action again.")};
 current();
 if(op==="layout"||op==="repair"){
 const before=measure(root,elements,width,height,anchors);
 const candidate=optimize(root,elements,width,height,anchors);
 if(candidate!==elements){
 const summary="Layout · "+before.issues.length+" issues before";
 apply({elements:candidate},summary);say(summary+". Local changes applied. Undo to revert.");return;
 }
 if(op==="layout"){say("No safer placement found. "+before.issues.length+" issues remain.");return}
 if(!before.issues.length)throw Error("No measurable layout issue to repair.");
 }
 let body:FormData|string;
 if(op==="verify"||op==="hybrid"){
 body=new FormData();body.append("file",file);body.append("scene",JSON.stringify({elements:baseElements(elements),notes:[]}));body.append("mask",String(op==="hybrid"))
 }else{
 body=JSON.stringify({elements:baseElements(elements),language:op==="repair"&&language!=="Original"&&language!=="Mixed"?language:lang,
 ...(op==="selected"?{selected_id:selected}:{}),...(op==="repair"?{issues:checks.issues.slice(0,50).map(i=>(i.element_id+" "+i.message).slice(0,500))}:{})});
 }
 const endpoint=op==="hybrid"?"verify":op==="selected"?"translate":op;
 const response=await fetch(API+"/api/"+endpoint,{method:"POST",body,headers:typeof body==="string"?{"Content-Type":"application/json"}:undefined,signal});
 const data=await response.json();
 if(!response.ok)throw Error(typeof data.detail==="string"?data.detail:"Check the diagram and try again.");
 current();
 if(op==="verify"||op==="hybrid"){
 useEditor.setState({evidence:data.evidence});
 if(op==="hybrid"){
 const ids=new Set(data.editable_ids);
 const editable=text.filter(e=>ids.has(e.id));
 if(!editable.length)throw Error("No safe label masks found.");
 apply({elements:editable,background:data.background},"Hybrid artwork");
 say(editable.length+" of "+text.length+" labels are editable. Remaining content is raster artwork.")
 }else say("Local evidence refreshed. Review heuristic findings below.");
 return
 }
 if(op==="explain"){useEditor.setState({explanation:data.explanation});return}
 const translations=data.translations as Record<string,string>;
 const next=make(translations);
 if(op==="repair"){
 // Measure a detached copy placed invisibly in the same document. Never mutate the visible scene.
 const probe=root.cloneNode(true) as SVGSVGElement;
 probe.style.cssText="position:fixed;left:-10000px;visibility:hidden;width:"+width+"px";
 document.body.append(probe);
 try{
 for(const e of next)if(e.kind==="text"){const node=probe.querySelector('[data-element-id="'+e.id+'"]');if(node){node.textContent=e.text;const rtl=/^[^a-zA-Z]*[\u0590-\u08ff]/.test(e.text);node.setAttribute("direction",rtl?"rtl":"ltr");node.setAttribute("text-anchor",rtl?"end":"start")}}
 await document.fonts.ready;current();
 const after=measure(probe,next,width,height,anchors);
 if(after.score>=checks.score||after.issues.length>checks.issues.length||after.outside.some(id=>!checks.outside.includes(id))||after.overlap.some(p=>!checks.overlap.some(q=>p.join("/")===q.join("/")))){
 say("AI candidate rejected. No safe improvement in layout.");return
 }
 apply({elements:next},"AI repair · "+checks.issues.length+" → "+after.issues.length);say("AI repair applied. Review the wording before export.")
 }finally{probe.remove()}
 }else{
 const target=op==="selected"&&lang!==language?"Mixed":lang;
 apply({elements:next,language:target},op==="selected"?"Translated one label":"Translated to "+lang);
 useEditor.setState({sourceLanguage:data.source_language});
 say("Source language · "+data.source_language)
 }
 })
 }
 return {checks,action,report}
}