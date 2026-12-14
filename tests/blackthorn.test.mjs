/**
 * Logic checks plus a headless play-through of Part 2 and Part 3,
 * Standard and Very Hard, from the title screen to the right accusation.
 *
 *   NODE_PATH=/tmp/pw/node_modules node tests/blackthorn.test.mjs
 */
const { chromium } = await import("playwright").catch(() => import("/tmp/pw/node_modules/playwright/index.mjs"));
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function logic() {
  assert(4 * 120 === 480 && 480 > 40, "safe tariff");
  const slip = [4, 3, 5, 6, 2, 10, 1, 5, 4, 3, 2];
  const corrected = slip.reduce((a, b) => a + b, 0) - 10 + 8;
  assert(corrected === 43 && 50 - corrected === 7, "tray");
  const signs = ["crescent", "star", "anchor", "plain", "flared", "diamond"];
  assert(signs[(11 - 1) % 6] === "flared", "token day 11");
  const flared = [];
  for (let d = 8; d <= 13; d++) if (signs[(d - 1) % 6] === "flared") flared.push(d);
  assert(flared.length === 1 && flared[0] === 11, "token week");
  assert(10 * 60 + 12 - 12 === 10 * 60 && 6 * 5 === 30, "tide");
  assert(2 * 20 - 6 - (20 + 11) === 3, "scruples");
  const words = (line) => line.split(/\s+/).map((w) => w.replace(/[^a-z]/gi, "")).filter((w) => w.length > 3);
  assert(words("dulls the victim as a marsh mist dulls")[2] === "marsh", "ledger");
  assert(words("the lamps. A theatre surgeon may procure it")[1] === "theatre", "ledger theatre");
  assert(words("a nurse, a valet or a steward, who")[2] === "steward", "restored");
  assert(11 * 60 + 11 - 3 * 2 === 11 * 60 + 5 && 12 / 3 === 4, "watch and stone");
  assert(19 * 100 + 46 === 1946, "desk");
  const fwd = (ch) => (ch === "Z" ? "A" : String.fromCharCode(ch.charCodeAt(0) + 1));
  assert(fwd("G") + fwd("Z") === "HA" && 80 + 120 === 200, "initials");
  const lines = [
    "Your chair faces the sea tonight",
    "Abney never signs in ink",
    "Bring every paper to the board",
    "Never. Even the cousin knows",
    "Yes the lamp was out",
  ].map((s) => s.split(" "));
  const pairs = [[2, 1], [3, 1], [4, 1], [4, 2], [5, 1]];
  const initials = pairs.map(([l, w]) => lines[l - 1][w - 1][0]).join("");
  assert(initials === "ABNEY", initials);
  assert(9 * 60 + 145 === 11 * 60 + 25, "committee door");
  assert(2 * 60 + 18 - 8 === 2 * 60 + 10, "fast clock");
  console.log("logic ok");
}

function startServer() {
  const child = spawn("python3", ["-m", "http.server", "8765", "--bind", "127.0.0.1"], {
    cwd: "/workspace",
    stdio: "ignore",
  });
  return child;
}

async function waitUp() {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch("http://127.0.0.1:8765/");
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
    if (/favicon|AudioContext|autoplay/i.test(t)) return;
    bag.push("console: " + t);
  });
}

async function overflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

async function skipToHall(page) {
  await page.getByRole("button", { name: "Skip prologue" }).click();
  await page.getByRole("heading", { name: /London, January 1894|Scarborough, February 1894/ }).waitFor();
}

function loose(s) {
  return new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/'/g, "."), "i");
}

async function openRoom(page, name) {
  await page.locator("button.room", { hasText: loose(name) }).click();
  await page.locator(".hs").first().waitFor();
  const n = await page.locator(".hs").count();
  for (let i = 0; i < n; i++) {
    await page.locator(".hs").nth(i).click({ force: true });
    const modal = page.locator("#modal button");
    if (await modal.count()) await modal.click();
  }
  if (await page.locator("#modal button").count()) await page.locator("#modal button").click();
}

async function leaveSolve(page) {
  const turn = page.getByRole("button", { name: "The case turns..." });
  if (await turn.count()) {
    await turn.click();
    await page.getByRole("button", { name: "Continue" }).click();
    return;
  }
  await page.getByRole("button", { name: /Back to / }).click();
}

async function solveRoom(page, room) {
  await openRoom(page, room.name);
  await page.getByRole("button", { name: /Examine the puzzle/ }).click();
  if (room.wrong) {
    await page.locator("#ans").fill(room.wrong);
    await page.getByRole("button", { name: "Submit" }).click();
    await page.locator("#msg").waitFor();
    const msg = await page.locator("#msg").innerText();
    assert(/not quite|not it|^✗/i.test(msg), "expected a wrong-answer line, got " + msg);
  }
  if (room.pick) {
    await page.locator(".opts button", { hasText: room.pick }).click();
  } else {
    await page.locator("#ans").fill(room.answer);
    await page.getByRole("button", { name: "Submit" }).click();
  }
  await page.getByRole("heading", { name: /Solved/ }).waitFor();
  await leaveSolve(page);
}

