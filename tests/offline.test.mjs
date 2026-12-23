import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { serviceWorker } from '../tools/build-sw.mjs';

const file = (name) => fileURLToPath(new URL(`../public/${name}`, import.meta.url));

test('the offline copy knows about the files as they are now (npm run sw)', () => {
  assert.equal(readFileSync(file('sw.js'), 'utf8'), serviceWorker());
});

test('every module the game imports is part of the offline copy', () => {
  const listed = new Set([...serviceWorker().matchAll(/^ {2}'\/(.+)',$/gm)].map((m) => m[1]));
  const seen = new Set();
  const visit = (name) => {
    if (seen.has(name)) return;
    seen.add(name);
    assert.ok(listed.has(name), `${name} is missing from sw.js`);
    for (const [, from] of readFileSync(file(name), 'utf8').matchAll(/(?:from|import|URL\() ?'(\.[^']+\.js)'/g)) visit(new URL(from, `http://x/${name}`).pathname.slice(1));
  };
  visit('js/main.js');
  assert.ok(seen.size > 35, `only ${seen.size} modules found`);
  assert.ok(seen.has('js/core/synth-worker.js'));
});

test('the page and the manifest only point at files that exist', () => {
  const html = readFileSync(file('index.html'), 'utf8');
  const links = [...html.matchAll(/(?:href|src)="([^":]+)"/g)].map((m) => m[1]);
  assert.ok(links.length >= 5);
  const manifest = JSON.parse(readFileSync(file('manifest.webmanifest'), 'utf8'));
  for (const f of [...links, ...manifest.icons.map((i) => i.src)]) assert.ok(existsSync(file(f)), `${f} does not exist`);
  assert.equal(manifest.orientation, 'landscape');
  assert.ok(manifest.icons.some((i) => i.purpose === 'maskable'));
});
