import fs from "node:fs";
import path from "node:path";

const ROOT_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DEFAULT_PAGES_DIR = path.join(ROOT_DIR, "src", "pages");
const DEFAULT_PARTIALS_DIR = path.join(ROOT_DIR, "src", "partials");

/**
 * Parse key="value" parameters from an @include directive.
 */
function parseParams(raw, sourceLabel) {
  const params = {};
  const trimmed = raw.trim();
  if (!trimmed) return params;

  const attrRe = /([a-zA-Z_][a-zA-Z0-9_-]*)\s*=\s*"([^"]*)"/g;
  let lastIndex = 0;
  let match;
  while ((match = attrRe.exec(trimmed)) !== null) {
    const gap = trimmed.slice(lastIndex, match.index).trim();
    if (gap) {
      throw new Error(`${sourceLabel}: invalid @include parameter syntax near "${gap}"`);
    }
    params[match[1]] = match[2];
    lastIndex = attrRe.lastIndex;
  }

  const trailing = trimmed.slice(lastIndex).trim();
  if (trailing) {
    throw new Error(`${sourceLabel}: invalid @include parameter syntax near "${trailing}"`);
  }

  return params;
}

function isTruthy(value) {
  return value !== undefined && value !== "" && value !== "false" && value !== "0";
}

/**
 * Render a partial template with conditionals and parameter interpolation.
 */
