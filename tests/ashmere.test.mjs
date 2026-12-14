/**
 * Ashmere, Episode 1. Rules, then a headless play of Standard and Very Hard
 * from the title to the dawn summary, plus a mobile viewport.
 *
 *   node tests/ashmere.test.mjs
 */
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { setTimeout as sleep } from "node:timers/promises";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function rules() {
  const context = { console, globalThis };
  vm.createContext(context);
  vm.runInContext(readFileSync(new URL("../ashmere/story.js", import.meta.url), "utf8"), context);
  assert(context.globalThis.ASH.selfCheck() === true, "selfCheck");
  const src = readFileSync(new URL("../ashmere/story.js", import.meta.url), "utf8")
    + readFileSync(new URL("../ashmere/index.html", import.meta.url), "utf8")
    + readFileSync(new URL("../ashmere/WALKTHROUGH.md", import.meta.url), "utf8")
    + readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert(!/[\u2014\u2013]/.test(src), "em dash or en dash in player-facing files");
  assert(src.includes('href="ashmere/"'), "index links the episode");
  console.log("rules ok");
}

function startServer() {
  return spawn("python3", ["-m", "http.server", "8765", "--bind", "127.0.0.1"], {
    cwd: ROOT,
    stdio: "ignore",
  });
}

async function waitUp() {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch("http://127.0.0.1:8765/ashmere/");
      if (r.ok) return;
    } catch (e) {}
    await sleep(150);
  }
  throw new Error("server did not start");
}

function track(page, bag) {
  page.on("pageerror", (e) => bag.push("pageerror: " + e.message));
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const t = msg.text();
    if (/favicon|AudioContext|autoplay|net::ERR/i.test(t)) return;
    bag.push("console: " + t);
  });
}

async function fit(page) {
  const n = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (n > 1) {
    const scene = await page.locator("#app").getAttribute("data-scene");
    throw new Error("horizontal overflow " + n + " at " + scene);
  }
}

async function scene(page) {
  return page.locator("#app").getAttribute("data-scene");
}

async function click(page, selector) {
  const loc = page.locator(selector).first();
  try {
    await loc.waitFor({ state: "visible", timeout: 5000 });
  } catch (e) {
    const text = await page.locator("#app").innerText();
    throw new Error("missing " + selector + " at " + (await scene(page)) + "\n" + text.slice(0, 700));
  }
  await loc.click();
}

async function choose(page, id) {
  const before = await scene(page);
  await click(page, `[data-choice="${id}"]`);
  await page.waitForFunction((b) => document.querySelector("#app").dataset.scene !== b, before, { timeout: 5000 });
  await fit(page);
}

async function finish(page, act) {
  const before = await scene(page);
  await click(page, `[data-act="${act}"]`);
  await page.waitForFunction((b) => document.querySelector("#app").dataset.scene !== b, before, { timeout: 5000 });
  await fit(page);
}

async function digits(page, code) {
  for (const ch of code) await click(page, `[data-digit="${ch}"]`);
  await click(page, '[data-act="code-enter"]');
}

async function pack(page) {
  for (const id of ["glucose", "water", "torch", "bandages", "beans"]) {
    await click(page, `[data-plus="${id}"]`);
  }
  await finish(page, "pack");
}

async function nave(page, dirs) {
  for (const d of dirs) await click(page, `[data-dir="${d}"]`);
  await finish(page, "nave-done");
}

async function generator(page, hard) {
  await fit(page);
  if (hard) {
    await click(page, '[data-act="fuel-along"]');
    await click(page, '[data-act="choke"]');
    await click(page, '[data-act="bleed"]');
    await click(page, '[data-act="bleed"]');
  } else {
    await click(page, '[data-act="prime"]');
    await click(page, '[data-act="drain"]');
    await click(page, '[data-act="fuel"]');
    await click(page, '[data-act="choke"]');
  }
  await click(page, '[data-act="glow"]');
  await click(page, '[data-act="start"]');
  await finish(page, "gen-done");
}

