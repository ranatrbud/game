// Plays the effects and conducts the band. Phones only let a page make noise after
// the first touch, so nothing is created before unlock().
import { SONGS } from './songs.js';
import { INSTRUMENTS, RATE, SOUNDS, render } from './synth.js';

const VOICES = 20;
const AHEAD = 0.45; // seconds of music handed to the browser in advance
const BAND = 0.42; // the music stays behind the fight

const DYING = {
  slime: 'squish', slimeMid: 'squish', slimeSmall: 'squish', skeleton: 'bones', ghost: 'ghost', gargoyle: 'stone',
  ogre: 'heavy', troll: 'heavy', knight: 'heavy', bat: 'squeak', spider: 'squish', imp: null,
};
const SHOTS = { mage: 'bolt', frost: 'shard', alchemy: 'flask' };

// What each thing that happens in battle sounds like.
const CUES = {
  shoot: (e) => (e.kind === 'archer' ? (e.branch === 'a' ? 'sniper' : 'arrow') : e.kind === 'cannon' ? (e.branch === 'a' ? 'mortar' : 'cannon') : SHOTS[e.kind]),
  hit: (e) => (e.crit ? 'crit' : { arrow: 'hitArrow', bolt: 'hitBolt', shard: 'hitShard' }[e.kind]),
  boom: (e) => (e.kind === 'bomblet' ? 'crack' : e.r > 78 ? 'bigboom' : 'boom'),
  die: (e) => (e.chicken ? 'bawk' : e.boss ? 'finale' : e.enemy in DYING ? DYING[e.enemy] : 'splat'),
  chicken: (e, s) => {
    s.play('poof', e);
    return 'bawk';
  },
  upgrade: (e) => (e.tier >= 4 ? 'ultimate' : 'upgrade'),
  smash: 'smash', fall: 'bones', rise: 'dig', clang: 'clang', thud: 'thud', horn: 'horn', jump: 'boing', land: 'land',
  breath: 'breath', roar: 'roar', lance: 'lance', beam: 'zap', flame: 'fire', chill: 'chill', militia: 'charge', meteor: 'whistle',
  freezeAll: 'freeze', early: 'coins', wave: 'warhorn', waveReady: 'bells', leak: 'leak', build: 'build', sell: 'coins', rally: 'rally',
  splashWater: 'splash', doused: 'steam', soldierDie: 'oof', soldierSpawn: 'pop', poof: 'poof', heal: 'heal', healWave: 'chant',
  spin: 'spin', bossIn: 'gong',
};

export class Sound {
  constructor() {
    this.on = { sound: true, music: true };
    this.bank = new Map();
    this.last = {};
    this.voices = 0;
    this.hot = false; // monsters on the road: the drums join in
    this.want = null;
    this.song = null;
  }

  // ---- waking up ----------------------------------------------------------------

  unlock() {
    if (!this.ctx) this.open();
    if (this.ctx && this.ctx.state !== 'running' && !this.sleeping) this.ctx.resume()?.catch(() => {});
  }

