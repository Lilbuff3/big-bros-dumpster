import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(rootDir, "dist");

const REQUIRED_FILES = [
  "robots.txt",
  "sitemap.xml",
  "css/tailwind.css",
  "css/styles.css",
];

const REQUIRED_DIRS = ["js", "assets", "images"];

function getRootHtmlFiles(dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".html"))
    .map((entry) => entry.name)
    .sort();
}

function assertExists(relPath, expectedType) {
  const fullPath = path.join(rootDir, relPath);
  if (!fs.existsSync(fullPath)) {
    return `Missing required ${expectedType}: ${relPath}`;
  }
  const stat = fs.statSync(fullPath);
  if (expectedType === "file" && !stat.isFile()) {
    return `Expected a file but found non-file: ${relPath}`;
  }
  if (expectedType === "directory" && !stat.isDirectory()) {
    return `Expected a directory but found non-directory: ${relPath}`;
  }
  return null;
}

const htmlFiles = getRootHtmlFiles(rootDir);
const errors = [];

if (htmlFiles.length === 0) {
  errors.push("No root *.html files found to stage.");
}

const filesToCopy = [...htmlFiles, ...REQUIRED_FILES];

for (const relFile of filesToCopy) {
  const err = assertExists(relFile, "file");
  if (err) errors.push(err);
}

for (const relDir of REQUIRED_DIRS) {
  const err = assertExists(relDir, "directory");
  if (err) errors.push(err);
}

if (errors.length > 0) {
  console.error("Failed to stage dist/:");
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

for (const relFile of filesToCopy) {
  const src = path.join(rootDir, relFile);
  const dest = path.join(distDir, relFile);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

for (const relDir of REQUIRED_DIRS) {
  const src = path.join(rootDir, relDir);
  const dest = path.join(distDir, relDir);
  fs.cpSync(src, dest, { recursive: true });
}

console.log(
  `Staged ${filesToCopy.length} files (${htmlFiles.length} HTML pages) and ${REQUIRED_DIRS.length} directories into dist/.`
);
