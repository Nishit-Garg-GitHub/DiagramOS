const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const browser = process.env.FIREFOX
    ? await require("playwright-core").firefox.launch()
    : await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(12000);
    const failures = [];
    page.on("pageerror", (e) => failures.push(e.message.slice(0, 120)));
    await page.route("**/api/reconstruct", (r) => r.abort());
    for (const path of [
      "",
      "studio?example=water",
      "studio",
      "examples",
      "evaluation",
      "technology",
      "docs",
    ]) {
      const res = await page.goto("http://localhost:3000/" + path, {
        timeout: 50000,
      });
      assert.equal(res.status(), 200);
      await page.waitForFunction(() => document.documentElement.dataset.theme);
      if (path.includes("water")) await page.locator("svg.diagram").waitFor();
      await page.evaluate(() => document.fonts.ready);
      for (const width of [1440, 1280, 1024, 390]) {
        await page.setViewportSize({ width, height: 900 });
        await page.waitForTimeout(180);
        if (
          await page.evaluate(
            () => document.documentElement.scrollWidth > innerWidth + 1,
          )
        )
          failures.push([path, width, "overflow"]);
        await page.screenshot({
          path:
            "results/" + (process.env.FIREFOX ? "firefox-" : "") +
            (path.replace("?example=", "-") || "home") +
            width +
            ".png",
        });
      }
      console.log(path || "home", "checked");
      await page.setViewportSize({ width: 1440, height: 900 });
      if (path === "evaluation") {
        await page
          .locator("input")
          .setInputFiles({
            name: "fixture.csv",
            mimeType: "text/csv",
            buffer: Buffer.from(
              "image_id,status,latency_ms\na,ok,10\nb,error,20",
            ),
          });
        await page.getByText("15 ms").waitFor();
      }
      if (path === "technology") {
        await page.getByRole("button", { name: "Normalize" }).click();
        await page.getByText("Pillow + OpenCV").waitFor();
      }
      if (path.includes("water")) {
        const click = (name) =>
          page.getByRole("button", { name, exact: true }).click();
        await click("Compare");
        await page.getByLabel("Original image percentage").fill("30");
        await click("Side by side");
        await click("Dark theme");
        await page.waitForTimeout(400);
        await page.screenshot({ path: process.env.FIREFOX ? "results/firefox-dark.png" : "results/dark.png" });
        await click("Light theme");
        await page.getByLabel("Translated label").fill("Edited");
        for (const ext of ["SVG", "JSON"]) {
          const data = await require("./download.cjs")(page, ext);
          assert(
            data.includes("Edited") &&
              data.includes("Q = A v") &&
              !data.includes("base64"),
          );
        }
      }
    }
    assert.deepEqual(failures, []);
  } finally {
    await browser.close();
  }
})();
