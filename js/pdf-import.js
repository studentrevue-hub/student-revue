// Čte PDF časopisu a skládá z něj články. Běží celé v prohlížeči, PDF se nikam neposílá.
// Opírá se o pevnou sazbu Student revue: velký titulek, řádek autora s ikonou tužky,
// tučný úvodník, text ve sloupcích, popisky fotek na výšku.

const TELO_ODCHYLKA = 0.14;
const bezDiakritiky = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const jeTucne = f => /bold|black|heavy|demi/i.test(f);
const jeKurziva = f => /ital|obli/i.test(f);
const jeIkona = f => /designball|malgun|symbol|dingbat/i.test(f);
const LIGATURY = { 'ﬁ': 'fi', 'ﬂ': 'fl', 'ﬀ': 'ff', 'ﬃ': 'ffi', 'ﬄ': 'ffl' };
const cisti = s => s.replace(/[ﬁﬂﬀﬃﬄ]/g, z => LIGATURY[z]).replace(/[\u0000-\u001f\u00ad\ufffd]/g, '');

export async function nactiCasopis(pdfjs, data, { postup = () => {}, platno }) {
  const dok = await pdfjs.getDocument({ data, verbosity: 0 }).promise;
  const strany = [];
  for (let n = 1; n <= dok.numPages; n++) {
    postup(`Čtu stranu ${n} z ${dok.numPages}`, n / dok.numPages * 0.55);
    strany.push(...await nactiStranu(pdfjs, dok, n, platno, strany.length));
  }
  const cetnost = new Map();
  for (const s of strany) for (const p of s.polozky) {
    if (p.rot || p.tmavePozadi || jeTucne(p.font)) continue;
    const k = Math.round(p.vel * 2) / 2;
    cetnost.set(k, (cetnost.get(k) || 0) + p.text.length);
  }
  const telo = [...cetnost].sort((a, b) => b[1] - a[1])[0]?.[0] || 10;
  slova = new Set(strany.flatMap(s => s.polozky.filter((p, i, P) => p.vel < telo * 1.6 && !(P[i - 1] && P[i - 1].vel > telo * 2.5) && !(P[i - 2] && !P[i - 1].text.trim() && P[i - 2].vel > telo * 2.5)).flatMap(p => p.text.toLowerCase().match(/(?<![a-zá-ž])[a-zá-ž]+(?![a-zá-ž])/g) || [])));
  const obsah = nactiObsah(strany, telo);
  const vydani = nactiVydani(strany, telo, obsah);
  const useky = rozdel(strany, telo, obsah);
  vydani.barva = barvaCisla(strany);
  const pred = strany.find(s => s.predel);
  if (pred) {
    const vse = pred.n % 2 === 0 && strany[pred.n] ? spojStrany(pred, strany[pred.n]) : pred.polozky;
    const N = p => !p.rot && !jeIkona(p.font) && p.text.trim() && p.y > 50 && p.y < pred.H - 60 && p.vel > telo * 1.4 && /condensed|black|heavy/i.test(p.font);
    const velke = vse.filter(N), max = Math.max(...velke.map(p => p.vel));
    const v = velke.filter(p => p.x < pred.W || velke.some(q => q.x < pred.W && Math.abs(q.zakl - p.zakl) < 2 && Math.abs(q.vel - p.vel) < 1)).sort((a, b) => a.zakl - b.zakl || a.x - b.x);
    const cti = x => radky(x).map(l => l.text.trim()).join(' ').replace(/\s+/g, ' ').trim();
    const t = cti(v.filter(p => p.vel > max * 0.7)), pod = cti(v.filter(p => p.vel <= max * 0.7));
    if (t) { const o = obsah.tema && bezDiakritiky(obsah.tema) === bezDiakritiky(t) ? obsah.tema : hezky(t); vydani.tema = o; }
    vydani.temaText = hezky(pod);
    const o = vrchni(pred.obrazky.filter(o => o.w * o.h > pred.W * pred.H * 0.45));
    if (o) vydani.temaObr = await vyrizni(dok, pred, { ...o, rovne: true }, platno, 2000);
  }
  const clanky = [];
  for (let i = 0; i < useky.length; i++) {
    postup(`Skládám články (${i + 1} z ${useky.length})`, 0.55 + 0.45 * i / useky.length);
    const c = await slozClanek(pdfjs, dok, strany, useky[i], telo, obsah, platno);
    if (c) clanky.push(c);
  }
  const obalka = await vykresli(dok, strany[0], 900, platno);
  await dok.loadingTask?.destroy?.();
  if (pred) { const u = uvodTematu(pred, strany, telo, vydani.tema); if (u) { const k = clanky.findIndex(c => c.strana > pred.n); clanky.splice(k < 0 ? clanky.length : k, 0, u); } }
  return { vydani, clanky, obalka, stran: strany.length };
}

/* ---------- čtení strany ---------- */

async function nactiStranu(pdfjs, dok, cisloPdf, platno, uz) {
  let n = uz + 1;
  const page = await dok.getPage(cisloPdf);
  const [x0, y0, x1, y1] = page.view;
  const W = x1 - x0, H = y1 - y0;
  const ops = await page.getOperatorList();
  const tc = await page.getTextContent({ includeMarkedContent: false });

  const meritko = 0.6;
  const vp = page.getViewport({ scale: meritko });
  const c = platno(Math.ceil(vp.width), Math.ceil(vp.height));
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  await page.render({ canvasContext: ctx, canvas: c, viewport: vp }).promise;
  const pix = ctx.getImageData(0, 0, c.width, c.height);
  const jas = (px, py) => {
    const a = Math.min(c.width - 1, Math.max(0, Math.round(px * meritko)));
    const b = Math.min(c.height - 1, Math.max(0, Math.round(py * meritko)));
    const i = (b * c.width + a) * 4;
    return pix.data[i] * 0.3 + pix.data[i + 1] * 0.59 + pix.data[i + 2] * 0.11;
  };

  const jmena = new Map();
  const jmenoPisma = id => {
    if (!jmena.has(id)) {
      let j = id;
      try { j = page.commonObjs.get(id)?.name || id; } catch {}
      jmena.set(id, j.replace(/^[A-Z]{6}\+/, ''));
    }
    return jmena.get(id);
  };
  const polozky = [];
  tc.items.forEach((it, poradi) => {
    const text = cisti(it.str);
    if (!text) return;
    const t = it.transform, vel = Math.hypot(t[2], t[3]);
    const uhel = Math.atan2(t[1], t[0]) * 180 / Math.PI;
    const x = t[4] - x0, zakl = H - (t[5] - y0);
    const p = { text, x, y: zakl - vel * 0.8, zakl, w: it.width, vel, font: jmenoPisma(it.fontName), rot: Math.abs(uhel) > 45, sikmo: Math.abs(uhel) > 1.5 && Math.abs(uhel) <= 45, uhel, poradi, strana: n };
    if (!p.rot && text.trim()) {
      const ym = [zakl - vel * 0.95, zakl + vel * 0.32];
      const vz = [];
      for (let k = 0; k <= 4; k++) for (const yy of ym) vz.push(jas(x - 1 + (it.width + 2) * k / 4, yy));
      vz.sort((a, b) => a - b);
      p.tmavePozadi = vz[vz.length >> 1] < 120;
    }
    polozky.push(p);
  });
  const obrazky = najdiObrazky(pdfjs, ops, page), barvy = barvyTitulku(pdfjs, ops, jmenoPisma);
  if (W < H * 1.15) return [{ n, pdf: cisloPdf, ox: 0, W, H, polozky, obrazky, barvy }];
  // PDF po dvoustranách: rozdělí se na levou a pravou stranu
  const pul = W / 2;
  return [0, 1].map(k => ({
    n: n + k, pdf: cisloPdf, ox: k * pul, W: pul, H, barvy: k ? [] : barvy,
    polozky: polozky.filter(p => (p.x + Math.min(p.w, 20) / 2 >= pul) === !!k).map(p => ({ ...p, x: p.x - k * pul, strana: n + k })),
    obrazky: obrazky.map(o => {
      const a = Math.max(o.x0, k * pul), b = Math.min(o.x1, (k + 1) * pul);
      if (b - a < Math.min(40, o.w * 0.5) && b - a < o.w - 1) return null;
      return b - a < o.w - 1 ? { ...o, x0: a - k * pul, x1: b - k * pul, w: b - a, cely: false } : { ...o, x0: o.x0 - k * pul, x1: o.x1 - k * pul };
    }).filter(Boolean),
  }));
}