function renderPartial(partialContent, params, sourceLabel) {
  let out = partialContent;

  // 1. Block-level {{#if key}} ... {{else}} ... {{/if}} (consumes own lines cleanly)
  const blockIfRe =
    /^[ \t]*\{\{#if\s+([a-zA-Z_][a-zA-Z0-9_-]*)\}\}\r?\n([\s\S]*?)^[ \t]*\{\{\/if\}\}[ \t]*(?:\r?\n|$)/gm;
  out = out.replace(blockIfRe, (_, key, body) => {
    const elseMatch = body.match(/^([\s\S]*?)^[ \t]*\{\{else\}\}[ \t]*\r?\n([\s\S]*)$/m);
    if (elseMatch) {
      return isTruthy(params[key]) ? elseMatch[1] : elseMatch[2];
    }
    return isTruthy(params[key]) ? body : "";
  });

  // 2. Inline {{#if key}}...{{else}}...{{/if}}
  const inlineIfRe =
    /\{\{#if\s+([a-zA-Z_][a-zA-Z0-9_-]*)\}\}([\s\S]*?)(?:\{\{else\}\}([\s\S]*?))?\{\{\/if\}\}/g;
  out = out.replace(inlineIfRe, (_, key, truthyBranch, falsyBranch = "") => {
    return isTruthy(params[key]) ? truthyBranch : falsyBranch;
  });

  // 3. URL-encoded placeholders: {{url:key}} or {{url:key|default}}
  out = out.replace(
    /\{\{url:([a-zA-Z_][a-zA-Z0-9_-]*)(?:\|([^}]*))?\}\}/g,
    (_, key, defaultVal) => {
      const value = params[key] !== undefined ? params[key] : defaultVal;
      if (value === undefined || value === "") {
        throw new Error(`${sourceLabel}: missing required parameter "${key}"`);
      }
      return encodeURIComponent(value);
    }
  );

  // 4. Plain placeholders: {{key}} or {{key|default}}
  out = out.replace(
    /\{\{([a-zA-Z_][a-zA-Z0-9_-]*)(?:\|([^}]*))?\}\}/g,
    (_, key, defaultVal) => {
      const value = params[key] !== undefined ? params[key] : defaultVal;
      if (value === undefined || value === "") {
        throw new Error(`${sourceLabel}: missing required parameter "${key}"`);
      }
      return value;
    }
  );

  return out.replace(/\r?\n$/, "");
}

/**
 * Validate rendered HTML for unresolved syntax and required script order.
 */
function validateRenderedHtml(html, fileName) {
  const unresolvedInclude = html.match(/<!--\s*@include\b[^>]*-->/);
  if (unresolvedInclude) {
    throw new Error(`${fileName}: unresolved include directive: ${unresolvedInclude[0]}`);
  }

  const unresolvedPlaceholder = html.match(/\{\{[^}]*\}\}/);
  if (unresolvedPlaceholder) {
    throw new Error(`${fileName}: unresolved placeholder: ${unresolvedPlaceholder[0]}`);
  }

  const i18nMatch = html.match(/<script\b[^>]*\bsrc="js\/i18n\.js"[^>]*>/i);
  const appMatch = html.match(/<script\b[^>]*\bsrc="js\/app\.js"[^>]*>/i);

  if (!i18nMatch) {
    throw new Error(`${fileName}: missing <script src="js/i18n.js" defer>`);
  }
  if (!appMatch) {
    throw new Error(`${fileName}: missing <script src="js/app.js" defer>`);
  }
  if (!/\bdefer\b/i.test(i18nMatch[0])) {
    throw new Error(`${fileName}: js/i18n.js script tag must include defer`);
  }
  if (!/\bdefer\b/i.test(appMatch[0])) {
    throw new Error(`${fileName}: js/app.js script tag must include defer`);
  }
  if (i18nMatch.index >= appMatch.index) {
    throw new Error(`${fileName}: js/i18n.js must load before js/app.js`);
  }
}

/**
 * Build all pages from pagesDir using partials in partialsDir into outDir.
 */
export function buildAll({
  pagesDir = DEFAULT_PAGES_DIR,
  partialsDir = DEFAULT_PARTIALS_DIR,
  outDir = ROOT_DIR,
} = {}) {
  const partials = new Map();
  for (const entry of fs.readdirSync(partialsDir)) {
    if (!entry.endsWith(".html")) continue;
    const name = entry.slice(0, -".html".length);
    partials.set(name, fs.readFileSync(path.join(partialsDir, entry), "utf8"));
  }

  const pageFiles = fs
    .readdirSync(pagesDir)
    .filter((f) => f.endsWith(".html"))
    .sort();

  if (pageFiles.length === 0) {
    throw new Error(`No page templates found in ${pagesDir}`);
  }

  const includeRe = /^([ \t]*)<!--\s*@include\s+([a-zA-Z0-9_-]+)([\s\S]*?)-->/gm;

  for (const pageFile of pageFiles) {
    const templatePath = path.join(pagesDir, pageFile);
    const template = fs.readFileSync(templatePath, "utf8");

    const rendered = template.replace(includeRe, (_, indent, partialName, rawParams) => {
      if (!partials.has(partialName)) {
        throw new Error(`${pageFile}: unknown partial "${partialName}"`);
      }
      const sourceLabel = `${pageFile} -> @include ${partialName}`;
      const params = parseParams(rawParams, sourceLabel);
      const body = renderPartial(partials.get(partialName), params, sourceLabel);

      if (!indent) return body;
      return body
        .split("\n")
        .map((line) => (line.length > 0 ? indent + line : line))
        .join("\n");
    });

    validateRenderedHtml(rendered, pageFile);
    fs.writeFileSync(path.join(outDir, pageFile), rendered, "utf8");
  }

  return pageFiles;
}

function runCli() {
  const watchMode = process.argv.includes("--watch");

  const runBuild = () => {
    const start = Date.now();
    const pages = buildAll();
    const elapsed = Date.now() - start;
    console.log(`Built ${pages.length} HTML pages in ${elapsed}ms`);
  };

  runBuild();

  if (watchMode) {
    let timer = null;
    const scheduleRebuild = (changedFile) => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          console.log(`Change detected (${changedFile}), rebuilding...`);
          runBuild();
        } catch (err) {
          console.error(`Build error: ${err.message}`);
        }
      }, 80);
    };

    for (const dir of [DEFAULT_PAGES_DIR, DEFAULT_PARTIALS_DIR]) {
      fs.watch(dir, (_, filename) => {
        if (filename && filename.endsWith(".html")) {
          scheduleRebuild(path.join(path.basename(dir), filename));
        }
      });
    }
    console.log("Watching src/pages/ and src/partials/ for changes...");
  }
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isDirectRun) {
  try {
    runCli();
  } catch (err) {
    console.error(`Build failed: ${err.message}`);
    process.exit(1);
  }
}
