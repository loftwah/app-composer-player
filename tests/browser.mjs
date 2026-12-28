import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { render } from "../scripts/build.mjs";
import { origin } from "../scripts/guard.mjs";
const files = render();
const headers = Object.fromEntries(
  files._headers
    .toString()
    .trim()
    .split("\n")
    .slice(1)
    .map((r) => r.trim().split(": ")),
);
const browser = await chromium.launch();
try {
  for (const width of [320, 1024]) {
    const context = await browser.newContext({
      viewport: { width, height: 840 },
    });
    await context.route("**/*", (r) => {
      const url = new URL(r.request().url());
      const key = url.pathname.slice(1) || "index.html";
      if (url.origin !== origin || !Object.hasOwn(files, key)) return r.abort();
      return r.fulfill({
        headers,
        body: files[key],
        contentType: {
          html: "text/html",
          mjs: "text/javascript",
          css: "text/css",
          svg: "image/svg+xml",
        }[key.split(".").pop()],
      });
    });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    await page.goto(origin);
    await page.locator("#previous").click();
    assert.equal(await page.locator("#alias").inputValue(), "Orbit Wren");
    await page.locator("#next").click();
    await page.locator("#next").press("Enter");
    assert.equal(await page.locator("#alias").inputValue(), "Echo Finch");
    assert.equal(await page.locator("#preview-name").innerText(), "Echo Finch");
    assert.equal(await page.locator("#card").isVisible(), false);
    await page.locator("#save").click();
    await page.locator("#manage").waitFor();
    assert.equal(await page.locator("#preview").isVisible(), false);
    const id = await page.locator("#number").innerText();
    await page.reload();
    await page.locator("#card").waitFor();
    assert.equal(await page.locator("#number").innerText(), id);
    assert(
      await page.evaluate(
        () => innerWidth >= document.documentElement.scrollWidth,
      ),
    );
    const pending = page.waitForEvent("download");
    await page.locator("summary").click();
    await page.locator("#export").click();
    const record = JSON.parse(readFileSync(await (await pending).path()));
    assert.deepEqual(record, { v: "player-card/1", name: "Echo Finch", id });
    page.once("dialog", (d) => d.accept());
    await page.locator("#delete").click();
    await page.locator("#card").waitFor({ state: "hidden" });
    await page.locator("#save").click();
    await page.locator("#card").waitFor();
    assert.notEqual(await page.locator("#number").innerText(), id);
    console.log(width, "creation, recovery, export and deletion passed");
    await context.close();
  }
} finally {
  await browser.close();
}