async function pharmacy(page, hard) {
  await fit(page);
  if (hard) {
    await digits(page, "5823");
    const msg = await page.locator(".msg").innerText();
    assert(/stays shut|sticker/i.test(msg), "hard should reject the standard code: " + msg);
  }
  await digits(page, hard ? "1146" : "5823");
  await finish(page, "pharm-done");
}

async function radio(page) {
  await fit(page);
  await click(page, '[data-preset="olave"]');
  await finish(page, "radio-done");
}

async function signal(page, levers) {
  await fit(page);
  if (levers[0] === "2" && levers.length === 2) {
    await click(page, '[data-lever="4"]');
    const msg = await page.locator(".msg").innerText();
    assert(/locked/i.test(msg), "lever 4 should lock: " + msg);
  }
  for (const n of levers) await click(page, `[data-lever="${n}"]`);
  await finish(page, "signal-done");
}

async function play(page, hard) {
  await page.goto("http://127.0.0.1:8765/ashmere/", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "domcontentloaded" });
  await fit(page);
  if (hard) await click(page, '[data-diff="hard"]');
  await click(page, '[data-act="begin"]');
  await page.waitForFunction(() => document.querySelector("#app").dataset.scene === "intro");
  await fit(page);

  const open = hard
    ? ["next", "next", "next", "alarm", "next", "next", "lie", "next"]
    : ["next", "next", "next", "door", "next", "next", "truth", "next"];
  for (const id of open) await choose(page, id);
  assert((await scene(page)) === "generator", await scene(page));
  await generator(page, hard);

  if (hard) {
    assert((await scene(page)) === "maeve_notes", await scene(page));
    await choose(page, "double");
    await choose(page, "next");
    await choose(page, "seal");
    await choose(page, "next");
    await choose(page, "harsh");
  } else {
    assert((await scene(page)) === "gen_done", await scene(page));
    await choose(page, "next");
    await choose(page, "open");
    await choose(page, "next");
    await choose(page, "shove");
    await choose(page, "next");
    await choose(page, "comfort");
  }
  await choose(page, "next");
  await choose(page, "next");
  await choose(page, hard ? "scaffold" : "bakery");
  assert((await scene(page)) === "pharmacy", await scene(page));
  await pharmacy(page, hard);
  await choose(page, hard ? "loot" : "cover");
  await choose(page, hard ? "pass" : "ask");
  await choose(page, hard ? "name" : "honest");
  assert((await scene(page)) === "cellar", await scene(page));
  await pack(page);
  await choose(page, "next");
  assert((await scene(page)) === "radio", await scene(page));
  await radio(page);
  await choose(page, hard ? "riot" : "report");
  if (hard) await choose(page, "confess");
  await choose(page, "next");
  await choose(page, "next");
  await choose(page, hard ? "refuse" : "promise");
  assert((await scene(page)) === "nave", await scene(page));
  const dirs = hard
    ? ["E", "E", "E", "E", "W", "W", "N", "N", "W", "N", "N", "E", "E"]
    : ["E", "E", "N", "N", "N", "N"];
  await nave(page, dirs);
  await choose(page, hard ? "leavebook" : "carry");
  assert((await page.locator("#timebar").count()) === 0, "timer running on the bell story page");
  await choose(page, "next");
  assert((await page.locator("#timebar").count()) === 1, "bell choice page has no timer");
  await choose(page, hard ? "cut" : "ring");
  if (hard) {
    const body = await page.locator("#app").innerText();
    assert(/bolts from this side/i.test(body), "Ivy should stay\n" + body.slice(0, 400));
  }
  await choose(page, "next");
  await choose(page, "next");
  await choose(page, "next");
  assert((await scene(page)) === "signal", await scene(page));
  await signal(page, hard ? ["2", "1", "5", "4"] : ["2", "4"]);
  await choose(page, "next");
  assert((await scene(page)) === "climax", await scene(page));
  const both = await page.locator('[data-choice="both"]').count();
  assert(hard ? both === 0 : both === 1, "wedge button hard=" + hard + " count=" + both);
  await choose(page, hard ? "noah" : "both");
  await choose(page, "next");
  await choose(page, "next");
  assert((await scene(page)) === "summary", await scene(page));
  const end = await page.locator("#app").innerText();
  assert(/only your choices/i.test(end), "summary note");
  assert(/The Coach/i.test(end), "episode 2 title");
  if (hard) {
    assert(/sealed the sluice/i.test(end), "seal recorded");
    assert(/Noah Briggs is alive/i.test(end), "noah lives");
    assert(/did not come down/i.test(end), "ivy stayed");
    assert(/no warning/i.test(end), "farm unwarned");
    assert(/Callum Reed died/i.test(end), "callum dead");
  } else {
    assert(/truth about bay two/i.test(end), "truth recorded");
    assert(/wedge the wheel/i.test(end), "both recorded");
    assert(/Noah Briggs is alive/i.test(end), "noah lives");
    assert(/Jonah Hart is alive/i.test(end), "jonah lives");
    assert(/came to the crossing/i.test(end), "ivy came");
    assert(/rang the bell|chance to hear/i.test(end), "bell");
    assert(/arm is clean/i.test(end), "maeve clean");
  }
  const tall = await page.locator("[data-choice], [data-act='again']").first().evaluate((n) => n.getBoundingClientRect().height);
  assert(tall >= 44, "touch target " + tall);
}

