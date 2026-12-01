import { Q } from './questions.js';
export const COL = ['--c1', '--c2', '--c3', '--c4', '--c5', '--c6', '--c8', '--c7'];
export const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
export const tot = a => a.reduce((x, y) => x + y, 0);
export const pct = (a, k) => tot(a) ? Math.round(a[k] * 100 / tot(a)) : 0;
export function logos() {
  const d = el('div', 'logos');
  const a = el('img', 'logo'); a.src = 'logo-rosario.png'; a.alt = 'Municipalidad de Rosario';
  const b = el('img', 'logo cip'); b.src = 'logo-cippec.png'; b.alt = 'CIPPEC';
  d.append(a, b); return d;
}
export function brand() {
  const d = el('div', 'brand');
  d.append(el('p', 'pre', 'Conversaciones de una ciudad autónoma'), el('p', 'bt', 'La Rosario que viene'), el('p', 'theme', 'Rosario en marcha: trabajar, educar e incluir'));
  return d;
}
export function bars(i, a, cls, showRight) {
  const box = el('div', cls || ''), q = Q[i];
  q.o.forEach((o, k) => {
    const r = el('div', 'res' + (q.type === 'tr' && q.c === k && showRight ? ' right' : ''));
    const r1 = el('div', 'r1'); r1.append(el('span', '', o), el('b', '', pct(a, k) + '%'));
    const tr = el('div', 'track'), f = el('div', 'fill'); f.style.width = pct(a, k) + '%'; f.style.background = 'var(' + COL[k % 8] + ')';
    tr.append(f); r.append(r1, tr); box.append(r);
  });
  return box;
}
export function reveal(i) {
  const q = Q[i], d = el('div', 'reveal');
  d.append(el('b', '', 'Dato: ' + q.o[q.c])); d.append(document.createTextNode(q.rev)); d.append(el('small', '', 'Fuente: ' + q.src)); return d;
}
export function qrSvg(text) {
  if (typeof qrcode === 'undefined') return null;
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(); let p = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) p += `M${x} ${y}h1v1h-1z`;
  return `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" xmlns="http://www.w3.org/2000/svg" aria-label="QR"><path d="${p}" fill="#000"/></svg>`;
}
export const voteUrl = () => new URL('index.html', location.href).href;
