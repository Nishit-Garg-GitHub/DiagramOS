const fs = require("node:fs/promises");
module.exports = async function exportFile(page, format) {
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("menuitem", { name: "Export " + format }).click(),
  ]);
  if (file.suggestedFilename() !== "diagram." + format.toLowerCase())
    throw Error("Unexpected file name");
  const url = file.url();
  // Read the exact exported blob before object URL cleanup, even on machines with disk issues.
  const text = await page.evaluate(
    async (url) => (await fetch(url)).text(),
    url,
  );
  const failure = await file.failure();
  if (failure) {
    if (!process.env.ALLOW_BLOB_ONLY)
      throw Error("Browser download " + failure);
    console.warn(
      format + " browser save " + failure + "; checking generated blob only",
    );
    return text;
  }
  return fs.readFile(await file.path(), "utf8");
};
