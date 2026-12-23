import { Sound } from './core/audio.js';
import { Save } from './core/save.js';
import { Viewport, installed } from './core/viewport.js';
import { Scene } from './render/scene.js';
import { Battle } from './ui/battle.js';
import { h } from './ui/dom.js';
import { WorldMap } from './ui/map.js';
import { Title } from './ui/title.js';

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const frame = () => new Promise((done) => requestAnimationFrame(done));

class App {
  constructor() {
    const stage = document.getElementById('stage');
    this.root = document.getElementById('ui');
    this.save = new Save();
    this.sound = new Sound();
    this.scene = new Scene(document.getElementById('field'));
    this.safe = h('i', { style: { position: 'absolute', left: 'var(--sl)', right: 'var(--sr)', top: 'var(--st)', bottom: 'var(--sb)', visibility: 'hidden' } });
    this.doors = h('div.doors.shut', {}, h('i'), h('i'));
    this.root.append(this.safe);
    stage.append(this.doors);
    this.applySettings();
    this.slowFrames = 0;
    this.view = new Viewport(stage, (view) => this.resize(view));
    this.listen(stage);
  }

  // ---- screens ----------------------------------------------------------------

  layer(name) {
    const el = h(`div.layer.${name}`);
    this.root.append(el);
    return el;
  }

  show(make) {
    this.screen?.leave();
    this.screen?.el.remove();
    this.screen = make();
    this.screen.resize();
  }

  // Castle doors close, the scene changes behind them, and they open again.
  async go(make) {
    if (this.moving) return;
    this.moving = true;
    this.sound.play('door');
    this.doors.classList.add('shut');
    await wait(320);
    this.show(make);
    await frame();
    await frame();
    this.doors.classList.remove('shut');
    this.moving = false;
  }

  toTitle() {
    this.go(() => new Title(this));
  }

  toMap(open) {
    this.go(() => new WorldMap(this, { open }));
  }

  toBattle(level, run) {
    this.go(() => new Battle(this, level, run));
  }

  // ---- frames -------------------------------------------------------------------

  start() {
    this.last = performance.now();
    const tick = (now) => {
      requestAnimationFrame(tick);
      const gap = now - this.last;
      this.last = now;
      if (document.hidden) return;
      this.screen?.update(Math.min(0.05, Math.max(0, gap / 1000)));
      this.watch(gap);
    };
    requestAnimationFrame(tick);
  }

  // Two seconds of stutter in a battle and the picture gets a little coarser.
  watch(gap) {
    if (this.moving || !(this.screen instanceof Battle) || this.screen.paused || gap > 400) return;
    this.slowFrames = Math.max(0, this.slowFrames + (gap > 27 ? gap : -gap * 1.5));
    if (this.slowFrames > 2000) {
      this.slowFrames = this.scene.ease() ? -3000 : -1e9;
      this.screen.resize();
    }
  }

  resize(view) {
    this.view = view;
    this.scene.resize(view.W, view.H, view.ratio);
    this.screen?.resize();
  }

  // Room taken by the notch and the home bar, in stage pixels.
  safeBox() {
    const { safe, view } = this;
    const l = safe.offsetLeft;
    const t = safe.offsetTop;
    return { l, t, r: view.W - l - safe.offsetWidth, b: view.H - t - safe.offsetHeight };
  }

  // ---- fingers --------------------------------------------------------------------

  listen(stage) {
    const field = document.getElementById('field');
    const unlock = () => this.sound.unlock();
    for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(type, unlock, { capture: true, passive: true });
    field.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary) return;
      field.setPointerCapture?.(e.pointerId);
      this.screen?.down?.(this.view.local(e));
    });
    field.addEventListener('pointermove', (e) => e.isPrimary && this.screen?.move?.(this.view.local(e)));
    field.addEventListener('pointerup', (e) => e.isPrimary && this.screen?.up?.(this.view.local(e)));
    for (const type of ['contextmenu', 'gesturestart', 'dblclick', 'selectstart', 'dragstart']) stage.addEventListener(type, (e) => e.preventDefault());
    document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if (e.key === ' ') e.preventDefault();
      this.screen?.key?.(e.key);
    });
    document.addEventListener('visibilitychange', () => {
      this.sound.asleep(document.hidden);
      if (document.hidden) this.screen?.hidden?.();
      else if (this.awake) this.stayAwake(true);
    });
    addEventListener('pagehide', () => this.screen?.keep?.());
    addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.installer = e;
      this.screen?.advice?.();
    });
    addEventListener('appinstalled', () => {
      this.installer = null;
    });
  }

  // ---- the device --------------------------------------------------------------------

  applySettings() {
    const { sound, music, shake } = this.save.data.settings;
    this.sound.set({ sound, music });
    this.scene.fx.shakeOn = shake;
  }

  buzz(ms) {
    if (this.save.data.settings.shake) navigator.vibrate?.(ms);
  }

  async install() {
    const { installer } = this;
    if (!installer) return;
    installer.prompt();
    await installer.userChoice;
    this.installer = null;
  }

  // In a phone browser the address bar eats a tenth of the field. Not every
  // browser allows this, and the game does not depend on it.
  async fullscreen() {
    if (installed() || !matchMedia('(pointer: coarse)').matches || document.fullscreenElement) return;
    try {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      await screen.orientation.lock('landscape');
    } catch {
      // stays as it was
    }
  }

  async stayAwake(on) {
    this.awake = on;
    try {
      if (!on) await this.lock?.release();
      this.lock = on ? await navigator.wakeLock.request('screen') : null;
    } catch {
      this.lock = null;
    }
  }
}

async function boot() {
  const app = new App();
  globalThis.game = app;
  // The words are painted into pictures, so the letters have to be here first.
  await Promise.race([
    Promise.all([document.fonts.load('700 30px Skranji'), document.fonts.load('800 16px Nunito')]),
    wait(3000),
  ]).catch(() => {});
  app.show(() => new Title(app));
  app.start();
  await frame();
  await frame();
  app.doors.classList.remove('shut');
  globalThis.ready = true;
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}

boot();
