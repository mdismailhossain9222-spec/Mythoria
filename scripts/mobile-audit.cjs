// Mobile audit script — checks for horizontal overflow and small touch targets.
// Usage: node scripts/mobile-audit.cjs <url>
const { chromium } = require("playwright-core");

const url = process.argv[2];
if (!url) { console.error("Usage: node scripts/mobile-audit.cjs <url>"); process.exit(1); }

(async () => {
  const browser = await chromium.launch({
    headless: false,
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--window-size=390,844"],
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: false,
    hasTouch: true,
  });
  const page = await context.newPage();

  const paths = ["/", "/product/spider-man-mask", "/order"];
  for (const path of paths) {
    const page = await context.newPage();
    await page.setViewportSize({ width: 390, height: 844 });
    try {
      const res = await page.goto(url + path, { waitUntil: "networkidle", timeout: 30000 });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(300);
      const metrics = await page.evaluate(() => ({
        innerWidth: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
      }));
      console.log(`\n=== ${path} (HTTP ${res ? res.status() : "unknown"}) ===`);
      console.log(`innerWidth=${metrics.innerWidth} scrollWidth=${metrics.scrollWidth} overflow=${metrics.scrollWidth > metrics.innerWidth + 1 ? "YES" : "no"}`);

      const offenders = await page.evaluate(() => {
        const iw = window.innerWidth;
        const out = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
        let node;
        while ((node = walker.nextNode())) {
          const r = node.getBoundingClientRect();
          if (r.right > iw + 1 || r.left < -1) {
            out.push({ tag: node.tagName, class: node.className || "", id: node.id || "", right: Math.round(r.right), left: Math.round(r.left) });
            if (out.length >= 10) break;
          }
        }
        return out;
      });
      if (offenders.length) {
        console.log("Overflow offenders:");
        offenders.forEach((o) => console.log(`  ${o.tag}.${o.class}#${o.id} right=${o.right} left=${o.left}`));
      } else {
        console.log("No horizontal overflow offenders.");
      }

      const small = await page.evaluate(() => {
        const out = [];
        document.querySelectorAll("a, button, input, select, textarea").forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.height < 40 && r.width > 0 && r.height > 0) {
            out.push({ tag: el.tagName, class: el.className || "", text: el.innerText ? el.innerText.slice(0, 30) : "", h: Math.round(r.height) });
          }
        });
        return out.slice(0, 10);
      });
      if (small.length) {
        console.log("Small interactive elements (<40px tall):");
        small.forEach((o) => console.log(`  ${o.tag}.${o.class} "${o.text}" h=${o.h}`));
      } else {
        console.log("No small interactive elements.");
      }
    } catch (e) {
      console.log(`\n=== ${path} ERROR: ${e.message} ===`);
    }
  }

  await browser.close();
})();
