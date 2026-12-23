// Made by tools/build-sw.mjs. Do not edit by hand.
const CACHE = 'kingdom-defense-80c41cc22400';
const FILES = [
  '/',
  '/css/game.css',
  '/fonts/nunito-800.woff2',
  '/fonts/skranji-700.woff2',
  '/icons/icon-180.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/js/core/audio.js',
  '/js/core/path.js',
  '/js/core/rng.js',
  '/js/core/save.js',
  '/js/core/songs.js',
  '/js/core/synth-worker.js',
  '/js/core/synth.js',
  '/js/core/viewport.js',
  '/js/data/enemies.js',
  '/js/data/levels.js',
  '/js/data/spells.js',
  '/js/data/towers.js',
  '/js/data/upgrades.js',
  '/js/main.js',
  '/js/render/ambient.js',
  '/js/render/figure.js',
  '/js/render/fx.js',
  '/js/render/ink.js',
  '/js/render/monsters.js',
  '/js/render/props.js',
  '/js/render/scene.js',
  '/js/render/scenery.js',
  '/js/render/soldiers.js',
  '/js/render/sprites.js',
  '/js/render/terrain.js',
  '/js/render/towers.js',
  '/js/render/worldmap.js',
  '/js/sim/combat.js',
  '/js/sim/enemies.js',
  '/js/sim/geo.js',
  '/js/sim/shots.js',
  '/js/sim/soldiers.js',
  '/js/sim/spells.js',
  '/js/sim/towers.js',
  '/js/sim/world.js',
  '/js/ui/almanac.js',
  '/js/ui/battle.js',
  '/js/ui/coach.js',
  '/js/ui/dom.js',
  '/js/ui/icons.js',
  '/js/ui/logo.js',
  '/js/ui/map.js',
  '/js/ui/parts.js',
  '/js/ui/result.js',
  '/js/ui/ring.js',
  '/js/ui/stars.js',
  '/js/ui/text.js',
  '/js/ui/title.js',
  '/manifest.webmanifest',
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
