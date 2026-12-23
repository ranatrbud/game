// The smallest helper that makes building the interface pleasant.
//   h('button.big', { onclick, title }, child, 'text', [more])
export function h(spec, props = {}, ...kids) {
  const [tag, ...classes] = spec.split('.');
  const el = document.createElement(tag || 'div');
  if (classes.length) el.className = classes.join(' ');
  if (tag === 'button') el.type = 'button';
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') Object.assign(el.style, v);
    else if (k === 'vars') for (const [name, x] of Object.entries(v)) el.style.setProperty(`--${name}`, x);
    else if (k === 'text') el.textContent = v;
    else if (k in el && k !== 'list') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  add(el, kids);
  return el;
}

export function add(el, kids) {
  for (const kid of kids.flat(3)) if (kid !== null && kid !== undefined && kid !== false) el.append(kid);
  return el;
}

export const clear = (el, ...kids) => {
  el.replaceChildren();
  return add(el, kids);
};

// Sets text only when it changed, so the browser has nothing to lay out most frames.
export function put(el, text) {
  const s = String(text);
  if (el.textContent !== s) el.textContent = s;
}

// Restarts a CSS animation class.
export function kick(el, name) {
  el.classList.remove(name);
  void el.offsetWidth;
  el.classList.add(name);
}