  open() {
    const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Context) return;
    try {
      // Mixes with whatever the player is already listening to.
      if (navigator.audioSession) navigator.audioSession.type = 'ambient';
    } catch {
      // not offered here
    }
    this.connect(new Context({ latencyHint: 'interactive' }));
    this.warm();
    this.timer = setInterval(() => this.conduct(), 110);
    if (this.want) this.theme(this.want);
  }

  connect(ctx) {
    this.ctx = ctx;
    const out = ctx.createDynamicsCompressor();
    out.threshold.value = -12;
    out.knee.value = 14;
    out.ratio.value = 6;
    out.attack.value = 0.003;
    out.release.value = 0.2;
    out.connect(this.gain(0.8, ctx.destination));
    this.sfx = this.gain(1.7, out);
    this.band = this.gain(BAND, out);
    // Two echoes are enough to put the band in a hall.
    const echo = ctx.createDelay(1);
    echo.delayTime.value = 0.27;
    const back = this.gain(0.28, echo);
    const wet = this.gain(0.22, this.band);
    echo.connect(back);
    echo.connect(wet);
    this.hall = echo;
  }

  gain(v, to) {
    const g = this.ctx.createGain();
    g.gain.value = v;
    g.connect(to);
    return g;
  }

  // A helper thread makes all the sounds in the first second or two. Whatever is
  // needed sooner, or everything if there is no helper, is made on the spot.
  warm() {
    const names = [...Object.keys(INSTRUMENTS), ...Object.keys(SOUNDS)];
    const alone = () => {
      const name = names.shift();
      if (!name) return;
      this.buffer(name);
      setTimeout(alone, 20);
    };
    try {
      const helper = new Worker(new URL('./synth-worker.js', import.meta.url), { type: 'module' });
      helper.onmessage = ({ data: { name, data } }) => {
        if (!name) helper.terminate();
        else if (!this.bank.has(name)) this.keep(name, data);
      };
      helper.onerror = (e) => {
        e.preventDefault?.();
        helper.terminate();
        alone();
      };
      helper.postMessage(names);
    } catch {
      alone();
    }
  }

  keep(name, data) {
    const b = this.ctx.createBuffer(1, data.length, RATE);
    b.getChannelData(0).set(data);
    this.bank.set(name, b);
    return b;
  }

  buffer(name) {
    return this.bank.get(name) ?? this.keep(name, render(name));
  }

  set({ sound, music }) {
    this.on = { sound, music };
    if (!this.ctx) return;
    if (!music) this.stop();
    else if (this.want && !this.song) this.theme(this.want);
  }

  asleep(yes) {
    this.sleeping = yes;
    if (!this.ctx) return;
    (yes ? this.ctx.suspend() : this.ctx.resume())?.catch(() => {});
  }

  // Quieter band behind the pause menu.
  hush(yes) {
    if (this.ctx) this.band.gain.setTargetAtTime(yes ? BAND * 0.35 : BAND, this.ctx.currentTime, 0.15);
  }

  // ---- effects --------------------------------------------------------------------

  play(name, { x, step = 0 } = {}) {
    const { ctx } = this;
    const s = SOUNDS[name];
    if (!s || !ctx || !this.on.sound || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const [, gap, vary] = s;
    if (now - (this.last[name] ?? -9) < gap || this.voices >= VOICES) return;
    this.last[name] = now;
    const src = ctx.createBufferSource();
    src.buffer = this.buffer(name);
    src.playbackRate.value = (1 + (Math.random() - 0.5) * vary * 2) * 2 ** ((step * 4) / 12);
    let to = this.sfx;
    if (x !== undefined && ctx.createStereoPanner) {
      to = ctx.createStereoPanner();
      to.pan.value = Math.max(-0.6, Math.min(0.6, x / 1066 - 0.6));
      to.connect(this.sfx);
    }
    src.connect(to);
    this.voices++;
    src.onended = () => {
      this.voices--;
      if (to !== this.sfx) to.disconnect();
    };
    src.start();
  }

  feed(events) {
    for (const e of events) {
      const cue = CUES[e.type];
      const name = typeof cue === 'function' ? cue(e, this) : cue;
      if (name) this.play(name, e);
    }
  }

  jingle(name) {
    this.theme(null);
    this.play(name);
  }

  // ---- the band ---------------------------------------------------------------------

  theme(name) {
    this.want = name;
    if (!this.ctx || !this.on.music || this.song?.name === name) return;
    this.stop();
    if (!name) return;
    const out = this.gain(0.0001, this.band);
    out.connect(this.hall);
    out.gain.setTargetAtTime(1, this.ctx.currentTime, 0.4);
    this.song = { name, ...SONGS[name], out, at: 0, next: this.ctx.currentTime + 0.25 };
  }

  stop() {
    if (!this.song) return;
    const { out } = this.song;
    out.gain.setTargetAtTime(0, this.ctx.currentTime, 0.18);
    setTimeout(() => out.disconnect(), 1500);
    this.song = null;
  }

  // Hands the next few notes to the browser, which plays them on time by itself.
  conduct() {
    const { song: s, ctx } = this;
    if (!s || ctx.state !== 'running') return;
    if (s.next < ctx.currentTime) s.next = ctx.currentTime + 0.05;
    while (s.next < ctx.currentTime + AHEAD) {
      this.bar(s, s.at, s.next);
      s.next += s.step;
      s.at++;
    }
  }

  bar(s, at, when) {
    const total = s.bars * s.steps;
    const pass = Math.floor(at / total);
    const i = at % total;
    const k = i % s.steps;
    const chord = s.chord[Math.floor(i / s.steps)];
    const lead = s.lead[pass % s.lead.length];
    const n = s.tune[i];
    if (n) this.note(s, lead, n.midi + (lead === 'bell' && n.midi < 72 ? 12 : 0), when, n.len * s.step, lead === 'lute' ? 0.95 : 0.8);
    const p = chord.pick[k];
    if (p !== null) this.note(s, 'lute', p, when, s.step * 2.5, k === 0 ? 0.5 : 0.36);
    if (k === 0) this.note(s, 'lute', chord.bass, when, s.step * s.steps * 0.6, 0.85);
    else if (k === s.steps / 2) this.note(s, 'lute', chord.fifth, when, s.step * s.steps * 0.4, 0.55);
    const hit = (this.hot ? s.drum : s.calm)[k];
    const drum = { D: 'dum', t: 'tak', s: 'shake', W: 'war' }[hit];
    if (drum) this.strike(s, drum, when, k === 0 ? 0.8 : 0.62);
  }

  note(s, who, midi, when, len, vol) {
    const { ctx } = this;
    // The recording closest to the wanted pitch bends the least.
    let name = null;
    for (const key of Object.keys(INSTRUMENTS)) {
      if (key.startsWith(who) && (!name || Math.abs(INSTRUMENTS[key][1] - midi) < Math.abs(INSTRUMENTS[name][1] - midi))) name = key;
    }
    const src = ctx.createBufferSource();
    src.buffer = this.buffer(name);
    src.playbackRate.value = 2 ** ((midi - INSTRUMENTS[name][1]) / 12);
    const g = ctx.createGain();
    const t = when + (Math.random() - 0.5) * 0.008; // nobody in this band is a machine
    g.gain.setValueAtTime(vol * (0.92 + Math.random() * 0.16), t);
    const end = t + Math.max(0.12, len * 0.94);
    g.gain.setValueAtTime(vol, end);
    g.gain.setTargetAtTime(0, end, who === 'flute' || who === 'brass' ? 0.05 : 0.12);
    src.connect(g);
    g.connect(s.out);
    src.start(t);
    src.stop(end + 0.6);
    src.onended = () => g.disconnect();
  }

  strike(s, name, when, vol) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffer(name);
    const g = this.gain(vol * (0.9 + Math.random() * 0.2), s.out);
    src.connect(g);
    src.start(when);
    src.onended = () => g.disconnect();
  }
}