// barva tučných titulků: každé číslo časopisu má svoji
function barvyTitulku(pdfjs, ops, jmenoPisma) {
  const O = pdfjs.OPS, out = [], zas = []; let b = '#000000', f = '', v = 0;
  for (let i = 0; i < ops.fnArray.length; i++) {
    const o = ops.fnArray[i], a = ops.argsArray[i];
    if (o === O.save) zas.push([b, f, v]);
    else if (o === O.restore) [b, f, v] = zas.pop() || [b, f, v];
    else if (o === O.setFont) { f = jmenoPisma(a[0]); v = a[1]; }
    else if (o === O.setFillRGBColor) b = typeof a[0] === 'string' ? a[0] : '#' + [...a].slice(0, 3).map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
    else if (o === O.setFillGray || o === O.setFillCMYKColor) b = '#000000';
    else if (o === O.showText && /BoldCondensed/i.test(f)) out.push([b, a[0].length || 1]);
  }
  return out;
}

function najdiObrazky(pdfjs, ops, page) {
  const O = pdfjs.OPS, out = [];
  const [vx, vy, vx1, vy1] = page.view, H = vy1 - vy, W = vx1 - vx;
  const nas = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
  let ctm = [1, 0, 0, 1, 0, 0]; const zas = [];
  for (let i = 0; i < ops.fnArray.length; i++) {
    const f = ops.fnArray[i], a = ops.argsArray[i];
    if (f === O.save) zas.push(ctm);
    else if (f === O.restore) ctm = zas.pop() || [1, 0, 0, 1, 0, 0];
    else if (f === O.transform) ctm = nas(ctm, a);
    else if (f === O.paintFormXObjectBegin) { zas.push(ctm); if (a[0]) ctm = nas(ctm, a[0]); }
    else if (f === O.paintFormXObjectEnd) ctm = zas.pop() || ctm;
    else if (f === O.paintImageXObject || f === O.paintInlineImageXObject) {
      const xs = [ctm[4], ctm[4] + ctm[0], ctm[4] + ctm[2], ctm[4] + ctm[0] + ctm[2]];
      const ys = [ctm[5], ctm[5] + ctm[1], ctm[5] + ctm[3], ctm[5] + ctm[1] + ctm[3]];
      const o = { x0: Math.min(...xs) - vx, x1: Math.max(...xs) - vx, y0: H - (Math.max(...ys) - vy), y1: H - (Math.min(...ys) - vy) };
      o.plny = { x0: o.x0, x1: o.x1, y0: o.y0, y1: o.y1 }; // celý obrázek, i co přesahuje stranu
      o.x0 = Math.max(0, o.x0); o.y0 = Math.max(0, o.y0); o.x1 = Math.min(W, o.x1); o.y1 = Math.min(H, o.y1);
      o.w = o.x1 - o.x0; o.h = o.y1 - o.y0;
      if (f === O.paintImageXObject) { o.id = a[0]; o.pw = a[1]; o.ph = a[2]; }
      o.rovne = Math.abs(ctm[1]) < 0.01 && Math.abs(ctm[2]) < 0.01 && ctm[0] > 0 && ctm[3] > 0;
      // skrz vlasové spáry mívá Affinity obrázek rozdělený, stačí pravý výřez strany
      o.cely = Math.abs(Math.max(...xs) - Math.min(...xs) - o.w) < 3 && Math.abs(Math.max(...ys) - Math.min(...ys) - o.h) < 3;
      if (o.w > 85 && o.h > 85) out.push(o);
    }
  }
  return out;
}

/* ---------- údaje o čísle a obsah ---------- */

function barvaCisla(strany) {
  const m = new Map();
  for (const s of strany.slice(1)) for (const [b, n] of s.barvy) {
    const [r, g, c] = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
    if (Math.max(r, g, c) - Math.min(r, g, c) < 25) continue; // černá, bílá, šedá
    m.set(b, (m.get(b) || 0) + n);
  }
  return [...m].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
}

function radky(polozky, siroke) {
  const r = [];
  for (const p of polozky) {
    const l = r[r.length - 1];
    if (l && Math.abs(l.zakl - p.zakl) < Math.max(2, l.vel * 0.35) && p.x > l.x1 - l.vel * 1.2 && (p.x - l.x1 < l.vel * 1.6 || (siroke && p.x - l.x1 < l.vel * 8 && Math.abs(l.zakl - p.zakl) < 0.5 && p.poradi - l.cast[l.cast.length - 1].poradi < 2.5))) { // řádek roztažený do bloku mívá velké mezery
      l.cast.push(p); l.x1 = Math.max(l.x1, p.x + p.w); if (p.text.trim()) l.vel = Math.max(l.vel, p.vel);
    } else if (p.text.trim()) r.push({ cast: [p], x0: p.x, x1: p.x + p.w, zakl: p.zakl, vel: p.vel, strana: p.strana });
  }
  for (const l of r) l.text = l.cast.map((c, i) => {
    const d = i && l.cast[i - 1];
    const mezera = d && c.x - (d.x + d.w) > c.vel * 0.17 && !/\s$/.test(d.text) && !/^\s/.test(c.text);
    return (mezera ? ' ' : '') + c.text;
  }).join('');
  return r;
}

function nactiObsah(strany, telo) {
  const out = [];
  for (const s of strany.slice(1, 8)) {
    const vse = radky(s.polozky.filter(p => !p.rot && !p.tmavePozadi));
    if (!vse.some(l => /\.{6,}/.test(l.text))) continue;
    s.jeObsah = true;
    const poY = [...s.polozky].filter(p => !p.rot && !p.tmavePozadi && p.vel < telo * 1.6 && !/^[▶►\s]+$/.test(p.text)).sort((a, b) => a.zakl - b.zakl || a.x - b.x);
    let ceka = '';
    for (const l of radky(poY)) {
      const te = l.text.match(/^\s*TÉMA:\s*(.+?)\s*$/); if (te && !/\.{4}/.test(te[1])) out.tema = te[1];
      const m = l.text.match(/^(.*?)\s*\.{4,}\s*(\d+)\s*$/);
      if (m) {
        const nazev = (ceka + ' ' + m[1]).replace(/[▶►]/g, '').replace(/^.*\.{3,}\s*\d+\s+/, '').replace(/\s+/g, ' ').trim();
        out.push({ nazev, strana: +m[2] }); ceka = '';
      } else ceka = /^(TÉMA|PEKÁRNA)|^[A-ZÁ-Ž\s]+$/.test(l.text.trim()) || l.text.length > 70 ? '' : l.text;
    }
  }
  for (const s of strany.slice(1, 8)) if (s.jeObsah) { const dalsi = strany[s.n]; if (dalsi && s.n % 2 === 0 && !out.some(o => o.strana === dalsi.n) && dalsi.polozky.filter(p => !p.tmavePozadi).map(p => p.text).join('').length < 200) dalsi.jeObsah = true; }
  return out;
}

function nactiVydani(strany, telo, obsah) {
  const vse = strany.slice(0, 5).concat(strany.slice(-2)).map(s => radky(s.polozky.filter(p => !p.rot)).map(l => l.text).join('\n')).join('\n');
  const v = { cislo: null, obdobi: '', rocnik: '', tema: '' };
  let m = vse.match(/(\d{1,3})\.\s*číslo\s*[–-]?\s*([a-zá-ž]+\s*[\/–-]\s*[a-zá-ž]+\s*20\d\d)/i) || vse.match(/(\d{1,3})\s*[–-]\s*([a-zá-ž]+\s*[\/–-]\s*[a-zá-ž]+\s*20\d\d)/i);
  if (m) { v.cislo = +m[1]; v.obdobi = m[2].replace(/\s*[\/–-]\s*/, '/').toLowerCase(); }
  else { // starší čísla mají označení jen svisle na straně s obsahem
    const sv = strany.slice(0, 6).flatMap(s => [s.polozky.filter(p => p.rot).map(p => p.text).join('').replace(/\s+/g, '')]).join('\n').match(/(\d{1,3})[–-]([a-zá-ž]+\/[a-zá-ž]+)/i);
    if (sv) { v.cislo = +sv[1]; v.obdobi = sv[2].toLowerCase(); }
  }
  m = vse.match(/číslo\s+vyšlo\s+(\d{1,2})\.\s*(\d{1,2})\.\s*(20\d\d)/i); if (m) v.vydano = `${+m[1]}. ${+m[2]}. ${m[3]}`;
  m = vse.match(/\b([IVX]+)\.\s*ročník/); if (m) v.rocnik = m[1];
  const ob = strany.find(s => s.jeObsah);
  if (obsah.tema) v.tema = obsah.tema;
  else if (ob) {
    const vel = ob.polozky.filter(p => !p.rot && !p.tmavePozadi && p.vel > telo * 2.4 && p.text.trim());
    if (vel.length) v.tema = hezky(vel.map(p => p.text).join(' ').replace(/\s+/g, ' ').trim());
  }
  return v;
}

