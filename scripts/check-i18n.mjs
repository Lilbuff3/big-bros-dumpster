#!/usr/bin/env node
/**
 * Dev-only i18n verification script for Big Bros Dumpster Rentals.
 *
 * Verifies:
 *  1. 100% key parity between i18n.en and i18n.es in js/i18n.js.
 *  2. Every data-i18n, data-i18n-placeholder, and data-i18n-aria-label key
 *     referenced across all 11 HTML pages exists in both i18n.en and i18n.es.
 *  3. Every static English DOM text / attribute matches i18n.en exactly
 *     (preventing first-paint flicker and accidental branding overrides).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const HTML_PAGES = [
  "index.html",
  "fresno.html",
  "clovis.html",
  "contractors.html",
  "cleanouts.html",
  "tower-district.html",
  "woodward-park.html",
  "fig-garden.html",
  "sunnyside.html",
  "old-town-clovis.html",
  "harlan-ranch.html",
];

const VOID_TAGS = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input",
  "link", "meta", "param", "source", "track", "wbr",
]);

function loadI18n() {
  const src = fs.readFileSync(path.join(ROOT, "js/i18n.js"), "utf8");
  const fn = new Function(
    "localStorage",
    "document",
    "CustomEvent",
    `${src}\nreturn i18n;`
  );
  const stubStorage = { getItem: () => null, setItem: () => {} };
  const stubDoc = {
    querySelectorAll: () => [],
    documentElement: {},
    dispatchEvent: () => {},
  };
  return fn(stubStorage, stubDoc, class {});
}

const NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  mdash: "—",
  ndash: "–",
  middot: "·",
  bull: "•",
  rarr: "→",
  larr: "←",
  hellip: "…",
  rsquo: "’",
  lsquo: "‘",
  rdquo: "”",
  ldquo: "“",
};

function decodeEntities(str) {
  return str
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&([a-zA-Z]+);/g, (full, name) => (name in NAMED_ENTITIES ? NAMED_ENTITIES[name] : full));
}

function normalizeWs(str) {
  return decodeEntities(str).replace(/\s+/g, " ").trim();
}

function parseAttributes(attrStr) {
  const attrs = {};
  const re = /([a-zA-Z0-9_:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(attrStr)) !== null) {
    const name = m[1].toLowerCase();
    const val = m[2] ?? m[3] ?? m[4] ?? "";
    attrs[name] = val;
  }
  return attrs;
}

function inspectHtml(html) {
  const results = {
    textBindings: [],
    placeholderBindings: [],
    ariaBindings: [],
  };

  // Strip comments, script, style, and svg blocks
  const cleaned = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, "");

  const tokenRe = /<(\/)?([a-zA-Z][a-zA-Z0-9-]*)([^>]*?)(\/)?>|([^<]+)/g;
  const stack = [];
  let m;

  while ((m = tokenRe.exec(cleaned)) !== null) {
    if (m[5] !== undefined) {
      // Text node: append to any active data-i18n ancestor
      for (const frame of stack) {
        if (frame.i18nKey) {
          frame.text += m[5];
        }
      }
      continue;
    }

    const isClose = Boolean(m[1]);
    const tag = m[2].toLowerCase();
    const attrStr = m[3] || "";
    const isSelfClose = Boolean(m[4]) || VOID_TAGS.has(tag);

    if (!isClose) {
      const attrs = parseAttributes(attrStr);
      if ("data-i18n-placeholder" in attrs) {
        results.placeholderBindings.push({
          tag,
          key: attrs["data-i18n-placeholder"],
          value: decodeEntities(attrs.placeholder ?? ""),
        });
      }
      if ("data-i18n-aria-label" in attrs) {
        results.ariaBindings.push({
          tag,
          key: attrs["data-i18n-aria-label"],
          value: decodeEntities(attrs["aria-label"] ?? ""),
        });
      }
      if (!isSelfClose) {
        stack.push({
          tag,
          i18nKey: attrs["data-i18n"] || null,
          text: "",
        });
      }
    } else {
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].tag === tag) {
          const popped = stack.splice(i);
          for (const frame of popped) {
            if (frame.i18nKey) {
              results.textBindings.push({
                tag: frame.tag,
                key: frame.i18nKey,
                text: normalizeWs(frame.text),
              });
            }
          }
          break;
        }
      }
    }
  }

  return results;
}

const i18n = loadI18n();
const enKeys = new Set(Object.keys(i18n.en || {}));
const esKeys = new Set(Object.keys(i18n.es || {}));

const errors = [];

// 1. Dictionary parity
for (const k of enKeys) {
  if (!esKeys.has(k)) {
    errors.push(`[dict] Missing ES key: "${k}"`);
  }
}
for (const k of esKeys) {
  if (!enKeys.has(k)) {
    errors.push(`[dict] Missing EN key: "${k}"`);
  }
}

// 2. HTML checks across all 11 pages
let totalBindings = 0;
for (const page of HTML_PAGES) {
  const filePath = path.join(ROOT, page);
  const html = fs.readFileSync(filePath, "utf8");
  const { textBindings, placeholderBindings, ariaBindings } = inspectHtml(html);

  for (const b of textBindings) {
    totalBindings++;
    if (!enKeys.has(b.key)) {
      errors.push(`[${page}] Unknown data-i18n key in EN: "${b.key}" (DOM: ${JSON.stringify(b.text)})`);
    }
    if (!esKeys.has(b.key)) {
      errors.push(`[${page}] Unknown data-i18n key in ES: "${b.key}"`);
    }
    if (enKeys.has(b.key)) {
      const expected = normalizeWs(i18n.en[b.key]);
      if (b.text !== expected) {
        errors.push(
          `[${page}] EN mismatch for "${b.key}":\n    DOM: ${JSON.stringify(b.text)}\n    EN : ${JSON.stringify(expected)}`
        );
      }
    }
  }

  for (const b of placeholderBindings) {
    totalBindings++;
    if (!enKeys.has(b.key) || !esKeys.has(b.key)) {
      errors.push(`[${page}] Missing dictionary key for data-i18n-placeholder="${b.key}"`);
    } else {
      const expected = normalizeWs(i18n.en[b.key]);
      if (normalizeWs(b.value) !== expected) {
        errors.push(
          `[${page}] Placeholder mismatch for "${b.key}": DOM=${JSON.stringify(b.value)} vs EN=${JSON.stringify(expected)}`
        );
      }
    }
  }

  for (const b of ariaBindings) {
    totalBindings++;
    if (!enKeys.has(b.key) || !esKeys.has(b.key)) {
      errors.push(`[${page}] Missing dictionary key for data-i18n-aria-label="${b.key}"`);
    } else {
      const expected = normalizeWs(i18n.en[b.key]);
      if (normalizeWs(b.value) !== expected) {
        errors.push(
          `[${page}] aria-label mismatch for "${b.key}": DOM=${JSON.stringify(b.value)} vs EN=${JSON.stringify(expected)}`
        );
      }
    }
  }
}

if (errors.length > 0) {
  console.error(`i18n check FAILED with ${errors.length} issue(s):\n`);
  for (const err of errors) {
    console.error("  - " + err);
  }
  process.exit(1);
}

console.log(
  `i18n check PASSED: ${enKeys.size} EN/ES keys in parity, ${totalBindings} DOM bindings verified across ${HTML_PAGES.length} HTML pages with 0 mismatches.`
);