async function silence(page) {
  await page.goto("http://127.0.0.1:8765/ashmere/", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "domcontentloaded" });
  await click(page, '[data-act="begin"]');
  await choose(page, "next");
  await choose(page, "next");
  assert((await scene(page)) === "bay", await scene(page));
  assert((await page.locator("#timebar").count()) === 0, "timer on the bay story page");
  await choose(page, "next");
  assert((await scene(page)) === "bay_go", await scene(page));
  assert((await page.locator("#timebar").count()) === 1, "choice page has no timer");
  await page.waitForFunction(() => /You do not move/.test(document.body.innerText), null, { timeout: 15000 });
  assert((await scene(page)) === "corridor", await scene(page));
  const saved = await page.evaluate(() => localStorage.getItem("ashmere_ep1_v1"));
  assert(saved && saved.includes("froze"), "silence saved");
}

async function resume(page) {
  await page.goto("http://127.0.0.1:8765/ashmere/", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "domcontentloaded" });
  await click(page, '[data-act="begin"]');
  await choose(page, "next");
  await choose(page, "next");
  await choose(page, "next");
  await choose(page, "door");
  assert((await scene(page)) === "corridor", await scene(page));
  await page.reload({ waitUntil: "domcontentloaded" });
  await click(page, '[data-act="continue"]');
  await page.waitForFunction(() => document.querySelector("#app").dataset.scene === "corridor");
  const diff = await page.locator("#app").getAttribute("data-diff");
  assert(diff === "std", diff);
}

async function browser() {
  const loaded = await import("playwright-core").catch(() => import("/tmp/pwcore/node_modules/playwright-core/index.js"));
  const { chromium } = loaded.chromium ? loaded : loaded.default;
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"],
  });
  const bag = [];
  try {
    const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
    const desk = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const m = await mobile.newPage();
    const d = await desk.newPage();
    track(m, bag);
    track(d, bag);
    await play(m, false);
    const m2 = await mobile.newPage();
    track(m2, bag);
    await play(m2, true);
    await d.goto("http://127.0.0.1:8765/ashmere/", { waitUntil: "domcontentloaded" });
    const wide = await d.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert(wide <= 1, "desktop overflow " + wide);
    const s = await mobile.newPage();
    track(s, bag);
    await silence(s);
    const r = await mobile.newPage();
    track(r, bag);
    await resume(r);
    await d.setViewportSize({ width: 390, height: 844 });
    await d.goto("http://127.0.0.1:8765/", { waitUntil: "domcontentloaded" });
    const home = await d.locator('a[href="ashmere/"]').innerText();
    assert(/Stuck Bell/.test(home), home);
    const over = await d.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert(over <= 1, "index overflow " + over);
  } finally {
    await browser.close();
  }
  assert(bag.length === 0, bag.join("\n"));
  console.log("browser ok");
}

rules();
const child = startServer();
try {
  await waitUp();
  await browser();
} finally {
  child.kill();
}
console.log("ashmere ok");
