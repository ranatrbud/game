// Writes public/sw.js, the part that lets the game run without a connection. It holds
// the list of every file and a version made from their contents, so any change to any
// file reaches players the next time they open the game. Runs on every deploy.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../public/', import.meta.url));
const SKIP = new Set(['sw.js', 'fonts/OFL.txt']);

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(join(dir, f.name)) : [join(dir, f.name)]));

export function serviceWorker(root = ROOT) {
  const files = walk(root).map((f) => relative(root, f).split(sep).join('/')).filter((f) => !SKIP.has(f) && !f.startsWith('.')).sort();
  const hash = createHash('sha256');
  for (const f of files) hash.update(f).update('\0').update(readFileSync(join(root, f))).update('\0');
  const version = hash.digest('hex').slice(0, 12);
  return `// Made by tools/build-sw.mjs. Do not edit by hand.
const CACHE = 'kingdom-defense-${version}';
const FILES = [
  '/',
${files.filter((f) => f !== 'index.html').map((f) => `  '/${f}',`).join('\n')}
];

// All files or none: a half-stored game is worse than no stored game.
addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});

// Runs once no page uses the previous version any more.
addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('kingdom-defense-') && k !== CACHE).map((k) => caches.delete(k)))));
});

addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  const key = request.mode === 'navigate' && (url.pathname === '/' || url.pathname === '/index.html') ? '/' : url.pathname;
  e.respondWith(caches.open(CACHE).then((c) => c.match(key)).then((hit) => hit ?? fetch(request)));
});
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = serviceWorker();
  writeFileSync(join(ROOT, 'sw.js'), text);
  console.log(`sw.js: ${text.match(/kingdom-defense-\w+/)[0]}, ${text.match(/^ {2}'\//gm).length} files`);
}