const hezky = s => (s === s.toUpperCase() && s.length > 1) ? s[0] + s.slice(1).toLowerCase() : s;

/* ---------- rozdělení na články ---------- */

// pod velkou fotkou bývá v sazbě zapomenutá starší, platí ta nakreslená naposledy
const vrchni = a => { const m = Math.max(...a.map(o => o.w * o.h)); return a.filter(o => o.w * o.h > m * 0.9).pop(); };
function maleTitulky(vod, podpisy, telo, zac) {
  const out = [];
  for (const p of vod.filter(p => jeTucne(p.font) && !/condensed/i.test(p.font) && !p.tmavePozadi && p.vel > telo * 1.5 && p.vel <= telo * 2.9 && p.y > 40 && p.text.trim().length > 1).sort((a, b) => a.zakl - b.zakl)) {
    const h = out[out.length - 1];
    if (h && p.zakl - h.y1 < p.vel * 1.7) { h.p.push(p); h.y1 = Math.max(h.y1, p.zakl); } else out.push({ y0: p.y, y1: p.zakl, p: [p] });
  }
  return out.filter(h => podpisy.some(p => p.zakl > h.y1 && p.zakl < h.y1 + 34) && !zac.some(z => h.y0 > z.y0 - 4 && h.y0 < z.y1 + 90));
}
// název z obsahu téže strany, který má s větou společné aspoň jedno delší slovo
function nejblizsiObsah(h, obsah, n) {
  const kmeny = t => t.split(/[^a-zá-ž]+/i).map(bezDiakritiky).filter(w => w.length > 4).map(w => w.slice(0, 4)), a = kmeny(h.p.map(p => p.text).join(' '));
  return obsah.filter(o => o.strana === n).map(o => [kmeny(o.nazev).filter(w => a.includes(w)).length, o]).filter(x => x[0]).sort((x, y) => y[0] - x[0])[0]?.[1];
}

function rozdel(strany, telo, obsah) {
  const useky = [];
  let posledni = null;
  for (const s of strany) {
    if (s.n === 1 || s.jeObsah) { posledni = null; continue; }
    const vod = s.polozky.filter(p => !p.rot && p.text.trim());
    s.rubrika = vod.filter(p => p.y < 45 && p.vel > telo * 1.7 && p.vel < telo * 2.5 && !/chiller/i.test(p.font) && /[a-zá-ž]{2}/i.test(p.text)).map(p => p.text).join(' ').replace(/\s+/g, ' ').trim();
    const textu = vod.filter(p => Math.abs(p.vel - telo) < telo * TELO_ODCHYLKA && !p.tmavePozadi).reduce((a, p) => a + p.text.length, 0);
    s.textu = textu;
    // titulky: velké písmo, iniciála je jedno osamocené písmeno
    const velke = vod.filter(p => p.vel > telo * 2.9 && p.y > 40 && p.text.trim().length > 1 && !jeIkona(p.font));
    const hlavy = [];
    for (const p of [...velke].sort((a, b) => a.y - b.y)) {
      const h = hlavy[hlavy.length - 1];
      if (h && p.y - h.y1 < p.vel * 0.75) { h.p.push(p); h.y1 = Math.max(h.y1, p.zakl); }
      else hlavy.push({ y0: p.y, y1: p.zakl, p: [p] });
    }
    for (const p of vod) if (p.text.trim().length === 1 && p.vel > telo * 2.9 && /condensed/i.test(p.font) && !velke.includes(p)) {
      const h = hlavy.find(h => p.y >= h.y0 - 4 && p.zakl <= h.y1 + 4 && h.p.some(q => Math.abs(q.vel - p.vel) < 1)); if (h) h.p.push(p);
    }
    const podpisy = vod.filter(p => /designballedu/i.test(p.font) || /^[✎✏]/.test(p.text));
    const zac = hlavy.filter(h => {
      const pod = podpisy.some(p => p.y > h.y0 && p.y < h.y1 + 190);
      return pod || (textu > 250 && !posledni && h.y0 < 140 && h.p.some(p => p.vel > telo * 3.6 && /[a-zá-ž]{4}/i.test(p.text)));
    });
    // rozhovor nebo anketa bez velkého titulku: tučná věta, hned pod ní podpis a název v obsahu
    if (textu > 60 || s.n > 5) for (const h of maleTitulky(vod, podpisy, telo, zac)) {
      const o = nejblizsiObsah(h, obsah, s.n); if (!o) continue;
      zac.push({ ...h, nazev: o.nazev });
    }
    zac.sort((a, b) => a.y0 - b.y0);
    if (hlavy.length && !zac.length && textu < 250 && s.n > 3) { if (!strany.some(q => q.predel) && s.obrazky.some(o => o.w * o.h > s.W * s.H * 0.45)) s.predel = true; posledni = null; continue; } // předělová strana
    if (!hlavy.length && textu < 120 && posledni) {
      const vObsahu = obsah.some(o => o.strana === s.n);
      if (vObsahu || !s.obrazky.length) { posledni = null; continue; }
    }
    if (posledni && (zac[0] ? zac[0].y0 : s.H) > 60) posledni.casti.push({ s, y0: 0, y1: zac[0] ? zac[0].y0 - 6 : s.H });
    zac.forEach((h, i) => {
      const nad = i || !posledni ? 0 : vod.filter(p => p.y > 45 && p.zakl < h.y0 - 4 && !p.tmavePozadi && Math.abs(p.vel - telo) < telo * TELO_ODCHYLKA).reduce((a, p) => a + p.text.length, 0);
      posledni = { hlava: h, casti: [{ s, y0: i || nad > 120 || (posledni && h.y0 > s.H * 0.3) ? h.y0 - 6 : 0, y1: zac[i + 1] ? zac[i + 1].y0 - 6 : s.H }] };
      useky.push(posledni);
    });
  }
  // fotka nad titulkem na nové straně patří novému článku, když předchozí na stranu nepřetekl textem
  for (let i = 1; i < useky.length; i++) {
    const pred = useky[i - 1], ted = useky[i], c = pred.casti[pred.casti.length - 1];
    if (pred.casti.length > 1 && c.s === ted.casti[0].s) {
      const t = c.s.polozky.filter(p => !p.rot && !p.tmavePozadi && p.y < c.y1 && p.y > 45 && Math.abs(p.vel - telo) < telo * TELO_ODCHYLKA).reduce((a, p) => a + p.text.length, 0);
      // pravá strana dvoustrany: fotka nahoře ještě patří článku z levé strany
      const fotkaZleva = c.s.n % 2 === 1 && ted.hlava && c.s.obrazky.some(o => (o.y0 + o.y1) / 2 < ted.hlava.y0);
      if (t < 60 && !fotkaZleva) { pred.casti.pop(); ted.casti[0].y0 = 0; }
    }
  }
  // strany z obsahu, na kterých není text (fotopříloha, komiks), převezmeme jako obrázek
  for (const o of obsah) {
    const s = strany[o.strana - 1];
    if (!s || s.jeObsah || s.predel || /^editorial$/.test(bezDiakritiky(o.nazev)) || useky.some(u => u.casti.some(c => c.s === s))) continue;
    useky.push({ jenObraz: true, nazev: o.nazev, casti: [{ s, y0: 0, y1: s.H }] });
  }
  for (let i = useky.length - 1; i >= 0; i--) if (useky[i].hlava && /^editorial$/.test(bezDiakritiky(useky[i].hlava.p.map(p => p.text).join('')))) useky.splice(i, 1);
  useky.sort((a, b) => a.casti[0].s.n - b.casti[0].s.n || a.casti[0].y0 - b.casti[0].y0);
  for (const u of useky) {
    const p = u.casti[0].s, druha = u.casti[1]?.s;
    u.rubrika = p.rubrika || (druha && druha.rubrika) || strany[p.n - 2]?.rubrika || '';
  }
  return useky;
}

/* ---------- složení článku ---------- */

