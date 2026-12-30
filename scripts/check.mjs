// Repository consistency checks for Shadow Boxing.
// Run locally:  node scripts/check.mjs
// Runs in CI before every deploy (see .github/workflows/deploy.yml).
// Fails with a non-zero exit code and a plain-language reason.
import { readFileSync, readdirSync, existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const failures = [];
const fail = (msg) => failures.push(msg);

// --- 1. Syntax of the inline script in index.html and of sw.js ---
const html = readFileSync(join(root, "index.html"), "utf8");
const tmp = mkdtempSync(join(tmpdir(), "sb-check-"));
const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join("\n");
if (!inline.trim()) fail("index.html: no inline <script> found");
const inlinePath = join(tmp, "inline.js");
writeFileSync(inlinePath, inline);
for (const [label, path] of [["index.html inline script", inlinePath], ["sw.js", join(root, "sw.js")]]) {
  try { execFileSync(process.execPath, ["--check", path], { stdio: "pipe" }); }
  catch (e) { fail(`${label}: syntax error\n${e.stderr?.toString() || e.message}`); }
}

// --- 2. audio/manifest.json is the single source of truth for audio ---
const manifest = JSON.parse(readFileSync(join(root, "audio", "manifest.json"), "utf8"));
const manifestFiles = Object.keys(manifest.files || {});
if (!manifestFiles.length) fail("audio/manifest.json: \"files\" map is empty");
for (const name of manifestFiles) {
  if (!existsSync(join(root, "audio", name))) fail(`audio/manifest.json lists ${name}, but the file is missing from audio/`);
}
for (const name of readdirSync(join(root, "audio"))) {
  if (name.endsWith(".mp3") && !manifestFiles.includes(name)) {
    fail(`audio/${name} exists but is not listed in audio/manifest.json (add it there — it is the single source of truth)`);
  }
}

// --- 3. Every file referenced by AUDIO_FILES in index.html is in the manifest ---
const afMatch = html.match(/const AUDIO_FILES=\{([^}]*)\}/);
if (!afMatch) fail("index.html: AUDIO_FILES map not found");
else {
  for (const m of afMatch[1].matchAll(/'([^']+\.mp3)'/g)) {
    if (!manifestFiles.includes(m[1])) fail(`index.html AUDIO_FILES references ${m[1]}, which is not in audio/manifest.json`);
  }
}

// --- 4. sw.js must not hardcode the audio list again ---
const sw = readFileSync(join(root, "sw.js"), "utf8");
if (!sw.includes("audio/manifest.json")) fail("sw.js: does not read audio/manifest.json (single-source design broken)");
if (/\.mp3/.test(sw)) fail("sw.js: contains a hardcoded .mp3 name — the audio list must live only in audio/manifest.json");

// --- 5. Generator smoke test: sampled from the app's own selfTest criteria ---
try {
  const start = inline.indexOf("const STRIKES=");
  const endMarker = "window.ShadowBoxing=";
  const end = inline.indexOf(endMarker);
  if (start < 0 || end < 0) throw new Error("generator segment not found in inline script");
  let segment = inline.slice(start, inline.indexOf(";", end) + 1);
  const bcStart = inline.indexOf("function boxingCode(");
  if (bcStart < 0) throw new Error("boxingCode not found");
  let depth = 0, bcEnd = -1;
  for (let i = inline.indexOf("{", bcStart); i < inline.length; i++) {
    if (inline[i] === "{") depth++;
    else if (inline[i] === "}" && --depth === 0) { bcEnd = i + 1; break; }
  }
  segment += "\n" + inline.slice(bcStart, bcEnd);
  const driver = `
globalThis.window = {};
${segment}
const ALL = [...STRIKES, ...DEFENSES];
let tested = 0, invalid = 0, empty = 0, unmapped = 0, focusFailures = 0;
for (let t = 0; t < 400; t++) {
  const strikes = STRIKES.filter(() => Math.random() < 0.7);
  if (!strikes.length) strikes.push(STRIKES[t % STRIKES.length]);
  const defenses = DEFENSES.filter(() => Math.random() < 0.5);
  const stance = t % 2 ? "southpaw" : "orthodox";
  const difficulty = 1 + (t % 5);
  const focus = t % 3 === 0 ? strikes[t % strikes.length] : null;
  const combo = generateCombo({ comboMode: "random", strikes, defenses, stance, difficulty, roundStrike: focus });
  tested++;
  if (!combo.length) empty++;
  if (combo.some(x => !ALL.includes(x))) invalid++;
  if (combo.some(x => boxingCode(x, stance) === "—")) unmapped++;
  if (focus && combo.some(x => STRIKES.includes(x) && x !== focus)) focusFailures++;
}
customCombos = [];
for (let t = 0; t < 60; t++) {
  const combo = generateCombo({ comboMode: "library", selectedCombos: [0, 1, 2], selectedCustomCombos: [], strikes: ["Джеб"], defenses: [] });
  tested++;
  if (!combo.length) empty++;
  if (combo.some(x => !ALL.includes(x))) invalid++;
}
const result = { tested, invalid, empty, unmapped, focusFailures };
console.log(JSON.stringify(result));
if (invalid || empty || unmapped || focusFailures) process.exit(3);
`;
  const driverPath = join(tmp, "gen-test.cjs");
  writeFileSync(driverPath, driver);
  const out = execFileSync(process.execPath, [driverPath], { stdio: "pipe" }).toString().trim();
  console.log("Generator smoke test:", out);
} catch (e) {
  fail(`generator smoke test failed: ${e.stdout?.toString() || ""} ${e.stderr?.toString() || e.message}`);
}

// --- Report ---
if (failures.length) {
  console.error("\nCHECK FAILED:");
  for (const f of failures) console.error(" - " + f);
  process.exit(1);
}
console.log("All checks passed: syntax, audio manifest consistency, single-source service worker, generator smoke test.");
