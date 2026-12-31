import { create } from "zustand";
import type {DiagramElement as E, Result,Evidence} from "../types";
export type Snapshot={elements:E[];language:string;background?:string;action:string};
type Editor=Snapshot & {
 file:File|null;result:Result|null;selected:string;past:Snapshot[];future:Snapshot[];
 evidence?:Evidence;sourceLanguage?:string; explanation:string;
 cache:Record<string,Record<string,string>>;
 choose:(file:File,data?:Result,current?:Snapshot)=>void;
 select:(id:string)=>void;update:(change:Partial<E>)=>void;
 apply:(change:Partial<Snapshot>,action:string)=>void;
 step:(undo:boolean)=>void; duplicate:()=>void;remove:()=>void;restore:()=>void;
};
function snapshot({elements,language,background,action}:Snapshot){return {elements,language,background,action}}
export const labels=(elements:E[]):Record<string,string>=>Object.fromEntries(elements.filter(e=>e.kind==="text").map(e=>[e.id,e.text]));
export const useEditor=create<Editor>((set,get)=>({
 file:null,result:null,elements:[],selected:"",language:"",action:"Opened",past:[],future:[],cache:{},explanation:"",
 choose:(file,result,current)=>{
 const elements=current?.elements??result?.scene.elements??[];
 set({file,result:result??null,elements,selected:elements.find(e=>e.kind==="text")?.id??"",language:current?.language??result?.language??"",past:[],future:[],background:current?.background,action:"Opened",cache:result?{[result.language]:labels(result.scene.elements)}:{},evidence:result?.evidence,sourceLanguage:undefined,explanation:""})
 },
 select:selected=>set({selected}),
 apply:(change,action)=>set(s=>({...change,action,past:[...s.past.slice(-49),snapshot(s)],future:[],explanation:"",
 cache:change.language&&change.language!==s.language?{...s.cache,[s.language]:labels(s.elements)}:s.cache})),
 update:change=>{const s=get();s.apply({elements:s.elements.map(e=>e.id===s.selected?{...e,...change}:e)},"Edited element")},
 step:undo=>set(s=>{const next=(undo?s.past:s.future).at(-1);if(!next)return {};
 return {...next,explanation:"",past:undo?s.past.slice(0,-1):[...s.past,snapshot(s)],future:undo?[...s.future,snapshot(s)]:s.future.slice(0,-1)}}),
 duplicate:()=>{const s=get(),e=s.elements.find(e=>e.id===s.selected);if(!e||s.elements.length>=250)return;
 const id="copy_"+crypto.randomUUID();const line=["line","arrow"].includes(e.kind);
 const move=(v:number)=>Math.min(3000,v+12);
 s.apply({elements:[...s.elements,{...e,id,group:undefined,x:move(e.x),y:move(e.y),a:line?move(e.a):e.a,b:line?move(e.b):e.b}]},"Duplicated element");s.select(id)},
 remove:()=>{const s=get();if(!s.selected||s.elements.length<=1)return;s.apply({elements:s.elements.filter(e=>e.id!==s.selected)},"Deleted element");s.select("")},
 restore:()=>{const r=get().result;if(r)get().apply({elements:r.scene.elements,language:r.language,background:undefined},"Restored reconstruction")}
}));
export function baseElements(items:E[]){
 return items.map(({bold,italic,group,...item})=>{void bold;void italic;void group;return item})
}