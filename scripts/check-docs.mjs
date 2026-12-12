import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { markdownLinks } from './markdown-links.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ignored = new Set(['.git', '.artifacts', '.logs', '.stryker-tmp', 'node_modules', 'dist', 'coverage', 'playwright-report']);
async function markdownFiles(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (ignored.has(entry.name) || entry.name.startsWith('test-results')) continue;
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await markdownFiles(file));
    else if (entry.isFile() && entry.name.endsWith('.md')) files.push(file);
  }
  return files;
}

const documents = new Map();
for (const file of await markdownFiles(root)) {
  documents.set(file, markdownLinks(await readFile(file, 'utf8')));
}

let checked = 0;
let fragments = 0;
const failures = [];
for (const [file, { links }] of documents) {
  for (const { link, target, fragment } of links) {
    const destination = target ? path.resolve(path.dirname(file), target) : file;
    checked += 1;
    if (!documents.has(destination) && !await stat(destination).catch(() => null)) {
      failures.push(`${path.relative(root, file)}: missing ${link}`);
    } else if (fragment && documents.has(destination)) {
      fragments += 1;
      if (!documents.get(destination).headings.has(fragment)) {
        failures.push(`${path.relative(root, file)}: missing heading for ${link}`);
      }
    }
  }
}
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log(`${checked} local links resolve, including ${fragments} Markdown heading links. External URLs are skipped.`);