async function slozClanek(pdfjs, dok, strany, u, telo, obsah, platno) {
  const prvni = u.casti[0].s;
  if (u.jenObraz) {
    return /fotop/i.test(u.nazev) ? fotopriloha(dok, { ...u, strany }, prvni, telo, platno) : komiks(dok, u, prvni, platno);
  }
  // titulek
  const hl = u.hlava, hp = hl.p.slice().sort((a, b) => a.poradi - b.poradi);
  let nazev = '', tucne = null;
  for (const p of hp) {
    const b = jeTucne(p.font) && /condensed/i.test(p.font) || (jeTucne(p.font) && hp.some(q => !jeTucne(q.font)));
    if (b !== tucne) { if (tucne) nazev = nazev.trimEnd() + '**'; nazev = nazev.trimEnd() + ' '; if (b) nazev += '**'; tucne = b; }
    else if (nazev && !/\s$/.test(nazev)) nazev += ' ';
    nazev += p.text;
  }
  if (tucne) nazev = nazev.trimEnd() + '**';
  nazev = nazev.replace(/\s+/g, ' ').replace(/ ([!?,:])/g, '$1').trim();
  nazev = hl.nazev ? hl.nazev.replace(/^([^:]+: )(.+)$/, '$1**$2**') : podleObsahu(nazev, obsah, prvni.n);

  const S = prvni, y0 = hl.y0, vHlave = p => p.strana === S.n && p.y >= u.casti[0].y0;
  const vse = S.polozky.filter(p => vHlave(p) && p.y < u.casti[0].y1 && !p.rot && p.text.trim());
  // autor a zdroj
  const ikony = S.polozky.filter(p => vHlave(p) && /designball(edu|elec|users|docum)/i.test(p.font) && p.y > y0 && p.y < hl.y1 + 200 && !p.rot);
  // ikony: L pero (text), X foťák, l skupina (spolupráce), ostatní nápad, kresba nebo podklady
  let autor = [], zdroj = [], spoluprace = [], podklady = [], dalsi = [], podpisY = null, kam = null;
  for (const l of radky(vse.filter(p => /condensed/i.test(p.font) && /roboto/i.test(p.font) && p.vel < telo * 1.95).sort((a, b) => a.zakl - b.zakl || a.x - b.x))) {
    const ik = ikony.filter(i => Math.abs(i.zakl - l.zakl) < 6), t = l.text.trim();
    if (!ik.length) { if (kam && l.zakl - podpisY < 18 && /\(\d/.test(t)) { for (const k of kam) k.push(t); podpisY = l.zakl; } continue; }
    podpisY = l.zakl;
    const ma = r => ik.some(i => r.test(i.font.slice(0, 15) + '|' + i.text)); kam = [];
    if (ma(/edu.*\|.*L/i)) kam.push(autor);
    if (ma(/elec.*\|.*X/i)) kam.push(zdroj);
    if (ma(/users|edu.*\|.*P/i)) kam.push(spoluprace);
    if (ma(/docum|edu.*\|.*q/i)) kam.push(podklady);
    if (!kam.length) kam.push(dalsi);
    for (const k of kam) k.push(t);
  }
  if (!autor.length) autor = dalsi.splice(0); podklady.push(...dalsi);
  const pouzite = new Set(hp);
  const vPodpisu = p => /condensed/i.test(p.font) && /roboto/i.test(p.font) && podpisY && p.zakl <= podpisY + 2 && p.y > y0;
  // podtitul: kondenzované verzálky pod titulkem
  const podt = vse.filter(p => !pouzite.has(p) && !vPodpisu(p) && !jeIkona(p.font) && p.vel > telo * 1.5 && p.vel <= telo * 2.9 && p.y > 45 && p.y >= y0 - 4 && (/condensed/i.test(p.font) || p.text === p.text.toUpperCase()) && (podpisY ? p.zakl < podpisY - 8 : /condensed/i.test(p.font)) && p.text.trim().length > 1);
  // úvodník: tučné větší písmo
  const uvod = vse.filter(p => !pouzite.has(p) && !podt.includes(p) && !jeIkona(p.font) && jeTucne(p.font) && !/condensed/i.test(p.font) && p.vel > telo * 1.5 && p.vel <= telo * 2.9 && p.y > y0 && !p.tmavePozadi);
  let mez = Math.max(podpisY || 0, hl.y1) + 45;
  if (/anketa/.test(bezDiakritiky(nazev))) uvod.length = 0;
  uvod.sort((a, b) => a.y - b.y);
  for (let i = 0; i < uvod.length; i++) { if (uvod[i].y > mez) { uvod.length = i; break; } mez = Math.max(mez, uvod[i].zakl + 32); }
  for (const p of [...podt, ...uvod]) pouzite.add(p);
  const spoj = a => sluc(radky(a.sort((x, y) => x.poradi - y.poradi)));

  // tělo: položky v pořadí sazby, popisky a obrázky stranou
  const bloky = [];
  for (const cast of u.casti) {
    const s = cast.s;
    const uvnitr = s.polozky.filter(p => p.y >= cast.y0 - 2 && p.y < cast.y1 && !pouzite.has(p));
    const sikme = uvnitr.filter(p => p.sikmo).reduce((a, p) => a + p.text.length, 0);
    const rovne = uvnitr.filter(p => !p.sikmo && !p.rot && Math.abs(p.vel - telo) < telo * TELO_ODCHYLKA).reduce((a, p) => a + p.text.length, 0);
    if (/perlickarn/.test(bezDiakritiky(nazev)) || (sikme > 60 && sikme > rovne * 0.25)) {
      const H = hlasky(uvnitr);
      if (H.length) { bloky.push(...H); continue; }
      const horni = s === S ? Math.max(hl.y1, podpisY || 0) + 8 : 45;
      bloky.push({ t: 'obr', data: await vykresli(dok, s, 1500, platno, { x0: 45, x1: s.W - 45, y0: horni, y1: Math.min(cast.y1, s.H - 55) }), popis: '' });
      continue;
    }
    if (/anketa/.test(bezDiakritiky(nazev))) { // grafy jsou kreslené, převezmou se jako obrázek
      const kousek = await vykresli(dok, s, 1700, platno, { x0: 40, x1: s.W - 40, y0: s === S ? Math.max(hl.y1 + 4, cast.y0) : 45, y1: Math.min(cast.y1, s.H - 55) });
      if (s === S) { const z = kousek.getContext('2d'), k = kousek.width / (s.W - 80), y = Math.max(hl.y1 + 4, cast.y0); z.fillStyle = '#fff'; for (const p of s.polozky.filter(p => !p.rot && p.y > hl.y1 && (vPodpisu(p) || ikony.includes(p)))) z.fillRect((p.x - 44) * k, (p.zakl - p.vel - y) * k, (p.w + 10) * k, p.vel * 1.4 * k); }
      bloky.push({ t: 'obr', data: orizni(kousek, platno), popis: '' }); continue;
    }
    if (/lustit|lusteni|soutezte/.test(bezDiakritiky(nazev))) {
      // úvodní odstavec jako text, zbytek strany tak, jak vypadá v tisku
      let horni = s === S ? Math.max(hl.y1, podpisY || 0) + 6 : 45;
      // starší „Soutěžte se…“: titulek je šikmý a úvod stojí vedle křížovky, celá strana se vezme jako obrázek a titulek se zakryje
      const stara = /soutezte/.test(bezDiakritiky(nazev)), okr = stara ? 5 : 40;
      if (stara && s === S) horni = Math.min(...uvnitr.filter(p => !p.rot && !p.sikmo && !p.tmavePozadi && !jeIkona(p.font) && !vPodpisu(p) && p.y > 100 && p.vel > telo * 0.8 && p.vel < telo * 1.5 && p.text.trim().length > 2).map(p => p.y)) - 6;
      if (s === S && !stara) {
        const t = odstavce(uvnitr.filter(p => !p.rot && !p.sikmo && !p.tmavePozadi && !jeIkona(p.font) && !vPodpisu(p) && p.y > horni - 4 && ((p.vel > telo * 0.8 && p.vel < telo * 1.5) || (jeTucne(p.font) && p.vel > telo * 3 && p.text.trim().length === 1)) && !/^[●⇒►\s]+$/.test(p.text)), telo, s.n).filter(t => t.t === 'p' && !t.h.startsWith('<b>') && t.h.length > 120).sort((a, b) => a.y - b.y)[0];
        if (t) { bloky.push(t); const pod = uvnitr.filter(p => !p.rot && p.text.trim() && p.y > horni + 10 && /^\s*\(?[A-ZÁ-Ž„\d]/.test(p.text) && jeTucne(p.font) && p.vel < telo * 2).map(p => p.y); const kon = t.konec; horni = Math.min(kon + 4, ...pod.filter(y => y > horni + 30).map(y => y - 4)); }
      }
      // rámeček s tajenkou občas sahá až k číslu strany, číslo se pak zakryje
      const cis = s.polozky.find(p => !p.rot && p.y > s.H - 62 && /^\d{1,3}$/.test(p.text.trim()));
      const dole = s.polozky.filter(p => !p.rot && (stara || p.tmavePozadi) && p !== cis && p.y > s.H - 95 && p.text.trim() && p.vel > telo * 0.8), spod = dole.length ? Math.max(...dole.map(p => p.zakl)) + 14 : 0;
      const y1 = stara ? s.H - 10 : Math.min(cast.y1, Math.max(s.H - 62, Math.min(spod, s.H - 14)));
      const kousek = await vykresli(dok, s, 1700, platno, { x0: okr, x1: s.W - okr, y0: horni, y1 });
      if (stara && s === S) {
        const z = kousek.getContext('2d'), k = kousek.width / (s.W - 2 * okr); z.fillStyle = '#fff';
        for (const p of s.polozky.filter(p => p.sikmo && p.y < s.H * 0.4)) { z.save(); z.translate((p.x - okr) * k, (p.zakl - horni) * k); z.rotate(-p.uhel * Math.PI / 180); z.fillRect(-4 * k, -p.vel * 1.05 * k, (p.w + 10) * k, p.vel * 1.35 * k); z.restore(); }
      }
      if (cis && y1 > s.H - 62) { const k = kousek.width / (s.W - 2 * okr), z = kousek.getContext('2d'); z.fillStyle = '#fff'; z.fillRect((cis.x + cis.w / 2 - 15 - okr) * k, (cis.zakl - cis.vel * 0.36 - 14 - horni) * k, 30 * k, 28 * k); }
      u.rubrika = 'LUŠTĚNÍ';
      bloky.push({ t: 'obr', data: orizni(kousek, platno), popis: '' });
      continue;
    }
    const text = uvnitr.filter(p => !p.rot && !p.sikmo && !p.tmavePozadi && !jeIkona(p.font) && !vPodpisu(p) && p.y > 45 && p.zakl < s.H - 40
      && ((p.vel > telo * 0.8 && p.vel < telo * 1.5) || (jeTucne(p.font) && p.vel > telo * 3 && p.text.trim().length === 1)) && !/^[●⇒►\s]+$/.test(p.text));
    const texty = odstavce(text, telo, s.n);
    const obr = [];
    for (const o of s.obrazky) {
      const stred = (o.y0 + o.y1) / 2;
      if (stred < cast.y0 || stred > cast.y1 || o.w * o.h > s.W * s.H * 0.8) continue;
      if (s.obrazky.slice(s.obrazky.indexOf(o) + 1).some(q => Math.abs(q.x0 - o.x0) < 4 && Math.abs(q.y0 - o.y0) < 4 && Math.abs(q.x1 - o.x1) < 4 && Math.abs(q.y1 - o.y1) < 4)) continue; // překrytý obrázek
      if (obr.some(q => Math.abs(q.o.x0 - o.x0) < 4 && Math.abs(q.o.y0 - o.y0) < 4)) continue;
      if (jeQR(o)) continue;
      if (s.polozky.filter(p => p.tmavePozadi && p.x > o.x0 && p.x < o.x1 && p.y > o.y0 && p.y < o.y1).reduce((a, p) => a + p.text.length, 0) > 260) continue; // podklad pod textem
      // fotka přes dvoustranu
      if (o.x0 < 3 && s.n % 2 === 1) { const l = strany[s.n - 2]; if (l && l.obrazky.some(q => q.x1 > l.W - 3 && Math.abs(q.y0 - o.y0) < 4 && Math.abs(q.h - o.h) < 6)) continue; }
      let data = await vyrizni(dok, s, o, platno);
      if (o.x1 > s.W - 3 && s.n % 2 === 0) {
        const pr = strany[s.n], q = pr && pr.obrazky.find(q => q.x0 < 3 && Math.abs(q.y0 - o.y0) < 4 && Math.abs(q.h - o.h) < 6);
        if (q) data = spojVedle(data, await vyrizni(dok, pr, q, platno), platno);
      }
      if (data) obr.push({ o, blok: { t: 'obr', data, popis: popisek(s, o), strana: s.n } });
    }
    if (s !== S || cast.y0 > 0 || true) zarad(bloky, texty, obr, s === S);
  }
  const text = bloky.filter(b => b.t !== 'obr').map(b => b.h).join(' ');
  if (!text && !bloky.length) return null;
  const cist = bloky.map(b => b.t === 'obr' ? { t: 'obr', data: b.data, popis: b.popis } : b.t === 'hl' ? b : { t: b.t, h: b.h });
  navaz(cist);
  let podtitul = spoj(podt).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
  if (podtitul && bezDiakritiky(nazev).includes(bezDiakritiky(podtitul))) podtitul = '';
  if (/^[^:]*(okénko|neplech|příloha|past)[^:]*: \*\*/i.test(nazev) && !bezDiakritiky(nazev).startsWith(bezDiakritiky(hp.map(p => p.text).join('')))) { u.rubrika = nazev.split(':')[0]; nazev = '**' + nazev.replace(/^[^:]+:\s*\**/, ''); }
  const zaver = cist.findIndex(b => b.t === 'p' && /^(<[bi]>)*Za redakci/.test(b.h)); if (zaver >= 0) cist.push(cist.splice(zaver, 1)[0]);
  let uvodnik = spoj(hl.nazev && !/anketa/i.test(hl.nazev) ? hp : uvod).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
  if (uvodnik && uvodnik.length < 48 && !/[.!?…“]$/.test(uvodnik)) { cist.unshift({ t: 'h', h: esc(uvodnik) }); uvodnik = ''; }
  return {
    nazev, podtitul, rubrika: u.rubrika.toUpperCase(), autor: autor.join(', ').replace(/,\s*,/g, ','), zdroj: zdroj.join(', '), spoluprace: spoluprace.join(', '), podklady: podklady.join(', '),
    uvodnik, strana: S.n, konec: u.casti[u.casti.length - 1].s.n, bloky: cist,
  };
}

// text přes hřbet: pdf.js vrátí na každé straně jen písmena, která na ní leží, řádky se tu zase spojí
function spojStrany(l, r) {
  const P = r.polozky.map(p => ({ ...p, x: p.x + l.W, poradi: p.poradi + 1e5 })), kraj = l.polozky.filter(q => !q.rot && q.x + q.w > l.W - q.vel * 0.7 && q.text.trim());
  for (const p of P) {
    if (p.rot || p.x > l.W + p.vel * 0.8) continue;
    const q = kraj.find(q => Math.abs(q.zakl - p.zakl) < 1.5 && Math.abs(q.vel - p.vel) < 0.6 && q.x < p.x + 0.6);
    if (!q) continue;
    p.poradi = q.poradi + 0.5;
    if (p.x < q.x + q.w - p.vel * 0.12 && p.text[0] === q.text.trimEnd().slice(-1)) { const d = p.w / p.text.length; p.text = p.text.slice(1); p.x = q.x + q.w; p.w -= d; }
  }
  return [...l.polozky, ...P].filter(p => p.text).sort((a, b) => a.poradi - b.poradi);
}

// pořadí čtení podle sloupců (mezera mezi sloupci = místo, kam nesahá žádný řádek)
function poSloupcich(P, telo) {
  const T = P.filter(p => p.text.trim()).sort((a, b) => a.x - b.x), meze = []; let konec = -1e9;
  for (const p of T) { if (p.x > konec + 5) meze.push(p.x - 1); konec = Math.max(konec, p.x + p.w); }
  const sl = p => meze.filter(m => p.x >= m).length, y = p => p.vel > telo * 3 ? -1 : p.zakl;
  return P.map(p => [p, sl(p), y(p)]).sort((a, b) => a[1] - b[1] || (Math.abs(a[2] - b[2]) > 1.5 ? a[2] - b[2] : a[0].x - b[0].x)).map(([p], i) => ({ ...p, poradi: i }));
}

// některá čísla mají přímo na předělové straně krátký úvod k tématu
function uvodTematu(s, strany, telo, tema) {
  const dva = s.n % 2 === 0 && strany[s.n], vse = dva ? spojStrany(s, dva) : s.polozky;
  const bl = odstavce(poSloupcich(vse.filter(p => !p.rot && !jeIkona(p.font) && p.y > 45 && p.zakl < s.H - 15 && ((Math.abs(p.vel - telo) < telo * TELO_ODCHYLKA) || (jeTucne(p.font) && /roboto/i.test(p.font) && p.vel > telo * 3 && p.text.trim().length === 1)) && !/^[●⇒►\s]+$/.test(p.text)), telo), telo, s.n);
  if (bl.reduce((a, b) => a + b.h.length, 0) < 500) return null;
  const c = bl.map(b => ({ t: b.t, h: b.h })); if (c.every(b => /^<b>[^<]*(<\/?i>[^<]*)*<\/b>$/.test(b.h))) c.forEach(b => { b.h = b.h.slice(3, -4); }); navaz(c); let autor = '';
  const z = c[c.length - 1], m = z.h.match(/\s*\(([A-ZÁ-Ž]{2,3}(?:&amp;[A-ZÁ-Ž]{2,3})*)\)\s*((?:<\/[bi]>)*)$/); if (m) { autor = m[1].replace(/&amp;/g, ', '); z.h = z.h.slice(0, m.index) + m[2]; }
  return { nazev: `**${tema}**`, podtitul: '', rubrika: 'TÉMA', autor, zdroj: '', spoluprace: '', podklady: '', uvodnik: '', strana: s.n, konec: dva ? s.n + 1 : s.n, bloky: c };
}

// celostránková fotka, pod ní souřadnice, místo a text, na konci iniciály autora
async function fotopriloha(dok, u, s, telo, platno) {
  const misto = u.nazev.replace(/^[^:(]+[:(]\s*/, '').replace(/\)\s*$/, '');
  const v = s.polozky.filter(p => !p.rot && p.text.trim() && !(p.y < 45 && p.vel > telo * 1.25) && !(p.y > s.H - 62 && /^\d{1,3}$/.test(p.text.trim()))), text = v.filter(p => p.vel < telo * 1.25), vetsi = v.filter(p => p.vel >= telo * 1.25);
  let h = sluc(radky(text.sort((a, b) => a.poradi - b.poradi))).replace(/<\/?[bi]>/g, '').trim(), autor = '';
  const m = h.match(/\s*\(([A-ZÁ-Ž]{1,3}\.?\s?[A-ZÁ-Ž]{0,2}\.?)\)\s*$/); if (m) { autor = m[1]; h = h.slice(0, m.index).trim(); }
  const L = radky(vetsi.sort((a, b) => a.zakl - b.zakl || a.x - b.x)).map(l => l.text.trim());
  const sour = L.filter(t => /^[NSEWZVJ]\s*\d/.test(t)).join(' '), kde = L.filter(t => !/^[NSEWZVJ]\s*\d/.test(t)).join(' ');
  const zdr = s.polozky.filter(p => p.rot && !jeIkona(p.font)).sort((a, b) => a.poradi - b.poradi).map(p => p.text).join('').trim();
  const hotova = f => ({ nazev: `**${misto[0].toUpperCase()}${misto.slice(1)}**`, podtitul: [kde && bezDiakritiky(kde) !== bezDiakritiky(misto) ? kde : '', sour].filter(Boolean).join(', '), rubrika: 'FOTOPŘÍLOHA', autor, zdroj: domena(zdr), spoluprace: '', uvodnik: '', strana: s.n, konec: s.n,
    bloky: [{ t: 'obr', data: f, popis: '' }, ...(h ? [{ t: 'p', h }] : [])] });
  // fotka končí tam, kde začíná jednobarevný pruh s textem
  const c = await vykresli(dok, s, 1500, platno), k = c.width / s.W, x = c.getContext('2d', { willReadFrequently: true });
  let y = Math.round((Math.min(s.H, ...v.map(p => p.y)) - 6) * k); const strop = c.height * 0.4;
  const jednobarevny = yy => { const d = x.getImageData(0, yy, c.width, 1).data; let mn = [255, 255, 255], mx = [0, 0, 0]; for (let i = c.width * 0.05 | 0; i < c.width * 0.9; i += 6) for (let q = 0; q < 3; q++) { const w = d[i * 4 + q]; if (w < mn[q]) mn[q] = w; if (w > mx[q]) mx[q] = w; } return mx.every((w, q) => w - mn[q] < 14); };
  const pruh = y < c.height && jednobarevny(y);
  if (pruh) while (y > strop && jednobarevny(y)) y -= 2;
  const velka = !pruh && vrchni(s.obrazky.filter(o => o.h > s.H * 0.85 && o.w > s.W * 0.85));
  if (velka) {
    let d = await vyrizni(dok, s, velka, platno, 1900); const pr = u.strany && s.n % 2 === 0 ? u.strany[s.n] : null, q = pr && pr.obrazky.findLast(o => o.x0 < 3 && Math.abs(o.h - velka.h) < 8 && Math.abs(o.y0 - velka.y0) < 6);
    if (q && !pr.polozky.some(p => !p.rot && p.vel > telo * 2.9 && p.y > 45 && p.text.trim().length > 1)) d = spojVedle(d, await vyrizni(dok, pr, q, platno, 1900), platno);
    return hotova(d);
  }
  const f = platno(Math.round(c.width * 0.955), Math.max(10, y)); f.getContext('2d').drawImage(c, 0, 0);
  return hotova(f);
}
const domena = t => { const m = t.match(/^https?:\/\/(?:www\.)?([^\/\s]+)/); return m ? m[1] : t; };

async function komiks(dok, u, s, platno) {
  const m = u.nazev.match(/^(.+?)(?::| [–-])\s*(.+)$/);
  const autor = radky(s.polozky.filter(p => p.text.trim() && !jeIkona(p.font) && !p.tmavePozadi)).map(l => l.text).find(t => /\(\d\.\s*[A-Z]\)/.test(t)) || autorNaVysku(s);
  const o = s.obrazky.slice().sort((a, b) => b.w * b.h - a.w * a.h)[0];
  // strana tak, jak je v tisku, jen bez čísla strany, rubriky a svislého podpisu
  let c = await vykresli(dok, s, 1800, platno); const x = c.getContext('2d'), k = c.width / s.W; x.fillStyle = '#fff';
  const zakryj = (a, b, w, h) => x.fillRect(a * k, b * k, w * k, h * k);
  for (const p of s.polozky.filter(p => p.text.trim())) {
    if (!p.rot && p.y > s.H - 62 && /^\d{1,3}$/.test(p.text.trim())) zakryj(p.x + p.w / 2 - 15, p.zakl - p.vel * 0.36 - 14, 30, 28);
    if (!p.rot && p.y > s.H - 62 && /condensed/i.test(p.font) && /roboto/i.test(p.font)) zakryj(p.x - 24, p.zakl - p.vel, p.w + 30, p.vel * 1.4);
    if (p.rot && /condensed/i.test(p.font) || p.rot && jeIkona(p.font)) zakryj(p.x - p.vel * 1.1, p.zakl - p.w - 3, p.vel * 1.6, p.w + 6);
  }
  if (o && o.w * o.h > s.W * s.H * 0.3 && o.w < s.W - 8) { const n = platno(Math.round(o.w * k), Math.round(o.h * k)); n.getContext('2d').drawImage(c, -o.x0 * k, -o.y0 * k); c = n; }
  c = orizni(c, platno);
  return { nazev: m ? `${m[1]}: **„${m[2][0].toUpperCase()}${m[2].slice(1)}“**` : u.nazev, podtitul: '', rubrika: m ? 'KOMIKS' : '', autor: autor.trim(), zdroj: '', spoluprace: '', uvodnik: '', strana: s.n, konec: s.n, bloky: [{ t: 'obr', data: c, popis: '' }] };
}

// odřízne prázdné bílé okraje
function orizni(c, platno) {
  const w = c.width, h = c.height, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  let x0 = w, x1 = 0, y0 = h, y1 = 0;
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const i = (y * w + x) * 4; if (d[i] < 238 || d[i + 1] < 238 || d[i + 2] < 238) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  if (x1 <= x0 || y1 <= y0) return c;
  const m = 14; x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(w, x1 + m); y1 = Math.min(h, y1 + m);
  const n = platno(x1 - x0, y1 - y0); n.getContext('2d').drawImage(c, -x0, -y0); return n;
}

// hlášky v bublinách: tučná kurzíva je citát, světlá kurzíva pod ním kdo a kdy
function hlasky(polozky) {
  const out = []; let h = null, pred = null;
  for (const p of polozky.filter(p => !p.rot && jeKurziva(p.font) && p.vel < 14).sort((a, b) => a.poradi - b.poradi)) {
    const b = jeTucne(p.font); if (!p.text.trim() && !h) continue;
    if (p.text.trim()) {
      if (b && (!h || h.kdo || (/^\s*„/.test(p.text) && /“\s*$/.test(h.h)))) { h = { h: '', kdo: '' }; out.push(h); pred = null; }
      if (!h) continue;
    }
    const k = b || !p.text.trim() && !h.kdo ? 'h' : 'kdo';
    let sp = '';
    if (pred && h[k] && p.text.trim()) {
      const a = (pred.uhel || 0) * Math.PI / 180, dx = p.x - pred.x, dy = p.zakl - pred.zakl, podel = dx * Math.cos(a) - dy * Math.sin(a), kolmo = dx * Math.sin(a) + dy * Math.cos(a);
      if (Math.abs(kolmo) > pred.vel * 0.5) { if (/[a-zá-ž]-$/i.test(h[k]) && /^[a-zá-ž]/.test(p.text)) h[k] = h[k].slice(0, -1); else sp = ' '; }
      else if (podel - pred.w > pred.vel * 0.17) sp = ' ';
    }
    h[k] += sp + p.text; if (p.text.trim()) pred = p;
  }
  for (let i = 1; i < out.length; i++) if (!/^\s*[„(]/.test(out[i].h) && !/“/.test(out[i - 1].h)) { out[i - 1].h += ` ${out[i - 1].kdo} ${out[i].h}`; out[i - 1].kdo = out[i].kdo; out.splice(i--, 1); }
  const u = t => t.replace(/\s+/g, ' ').replace(/ ([,.;:!?“])/g, '$1').trim();
  return out.map(x => ({ t: 'hl', h: esc(u(x.h)), kdo: esc(u(x.kdo)) })).filter(x => x.h.length > 3);
}

const jeQR = o => o.pw && o.pw === o.ph && o.w < 110;

function autorNaVysku(s) {
  const t = s.polozky.filter(p => p.rot && !jeIkona(p.font)).map(p => p.text).join('').replace(/\s+/g, ' ');
  return (t.match(/[A-ZÁ-Ž][^\d(]+\(\d\.\s*[A-Z]\)/) || [''])[0].trim();
}

function podleObsahu(nazev, obsah, strana) {
  const cil = bezDiakritiky(nazev);
  const o = obsah.find(o => bezDiakritiky(o.nazev) === cil) || obsah.find(o => o.strana === strana && cil.length > 4 && bezDiakritiky(o.nazev).startsWith(cil));
  const naStrane = obsah.filter(o => o.strana === strana);
  if (!o && naStrane.length === 1) return naStrane[0].nazev.replace(/^([^:]+:) (.+)$/, '$1 **$2**');
  if (!o) return nazev.replace(/[^*]+/g, (x, i) => i < 2 ? hezky(x) : x.toLowerCase() === x ? x : (x === x.toUpperCase() ? x.toLowerCase() : x));
  // přenes velikost písmen z obsahu, zachovej tučné části
  const zdroj = [...o.nazev]; let j = 0, out = '';
  for (const z of nazev) {
    if (!bezDiakritiky(z)) { out += z; continue; }
    while (j < zdroj.length && !bezDiakritiky(zdroj[j])) j++;
    out += j < zdroj.length ? zdroj[j++] : z.toLowerCase();
  }
  return out;
}

function popisek(s, o) {
  // popisek stojí na výšku těsně vedle fotky
  const sl = new Map();
  for (const p of s.polozky) if (p.rot && !jeIkona(p.font) && p.vel < 9.5) {
    const k = Math.round(p.x / 3); if (!sl.has(k)) sl.set(k, []); sl.get(k).push(p);
  }
  let nej = '', nd = 26;
  for (const a of sl.values()) {
    const ax = a[0].x, uvn = a.filter(p => p.zakl > o.y0 - 12 && p.zakl < o.y1 + 14);
    if (uvn.length < 1) continue;
    const d = ax < o.x0 ? o.x0 - ax : ax > o.x1 ? ax - o.x1 : 99;
    if (d < nd) { nd = d; nej = uvn.sort((p, q) => p.poradi - q.poradi).map(p => p.text).join('').replace(/\s+/g, ' ').trim(); }
  }
  return nej;
}

/* ---------- text ---------- */

function styl(font) { return (jeTucne(font) ? 'b' : '') + (jeKurziva(font) ? 'i' : ''); }

function odstavce(polozky, telo, strana) {
  const lin = radky(polozky.sort((a, b) => a.poradi - b.poradi), true);
  // iniciála se přilepí k následujícímu řádku
  const L = [];
  for (let i = 0; i < lin.length; i++) {
    const l = lin[i];
    if (l.vel > telo * 2.5) {
      const pis = l.cast.find(c => c.vel > telo * 2.5).text.trim();
      const zb = l.cast.filter(c => c.vel <= telo * 2.5);
      if (zb.length) { l.cast = zb; l.x0 = zb[0].x; l.vel = telo; l.inic = pis; L.push(l); }
      else if (lin[i + 1]) lin[i + 1].inic = pis;
      continue;
    }
    L.push(l);
  }
  // pravý okraj sloupce
  const okraj = l => Math.max(...L.filter(q => Math.abs(q.x0 - l.x0) < 45 && q.x1 > l.x0 && Math.abs(q.zakl - l.zakl) < 260).map(q => q.x1));
  const out = []; let a = null, pred = null;
  for (const l of L) {
    const f = styl(l.cast.find(c => c.text.trim())?.font || '');
    let odr = /^\s*([•▪‣]|[-–]\s|\d+\)\s)/.test(l.text);
    // pomlčka na začátku řádku uprostřed věty není odrážka
    if (odr && pred && !a.odr && /^\s*[-–]\s/.test(l.text) && pred.x1 > okraj(pred) - 9 && !/[.:;!?…]\s*$/.test(pred.text)) odr = false;
    let novy = !pred;
    if (pred) {
      const dy = l.zakl - pred.zakl, plny = pred.x1 > okraj(pred) - 9;
      const celyStejny = r => new Set(r.cast.filter(c => c.text.trim()).map(c => styl(c.font))).size === 1;
      if (dy > 0 && Math.abs(l.x0 - pred.x0) < 60) novy = dy > pred.vel * 1.75 || odr || (!plny && !l.obtek && (f !== pred.f || /[.!?…“:]\s*$/.test(pred.text)) && l.x0 <= pred.x0 + 2);
      else novy = !plny || odr || (f !== pred.f && celyStejny(pred) && celyStejny(l) && /[.!?…“]\s*$/.test(pred.text));
      if (!novy && f !== pred.f && f.includes('b') !== pred.f.includes('b') && celyStejny(pred) && celyStejny(l) && /[.!?…“]\s*$/.test(pred.text)) novy = true;
      if (l.inic) novy = true;
    }
    if (novy) { a = { lin: [], y: l.zakl - l.vel, x0: l.x0, x1: l.x1, odr }; out.push(a); }
    a.lin.push(l); a.y1 = l.zakl; a.konec = Math.max(a.konec || 0, l.zakl); a.x1 = Math.max(a.x1, l.x1); l.f = f; pred = l; a.plnyKonec = false;
    a.konecPlny = l.x1 > okraj(l) - 9;
  }
  return out.map(o => {
    let h = sluc(o.lin);
    const cisty = h.replace(/<[^>]+>/g, '').trim();
    if (!cisty) return null;
    const vseTucne = /^(<[bi]>)*<b>/.test(h) && o.lin.every(l => l.cast.every(c => !c.text.trim() || jeTucne(c.font)));
    let t = 'p';
    if (/^https?:\/\/\S+$/.test(cisty)) h = `<a href="${cisty}">${cisty}</a>`;
    else if (vseTucne && cisty.length < 75 && !/[.]$/.test(cisty)) { t = 'h'; h = cisty; }
    else if (o.odr && /^\s*(<[bi]>)*\s*[•▪‣–-]/.test(h)) { t = 'li'; h = h.replace(/^(\s*(?:<[bi]>)*)\s*[•▪‣–-]\s*/, '$1'); }
    return { t, h: h.trim(), konec: o.konec, y: o.y, y1: o.y1, x0: o.x0, x1: o.x1, strana, konecPlny: o.konecPlny };
  }).filter(Boolean);
}

// řádky -> HTML s <b>/<i>, dělení slov na konci řádku se zruší
// iniciála „V“ + „devět“: jestli je to předložka nebo začátek slova, prozradí slova v časopisu
let slova = new Set();
const CASTA = new Set('co rámci letiště našemu bilbaa jednoduchosti přes tomto této tom tu době roce pátek pondělí úterý středu sobotu neděli devět deset letošním dnešní teď přeci přece tak proto'.split(' '));
function predlozka(i, zbytek) {
  const z = (zbytek.match(/^[a-zá-ž]+/) || [''])[0];
  return /^[VIKSZOUA]$/.test(i) && z.length > 1 && (z !== 'co' || i === 'A') && !slova.has(i.toLowerCase() + z) && (CASTA.has(z) || (z.length > 3 && slova.has(z)));
}

function sluc(lin) {
  let kusy = [];
  lin.forEach((l, i) => {
    let prvni = true;
    l.cast.forEach((c, k) => {
      let t = c.text; if (!t) return;
      const d = k && l.cast[k - 1];
      if (d && c.x - (d.x + d.w) > c.vel * 0.17 && !/\s$/.test(d.text) && !/^\s/.test(t)) t = ' ' + t;
      if (prvni && t.trim()) {
        prvni = false;
        if (l.inic) { t = t.trimStart(); t = l.inic + (predlozka(l.inic, l.cast.slice(k).map(c => c.text).join('').trim()) ? ' ' : '') + t; }
        else if (i) {
          const z = kusy[kusy.length - 1];
          if (z && /[a-zá-ž]-\s*$/i.test(z.t) && /^\s*-/.test(t)) { z.t = z.t.trimEnd(); t = t.trimStart().slice(1); }
          else if (z && /[a-zá-ž]-\s*$/i.test(z.t) && /^\s*[a-zá-ž]/.test(t)) { z.t = z.t.trimEnd().slice(0, -1); t = t.trimStart(); }
          else if (z && /\/\s*$/.test(z.t)) { z.t = z.t.trimEnd(); t = t.trimStart(); }
          else if (z && !/\s$/.test(z.t)) t = ' ' + t.trimStart();
        }
      }
      const s = styl(c.font), z = kusy[kusy.length - 1];
      if (z && (z.s === s || !t.trim())) z.t += t; else kusy.push({ s, t });
    });
  });
  return kusy.map(k => {
    const m = k.t.replace(/\s+/g, ' ').match(/^(\s*)([\s\S]*?)(\s*)$/); if (!m[2]) return m[1] || m[3];
    let h = esc(m[2]).replace(/(^|[\s(„])([ksvzouaiKSVZOUAI]) /g, '$1$2\u00a0');
    if (k.s.includes('i')) h = `<i>${h}</i>`; if (k.s.includes('b')) h = `<b>${h}</b>`;
    return m[1] + h + m[3];
  }).join('').replace(/\s+([,.;:!?])/g, '$1').replace(/ {2,}/g, ' ').trim();
}

// navazující odstavce přes zlom sloupce nebo strany
function navaz(b) {
  for (let i = 1; i < b.length; i++) {
    if (b[i].t !== 'p' ) continue;
    let j = i - 1; while (j >= 0 && b[j].t === 'obr') j--;
    const z = b[j]; if (!z || (z.t !== 'p' && z.t !== 'li')) continue;
    const a = z.h.replace(/(<\/[bi]>)+$/, ''), zac = b[i].h.replace(/^(<[bi]>)+/, '');
    if (/[a-zá-ž]-$/i.test(a) && /^[a-zá-ž]/.test(zac)) {
      const konec = z.h.slice(a.length);
      z.h = a.slice(0, -1) + konec + b[i].h; b.splice(i, 1); i--;
    } else if (!/[.!?…:“”"»)*]$/.test(a.trim()) && /^[a-zá-ž0-9(„]/.test(zac)) { z.h += ' ' + b[i].h; b.splice(i, 1); i--; }
    if (b[j]) b[j].h = b[j].h.replace(/<\/b><b>|<\/i><i>|<\/i><\/b><b><i>/g, '').replace(/<\/b> <b>/g, ' ').replace(/<\/i><\/b> <b><i>/g, ' ');
  }
}

// obrázky se vloží mezi odstavce rovnoměrně podle strany
function zarad(bloky, texty, obr, prvniStrana) {
  obr.sort((a, b) => a.o.y0 - b.o.y0 || a.o.x0 - b.o.x0);
  if (!texty.length) { bloky.push(...obr.map(o => o.blok)); return; }
  if (obr.length > 3) { bloky.push(...texty, ...obr.map(o => o.blok)); return; }
  const n = texty.length, mista = obr.map((o, i) => {
    if (prvniStrana && i === 0 && !bloky.some(b => b.t === 'obr')) return 0;
    return Math.max(1, Math.round((i + (prvniStrana ? 0 : 0.5)) * n / Math.max(1, obr.length)));
  });
  texty.forEach((t, i) => { obr.forEach((o, k) => { if (mista[k] === i) bloky.push(o.blok); }); bloky.push(t); });
  obr.forEach((o, k) => { if (mista[k] >= n) bloky.push(o.blok); });
  for (let i = 1; i < bloky.length; i++) if (bloky[i].t === 'obr' && bloky[i - 1].t === 'h') { let j = i - 1; while (j > 0 && bloky[j - 1].t === 'h') j--; bloky.splice(j, 0, bloky.splice(i, 1)[0]); }
}

/* ---------- obrázky ---------- */

async function vykresli(dok, s, sirka, platno, vyrez) {
  const page = await dok.getPage(s.pdf), z = vyrez || { x0: 0, y0: 0, x1: s.W, y1: s.H };
  const v = { x0: z.x0 + s.ox, x1: z.x1 + s.ox, y0: z.y0, y1: z.y1 };
  const m = sirka / (v.x1 - v.x0), vp = page.getViewport({ scale: m, offsetX: -v.x0 * m, offsetY: -v.y0 * m });
  const c = platno(Math.round((v.x1 - v.x0) * m), Math.round((v.y1 - v.y0) * m)), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  await page.render({ canvasContext: x, canvas: c, viewport: vp }).promise;
  return c;
}

async function surovy(dok, s, o, platno) {
  const page = await dok.getPage(s.pdf), pool = o.id.startsWith('g_') ? page.commonObjs : page.objs;
  const im = await new Promise(r => { let h = false; const k = setTimeout(() => { if (!h) { h = true; r(null); } }, 6000); try { pool.get(o.id, d => { if (!h) { h = true; clearTimeout(k); r(d); } }); } catch { h = true; clearTimeout(k); r(null); } });
  const zd = im && (im.bitmap || naPlatno(im, platno)); return zd ? { im, zd } : null;
}

const MAX = 1400;
async function vyrizni(dok, s, o, platno, max = MAX) {
  if (o.id && o.rovne) {
    const { im, zd } = await surovy(dok, s, o, platno) || {};
    if (zd) {
      // samotná fotka bez textů, které přes ni v sazbě leží; výřez podle toho, co je na straně vidět
      const p = o.plny, W = im.width, H = im.height, fx = (o.x0 + s.ox - p.x0) / (p.x1 - p.x0), fy = (o.y0 - p.y0) / (p.y1 - p.y0);
      const sx = Math.max(0, fx) * W, sy = Math.max(0, fy) * H, w = Math.min(W - sx, (o.x1 - o.x0) / (p.x1 - p.x0) * W), h = Math.min(H - sy, (o.y1 - o.y0) / (p.y1 - p.y0) * H);
      const k = Math.min(1, max / Math.max(w, h * 0.8)), c = platno(Math.round(w * k), Math.round(h * k)), x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(zd, sx, sy, w, h, 0, 0, c.width, c.height);
      return c;
    }
  }
  return vykresli(dok, s, Math.min(max, Math.round(o.w * 4)), platno, o);
}

function naPlatno(im, platno) {
  if (!im.data) return null;
  const { width: w, height: h, data } = im, c = platno(w, h), x = c.getContext('2d'), d = x.createImageData(w, h), n = w * h;
  if (data.length >= n * 4) d.data.set(data.subarray(0, n * 4));
  else if (data.length >= n * 3) for (let i = 0, j = 0, k = 0; i < n; i++) { d.data[k++] = data[j++]; d.data[k++] = data[j++]; d.data[k++] = data[j++]; d.data[k++] = 255; }
  else return null;
  x.putImageData(d, 0, 0); return c;
}

function spojVedle(a, b, platno) {
  const h = Math.min(a.height, b.height), wa = Math.round(a.width * h / a.height), wb = Math.round(b.width * h / b.height);
  const k = Math.min(1, 1900 / (wa + wb)), c = platno(Math.round((wa + wb) * k), Math.round(h * k)), x = c.getContext('2d');
  x.drawImage(a, 0, 0, Math.ceil(wa * k), c.height); x.drawImage(b, Math.round(wa * k), 0, Math.ceil(wb * k), c.height);
  return c;
}