async function catchLies(page, people) {
  await page.getByRole("button", { name: "🗣️ People" }).click();
  for (const [who, clues] of people) {
    await page.getByRole("button", { name: loose("Question " + who) }).click();
    for (const clue of clues) {
      await page.getByRole("button", { name: /Challenge: present evidence/ }).click();
      const btn = page.locator("button.ev", { hasText: loose(clue) });
      assert(await btn.count(), "missing evidence button: " + clue + " for " + who);
      await btn.first().click();
      await page.locator(".caught").first().waitFor();
    }
    await page.getByRole("button", { name: "🗣️ People" }).click();
  }
}

async function accuse(page, who, motive, means, opp) {
  await page.getByRole("button", { name: "Scarborough" }).count().then(() => {});
  const hallBtn = page.getByRole("button", { name: /London|Scarborough/ }).first();
  if (await page.locator("button.room").count() === 0) await hallBtn.click();
  await page.getByRole("button", { name: "⚖️ Accuse" }).click();
  await page.getByRole("button", { name: loose("Accuse " + who) }).click();
  for (const clue of [motive, means, opp]) {
    await page.locator("button.ev", { hasText: loose(clue) }).first().click();
  }
  await page.getByRole("button", { name: "Make the accusation" }).click();
  await page.getByRole("heading", { name: "Case Closed" }).waitFor();
}

const P2STD = [
  { name: "The Black Museum", answer: "marsh", wrong: "pike" },
  { name: "The Temple Stairs", answer: "10:30" },
  { name: "Harley Street", answer: "1890", wrong: "1889" },
  { name: "The Tantalus Club", pick: "Sir Julian Vane" },
  { name: "St Lazarus Theatre", answer: "7" },
  { name: "Kell's Den", pick: "Thursday" },
  { name: "Lane's Pharmacy", pick: "W. Stewart" },
  { name: "14 Campden Hill", pick: "Mr Crowe" },
];
const P2HARD = [
  { name: "The Black Museum", answer: "marsh", wrong: "hale" },
  { name: "The Temple Stairs", answer: "10:30", wrong: "10:12" },
  { name: "Harley Street", answer: "1889", wrong: "1890" },
  { name: "The Tantalus Club", answer: "Vane", wrong: "Hartley" },
  { name: "St Lazarus Theatre", answer: "7", wrong: "5" },
  { name: "Kell's Den", answer: "Thursday", wrong: "Friday" },
  { name: "Lane's Pharmacy", answer: "W. Stewart", wrong: "Abney" },
  { name: "14 Campden Hill", answer: "Crowe", wrong: "Wren" },
];
const P2LIES = [
  ["Dr Hale", ["The Ledger Decoded", "Clinic Card"]],
  ["Sir Julian Vane", ["The Porter's Book"]],
  ["Hester Kell", ["Kell's Token", "The Thursday Token"]],
  ["Thomas Lane", ["The Register Entries"]],
  ["Edmund", ["The Porter's Book", "Marsh's Fee Book"]],
  ["Mr Crowe", ["Mrs Pell's Account", "The Restored Entry", "The Steward's Dates"]],
];

const P3STD = [
  { name: "King's Cross", answer: "7:50", wrong: "9:55" },
  { name: "The Sea Wall", answer: "4", wrong: "5" },
  { name: "Keene's Room", answer: "0750", wrong: "1946" },
  { name: "The Board Room", pick: "Mrs Helen Abney" },
  { name: "The Dispensary", answer: "3", wrong: "10" },
  { name: "The Women's Wing", pick: "Agnes Crowe" },
  { name: "The Esplanade", pick: "Albion Street" },
  { name: "The Committee Parlour", answer: "Abney", wrong: "Abel" },
];
const P3HARD = [
  { name: "King's Cross", answer: "7:50", wrong: "2:18" },
  { name: "The Sea Wall", answer: "11:05 stone 4", wrong: "11:11 stone 4" },
  { name: "Keene's Room", answer: "1946", wrong: "0746" },
  { name: "The Board Room", answer: "200", wrong: "80" },
  { name: "The Dispensary", answer: "3", wrong: "10" },
  { name: "The Women's Wing", answer: "11:25", wrong: "12:30" },
  { name: "The Esplanade", answer: "8", wrong: "9" },
  { name: "The Committee Parlour", answer: "Abney", wrong: "Never" },
];
const P3LIES = [
  ["Dr Harrow", ["The Visitors' Slip", "Three Grains Short"]],
  ["Captain Keene", ["The Mail Ticket"]],
  ["Nurse Pell", ["Pell's Midnight"]],
  ["Mr Abel", ["Abel's Private Account", "The York Bill"]],
  ["Agnes Crowe", ["The Garden Book"]],
  ["Mrs Abney", ["The Telegraph Carbon", "Keene's Letter", "The Maid's Account"]],
];

