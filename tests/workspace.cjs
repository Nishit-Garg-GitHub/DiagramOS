const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.route("**/api/reconstruct", route => route.abort());
    await page.goto("http://localhost:3000/");
    await page.waitForFunction(() => document.documentElement.dataset.theme);
    await page.getByRole("button",{name:"Español"}).click();
    await page.getByText("Luz blanca").waitFor();
    await page.getByRole("link",{name:"Try a sample"}).click();
    await page.getByAltText("Selected diagram").waitFor();
    await page.getByRole("button",{name:"Reconstruct",exact:true}).click();
    await page.locator(".error").waitFor();
    await page.setViewportSize({width:1280,height:800});
    const divider = page.getByRole("separator");
    await divider.press("ArrowRight");
    assert.equal(await divider.getAttribute("aria-valuenow"),"55");
    await page.keyboard.press("l");
    await page.locator(".layers").waitFor();
    await page.evaluate(async () => {
      const blob = await (await fetch("/sample.png")).blob();
      const transfer = new DataTransfer();
      transfer.items.add(new File([blob],"dropped.png",{type:"image/png"}));
      document.querySelector("main").dispatchEvent(new DragEvent("drop",{bubbles:true,dataTransfer:transfer}));
    });
    await page.getByText("dropped.png").waitFor();
    assert.equal(await page.locator(".error").count(),0);
    await page.goto("http://localhost:3000/studio?example=water");
    await page.locator("svg.diagram").waitFor();
    await page.getByLabel("Translated label").fill("Retain edits");
    page.once("dialog", d => d.accept());
    await page.getByRole("button",{name:"Reconstruct",exact:true}).click();
    await page.locator(".error").waitFor();
    assert.equal(await page.getByLabel("Translated label").inputValue(),"Retain edits");
    console.log("PASS mobile navigation, resize, shortcuts, drop, recovery and retention");
  } finally {
    await browser.close();
  }
})()