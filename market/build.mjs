// 把 market/src 下的技能与 MCP 目录打包成 Q 可安装的条目包。
// 产物：site/market/items/<id>.json 与 site/market.json。
// 用法：node market/build.mjs（可选 LIBRARY_BASE 覆盖线上地址）
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const siteDir = path.dirname(here);
const srcDir = path.join(here, "src");
const itemsDir = path.join(here, "items");
const base = (process.env.LIBRARY_BASE || "https://caijun-1.github.io/q-site").replace(/\/+$/, "");

function parseScalar(text, key) {
  const match = new RegExp(`^${key}\\s*:\\s*(.+?)\\s*$`, "m").exec(text);
  return match ? match[1].replace(/^["']|["']$/g, "").trim() : "";
}

function parseTags(raw) {
  const inner = raw.replace(/^\[|\]$/g, "").trim();
  return inner
    ? inner
        .split(",")
        .map((tag) => tag.trim().replace(/^["']|["']$/g, ""))
        .filter(Boolean)
    : [];
}

async function collectFiles(dir, baseDir = dir) {
  const out = {};
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      Object.assign(out, await collectFiles(full, baseDir));
    } else if (entry.isFile()) {
      const rel = path.relative(baseDir, full).split(path.sep).join("/");
      out[rel] = await fs.readFile(full, "utf8");
    }
  }
  return out;
}

const meta = [];
for (const entry of await fs.readdir(srcDir, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const dir = path.join(srcDir, entry.name);
  const files = await collectFiles(dir);
  let type = "skill";
  let id = entry.name;
  let name = entry.name;
  let version = "1.0.0";
  let description = "";
  let tags = [];

  if (files["SKILL.md"]) {
    const text = files["SKILL.md"];
    const front = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? "";
    id = parseScalar(front, "id") || id;
    name = parseScalar(front, "name") || name;
    version = parseScalar(front, "version") || version;
    description = parseScalar(front, "description") || description;
    tags = parseTags(parseScalar(front, "tags"));
  } else if (files["manifest.json"]) {
    const manifest = JSON.parse(files["manifest.json"]);
    type = manifest.type || "mcp";
    id = manifest.id || id;
    name = manifest.name || name;
    version = manifest.version || version;
    description = manifest.description || description;
    tags = Array.isArray(manifest.tags) ? manifest.tags : [];
  } else {
    throw new Error(`条目目录缺少 SKILL.md 或 manifest.json：${dir}`);
  }

  const bundle = JSON.stringify({ schemaVersion: 1, files });
  if (Buffer.byteLength(bundle, "utf8") > 512 * 1024) {
    throw new Error(`条目包超过 512KB：${id}`);
  }
  await fs.mkdir(itemsDir, { recursive: true });
  await fs.writeFile(path.join(itemsDir, `${id}.json`), bundle, "utf8");
  meta.push({
    id,
    name,
    type,
    version,
    description,
    author: "Q 资料库",
    tags,
    source: { kind: "http", url: `${base}/market/items/${id}.json` },
  });
}

meta.sort((a, b) => a.type.localeCompare(b.type) || a.id.localeCompare(b.id));
const index = {
  schemaVersion: 1,
  name: "Q 资料库",
  updatedAt: new Date().toISOString(),
  items: meta,
};
await fs.writeFile(path.join(siteDir, "market.json"), JSON.stringify(index, null, 2) + "\n", "utf8");
console.log(`built ${meta.length} items -> ${path.join(siteDir, "market.json")}`);