async function play(browser, url, hard, rooms, lies, killer, slots, errors) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  track(page, errors);
  await page.goto(url, { waitUntil: "domcontentloaded" });
  assert((await overflow(page)) < 4, url + " title overflow");
  if (hard) await page.locator('button[data-a="hard"]').click();
  else await page.locator('button[data-a="std"]').click();
  await page.locator('button[data-f="newgame"]').click();
  await skipToHall(page);
  const pill = await page.locator(".pill").first().innerText();
  assert(pill === (hard ? "Very Hard" : "Standard"), "pill " + pill);
  for (const room of rooms) await solveRoom(page, room);
  if (url.includes("blackthorn2")) {
    await openRoom(page, "The Black Museum");
    await page.waitForTimeout(500);
    if (await page.locator("#modal button").count()) await page.locator("#modal button").click();
    await page.getByRole("button", { name: /London/ }).click();
  }
  await catchLies(page, lies);
  await accuse(page, killer, slots[0], slots[1], slots[2]);
  if (url.includes("blackthorn2")) {
    assert(await page.locator('a[href="../blackthorn3/"]').count(), "part 3 link missing");
  }
  await page.close();
}

async function mobile(browser, errors) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  track(page, errors);
  await page.goto("http://127.0.0.1:8765/blackthorn3/", { waitUntil: "domcontentloaded" });
  assert((await overflow(page)) < 4, "mobile title overflow " + (await overflow(page)));
  await page.locator('button[data-f="newgame"]').click();
  await skipToHall(page);
  assert((await overflow(page)) < 4, "mobile hall overflow");
  await openRoom(page, "King's Cross");
  await page.getByRole("button", { name: /Examine the puzzle/ }).click();
  assert((await overflow(page)) < 8, "mobile puzzle overflow " + (await overflow(page)));
  await page.locator("#ans").fill("7:50");
  await page.getByRole("button", { name: "Submit" }).click();
  await page.getByRole("heading", { name: /Solved/ }).waitFor();
  await page.getByRole("button", { name: "Back to Scarborough" }).click();
  await page.getByRole("button", { name: "🗣️ People" }).click();
  await page.getByRole("button", { name: loose("Question Mrs Abney") }).click();
  assert((await overflow(page)) < 4, "mobile talk overflow");
  await page.close();
}

async function hub(browser, errors) {
  const page = await browser.newPage();
  track(page, errors);
  await page.goto("http://127.0.0.1:8765/", { waitUntil: "domcontentloaded" });
  for (const href of ["blackthorn/", "blackthorn2/", "blackthorn3/", "blackthorn-rpg/"]) {
    const a = page.locator(`a[href="${href}"]`);
    assert(await a.count(), "missing hub link " + href);
    const res = await page.request.get("http://127.0.0.1:8765/" + href);
    assert(res.ok(), href + " " + res.status());
  }
  const text = await page.locator("body").innerText();
  assert(/Very Hard/.test(text) && /Quiet Account/.test(text), "hub copy");
  await page.close();
}

logic();
const server = startServer();
const errors = [];
try {
  await waitUp();
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  await hub(browser, errors);
  await play(browser, "http://127.0.0.1:8765/blackthorn2/", false, P2STD, P2LIES, "Mr Crowe", ["The Steward's Dates", "The Flask", "Mrs Pell's Account"], errors);
  console.log("part 2 standard closed");
  await play(browser, "http://127.0.0.1:8765/blackthorn2/", true, P2HARD, P2LIES, "Mr Crowe", ["The Steward's Dates", "The Flask", "Mrs Pell's Account"], errors);
  console.log("part 2 very hard closed");
  await play(browser, "http://127.0.0.1:8765/blackthorn3/", false, P3STD, P3LIES, "Mrs Abney", ["Keene's Letter", "Ivy on the Cuff", "The Maid's Account"], errors);
  console.log("part 3 standard closed");
  await play(browser, "http://127.0.0.1:8765/blackthorn3/", true, P3HARD, P3LIES, "Mrs Abney", ["Keene's Letter", "Ivy on the Cuff", "The Maid's Account"], errors);
  console.log("part 3 very hard closed");
  await mobile(browser, errors);
  console.log("mobile ok");
  await browser.close();
  if (errors.length) {
    console.error(errors.join("\n"));
    process.exitCode = 1;
  } else console.log("no console errors");
} finally {
  server.kill();
}
