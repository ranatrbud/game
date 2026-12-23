// Pieces shared by every screen: buttons, tags, panels, settings.
import { h } from './dom.js';
import { art } from './icons.js';

export const button = (app, cls, label, run, icon) =>
  h(`button.btn${cls}`, { onclick: () => { app.sound.play('click'); run(); } }, icon && art(icon), label && h('span', { text: label }));

export const round = (app, cls, icon, label, run) =>
  h(`button.round${cls}`, { 'aria-label': label, onclick: () => { app.sound.play('click'); run(); } }, art(icon));

export const tag = (icon, text, cls = '') => h(`span.tag${cls}`, {}, art(icon), h('span', { text }));

export const stars = (n, of = 3) => h('span.stars', {}, Array.from({ length: of }, (_, i) => art(i < n ? 'star' : 'starOff')));

export const pic = (key, cls = 'pic') => h(`div.${cls}`, {}, art(key));

// A panel over the current screen. `close` adds the X and lets a tap beside it close.
export function popup(app, { cls = '', title, tone = '', close, clear = false }, ...kids) {
  const shut = () => el.remove();
  const out = () => {
    app.sound.play('back');
    shut();
    close();
  };
  const box = h(`div.panel${cls}`, {},
    title && h(`div.ribbon.lined${tone}`, { text: title }),
    close && h('button.round.red.x', { 'aria-label': 'Close', onclick: out }, art('close')),
    ...kids);
  const el = h(`div.shade${clear ? '.clear' : ''}`, {},
    h('div.wrap', { onclick: (e) => close && e.target === e.currentTarget && out() }, box));
  app.screen.el.append(el);
  app.sound.play('open');
  return { el, box, shut, out: close ? out : null };
}

export function toggles(app) {
  const one = (key, on, off, label) => {
    const { settings } = app.save.data;
    const paint = () => {
      const lit = settings[key];
      btn.classList.toggle('on', lit);
      btn.replaceChildren(art(lit ? on : off));
      btn.setAttribute('aria-pressed', lit);
    };
    const btn = h('button.round', { 'aria-label': label, onclick: () => {
      app.save.set(key, !settings[key]);
      app.applySettings();
      app.sound.play('click');
      paint();
    } });
    paint();
    return h('div.toggle', {}, btn, h('span', { text: label }));
  };
  return h('div.toggles', {}, one('sound', 'sound', 'mute', 'Sound'), one('music', 'music', 'nomusic', 'Music'), one('shake', 'shake', 'shake', 'Shake'));
}

export function settings(app) {
  let sure = false;
  const note = h('p.small.soft', { text: app.save.persistent ? 'Your progress is saved on this device only.' : 'This browser blocks saving, so progress is lost when you leave.' });
  const erase = button(app, '.wood', 'Erase progress', () => {
    if (!sure) {
      sure = true;
      erase.lastChild.textContent = 'Tap again to erase';
      erase.className = 'btn red';
      return;
    }
    app.save.wipe();
    app.toTitle();
  }, 'trash');
  popup(app, { cls: '.pausebox.col', title: 'Settings', tone: '.blue', close() {} }, h('div', { style: { height: '.5em' } }), toggles(app), note, erase,
    h('p.small.soft', { text: 'Fonts: Skranji and Nunito (SIL OFL)' }));
}
