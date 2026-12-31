// Uses only local CV, the genuine saved sample and browser interactions.
const {firefox}=require("playwright-core");
const assert=require("node:assert/strict");
const fs=require("node:fs/promises");
(async()=>{
 const browser=await firefox.launch();
 try{
 const p=await browser.newPage({viewport:{width:1440,height:940}});
 p.setDefaultTimeout(12000);
 const errors=[];
 p.on("pageerror",e=>errors.push(e.message));
 await p.route("**/api/**",r=>r.request().url().endsWith("/verify")?r.continue():r.abort());
 const click=name=>p.getByRole("button",{name,exact:true}).click();
 const file=async name=>{await click("Export");const [dl]=await Promise.all([p.waitForEvent("download"),p.getByRole("menuitem",{name:"Export "+name}).click()]);return fs.readFile(await dl.path())};
 await p.goto("http://localhost:3000/studio?example=water",{timeout:40000});
 const el=id=>p.locator('[data-element-id="'+id+'"]');
 await el("txt_title").waitFor();await p.waitForTimeout(350);
 await click("Verify source");await p.getByText(/OCR ok/).waitFor();
 await click("Hybrid mode");await p.locator("svg.diagram image").waitFor();
 assert.equal(await p.locator("svg.diagram text").count(),7);
 assert.equal(await p.locator("svg.diagram [data-element-id]").count(),7);
 const hybrid=await file("JSON");
 assert(JSON.parse(hybrid).background.startsWith("data:image/png"));
 assert((await file("SVG")).toString().includes("<image"));
 await click("Undo");await el("box1").waitFor();
 await click("Zoom in");
 const drag=async(node,dx,dy)=>{const b=await node.boundingBox();const x=b.x+b.width/2,y=b.y+b.height/2;await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:6});await p.mouse.up()};
 const x=Number(await el("txt_title").getAttribute("x"));
 const scale=await p.locator("svg.diagram").evaluate(n=>n.getScreenCTM().a);
 await drag(el("txt_title"),21,9);
 const moved=Number(await el("txt_title").getAttribute("x"));
 assert(Math.abs(moved-x-21/scale)<5,"drag transform");
 await click("Undo");assert.equal(Number(await el("txt_title").getAttribute("x")),x);
 await click("Redo");assert.equal(Number(await el("txt_title").getAttribute("x")),moved);
 await click("Fit to panel");await click("box1");
 const width=Number(await el("box1").getAttribute("width"));
 await drag(p.locator("[data-resize]"),12,12);
 assert(Number(await el("box1").getAttribute("width"))>width);
 await click("Undo");
 await el("txt_title").dblclick();await p.waitForFunction(()=>document.activeElement.id==="edit-label");
 await p.getByLabel("Translated label").fill("Edited title");
 await click("Bold");await click("Italic");await click("Duplicate");
 assert.equal(await p.locator("svg.diagram text").count(),8);
 await click("Auto-Fix Layout");
 await p.locator(".props [role=status]").waitFor();
 console.log(await p.locator(".props [role=status]").innerText());
 await click("Delete");assert.equal(await p.locator("svg.diagram text").count(),7);
 const svg=(await file("SVG")).toString();
 assert(!/data-editor|data-resize|<image|<script/.test(svg)&&svg.includes("Edited title")&&svg.includes('font-weight="700"'));
 const png=await file("PNG");assert.equal(png.readUInt32BE(16),1800);assert.equal(png.readUInt32BE(20),960);
 const pdf=await file("PDF");assert.equal(pdf.subarray(0,5).toString(),"%PDF-");
 const txt=await file("Labels");assert(txt.toString().includes("Edited title"));
 const json=await file("JSON");
 assert.equal(JSON.parse(json).scene.elements.length,12);
 console.log("Verified SVG, PNG, PDF, labels, JSON");
 p.on("dialog",d=>d.accept());
 const load=async buffer=>{await p.locator('input[type=file]').setInputFiles({name:"project.json",mimeType:"application/json",buffer});await p.waitForTimeout(550)};
 await load(json);
 assert.equal(await p.getByLabel("Translated label").inputValue(),"Edited title");
 await load(hybrid);await p.locator("svg.diagram image").waitFor();
 await load(Buffer.from(json.toString().replace(/#e0f0e9/gi,"url(bad)")));await p.getByRole("alert").first().waitFor();
 assert.deepEqual(errors,[]);
 console.log("PASS saved result, hybrid, drag, resize, undo/redo, auto-fix, project reopen, invalid color")
 }finally{await browser.close()}
})()