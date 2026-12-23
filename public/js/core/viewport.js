// The game is always played sideways. If the phone is held upright, and most of
// them are when a link is tapped, the whole stage is turned by a quarter instead of
// asking the player to unlock rotation.
const NARROW = 1.25; // widest and tallest shapes the painted maps can fill
const WIDE = 2.6;

export const installed = () =>
  navigator.standalone === true || ['standalone', 'fullscreen'].some((m) => matchMedia(`(display-mode: ${m})`).matches);

export const isIOS = () =>
  /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export class Viewport {
  constructor(stage, onChange) {
    this.stage = stage;
    this.onChange = onChange;
    this.probe = document.createElement('i');
    this.probe.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;visibility:hidden;pointer-events:none';
    document.body.append(this.probe);
    this.key = '';
    const later = () => {
      this.measure();
      // iOS settles on the final size a moment after it announces a rotation.
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.measure(), 280);
    };
    addEventListener('resize', later);
    addEventListener('orientationchange', later);
    globalThis.visualViewport?.addEventListener('resize', later);
    this.measure();
  }

  measure() {
    let w = innerWidth;
    let h = innerHeight;
    if (installed()) {
      const full = this.probe.getBoundingClientRect();
      w = Math.max(w, full.width);
      h = Math.max(h, full.height);
    }
    const turned = h > w && matchMedia('(pointer: coarse)').matches;
    const long = turned ? h : w;
    const short = turned ? w : h;
    const W = Math.round(Math.min(long, short * WIDE));
    const H = Math.round(Math.min(short, long / NARROW));
    const offX = Math.round((long - W) / 2);
    const offY = Math.round((short - H) / 2);
    const key = [w, h, turned, devicePixelRatio].join();
    if (key === this.key) return;
    this.key = key;
    Object.assign(this, { W, H, w, offX, offY, turned, ratio: devicePixelRatio || 1 });
    this.u = Math.min(1.8, Math.max(0.7, Math.min(W / 844, H / 390)));
    const { style, classList } = this.stage;
    style.width = `${W}px`;
    style.height = `${H}px`;
    style.transform = turned ? `translate(${w - offY}px, ${offX}px) rotate(90deg)` : `translate(${offX}px, ${offY}px)`;
    style.setProperty('--u', `${this.u}px`);
    classList.toggle('turned', turned);
    this.onChange?.(this);
  }

  // Where a touch landed, in the stage's own coordinates.
  local(e) {
    return this.turned
      ? { x: e.clientY - this.offX, y: this.w - e.clientX - this.offY }
      : { x: e.clientX - this.offX, y: e.clientY - this.offY };
  }
}
