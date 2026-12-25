// Z tiskové barvy čísla a obálky odvodí barvy celého webu a pohlídá čitelnost.
const naRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const gam = v => v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055;
function naLch([r, g, b]) {
  [r, g, b] = [lin(r), lin(g), lin(b)];
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  const L = .2104542553 * l + .793617785 * m - .0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s;
  return [L, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
}
function zLch(L, C, H) {
  for (; ; C -= .004) { // ubírá sytost, dokud se barva nevejde do sRGB
    const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180);
    const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    const v = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
    if (C <= 0 || v.every(x => x > -.002 && x < 1.002)) return '#' + v.map(x => Math.round(gam(Math.min(1, Math.max(0, x))) * 255).toString(16).padStart(2, '0')).join('');
  }
}
const jas = h => { const [r, g, b] = naRgb(h).map(lin); return .2126 * r + .7152 * g + .0722 * b; };
const kontrast = (a, b) => { const [x, y] = [jas(a), jas(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
function ztmav(h, cil) { let [L, C, H] = naLch(naRgb(h)), b = h; while (kontrast(b, '#ffffff') < cil && L > .1) b = zLch(L -= .01, C, H); return b; }

export const jeBarva = h => /^#[0-9a-f]{6}$/i.test(h || '');
export function paleta(hlavni, akcent) {
  if (!jeBarva(hlavni)) hlavni = '#22345f';
  const [, C, H] = naLch(naRgb(hlavni)); if (!jeBarva(akcent)) akcent = zLch(.8, .15, (H + 165) % 360);
  const inkoust = '#14161c', na = b => kontrast(b, '#ffffff') >= 3.3 ? '#ffffff' : inkoust;
  return {
    '--h': hlavni, '--h-na': na(hlavni), '--h-tit': ztmav(hlavni, 3.1), '--namornicka': ztmav(hlavni, 5), '--modra': ztmav(hlavni, 5),
    '--noc': zLch(.225, Math.min(C, H > 20 && H < 110 ? .035 : .07), H), '--noc2': zLch(.32, Math.min(C, .095), H), '--ledova': zLch(.965, Math.min(C, .013), H), '--linka': zLch(.88, Math.min(C, .025), H), '--seda': zLch(.47, Math.min(C, .025), H),
    '--jantar': akcent, '--ak-na': na(akcent),
  };
}
export function obarvi(hlavni, akcent, el = document.documentElement) {
  const p = paleta(hlavni, akcent); for (const k in p) el.style.setProperty(k, p[k]);
  if (el !== document.documentElement) return;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', p['--noc']);
  return p;
}
// doplňková barva: nejvýraznější odstín obálky, který se od hlavní barvy dost liší
export function akcentZ(canvas, hlavni) {
  const m = document.createElement('canvas'); m.width = 90; m.height = 126; const x = m.getContext('2d', { willReadFrequently: true }); x.drawImage(canvas, 0, 0, 90, 126);
  const d = x.getImageData(0, 0, 90, 126).data, kos = Array.from({ length: 24 }, () => ({ v: 0, L: 0, C: 0, x: 0, y: 0 })), H0 = naLch(naRgb(hlavni))[2];
  for (let i = 0; i < d.length; i += 4) {
    const [L, C, H] = naLch([d[i] / 255, d[i + 1] / 255, d[i + 2] / 255]); if (C < .055 || L < .35) continue;
    const r = Math.abs((H - H0 + 540) % 360 - 180); if (r < 60) continue;
    const k = kos[H / 15 | 0], v = C * C * (L > .6 ? 1.6 : 1); k.v += v; k.L += L * v; k.C += C * v; k.x += Math.cos(H * Math.PI / 180) * v; k.y += Math.sin(H * Math.PI / 180) * v;
  }
  const k = kos.reduce((a, b) => b.v > a.v ? b : a); if (k.v < .25) return zLch(.8, .15, (H0 + 165) % 360);
  return zLch(Math.min(.86, Math.max(.76, k.L / k.v)), Math.max(.14, k.C / k.v), (Math.atan2(k.y, k.x) * 180 / Math.PI + 360) % 360);
}
