#!/usr/bin/env node
// Structural checks that `claude plugin validate` does not make, run in CI on every PR.
// - every plugin folder under plugins/ is listed in marketplace.json, and every entry points at one
// - plugin.json name matches its folder and its marketplace entry
// - every skill has SKILL.md frontmatter with a kebab-case name equal to its folder and a description
// - skill names are unique across the repo (deploy targets such as the OpenAI Skills API key on name)
// - no top-level bin/ in a plugin (org sync refuses it)
// No dependencies: runs on any Node 20+.
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2] ?? ".";
const errors = [];
const fail = (msg) => errors.push(msg);
const readJson = (p) => {
  try {
    return JSON.parse(readFileSync(p, "utf8"));
  } catch (e) {
    fail(`${p}: ${e.message}`);
    return null;
  }
};
const dirs = (p) =>
  existsSync(p) ? readdirSync(p).filter((d) => !d.startsWith(".") && statSync(join(p, d)).isDirectory()) : [];

function frontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  const out = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (kv) out[kv[1]] = kv[2].replace(/^["']|["']$/g, "").trim();
  }
  return out;
}

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const market = readJson(join(root, ".claude-plugin/marketplace.json"));
const listed = new Map();
for (const p of market?.plugins ?? []) {
  if (p.source !== `./plugins/${p.name}`) fail(`marketplace entry ${p.name}: source must be "./plugins/${p.name}", is ${JSON.stringify(p.source)}`);
  listed.set(p.name, p);
}

const pluginsDir = join(root, "plugins");
const seenSkills = new Map();
let skillCount = 0;
for (const name of dirs(pluginsDir)) {
  const dir = join(pluginsDir, name);
  if (!listed.has(name)) fail(`plugins/${name} is not listed in .claude-plugin/marketplace.json`);
  listed.delete(name);
  const manifest = readJson(join(dir, ".claude-plugin/plugin.json"));
  if (manifest && manifest.name !== name) fail(`plugins/${name}/.claude-plugin/plugin.json: name is ${JSON.stringify(manifest.name)}, expected "${name}"`);
  if (existsSync(join(dir, "bin"))) fail(`plugins/${name}: top-level bin/ is refused by Claude org sync`);
  for (const skill of dirs(join(dir, "skills"))) {
    const rel = `plugins/${name}/skills/${skill}`;
    const file = join(dir, "skills", skill, "SKILL.md");
    if (!existsSync(file)) {
      fail(`${rel}: no SKILL.md`);
      continue;
    }
    skillCount++;
    const fm = frontmatter(readFileSync(file, "utf8"));
    if (!fm) {
      fail(`${rel}/SKILL.md: no frontmatter`);
      continue;
    }
    if (fm.name !== skill) fail(`${rel}/SKILL.md: name is ${JSON.stringify(fm.name)}, must equal the folder name "${skill}"`);
    if (!KEBAB.test(skill) || skill.length > 64) fail(`${rel}: folder name must be kebab-case, at most 64 characters`);
    if (/^[>|][-+]?$/.test(fm.description ?? ""))
      fail(`${rel}/SKILL.md: write description on one line; block scalars (> or |) are not checked or supported here`);
    else if (!fm.description) fail(`${rel}/SKILL.md: description is missing`);
    else if (fm.description.length > 1024) fail(`${rel}/SKILL.md: description is ${fm.description.length} characters, the limit is 1024`);
    if (seenSkills.has(skill)) fail(`skill name "${skill}" is used in both ${seenSkills.get(skill)} and ${rel}`);
    seenSkills.set(skill, rel);
  }
}
for (const name of listed.keys()) fail(`marketplace entry ${name} has no folder at plugins/${name}`);

if (errors.length) {
  console.error(`✘ ${errors.length} problem(s):\n` + errors.map((e) => `  - ${e}`).join("\n"));
  process.exit(1);
}
console.log(`✔ ${dirs(pluginsDir).length} plugin(s), ${skillCount} skill(s) checked`);
