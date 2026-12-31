// Browser-only contract test. Intercept every reconstruction, never spend API quota.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");

async function test() {
  const browser = process.env.FIREFOX
    ? await require("playwright-core").firefox.launch()
    : await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(15000);
    const label = {
      id: "test",
      kind: "text",
      source: "Source",
      text: "Target",
      protected: false,
      x: 20,
      y: 40,
      a: 0,
      b: 0,
      font_size: 18,
      stroke_width: 0,
      stroke: "none",
      fill: "#123456",
    };
    const elements = [
      label,
      {
        ...label,
        id: "math",
        x: 300,
        protected: true,
        source: "a=b",
        text: "a=b",
      },
    ];
    await page.route("**/api/reconstruct", (route) =>
      route.fulfill({
        json: {
          width: 900,
          height: 480,
          language: "English",
          model: "test-only",
          elapsed_ms: 0,
          scene: { elements, notes: ["Browser fixture"] },
          verification: {},
          normalized_image: "/sample.png",
        },
      }),
    );
    await page.goto("http://localhost:3000/studio");
    await page.waitForFunction(() => document.documentElement.dataset.theme);
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    await click("Use sample");
    await page.getByAltText("Selected diagram").waitFor();
    await click("Target language: Hindi");
    await page.getByLabel("Find language").fill("eng");
    await click("English");
    await click("Reconstruct");
    const translation = page.getByLabel("Translated label");
    const edit = "A & B <script>literal</script>";
    await translation.fill(edit);
    await page.getByLabel("X", { exact: true }).fill("300");
    await page.getByText("Overlaps: test / math").waitFor();
    await click("Zoom in");
    await click("a=b");
    assert(await translation.evaluate((node) => node.readOnly));
    const download = (format) => require("./download.cjs")(page, format);
    const svg = await download("SVG");
    const json = JSON.parse(await download("JSON"));
    assert.equal(json.scene.elements[0].source, "Source");
    assert.equal(json.scene.elements[0].text, edit);
    assert.equal(json.scene.elements[0].x, 300);
    assert.deepEqual(json.current_browser_checks.overlap, [["test", "math"]]);
    assert(!("normalized_image" in json));
    assert(
      await page.evaluate(
        ({ svg, edit }) => {
          const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
          const first = doc.querySelector("text");
          return (
            !doc.querySelector("parsererror,image,script") &&
            first?.textContent === edit &&
            first.getAttribute("x") === "300" &&
            doc.documentElement.getAttribute("width") === "900"
          );
        },
        { svg, edit },
      ),
    );
    await click("Source");
    await click("Reset selected");
    assert.equal(await translation.inputValue(), "Target");
    console.log("PASS editor and export contents (test fixture only)");
  } finally {
    await browser.close();
  }
}
test().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
