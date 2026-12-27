import { obarvi, paleta } from './barvy.js';
import * as pohyb from './pohyb.js';
import { SKUPINY, RUBRIKY, nazevRubriky } from './rubriky.js';
export const $ = (s, k = document) => k.querySelector(s);
export const $$ = (s, k = document) => [...k.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
// rozepsané změny z administrace: cesta k obrázku -> dočasná adresa
export const nahledy = new Map();
export const adresa = u => nahledy.get(u) || (/^(https?:|data:image\/|mailto:|tel:|obrazky\/|#)/i.test(u || '') ? esc(u) : '');
// **tučná část** titulku je v časopise modrá
export const titulek = n => esc(n).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*\*/g, '').replace(/(^|\s|&nbsp;|>)([ksvzouai]) /gi, '$1$2&nbsp;');
export const bezHvezd = n => String(n || '').replace(/\*\*/g, '');
const pulka = n => { if (/\*\*/.test(n)) return n; const s = n.split(' '); if (s.length < 3) return `**${n}**`; let k = Math.ceil(s.length / 2); while (k < s.length - 1 && s[k - 1].length < 3) k++; return s.slice(0, k).join(' ') + ' **' + s.slice(k).join(' ') + '**'; };

// propustí jen základní formátování
export function vycisti(html) {
  const d = new DOMParser().parseFromString(`<div>${html || ''}</div>`, 'text/html').body.firstChild;
  const projdi = u => {
    for (const p of [...u.childNodes]) {
      if (p.nodeType === 3) continue;
      if (p.nodeType !== 1 || /^(SCRIPT|STYLE|IFRAME|OBJECT|SVG|MATH|TEMPLATE)$/i.test(p.tagName)) { p.remove(); continue; }
      projdi(p);
      if (!/^(P|B|STRONG|I|EM|U|BR|UL|OL|LI|H3|A|BLOCKQUOTE)$/.test(p.tagName)) { p.replaceWith(...p.childNodes); continue; }
      const h = p.getAttribute('href');
      for (const a of [...p.attributes]) p.removeAttribute(a.name);
      if (p.tagName === 'A' && adresa(h)) { p.setAttribute('href', h); if (/^http/.test(h)) { p.target = '_blank'; p.rel = 'noopener'; } }
    }
  };
  projdi(d); return d.innerHTML;
}

const ZNAK = '<path transform="translate(3.6 21.2)" d="M 7.7 -13 L 7.6 -12.7 L 7.3 -12.6 L 7 -12.6 L 6.8 -12.9 L 7 -13.1 L 7.4 -13.1 Z M 7.5 -13.6 L 7.3 -13.2 L 7 -13.2 L 6.6 -13.4 L 6.2 -13.6 L 5.8 -13.8 L 5.8 -14.1 L 5.3 -14.2 L 5 -14.3 L 4.5 -14.2 L 4 -14.2 L 3.6 -14.2 L 3 -14 L 2.5 -13.7 L 1.8 -13 L 1.6 -12.6 L 1.4 -12.1 L 1.4 -11.5 L 1.6 -11 L 1.8 -10.7 L 2.5 -10.2 L 2.9 -9.9 L 3.3 -9.6 L 3.7 -9.3 L 4.1 -9 L 4.9 -8.5 L 5.3 -8.2 L 5.6 -7.8 L 5.9 -7.6 L 6 -7.3 L 6.4 -6.6 L 6.6 -6.2 L 6.7 -5.8 L 6.9 -5.2 L 7 -4.8 L 7.1 -4.1 L 7 -3.6 L 6.7 -3 L 6.5 -2.5 L 6.2 -2.1 L 6.1 -1.8 L 5.7 -1.4 L 5.4 -1.2 L 4.8 -1 L 4.1 -0.8 L 3.6 -0.7 L 3 -0.8 L 2.6 -0.9 L 2.2 -0.9 L 1.9 -1.1 L 1.7 -1.1 L 1.6 -1.2 L 1.7 -1.5 L 1.8 -1.7 L 2 -1.7 L 2 -1.5 L 2 -1.4 L 2.2 -1.3 L 2.6 -1.1 L 3.4 -1.1 L 3.7 -1.2 L 4.1 -1.1 L 4.6 -1.3 L 5.1 -1.5 L 5.7 -1.9 L 5.8 -2.2 L 6.1 -2.7 L 6.2 -3.1 L 6.4 -3.4 L 6.5 -3.8 L 6.6 -4.4 L 6.5 -4.8 L 6.4 -5.3 L 6.1 -5.7 L 6 -6.1 L 5.8 -6.6 L 5.6 -7 L 5.3 -7.2 L 5 -7.5 L 4.7 -7.7 L 4.4 -8 L 3.8 -8.3 L 3.4 -8.6 L 3.1 -8.7 L 2.7 -9 L 2.2 -9.3 L 2 -9.6 L 1.5 -9.7 L 1 -10.1 L 0.7 -10.5 L 0.2 -11.5 L 0.2 -12.5 L 0.4 -13.1 L 0.7 -13.6 L 0.9 -14 L 1.3 -14.4 L 1.6 -14.7 L 2 -15 L 2.5 -15.2 L 2.9 -15.4 L 3.5 -15.4 L 4 -15.5 L 4.6 -15.6 L 5.1 -15.9 L 5.6 -16 L 5.9 -16.2 L 6.4 -16.1 L 6.7 -15.9 L 6.8 -15.4 L 7 -15.1 L 7.3 -14.9 L 7.5 -14.5 L 7.5 -14.1 Z M 7.5 -13.6 "/><path transform="translate(12.3 21.2)" d="M 12.4 1.1 L 12.3 1.2 L 12.1 1.2 L 11.9 1.1 L 11.6 0.9 L 10.9 0.4 L 10.5 0 L 10 -0.6 L 9.6 -1.1 L 9.3 -1.7 L 8.9 -2.1 L 8.3 -2.8 L 7.7 -3.4 L 7.1 -3.9 L 6.7 -4.5 L 6 -5.2 L 5.6 -6 L 5.1 -6.6 L 4.6 -7.2 L 4 -7.6 L 3.4 -8 L 2.9 -8 L 2.8 -7.6 L 2.7 -7 L 2.5 -6.1 L 2.5 -5.5 L 2.3 -5 L 2.2 -3.7 L 2.1 -2.9 L 2.1 -2.4 L 2 -1.4 L 2 -1.1 L 2.2 -0.9 L 2.4 -0.7 L 2.5 -0.3 L 2.4 -0.1 L 2.3 0 L 2.1 0.2 L 1.8 0.1 L 1.6 -0 L 1.5 -0.2 L 1.2 -0.8 L 1.1 -1.4 L 1.1 -2.2 L 1.2 -3.4 L 1.3 -3.9 L 1.4 -4.2 L 1.4 -4.9 L 1.5 -5.6 L 1.6 -6 L 1.7 -6.6 L 1.8 -7.2 L 1.9 -7.8 L 1.9 -8.5 L 2 -9 L 2.1 -9.5 L 2.1 -10 L 2.1 -10.7 L 2.2 -11.3 L 2.4 -12.7 L 2.5 -13.2 L 2.5 -13.7 L 2.5 -14.4 L 2.7 -14.8 L 2.9 -15.3 L 2.8 -15.7 L 2.9 -16.2 L 2.7 -16.7 L 2.8 -17.1 L 3 -17.5 L 3.5 -17.5 L 4 -17.9 L 4.6 -18 L 5.3 -18 L 6.1 -18 L 7 -17.9 L 7.4 -17.7 L 7.7 -17.6 L 8.1 -17.3 L 8.5 -16.9 L 8.8 -16.4 L 9 -15.9 L 9.3 -15.3 L 9.3 -14.9 L 9.5 -14.4 L 9.5 -13.8 L 9.5 -13.5 L 9.5 -12.9 L 9.4 -12.4 L 9.3 -11.9 L 9.3 -11.3 L 9.2 -10.9 L 8.9 -10.3 L 8.6 -9.9 L 8.2 -9.6 L 7.8 -9.3 L 7.4 -9.1 L 7 -8.9 L 7 -8.4 L 7.2 -8 L 7.3 -7.6 L 7.4 -7.2 L 7.8 -6.4 L 8.3 -5.4 L 8.6 -5 L 8.8 -4.5 L 9.2 -3.8 L 9.4 -3.4 L 9.7 -2.9 L 9.9 -2.3 L 10.1 -1.8 L 10.5 -1.3 L 10.7 -0.9 L 11.1 -0.4 L 11.6 0.1 L 12 0.5 L 12.2 0.8 L 12.3 0.9 Z M 3.9 -5.9 L 3.8 -5.7 L 3.6 -5.7 L 3.6 -5.9 L 3.8 -6 Z M 7.2 -13.5 L 7 -14 L 7.1 -14.6 L 7 -14.8 L 7 -15.8 L 6.7 -16.2 L 6.2 -16.3 L 5.8 -16.5 L 5.6 -16.4 L 5.4 -16.4 L 4.6 -16.2 L 4.4 -15.9 L 4.3 -15.6 L 4.2 -15.2 L 4.1 -14.6 L 4.1 -14.2 L 3.8 -12.8 L 3.6 -12.1 L 3.4 -11.6 L 3.3 -11 L 3.4 -10.7 L 3.3 -10.2 L 3.6 -10 L 4 -9.9 L 4.3 -10.1 L 5 -10.3 L 5.8 -10.4 L 6.2 -10.7 L 6.7 -11.1 L 6.8 -11.5 L 6.8 -11.7 L 6.8 -12 L 6.8 -12.5 L 6.9 -12.9 Z M 7 -14.2 L 6.7 -14.1 L 6.6 -14.3 L 6.7 -14.5 L 7 -14.4 Z M 7 -14.2 "/>';
export const znak = v => `<svg class="znak" viewBox="0 0 26 26" width="${v}" height="${v}" aria-hidden="true"><path class="znak-p" d="M0 0h26v26H0z"/><g class="znak-t">${ZNAK}</g></svg>`;
const IK = {
  lupa: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"><circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5"/></g></svg>',
  kniha: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M1 2.500h5.200c.9 0 1.500.5 1.800 1.200.3-.7.9-1.200 1.800-1.200H15V13H9.700c-.8 0-1.400.3-1.700 1-.3-.7-.9-1-1.700-1H1zm6.200 2c0-.3-.3-.6-.8-.6H2.400v7.700h4c.3 0 .6.100.8.200z"/></svg>',
  pero: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M11.6 1.2 14.8 4.4 5.4 13.8 1 15l1.2-4.4z"/></svg>',
  foto: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M5.5 2 4.4 3.8H1V14h14V3.8h-3.4L10.500 2zM8 5.600a3.200 3.200 0 1 1 0 6.400 3.200 3.200 0 0 1 0-6.400z"/></svg>',
  lide: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M5.500 7.500a2.700 2.700 0 1 0 0-5.400 2.700 2.700 0 0 0 0 5.400zM0 14c0-3 2-5 5.500-5S11 11 11 14zM11 7.300a2.300 2.300 0 1 0-.9-4.400 4 4 0 0 1-.4 4.100c.4.200.8.300 1.300.300zM12.500 14H16c0-2.800-1.600-4.700-4.600-4.800 1 1 1.300 2.800 1.100 4.800z"/></svg>',
  sipka: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M4 12 12 4M5.500 4H12v6.500"/></svg>',
  zpet: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M10 2 4 8l6 6"/></svg>',
  vpred: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="m6 2 6 6-6 6"/></svg>',
  kalendar: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M4 1h1.800v1.600h4.400V1H12v1.600h3V15H1V2.600h3zM2.800 6.600v6.600h10.400V6.600z"/></svg>',
  ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.200"/></g><circle cx="17.300" cy="6.700" r="1.300" fill="currentColor"/></svg>',
  fb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.600 22v-8.300h2.900l.5-3.500h-3.400V8c0-1 .3-1.700 1.800-1.700H17V3.200C16.700 3.100 15.600 3 14.400 3c-2.700 0-4.500 1.600-4.500 4.600v2.600H7v3.500h2.900V22z"/></svg>',
};

// cisla = stručný přehled všech čísel, cislo = celé nejnovější číslo, plna = celá čísla, která už někdo otevřel
export const data = { web: null, cislo: null, cisla: [], plna: new Map(), aktuality: [], archiv: [] };
const nactiJson = async (n, d) => { try { const r = await fetch(`data/${n}.json?v=${Math.floor(Date.now() / 60000)}`); if (!r.ok) throw 0; return await r.json(); } catch { return d; } };
export async function nactiData() {
  [data.web, data.cisla, data.aktuality, data.archiv] = await Promise.all([nactiJson('web', null), nactiJson('cisla', []), nactiJson('aktuality', []), nactiJson('archiv', [])]);
  data.cisla.sort((a, b) => b.cislo - a.cislo);
  if (data.cisla[0]) data.cislo = await nactiCislo(data.cisla[0].cislo);
}
export async function nactiCislo(n) {
  n = +n; if (data.plna.has(n)) return data.plna.get(n);
  if (!data.cisla.some(c => c.cislo === n)) return null;
  const c = await nactiJson(`cisla/${n}`, null); if (c) data.plna.set(n, c); return c;
}

const cas = d => { const m = String(d).match(/(\d+)\.\s*(\d+)\.\s*(\d+)/); return m ? +m[3] * 10000 + +m[2] * 100 + +m[1] : 0; };
const mesice = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
const datum = d => { const m = String(d).match(/(\d+)\.\s*(\d+)\.\s*(\d+)/); return m ? `${+m[1]}.\u00a0${mesice[m[2] - 1]} ${m[3]}` : esc(d); };
function aktuality() {
  const v = (data.web.vlastniAktuality || []).map((a, i) => ({ ...a, id: 'r' + i, html: vycisti((a.text || '').split(/\n+/).filter(Boolean).map(t => `<p>${esc(t)}</p>`).join('')), obrazky: a.obrazek ? [{ src: a.obrazek, popis: '' }] : [] }));
  return [...v, ...data.aktuality].sort((a, b) => cas(b.datum) - cas(a.datum));
}
const text = h => new DOMParser().parseFromString((h || '').replace(/<br\s*\/?>/g, ' '), 'text/html').body.textContent.trim();
const zkrat = (t, n) => t.length <= n ? t : t.slice(0, t.lastIndexOf(' ', n)).replace(/[\s,;:–-]+$/, '') + '…';

/* ---------- kostra ---------- */
const NAV = [['clanky', 'Články'], ['archiv', 'Archiv čísel'], ['archiv-clanku', 'Archiv článků'], ['redakce', 'Redakce'], ['soutez', 'Soutěž'], ['kontakt', 'Kontakt']];
const jeSekce = a => NAV.some(n => n[0] === a);
// každé číslo má svoji barvu, na stránkách staršího čísla se web přebarví podle něj
function prebarvi(c = data.cislo) {
  const p = obarvi(c?.barva, c?.akcent);
  $('link[rel=icon]')?.setAttribute('href', 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 26 26"><path fill="${p['--h']}" d="M0 0h26v26H0z"/><g fill="#fff">${ZNAK}</g></svg>`));
}
function kostra() {
  const o = data.web.odkazy; prebarvi();
  const uvnitr = o.odevzdaniZpusob !== 'karta', cil = uvnitr ? 'href="#/odevzdat"' : `href="${adresa(o.odevzdani)}" target="_blank" rel="noopener"`;
  const odev = o.odevzdani ? `<a class="tl male" ${cil}>${esc(o.odevzdaniText || 'Odevzdat článek')}${uvnitr ? '' : IK.sipka}</a>` : '';
  $('#hlava').innerHTML = `<div class="obal"><a class="znacka" href="#/" aria-label="Student revue, úvodní stránka">${znak(36)}<span>Student revue</span></a>
    <nav class="menu" id="menu" aria-label="Hlavní"><a href="#/">Aktuality</a>${NAV.map(([k, t]) => `<a href="#/${k}">${t}</a>`).join('')}<i class="ukazatel" aria-hidden="true"></i><span class="v-menu">${odev}</span></nav>
    <a class="lupicka" href="#/hledani" aria-label="Hledat v článcích">${IK.lupa}</a><span class="v-hlave">${odev}</span>
    <button class="burger" aria-label="Menu" aria-expanded="false" aria-controls="menu"><i></i><i></i></button></div><div id="cteni" aria-hidden="true"></div>`;
  $('.burger').onclick = e => { const a = $('#menu').classList.toggle('otevrene'); e.currentTarget.setAttribute('aria-expanded', a); };
  $('#menu').onclick = e => { if (e.target.closest('a')) { $('#menu').classList.remove('otevrene'); $('.burger').setAttribute('aria-expanded', false); } };
  $('#pata').innerHTML = `<div class="obal"><div><a class="znacka" href="#/">${znak(36)}<span>Student revue</span></a><p>Dvouměsíčník Gymnázia Dr. Josefa Pekaře v Mladé Boleslavi. Vychází od roku 2017.</p></div>
    <ul><li><a href="#/aktuality">Aktuality</a></li>${NAV.map(([k, t]) => `<li><a href="#/${k}">${t}</a></li>`).join('')}</ul>
    <ul><li><a href="${adresa(o.instagram)}" target="_blank" rel="noopener">${IK.ig}Instagram</a></li><li><a href="${adresa(o.facebook)}" target="_blank" rel="noopener">${IK.fb}Facebook</a></li><li><a href="${adresa(o.skola)}" target="_blank" rel="noopener">Web gymnázia</a></li>${o.odevzdani ? `<li><a ${cil}>${esc(o.odevzdaniText || 'Odevzdat článek')}</a></li>` : ''}</ul>
    <div class="spod"><span>© ${new Date().getFullYear()} Student revue</span><a href="#/admin">Přihlášení pro redakci</a></div>
    <p class="tvurce">Web vytvořil v roce 2026 Jakub Křováček<small>Web byl vyvinut za pomoci umělé inteligence</small></p></div>`;
}

/* ---------- části úvodní stránky ---------- */
function obalkaPublikace(id) { return data.archiv.find(a => a.id === id); }

function aktualitaHtml(a, detail) {
  const p = a.publikace && obalkaPublikace(a.publikace), obr = a.obrazky || [], hlavni = p ? p.obalka : obr[0]?.src, H = detail ? 'h1' : 'h2';
  const vyjev = p ? `<div class="vyjev"><div class="kniha"><img src="${adresa(p.obalka)}" alt="Titulní strana čísla ${p.cislo}"></div></div>`
    : obr[0] ? `<figure class="vyjev"><img class="fotka" src="${adresa(obr[0].src)}" alt="${esc(obr[0].popis)}">${obr[0].popis ? `<figcaption>${esc(obr[0].popis)}</figcaption>` : ''}</figure>` : '';
  return `<article class="novinka${vyjev ? '' : ' bez'}">${hlavni ? `<img class="mlha" src="${adresa(hlavni)}" alt="">` : ''}<div class="obal"><div class="text">${detail ? `<a class="zpet" href="#/aktuality">${IK.zpet}Všechny aktuality</a>` : ''}
    <p class="datum"><time>${datum(a.datum)}</time></p><${H} class="tit t1">${titulek(pulka(a.nadpis))}</${H}>
    <div class="proza">${vycisti(a.html)}</div>${(detail ? obr.slice(1) : []).map(o => `<figure class="dalsi-obr"><img src="${adresa(o.src)}" alt="${esc(o.popis)}" loading="lazy">${o.popis ? `<figcaption>${esc(o.popis)}</figcaption>` : ''}</figure>`).join('')}
    <div class="tlacitka">${p ? `<a class="tl vyrazne" href="${adresa(p.odkaz)}" target="_blank" rel="noopener">Přečíst číslo ${p.cislo}${IK.sipka}</a><a class="tl obrys" href="${adresa(p.pdf)}" target="_blank" rel="noopener">Stáhnout PDF</a>` : ''}${a.tlacitkoOdkaz ? `<a class="tl vyrazne" href="${adresa(a.tlacitkoOdkaz)}" target="_blank" rel="noopener">${esc(a.tlacitko || 'Více')}${IK.sipka}</a>` : ''}${detail ? '' : `<a class="zpet" href="#/aktuality">Všechny aktuality</a>`}</div></div>${vyjev}</div></article>`;
}

export const prvniObr = c => c.uvodka ? c.bloky.find(b => b.src === c.uvodka) || { src: c.uvodka } : c.bloky.find(b => b.t === 'obr');
const RADKY = [['autor', 'Text', 'pero'], ['zdroj', 'Foto', 'foto'], ['spoluprace', 'Spolupráce', 'lide'], ['podklady', 'Zdroje', 'kniha']];
// stejné ikony jako v časopise: pero text, foťák fotografie, skupina spolupráce
function podpisy(k, vyslo) {
  const r = RADKY.filter(([x]) => k[x]); if (!r.length && !vyslo) return '';
  const spolu = k.autor && k.autor === k.zdroj;
  return `<ul class="podpisy">${r.filter(([x]) => !(spolu && x === 'zdroj')).map(([x, t, i]) => `<li>${IK[i]}${spolu && x === 'autor' ? IK.foto : ''}<span class="co">${spolu && x === 'autor' ? 'Text a foto' : k.rubrika === 'KOMIKS' ? 'Autor' : t}</span><span>${esc(k[x])}</span></li>`).join('')}${vyslo ? `<li>${IK.kalendar}<span class="co">Vyšlo</span><time>${datum(vyslo)}</time></li>` : ''}</ul>`;
}
const autori = c => c.autor ? `<p class="podpis">${IK.pero}<span>${esc(c.autor)}</span></p>` : '';
const rubrika = r => r ? `<p class="rubrika">${znak(22)}${esc(r)}</p>` : '';
// článek může mít vlastní barvu (Stanislav Zelený je zelený i v červeném čísle)
const svoje = b => { if (!b) return ''; const p = paleta(b); return ` style="${Object.keys(p).map(k => `${k}:${p[k]}`).join(';')}"`; };
function karta(c, i, tr, n) {
  const o = prvniObr(c), hl = tr.includes('hlavni'), st = c.strana ? `<span class="strana">str. ${esc(c.strana)}</span>` : '';
  return `<article class="cl r ${tr}${o ? '' : ' bez'}" data-id="${esc(n)}/${esc(c.id)}"${svoje(c.barva)}>${o ? `<div class="obr${/KOMIKS|LUŠT/.test(c.rubrika) ? ' cela' : ''}"><img src="${adresa(o.src)}" alt="" ${i > 2 ? 'loading="lazy"' : ''}>${st}</div>` : ''}
    <div class="slova">${rubrika(c.rubrika)}<h3 class="tit ${hl ? 't2' : 't3'}"><a class="odkaz" href="#/clanek/${esc(n)}/${esc(c.id)}">${titulek(c.nazev)}</a></h3>
    <p class="uvodnik">${esc(c.uvodnik || (c.podtitul && c.rubrika !== 'FOTOPŘÍLOHA' ? hezky(c.podtitul) : ukazka(c)))}</p>${autori(c)}${o ? '' : st}</div></article>`;
}
const ukazka = c => { const p = c.bloky.filter(b => b.t === 'p').map(b => text(b.h)).find(x => x.length > 60); return p ? zkrat(p, 170) : ''; };
const hezky = s => s === s.toUpperCase() ? s[0] + s.slice(1).toLowerCase() : s;

const NAHLED = 10;
// hlavní článek a pak rytmus řádků: dva široké, tři užší; články bez fotky až na konec
function mrizka(c, nahled = Infinity) {
  const hl = c.clanky.find(x => x.id === c.hlavni) || c.clanky[0]; let ost = c.clanky.filter(x => x !== hl);
  ost = [...ost.filter(prvniObr), ...ost.filter(x => !prvniObr(x))];
  return `<div class="clanky">${karta(hl, 0, 'hlavni', c.cislo)}${ost.map((x, i) => karta(x, i + 1, (i % 5 < 2 ? 'pul' : '') + (i >= nahled ? ' navic' : ''), c.cislo)).join('')}</div>`;
}
function clanky() {
  const c = data.cislo; if (!c?.clanky?.length) return '';
  const sk = data.archiv.find(a => a.cislo === c.cislo);
  const nej = Math.max(6, ...(c.tema || '').split(' ').map(x => x.length));
  return `<section id="clanky"><div class="tema${c.temaObr ? '' : ' bez-fotky'}"><div class="tema-pin"><div class="tema-ram">${c.temaObr ? `<img src="${adresa(c.temaObr)}" alt="">` : ''}</div>
    <div class="obal"><p class="tema-cislo">Číslo ${esc(c.cislo)}<span>${esc(c.obdobi)}</span></p><h2 class="tit" style="--nej:${nej}">${titulek(c.tema)}</h2><div class="tema-spod">${c.temaText ? `<p>${esc(c.temaText)}</p>` : ''}${sk ? `<a class="tl vyrazne" href="${adresa(sk.odkaz)}" target="_blank" rel="noopener">Číst celé číslo${IK.sipka}</a>` : ''}</div></div></div></div>
    <div class="obal vypis">${mrizka(c, NAHLED)}
    ${c.clanky.length - 1 > NAHLED ? `<p class="vic"><button class="tl" type="button" id="vsechny">Zobrazit všech ${c.clanky.length} článků</button></p>` : ''}</div></section>`;
}

const RIM = { I: 1, V: 5, X: 10, L: 50 };
const rim = r => [...r].reduce((s, z, i, a) => s + (RIM[z] < (RIM[a[i + 1]] || 0) ? -RIM[z] : RIM[z]), 0);
let zvolenyRocnik = null;
function rocnikObsah(r) {
  const c = data.archiv.filter(a => a.rocnik === r);
  return `<p class="rocnik-info"><b>${esc(r)}. ročník</b>, školní rok ${esc(c[0]?.rok)}</p><div class="obalky">${c.map((a, i) => `<a href="#/cislo/${a.cislo}" style="--z:${i}"><span class="ob"><img src="${adresa(a.obalka)}" alt=""></span><b>Číslo ${a.cislo}</b><span>${esc(a.nazev)}</span>${data.cisla.some(x => x.cislo === a.cislo) ? `<small>Články na webu</small>` : ''}</a>`).join('')}</div>`;
}
const pocetClanku = () => data.cisla.reduce((s, c) => s + c.clanky.length, 0);
function archiv() {
  if (!data.archiv.length) return '';
  const r = [...new Set(data.archiv.map(a => a.rocnik))].sort((a, b) => rim(b) - rim(a));
  if (!r.includes(zvolenyRocnik)) zvolenyRocnik = r[0];
  return `<section id="archiv"><div class="obal"><div class="nadpis r"><h2 class="tit t2">Archiv <b>čísel</b></h2></div>
    <div class="rocniky" role="tablist" aria-label="Ročníky">${r.map(x => `<button role="tab" id="r-${x}" aria-controls="rocnik" aria-selected="${x === zvolenyRocnik}" tabindex="${x === zvolenyRocnik ? 0 : -1}" aria-label="${x}. ročník" data-r="${x}">${x}.</button>`).join('')}</div>
    <div id="rocnik" role="tabpanel" aria-labelledby="r-${zvolenyRocnik}">${rocnikObsah(zvolenyRocnik)}</div></div></section>`;
}

function site() {
  const s = data.web.site, o = data.web.odkazy;
  return `<section class="site" id="site"><div class="obal"><div class="r"><h2 class="tit t1"><b>${esc(s.nadpis)}</b></h2><p>${esc(s.text)}</p></div>
    <div class="site-odkazy r"><a href="${adresa(o.instagram)}" target="_blank" rel="noopener">${IK.ig}<b>Instagram</b><span>${esc(o.instagramNazev || '')}</span>${IK.sipka}</a><a href="${adresa(o.facebook)}" target="_blank" rel="noopener">${IK.fb}<b>Facebook</b><span>${esc(o.facebookNazev || '')}</span>${IK.sipka}</a></div></div></section>`;
}

const inicialy = j => j.split(' ').map(x => x[0]).slice(0, 2).join('');
function redakce() {
  const r = data.web.redakce, s = r.clenove.filter(c => c.text), bez = r.clenove.filter(c => !c.text), g = (r.galerie || []).filter(d => d.obrazek);
  const pod = c => [c.role, c.trida].filter(Boolean).join(', ');
  return `<section class="blok" id="redakce"><div class="obal onas r"><h2 class="tit t1">Kdo <b>časopis tvoří</b></h2><p>${esc(r.onas)}</p></div>
    ${r.osa.length ? `<div class="osa-obal"><div class="osa-pin"><div class="obal osa-hlava"><h3 class="tit t2">Historie <b>časopisu</b></h3><div><button class="sipka" type="button" data-smer="-1" aria-label="Starší">${IK.zpet}</button><button class="sipka" type="button" data-smer="1" aria-label="Novější">${IK.vpred}</button></div></div>
    <ol class="osa">${r.osa.map(o => `<li><span class="rok">${esc(o.rok)}</span>${o.obrazek ? `<img src="${adresa(o.obrazek)}" alt="">` : ''}<div><h4>${esc(o.nadpis)}</h4><p>${esc(o.text)}</p></div></li>`).join('')}</ol><div class="obal"><div class="osa-prubeh"><i></i></div></div></div></div>` : ''}
    <div class="obal">${(r.uspechy || []).length ? `<h3 class="tit t2 mezi r">Naše <b>úspěchy</b></h3><ul class="uspechy">${r.uspechy.map(d => `<li class="r"><span class="misto">${esc(d.misto)}<small>místo</small></span><div><h4>${esc(d.nadpis)}</h4><p>${esc(d.text)}</p></div><span class="rok">${esc(d.rok)}</span></li>`).join('')}</ul>` : ''}
    ${g.length ? `<div class="diplomy">${g.map(d => `<button type="button" class="r" data-lupa="${adresa(d.obrazek)}" data-popis="${esc(d.popis)}" aria-label="Zvětšit: ${esc(d.popis)}"><img src="${adresa(d.obrazek)}" alt="" onload="this.parentNode.style.setProperty('--pomer',this.naturalWidth/this.naturalHeight)"><span>${esc(d.popis)}</span></button>`).join('')}</div>` : ''}
    <h3 class="tit t2 mezi r">Členové <b>redakce</b></h3>
    ${r.foto ? `<figure class="spolecna r"><img src="${adresa(r.foto)}" alt="Společná fotka redakce" loading="lazy">${r.fotoPopis ? `<figcaption>${esc(r.fotoPopis)}</figcaption>` : ''}</figure>` : ''}
    <div class="lide">${s.map(c => `<article class="clovek r">${c.foto ? `<img class="tvar" src="${adresa(c.foto)}" alt="${esc(c.jmeno)}" loading="lazy">` : `<span class="tvar" aria-hidden="true">${esc(inicialy(c.jmeno))}</span>`}<div><h4>${esc(c.jmeno)}</h4><p class="role">${esc(pod(c))}</p><p class="med">${esc(c.text)}</p></div></article>`).join('')}</div>
    ${bez.length ? `<ul class="dalsi r">${bez.map(c => `<li>${esc(c.jmeno)}<span>${esc(pod(c)) || '&nbsp;'}</span></li>`).join('')}</ul>` : ''}</div></section>`;
}

function soutez() {
  const s = data.web.souteze[0]; if (!s) return '';
  const st = data.web.souteze.length - 1;
  const delka = Math.max(7, ...s.nazev.split(' ').map(x => x.length));
  return `<section class="soutez${s.efekt === 'snih' ? '' : ' fotka'}" id="soutez" data-efekt="${esc(s.efekt)}">${s.obrazek ? `<img class="pozadi" src="${adresa(s.obrazek)}" alt="" loading="lazy">` : ''}<canvas aria-hidden="true"></canvas>
    <div class="obal"><p class="stitek r">${esc(s.stitek)}</p><div class="sirka r"><h2 style="--delka:${delka}">${esc(s.nazev)}</h2></div><p class="popis r">${esc(s.text)}</p>${s.odkaz ? `<a class="hrat r" href="${adresa(s.odkaz)}" target="_blank" rel="noopener">${esc(s.tlacitko || 'Soutěžit')}</a>` : ''}</div></section>
    ${st > 0 ? `<div class="starsi"><div class="obal"><a href="#/souteze">Archiv starších soutěží</a></div></div>` : ''}`;
}

function kontakt() {
  const k = data.web.kontakt;
  return `<section class="blok" id="kontakt"><div class="obal"><h2 class="tit t1 r" style="margin-bottom:2rem"><b>Kontakt</b></h2><div class="kontakty r"><div class="osoby">${k.osoby.map(o => `<div><h3>${esc(o.role)}</h3><p>${o.jmeno ? esc(o.jmeno) + '<br>' : ''}${o.email ? `<a href="mailto:${esc(o.email)}">${esc(o.email)}</a>` : ''}${o.telefon ? `<br><a href="tel:${esc(o.telefon.replace(/\s/g, ''))}">${esc(o.telefon)}</a>` : ''}</p></div>`).join('')}</div>
    ${/^https:\/\/www\.google\.com\/maps\/embed/.test(k.mapa) ? `<iframe class="mapa" src="${esc(k.mapa)}" title="Mapa: Gymnázium Dr. Josefa Pekaře" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>` : ''}</div></div></section>`;
}

function uvod() {
  const a = aktuality()[0];
  return `<h1 class="preskocit" style="position:absolute">Student revue</h1><section id="aktuality">${a ? aktualitaHtml(a) : ''}</section>${clanky()}${archiv()}${archivClanku()}${site()}${redakce()}${soutez()}${kontakt()}`;
}

/* ---------- podstránky ---------- */
// když datum u čísla chybí, odvodí se z období (září/říjen 2026 → 1. 11. 2026)
const VYCHAZI = [['říj', '1. 11.'], ['prosin', '23. 12.'], ['únor', '1. 3.'], ['dub', '1. 5.'], ['červ', '30. 6.']];
export function datumVydani(c) {
  if (c.vydano) return c.vydano; const o = String(c.obdobi || '').toLowerCase(), r = o.match(/20\d\d/g)?.pop(), m = VYCHAZI.find(([k]) => o.split(/[/–-]/).pop().includes(k)); return r && m ? `${m[1]} ${r}` : '';
}
function strankaClanku(c, id) {
  if (!c) return nenalezeno('Tohle číslo na webu není.', '#/archiv', 'Otevřít archiv čísel');
  const i = c.clanky.findIndex(x => x.id === id), k = c.clanky[i];
  if (!k) return nenalezeno('Tenhle článek na webu není.', '#/archiv', 'Otevřít archiv čísel');
  document.title = `${bezHvezd(k.nazev)} | Student revue`;
  const o = prvniObr(k), b = k.bloky.filter(x => x !== o && !(o && x.src === o.src));
  const tvar = x => x.w && x.h && x.h > x.w * 1.05 ? 'vyska' : '';
  const jenObr = !k.bloky.some(x => x.t !== 'obr');
  const fig = (x, t = '') => `<figure class="${t} ${tvar(x)}"><button type="button" data-lupa="${adresa(x.src)}" data-popis="${esc(x.popis)}" aria-label="Zvětšit obrázek"><img src="${adresa(x.src)}" alt="${esc(x.popis)}" ${x.w ? `width="${x.w}" height="${x.h}"` : ''} ${t ? '' : 'loading="lazy"'}></button>${x.popis ? `<figcaption>${esc(x.popis)}</figcaption>` : ''}</figure>`;
  let telo = '';
  for (let j = 0; j < b.length; j++) {
    const x = b[j];
    if (x.t === 'obr') { let q = j; while (b[q + 1]?.t === 'obr') q++; if (q - j >= 2) telo += `<div class="galerie">${b.slice(j, q + 1).map(y => fig(y)).join('')}</div>`; else for (let z = j; z <= q; z++) telo += fig(b[z]); j = q; }
    else if (x.t === 'li') { let q = j; while (b[q + 1]?.t === 'li') q++; telo += `<ul>${b.slice(j, q + 1).map(y => `<li>${vycisti(y.h)}</li>`).join('')}</ul>`; j = q; }
    else if (x.t === 'hl') { let q = j; while (b[q + 1]?.t === 'hl') q++; telo += `<div class="hlasky">${b.slice(j, q + 1).map(y => `<blockquote class="r"><p>${vycisti(y.h)}</p>${y.kdo ? `<cite>${vycisti(y.kdo)}</cite>` : ''}</blockquote>`).join('')}</div>`; j = q; }
    else telo += x.t === 'h' ? `<h3>${vycisti(x.h)}</h3>` : `<p>${vycisti(x.h)}</p>`;
  }
  const pred = c.clanky[i - 1], po = c.clanky[i + 1];
  const lust = /luštit|luštění/i.test(k.nazev), poTextu = lust && o; // u luštění jde nejdřív zadání, pak strana
  const seznam = c === data.cislo ? '#/clanky' : `#/cislo/${c.cislo}`;
  const zpet = `<a class="zpet" href="${seznam}">${IK.zpet}Všechny články čísla ${esc(c.cislo)}</a>`;
  return `<div class="obal podstranka"><article class="clanek">${zpet}
    <header>${rubrika(k.rubrika)}<h1 class="tit t1">${titulek(k.nazev)}</h1>${k.podtitul ? `<p class="podtitul">${esc(k.podtitul)}</p>` : ''}${podpisy(k, datumVydani(c))}${k.uvodnik ? `<p class="uvodnik">${esc(k.uvodnik)}</p>` : ''}</header>
    ${o && !poTextu ? fig(o, jenObr ? 'uvodka strankova' : 'uvodka') : ''}<div class="telo ${b[0]?.t === 'p' && /^[A-ZÁ-Ž]/.test(b[0].h) && b[0].h.length > 200 ? 'inic' : ''}">${telo}</div>${poTextu ? fig(o, 'uvodka strankova') : ''}</article>
    <nav class="dal" aria-label="Další články">${pred ? `<a class="pred" href="#/clanek/${c.cislo}/${esc(pred.id)}"><span class="meta">${IK.zpet}Předchozí článek</span><span class="tit t3">${titulek(pred.nazev)}</span></a>` : ''}<a class="vse" href="${seznam}">Všechny články</a>${po ? `<a class="po" href="#/clanek/${c.cislo}/${esc(po.id)}"><span class="meta">Další článek${IK.vpred}</span><span class="tit t3">${titulek(po.nazev)}</span></a>` : ''}</nav></div>`;
}
function strankaCisla(n, c) {
  const a = data.archiv.find(x => String(x.cislo) === n); if (!a) return nenalezeno('Tohle číslo v archivu není.', '#/archiv', 'Otevřít archiv čísel');
  document.title = `Číslo ${a.cislo}: ${a.nazev} | Student revue`; zvolenyRocnik = a.rocnik;
  return `<div class="obal podstranka"><a class="zpet" href="#/archiv">${IK.zpet}Archiv čísel</a><article class="detail"><img src="${adresa(a.obalka)}" alt="Titulní strana čísla ${a.cislo}"><div><p class="meta">Číslo ${a.cislo}, ${esc(a.rocnik)}. ročník, ${esc(a.rok)}${c && datumVydani(c) ? `<br>Vyšlo <time>${datum(datumVydani(c))}</time>` : ''}</p><h1 class="tit t1"><b>${esc(a.nazev || `Číslo ${a.cislo}`)}</b></h1>
    <div class="tlacitka"><a class="tl" href="${adresa(a.odkaz)}" target="_blank" rel="noopener">Přečíst online${IK.sipka}</a><a class="tl druhe" href="${adresa(a.pdf)}" target="_blank" rel="noopener">Stáhnout PDF</a></div><div class="proza">${vycisti(a.popis)}</div></div></article>${c ? `<h2 class="tit t2 mezi">Články <b>z čísla ${a.cislo}</b></h2>${mrizka(c)}` : ''}</div>`;
}

/* ---------- stěna všech článků ---------- */
function dlazdice(kolik = Infinity) {
  let i = 0; const b = b => { const p = paleta(b); return `--b:${p['--h-tit']}`; }, h = [];
  for (const c of data.cisla) { const sv = b(c.barva);
    for (const k of c.clanky) {
      if (i >= kolik) return h.join(''); const t = esc(bezHvezd(k.nazev));
      h.push(`<li><a href="#/clanek/${c.cislo}/${esc(k.id)}" title="${t}" aria-label="${t}, číslo ${c.cislo}" ${kolik < Infinity && i >= 30 ? 'tabindex="-1" ' : ''}style="${k.barva ? b(k.barva) : sv};--i:${Math.min(i++, 160)}"><b>${c.cislo}</b><span>${t}</span></a></li>`);
    } }
  return h.join('');
}
const steniPopis = () => { const n = pocetClanku(), c = data.cisla.length; return `${n} ${n < 5 ? 'články' : 'článků'} z ${c} čísel. Na dlaždici je číslo časopisu, ve kterém článek vyšel.`; };
function archivClanku() {
  if (data.cisla.length < 2) return '';
  return `<section id="archiv-clanku"><div class="obal"><div class="nadpis r"><h2 class="tit t2">Archiv <b>článků</b></h2><a class="tl druhe" href="#/hledani">${IK.lupa}Hledat v článcích</a></div>
    <p class="stena-pocet r">${steniPopis()}</p><div class="stena-kus r"><ul class="stena">${dlazdice(100)}</ul></div>
    <p class="vic"><a class="tl" href="#/vsechny-clanky">Zobrazit všechny články</a></p></div></section>`;
}
function strankaVsech() {
  document.title = 'Všechny články | Student revue';
  return `<div class="obal podstranka stena-obal"><a class="zpet" href="#/archiv-clanku">${IK.zpet}Úvodní stránka</a><h1 class="tit t1 vstup">Všechny <b>články</b></h1><p class="stena-pocet">${steniPopis()}</p><ul class="stena">${dlazdice()}</ul></div>`;
}

/* ---------- hledání ---------- */
const barvaTitulku = b => paleta(b)['--h-tit'];
const bezD = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
let dotaz = { q: '', cislo: '', rubrika: '' };
function strankaHledani() {
  document.title = 'Hledání v článcích | Student revue';
  const rub = [...new Set(data.cisla.flatMap(c => c.clanky.map(k => k.rubrika)).filter(Boolean))], pocet = new Map(); for (const c of data.cisla) for (const k of c.clanky) pocet.set(k.rubrika, (pocet.get(k.rubrika) || 0) + 1);
  const moz = x => `<option ${dotaz.rubrika === x ? 'selected' : ''} value="${esc(x)}">${esc(nazevRubriky(x))} (${pocet.get(x)})</option>`, zname = new Set(RUBRIKY), dalsi = rub.filter(x => !zname.has(x)).sort((a, b) => a.localeCompare(b, 'cs'));
  const vyber = [...SKUPINY.map(([n, s]) => [n, s.map(x => x.toUpperCase()).filter(x => pocet.has(x))]), ['Ostatní', dalsi]].filter(([, s]) => s.length).map(([n, s]) => `<optgroup label="${n}">${s.map(moz).join('')}</optgroup>`).join('');
  return `<div class="obal podstranka"><h1 class="tit t1 vstup">Hledat <b>v článcích</b></h1>
    <form class="hledani" role="search"><label class="h-pole">${IK.lupa}<input type="search" name="q" placeholder="Název, autor nebo téma" aria-label="Hledat v článcích" autocomplete="off" value="${esc(dotaz.q)}"></label>
    <select name="cislo" aria-label="Číslo"><option value="">Všechna čísla</option>${data.cisla.map(c => `<option value="${c.cislo}" ${dotaz.cislo == c.cislo ? 'selected' : ''}>Číslo ${c.cislo}: ${esc(c.tema)}</option>`).join('')}</select>
    <select name="rubrika" aria-label="Rubrika"><option value="">Všechny rubriky</option>${vyber}</select></form>
    <p class="meta h-pocet" role="status"></p><ul class="vysledky"></ul></div>`;
}
function ozivHledani() {
  const f = $('.hledani'), v = $('.vysledky'), KROK = 30; let kolik = KROK;
  const vse = data.cisla.flatMap(c => c.clanky.map(k => ({ c, k, n: bezD(bezHvezd(k.nazev)), a: bezD(`${k.autor} ${k.foto}`), t: bezD(`${k.text} ${k.rubrika} ${c.tema}`) })));
  const hledej = () => {
    dotaz = { q: f.q.value, cislo: f.cislo.value, rubrika: f.rubrika.value };
    const slova = bezD(dotaz.q).split(/\s+/).filter(Boolean);
    let r = vse.filter(x => (!dotaz.cislo || x.c.cislo == dotaz.cislo) && (!dotaz.rubrika || x.k.rubrika === dotaz.rubrika));
    if (slova.length) r = r.map(x => ({ x, b: slova.reduce((b, s) => { const p = x.n.includes(s) ? 5 : x.a.includes(s) ? 3 : x.t.includes(s) ? 1 : -99; return b + p; }, 0) })).filter(y => y.b > 0).sort((p, q) => q.b - p.b).map(y => y.x);
    const s = r.length; $('.h-pocet').textContent = s ? `${s} ${s === 1 ? 'článek' : s < 5 ? 'články' : 'článků'}` : 'Nic jsme nenašli. Zkuste kratší slovo nebo jinou rubriku.';
    v.innerHTML = r.slice(0, kolik).map(({ c, k }) => `<li style="--h-tit:${barvaTitulku(k.barva || c.barva)}"><a href="#/clanek/${c.cislo}/${esc(k.id)}">${k.obr ? `<img src="${adresa(k.obr)}" alt="" loading="lazy">` : '<span class="bez"></span>'}<div><p class="meta">Číslo ${c.cislo}${k.rubrika ? `, ${esc(nazevRubriky(k.rubrika))}` : ''}</p><h2 class="tit t3">${titulek(k.nazev)}</h2><p>${esc(k.text)}</p>${k.autor ? `<p class="podpis">${IK.pero}<span>${esc(k.autor)}</span></p>` : ''}</div></a></li>`).join('') + (s > kolik ? '<li class="vic"><button type="button" class="tl">Zobrazit další</button></li>' : '');
  };
  f.oninput = () => { kolik = KROK; hledej(); }; f.onsubmit = e => e.preventDefault();
  v.onclick = e => { if (e.target.closest('.vic button')) { kolik += KROK; hledej(); } };
  hledej();
}

function strankaAktualit() {
  document.title = 'Aktuality | Student revue';
  return `<div class="obal podstranka"><a class="zpet" href="#/">${IK.zpet}Úvodní stránka</a><h1 class="tit t1 vstup">Všechny <b>aktuality</b></h1><ul class="archiv-aktualit">${aktuality().map(a => { const p = a.publikace && obalkaPublikace(a.publikace), o = a.obrazky?.[0]?.src || p?.obalka; return `<li><p class="meta"><time>${datum(a.datum)}</time></p><div><h2 class="tit t3"><a href="#/aktualita/${esc(a.id)}">${titulek(pulka(a.nadpis))}</a></h2><p>${esc(zkrat(text(a.html.replace(/<\/p>/g, ' </p>')), 210))}</p></div>${o ? `<img src="${adresa(o)}" alt="" loading="lazy">` : ''}</li>`; }).join('')}</ul></div>`;
}
function strankaSoutezi() {
  document.title = 'Soutěže | Student revue';
  return `<div class="obal podstranka"><a class="zpet" href="#/soutez">${IK.zpet}Aktuální soutěž</a><h1 class="tit t1 vstup">Archiv <b>soutěží</b></h1><div class="seznam-soutezi">${data.web.souteze.map((s, i) => `<article>${s.obrazek ? `<img src="${adresa(s.obrazek)}" alt="" loading="lazy">` : '<span></span>'}<div><p class="meta">${esc(s.obdobi)}${i ? '' : ', právě běží'}</p><h2 class="tit t2"><b>${esc(s.nazev)}</b></h2><p>${esc(s.text)}</p>${s.odkaz ? `<a class="tl" href="${adresa(s.odkaz)}" target="_blank" rel="noopener">${esc(i ? 'Otevřít soutěž' : s.tlacitko || 'Soutěžit')}</a>` : ''}</div></article>`).join('')}</div></div>`;
}
const nenalezeno = (t, h, x) => `<div class="obal podstranka" style="padding-block:18vh;text-align:center"><p style="max-width:44ch;margin:0 auto 1.5rem;font-size:1.2rem">${t}</p><a class="tl" href="${h}">${x}</a></div>`;

// Odevzdávací systém běží ve vloženém okně mimo #obsah, takže rozepsaný článek přežije i přechod na jinou stránku webu.
const V_NAHLEDU = false;
function odevzdavani(ukaz) {
  const o = data.web.odkazy; let d = $('#odevzdavani'); document.body.classList.toggle('v-odevzdavani', ukaz);
  if (!ukaz) { if (d) d.hidden = true; return; }
  if (!d) {
    const u = adresa(o.odevzdani), mail = o.odevzdaniMail || 'ja.krovacek@pekcloud.cz'; d = document.createElement('section'); d.id = 'odevzdavani'; d.setAttribute('aria-label', 'Odevzdávací systém');
    d.innerHTML = `<div class="obal"><h1 class="tit">Odevzdávací <b>systém</b></h1><p>Nejde se přihlásit? <a href="${u}" target="_blank" rel="noopener">Otevřít v nové kartě</a></p></div>${V_NAHLEDU ? '<p class="jen-nahled">V náhledu se vložený systém nezobrazuje, objeví se až na GitHubu.</p>' : `<iframe src="${u}" title="Odevzdávací systém Student revue" allow="clipboard-read; clipboard-write; storage-access *"></iframe>`}
      <p class="mimo">Nejste v redakci, ale máte pro nás článek? Pošlete ho na <a href="mailto:${esc(mail)}">${esc(mail)}</a>.</p>`;
    $('#obsah').after(d);
  }
  d.hidden = false;
}

/* ---------- sníh a konfety ---------- */
function efekt(sekce) {
  const druh = sekce.dataset.efekt, c = $('canvas', sekce);
  if (!/^(snih|konfety)$/.test(druh) || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const x = c.getContext('2d'), barvy = druh === 'snih' ? ['#fff', '#dce9fb', '#c4d9f6'] : ['#f6b73c', '#e2405a', '#3fa7d6', '#fff', '#59b28a'];
  let W, H, kusy = [], bezi = false, t0 = 0, mys = null;
  const novy = nahore => ({ x: Math.random() * W, y: nahore ? -30 : Math.random() * H, r: 4 + Math.random() ** 2 * 15, v: 22 + Math.random() * 40, f: Math.random() * 7, o: Math.random() * 7, vo: (Math.random() - .5) * 1.4, vx: 0, b: barvy[Math.random() * barvy.length | 0] });
  const rozmer = () => { const d = Math.min(2, devicePixelRatio || 1); W = sekce.clientWidth; H = sekce.clientHeight; c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); const n = Math.min(90, W * H / 13000 | 0); kusy = Array.from({ length: n }, () => novy()); };
  const vlocka = k => { x.lineWidth = Math.max(1.2, k.r * .17); x.strokeStyle = k.b; x.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, s = Math.sin(a), q = Math.cos(a); x.moveTo(0, 0); x.lineTo(q * k.r, s * k.r); if (k.r > 8) for (const z of [-.5, .5]) { x.moveTo(q * k.r * .55, s * k.r * .55); x.lineTo(q * k.r * .55 + Math.cos(a + z) * k.r * .36, s * k.r * .55 + Math.sin(a + z) * k.r * .36); } } x.stroke(); };
  const snimek = t => {
    if (!bezi) return; const d = Math.min(.05, (t - t0) / 1000 || 0); t0 = t; x.clearRect(0, 0, W, H);
    for (const k of kusy) {
      if (mys) { const a = k.x - mys.x, b = k.y - mys.y, v = Math.hypot(a, b); if (v < 130 && v > 1) { k.vx += a / v * 420 * d; k.y += b / v * 90 * d; } }
      k.vx *= 1 - 2.2 * d; k.y += k.v * d; k.x += (Math.sin(t / 1600 + k.f) * 16 + k.vx) * d; k.o += k.vo * d;
      if (k.y > H + 30) Object.assign(k, novy(true)); if (k.x < -40) k.x = W + 30; if (k.x > W + 40) k.x = -30;
      x.save(); x.translate(k.x, k.y); x.rotate(k.o); if (druh === 'snih') vlocka(k); else { x.fillStyle = k.b; x.scale(1, Math.cos(t / 300 + k.f)); x.fillRect(-k.r / 2, -k.r / 3, k.r, k.r * .66); } x.restore();
    }
    requestAnimationFrame(snimek);
  };
  sekce.addEventListener('pointermove', e => { const r = sekce.getBoundingClientRect(); mys = { x: e.clientX - r.left, y: e.clientY - r.top }; });
  sekce.addEventListener('pointerleave', () => mys = null);
  rozmer(); const ro = new ResizeObserver(rozmer); ro.observe(sekce);
  new IntersectionObserver(([e]) => { const b = e.isIntersecting; if (b && !bezi) { bezi = true; t0 = performance.now(); requestAnimationFrame(snimek); } else if (!b) bezi = false; }).observe(sekce);
}

/* ---------- směrování ---------- */
const pozice = {}; let posledni = null;
export async function smeruj() {
  if (location.hash === '#obsah') { const o = $('#obsah'); o.focus({ preventScroll: true }); posunNa(o); return; }
  const adr = location.hash, cil = decodeURIComponent(adr.replace(/^#\/?/, '')), casti = cil.split('/'), a = casti[0], m = $('#obsah'), z = zpetny, odkud = posledni;
  // odkaz na článek: #/clanek/číslo/název, starší odkazy bez čísla vedou do nejnovějšího
  const cis = a === 'clanek' ? (casti[2] !== undefined ? casti[1] : data.cislo?.cislo) : a === 'cislo' ? casti[1] : null, b = a === 'clanek' ? casti[2] ?? casti[1] : casti[1];
  let plne = null; if (cis != null) { plne = await nactiCislo(cis); if (location.hash !== adr) return; }
  zpetny = false; if (odkud !== null) pozice[odkud] = scrollY; posledni = cil;
  if (a === 'admin') { odevzdavani(false); pohyb.zrus(); document.title = 'Student revue'; document.body.classList.add('v-adminu'); const s = await import('./admin.js'); await s.otevri(m); pohyb.podtrzeni(''); scrollTo(0, 0); return; }
  document.body.classList.remove('v-adminu'); $('#menu')?.classList.remove('otevrene');
  const jeOdev = a === 'odevzdat' && !!data.web.odkazy.odevzdani; if (!jeOdev) odevzdavani(false);
  const sekce = jeSekce(a) ? a : '', doma = sekce || !a, uzDoma = doma && $('#aktuality', m);
  if (uzDoma) { z && pozice[cil] ? scrollTo(0, pozice[cil]) : skoc(sekce, true); return; }

  const kartaObr = id => { const o = id && $$('.cl').find(x => x.dataset.id === id)?.querySelector('.obr'); const r = o?.getBoundingClientRect(); return r && r.bottom > 0 && r.top < innerHeight ? o : null; };
  const prekresli = () => {
    const k = a === 'clanek' && plne?.clanky.find(x => x.id === b);
    pohyb.zrus(); document.title = 'Student revue'; prebarvi(k?.barva ? { barva: k.barva } : plne || data.cislo);
    m.innerHTML = doma ? uvod() : a === 'clanek' ? strankaClanku(plne, b) : a === 'hledani' ? strankaHledani() : a === 'vsechny-clanky' ? strankaVsech() : a === 'cislo' ? strankaCisla(b, plne) : a === 'aktuality' ? strankaAktualit() : a === 'souteze' ? strankaSoutezi() : jeOdev ? ''
      : a === 'aktualita' ? (x => x ? aktualitaHtml(x, true) : nenalezeno('Tahle aktualita tu není.', '#/aktuality', 'Všechny aktuality'))(aktuality().find(x => String(x.id) === b)) : nenalezeno('Stránka nenalezena.', '#/', 'Na úvodní stránku');
    if (jeOdev) { document.title = 'Odevzdávací systém | Student revue'; odevzdavani(true); }
    if (a === 'hledani') ozivHledani();
    if (doma) ozivUvod(); else if (odkud !== null) m.focus({ preventScroll: true });
    pohyb.prubehCteni(a === 'clanek' ? $('.clanek') : null);
    pohyb.podtrzeni(doma ? null : a === 'clanek' && plne && plne !== data.cislo ? 'archiv' : { clanek: 'clanky', cislo: 'archiv', 'vsechny-clanky': 'archiv-clanku', souteze: 'soutez', odevzdat: 'nic', hledani: 'nic' }[a] || '');
    const vracim = odkud?.startsWith('clanek/') && navrat && navrat.y && (navrat.doma ? doma && (!sekce || sekce === 'clanky') : navrat.cil === cil);
    if (z || vracim) scrollTo(0, z ? pozice[cil] || 0 : navrat.y); else if (doma) skoc(sekce, false); else scrollTo(0, 0);
    if (!doma || !z) pohyb.poSlovech($('.novinka h1, .novinka h2, .clanek h1, .vstup', m));
    pohyb.naklon($('.kniha', m)); pohyb.odkryj(m); pohyb.spust();
  };
  if (a === 'clanek' && !odkud?.startsWith('clanek/')) navrat = odkud === null ? null : { cil: odkud, doma: !odkud || jeSekce(odkud), y: scrollY };
  if (odkud === null || pohyb.klid.matches || !document.startViewTransition || document.hidden) return prekresli();
  // obrázek z karty se plynule promění v úvodní fotku článku a zpátky
  const ted = a === 'clanek' ? kartaObr(`${cis}/${b}`) : null; if (ted) ted.style.viewTransitionName = 'uvodka';
  const jeClanek = odkud.startsWith('clanek/'); if (jeClanek && a === 'clanek') $('.uvodka', m)?.style.setProperty('view-transition-name', 'none');
  let cilova = null;
  const t = document.startViewTransition(() => { prekresli(); if (jeClanek && a !== 'clanek') { cilova = kartaObr(odkud.slice(7)); if (cilova) { cilova.closest('.cl').classList.add('vid'); cilova.style.viewTransitionName = 'uvodka'; } } });
  t.ready.catch(() => {}); t.finished.catch(() => {}).then(() => { if (cilova) cilova.style.viewTransitionName = ''; });
}
// Posouvá se jen okno webu. scrollIntoView by ve vloženém webu posunul i okolní stránku Google Sites a hlavička by zmizela.
export function posunNa(e, behavior = 'auto', stred = false) {
  const r = e.getBoundingClientRect(), hl = $('#hlava')?.offsetHeight || 0;
  scrollTo({ top: scrollY + r.top - (stred ? Math.max(hl, (innerHeight - r.height) / 2) : hl - 1), behavior });
}
function skoc(sekce, plynule) {
  const b = plynule && !pohyb.klid.matches ? 'smooth' : 'auto'; if (!sekce) return scrollTo({ top: 0, behavior: b });
  const e = document.getElementById(sekce); if (!e) return;
  // daleké skoky přes připnuté části by plynule trvaly dlouho, místo toho se obraz prolne
  if (plynule && Math.abs(e.getBoundingClientRect().top) > innerHeight * 2.2 && document.startViewTransition && !pohyb.klid.matches) { const t = document.startViewTransition(() => { posunNa(e); pohyb.odkryj(document); }); t.ready.catch(() => {}); t.finished.catch(() => {}); return void setTimeout(() => posunNa(e), 600); }
  posunNa(e, b);
  if (!plynule) setTimeout(() => { if (Math.abs(e.getBoundingClientRect().top) < innerHeight * 2) posunNa(e); }, 350);
}
let zpetny = false, klik = 0, navrat = null;
function ozivUvod() {
  const v = $('#vsechny'); const nav = $$('.navic');
  if (v) { nav.forEach(n => n.hidden = !rozbaleno); v.parentElement.hidden = rozbaleno; v.onclick = () => { rozbaleno = true; nav.forEach(n => n.hidden = false); v.parentElement.hidden = true; pohyb.odkryj(document); $('a', nav[0])?.focus({ preventScroll: true }); }; }
  const l = $('.rocniky');
  if (l) {
    const vyber = x => { zvolenyRocnik = x.dataset.r; $$('button', l).forEach(q => { q.setAttribute('aria-selected', q === x); q.tabIndex = q === x ? 0 : -1; }); const p = $('#rocnik'); p.setAttribute('aria-labelledby', x.id); p.innerHTML = rocnikObsah(zvolenyRocnik); };
    l.onclick = e => { const x = e.target.closest('button'); if (x) vyber(x); };
    l.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const q = $$('button', l), n = q[(q.indexOf(document.activeElement) + d + q.length) % q.length]; n.focus(); vyber(n); };
  }
  pohyb.tema($('.tema')); pohyb.osa($('.osa-obal'));
  const s = $('.soutez'); if (s) efekt(s);
}
let rozbaleno = false;
export const prekresli = () => kostra();

// zvětšení obrázku: šipky listují, kliknutí do obrázku přiblíží na skutečnou velikost
function lupa(l) {
  const vse = $$('[data-lupa]', l.closest('.clanek, .diplomy') || document), d = document.createElement('dialog'); let i = vse.indexOf(l);
  d.className = 'lupa'; d.setAttribute('aria-label', 'Zvětšený obrázek');
  d.innerHTML = `<div class="lupa-plocha"><img alt=""></div><p></p><button type="button" class="zavri" aria-label="Zavřít"><svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.200" d="M5 5l14 14M19 5 5 19"/></svg></button>${vse.length > 1 ? `<button type="button" class="l-zpet" aria-label="Předchozí obrázek">${IK.zpet}</button><button type="button" class="l-dal" aria-label="Další obrázek">${IK.vpred}</button>` : ''}`;
  const im = $('img', d), pl = $('.lupa-plocha', d);
  const ukaz = n => { i = (n + vse.length) % vse.length; d.classList.remove('velka'); im.src = $('img', vse[i])?.src || vse[i].dataset.lupa; im.alt = vse[i].dataset.popis || ''; $('p', d).textContent = vse[i].dataset.popis || ''; };
  const zavri = () => { d.classList.add('pryc'); setTimeout(() => d.close(), pohyb.klid.matches ? 0 : 180); };
  im.onclick = e => { const r = im.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height; if (d.classList.toggle('velka')) { pl.scrollLeft = px * pl.scrollWidth - pl.clientWidth / 2; pl.scrollTop = py * pl.scrollHeight - pl.clientHeight / 2; } };
  pl.onclick = e => { if (e.target === pl) zavri(); };
  $('.zavri', d).onclick = zavri; if (vse.length > 1) { $('.l-zpet', d).onclick = () => ukaz(i - 1); $('.l-dal', d).onclick = () => ukaz(i + 1); }
  d.onkeydown = e => { if (vse.length > 1 && e.key === 'ArrowLeft') ukaz(i - 1); if (vse.length > 1 && e.key === 'ArrowRight') ukaz(i + 1); };
  d.oncancel = e => { e.preventDefault(); zavri(); }; d.onclose = () => { d.remove(); l.focus({ preventScroll: true }); };
  ukaz(i); document.body.append(d); d.showModal();
}

document.addEventListener('click', e => {
  klik = Date.now();
  const l = e.target.closest('[data-lupa]'); if (l) return lupa(l);
  const o = e.target.closest('a[href^="#/"]'); if (o && o.getAttribute('href') === location.hash) { e.preventDefault(); smeruj(); }
});
addEventListener('hashchange', () => { zpetny = Date.now() - klik > 400; smeruj(); });
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

// bez await na nejvyšší úrovni, administrace si tenhle modul načítá zpátky
nactiData().then(() => {
  if (data.web) { kostra(); return smeruj(); }
  $('#obsah').innerHTML = '<p class="nacitani">Obsah webu se nepodařilo načíst. Zkuste stránku obnovit.</p>';
});
