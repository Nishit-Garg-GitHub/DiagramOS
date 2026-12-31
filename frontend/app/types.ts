export type ElementKind = "rect"|"ellipse"|"line"|"arrow"|"text";
export type DiagramElement = {
  id:string; kind:ElementKind; x:number; y:number; a:number; b:number;
  stroke:string; fill:string; stroke_width:number; font_size:number;
  source:string; text:string; protected:boolean; bold?:boolean; italic?:boolean; group?:string;
};
export type Scene = {elements:DiagramElement[];notes:string[]};
export type Result = {
  evidence?:Evidence;
  width:number;height:number;language:string;scene:Scene;model:string;
  elapsed_ms:number;sharpness:number;usage:Record<string,unknown>;
  verification:{element_count:number;label_count:number;protected_count:number;
    estimated_outside_ids:string[];estimated_overlaps:string[][];method:string};
  normalized_image:string;
};
export type Evidence={
  classification:string; anchors:Record<string,string>;
  issues:{message:string;element_id?:string}[];
  edges:{id:string;from:string|null;to:string|null;directed:boolean}[];
  ocr:{engine:string;status:string;labels:{text:string;element_id?:string|null;bbox:number[]}[]};
  shapes:unknown[];lines:number[][];arrows:number[][];
};
