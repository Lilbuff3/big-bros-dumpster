import { copyFileSync, cpSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(rootDir, 'dist');

const publicFiles = [
  'index.html',
  'fresno.html',
  'clovis.html',
  'contractors.html',
  'cleanouts.html',
  'tower-district.html',
  'woodward-park.html',
  'fig-garden.html',
  'sunnyside.html',
  'old-town-clovis.html',
  'harlan-ranch.html',
  '404.html',
  'robots.txt',
  'sitemap.xml',
  path.join('css', 'styles.css'),
];

const publicDirs = ['js', 'assets', 'images'];

rmSync(distDir, { recursive: true, force: true });
mkdirSync(path.join(distDir, 'css'), { recursive: true });

for (const relPath of publicFiles) {
  const src = path.join(rootDir, relPath);
  const dest = path.join(distDir, relPath);
  mkdirSync(path.dirname(dest), { recursive: true });
  copyFileSync(src, dest);
}

for (const relDir of publicDirs) {
  const src = path.join(rootDir, relDir);
  const dest = path.join(distDir, relDir);
  cpSync(src, dest, { recursive: true });
}
