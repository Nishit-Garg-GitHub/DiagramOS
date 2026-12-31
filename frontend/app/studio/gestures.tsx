import {useRef,useState,useLayoutEffect,type PointerEvent as Pointer,type RefObject} from "react";
import {useEditor} from "./store";
import type {DiagramElement as E} from "../types";
type Drag={id:string;start:DOMPoint;items:E[];resize:boolean;pan?:{node:HTMLElement;left:number;top:number}};
const clamp=(v:number,min=0,max=3000)=>Math.min(max,Math.max(min,Math.round(v*10)/10));
const line=(e:E)=>e.kind==="arrow"||e.kind==="line";
function point(event:Pointer<SVGSVGElement>){
 return new DOMPoint(event.clientX,event.clientY).matrixTransform(event.currentTarget.getScreenCTM()!.inverse())
}
export function useGestures(svg:RefObject<SVGSVGElement|null>,disabled:boolean,inspect:()=>void){
 const drag=useRef<Drag|null>(null);
 const {selected,elements,select,apply}=useEditor();
 const [box,setBox]=useState<DOMRect>(),[guide,setGuide]=useState<{x?:number;y?:number}>({});
 const active=elements.find(e=>e.id===selected);
 useLayoutEffect(()=>{
 const node=svg.current?.querySelector<SVGGraphicsElement>('[data-element-id="'+selected+'"]');
 setBox(node?DOMRect.fromRect(node.getBBox()):undefined);
 },[svg,selected,elements,disabled]);
 function start(event:Pointer<SVGSVGElement>){
 if(disabled||event.button>1)return;
 const target=event.target as Element;
 const resize=target.hasAttribute("data-resize");
 const id=resize?selected:target.closest("[data-element-id]")?.getAttribute("data-element-id")||"";
 const node=event.currentTarget.closest<HTMLElement>(".paper")!;
 const pan=event.button===1||!id;
 if(!pan){select(id);inspect()}else if(event.button===0)select("");
 drag.current={id,start:pan?new DOMPoint(event.clientX,event.clientY):point(event),items:elements,resize,pan:pan?{node,left:node.scrollLeft,top:node.scrollTop}:undefined};
 event.currentTarget.setPointerCapture(event.pointerId);
 }
 function move(event:Pointer<SVGSVGElement>){
 const d=drag.current;if(!d)return;
 if(d.pan){d.pan.node.scrollTo(d.pan.left+d.start.x-event.clientX,d.pan.top+d.start.y-event.clientY);return}
 const p=point(event),item=d.items.find(e=>e.id===d.id);if(!item)return;
 let dx=p.x-d.start.x,dy=p.y-d.start.y;
 const g:{x?:number;y?:number}={};
 if(!d.resize&&!event.altKey){
 const near=(key:"x"|"y",v:number)=>d.items.find(e=>e.id!==d.id&&Math.abs(e[key]-v)<4)?.[key];
 g.x=near("x",item.x+dx);g.y=near("y",item.y+dy);
 if(g.x!==undefined)dx=g.x-item.x;if(g.y!==undefined)dy=g.y-item.y;
 }
 setGuide(g);
 useEditor.setState({elements:d.items.map(e=>{
 if(e.id!==item.id&&(d.resize||!item.group||item.group!==e.group))return e;
 if(d.resize)return e.kind==="text"?{...e,font_size:clamp(e.font_size+dx/3,8,100)}:{...e,a:clamp(e.a+dx,line(e)?0:1),b:clamp(e.b+dy,line(e)?0:1)};
 return {...e,x:clamp(e.x+dx),y:clamp(e.y+dy),...(line(e)?{a:clamp(e.a+dx),b:clamp(e.b+dy)}:{})}
 })});
 }
 function finish(cancel=false){
 const d=drag.current;drag.current=null;setGuide({});
 if(!d||d.pan)return;
 const next=useEditor.getState().elements;
 if(next!==d.items){useEditor.setState({elements:d.items});if(!cancel)apply({elements:next},d.resize?"Resized":"Moved")}
 }
 const events={onPointerDown:start,onPointerMove:move,onPointerUp:()=>finish(),onPointerCancel:()=>finish(true),onLostPointerCapture:()=>finish(),onDoubleClick:()=>{
 if(useEditor.getState().elements.find(e=>e.id===useEditor.getState().selected)?.kind==="text"){inspect();requestAnimationFrame(()=>document.querySelector<HTMLTextAreaElement>("#edit-label")?.select())}
 }};
 const overlay=!disabled&&active&&box&&<g data-editor="true" stroke="#4f46e5" fill="none" pointerEvents="none">
 <rect x={box.x-3} y={box.y-3} width={box.width+6} height={box.height+6} vectorEffect="non-scaling-stroke" strokeDasharray="5 3"/>
 {guide.x!==undefined&&<line x1={guide.x} x2={guide.x} y2="100%" strokeWidth="2"/>}
 {guide.y!==undefined&&<line y1={guide.y} y2={guide.y} x2="100%" strokeWidth="2"/>}
 <rect data-resize="true" x={(line(active)?active.a:box.right)-7} y={(line(active)?active.b:box.bottom)-7} width="15" height="15" fill="white" strokeWidth="3" pointerEvents="all" cursor="nwse-resize"/>
 </g>;
 return {events,overlay}
}