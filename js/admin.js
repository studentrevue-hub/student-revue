import { $, $$, esc, adresa, nahledy, data, titulek, bezHvezd, prekresli, vycisti, prvniObr } from './web.js';
import { souhrn } from './souhrn.js';
import { obarvi, akcentZ, jeBarva } from './barvy.js';
import { SKUPINY, RUBRIKY, urciRubriku } from './rubriky.js';
import { Repo, zasifruj, desifruj } from './github.js';

let repo = null, zalozka = 'cislo', upravovany = null, el = null, nacitam = false;
const nove = new Map();              // cesta -> Blob, čeká na uložení
const zmeneno = new Set();           // 'web' | 'cislo'
const zmena = co => { zmeneno.add(co); if (co === 'cislo' && ec) upravena.add(ec); lista(); };

/* čísla: ec je právě upravované, sled si pamatuje, pod jakým číslem a s jakými obrázky bylo uložené */
let ec = null, zaklad = []; const upravena = new Set(), smazana = new Map(), sled = new Map();
const obrazkyZ = o => new Set(JSON.stringify(o).match(/obrazky\/[\w./-]+/g) || []);
// když se u čísla načteného z PDF opraví špatně rozpoznané číslo, původní číslo na webu zůstane
const sl = o => { const p = sled.get(o); return p && !(p.zPdf && p.puvodni !== o.cislo) ? p : undefined; };
async function otevriCislo(n) {
  const c = [...upravena].find(o => o.cislo === n) || [...sled.keys()].find(o => sl(o)?.puvodni === n && !smazana.has(n)); if (c) return c;
  const p = `data/cisla/${n}.json`, o = (await repo.nactiJson([p]))[p]; if (!o) throw new Error(`Číslo ${n} se v repozitáři nenašlo.`);
  sled.set(o, { puvodni: n, obr: obrazkyZ(o) }); data.plna.set(n, o); return o;
}
// promítne rozdělané změny do přehledu čísel, ze kterého žije web i hledání
async function prehled() {
  const e = [...upravena].filter(o => o.cislo), pryc = new Set([...smazana.keys(), ...e.map(o => o.cislo), ...e.map(o => sl(o)?.puvodni)]);
  data.cisla = [...zaklad.filter(z => !pryc.has(z.cislo)), ...e.map(souhrn)].sort((a, b) => b.cislo - a.cislo);
  for (const n of smazana.keys()) data.plna.delete(n); for (const [n, o] of data.plna) if (o && o.cislo !== n) data.plna.delete(n); for (const o of e) data.plna.set(o.cislo, o);
  const n = data.cisla[0]?.cislo; data.cislo = n ? e.find(o => o.cislo === n) || await otevriCislo(n) : null;
}
const slug = s => (bezHvezd(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)) || 'polozka';
const prvek = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
let pocitadlo = 0; const id = () => 'f' + ++pocitadlo;

const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'css/admin.css'; document.head.append(css);
addEventListener('beforeunload', e => { if (zmeneno.size) e.preventDefault(); });

export async function otevri(m) {
  document.title = 'Administrace | Student revue';
  document.getElementById('lista-nahled')?.remove();
  el = m;
  if (repo) return kresli();
  let a = null; try { const r = await fetch('data/admin.json?v=' + Date.now(), { cache: 'no-store' }); if (r.ok) a = await r.json(); } catch {}
  a?.data ? prihlaseni(a) : nastaveni();
}

/* ---------- přihlášení ---------- */
function zpravaDo(f, t, chyba = true) { const z = $('.zprava', f); z.textContent = t; z.className = 'zprava' + (chyba ? ' chyba' : ''); }
function prihlaseni(a) {
  el.innerHTML = `<div class="a-vstup"><h1 class="tit t2">Přihlášení <b>pro redakci</b></h1><form><label>Heslo<input type="password" name="heslo" autocomplete="current-password" required autofocus></label><button class="tl">Přihlásit</button><p class="zprava" role="alert"></p></form></div>`;
  const f = $('form', el);
  f.onsubmit = async e => {
    e.preventDefault(); const t = $('button', f); t.disabled = true; zpravaDo(f, 'Ověřuji heslo…', false);
    try {
      const k = await desifruj(a, f.heslo.value);
      if (!k) { zpravaDo(f, 'Heslo nesedí.'); f.heslo.select(); return; }
      await vstup(new Repo(a.repo, k));
    } catch (x) {
      zpravaDo(f, x.message);
      if ([401, 403, 404].includes(x.status) && !$('.znovu', f)) { const b = prvek('<button type="button" class="tl druhe znovu">Vložit nový klíč</button>'); b.onclick = () => nastaveni(a.repo); f.append(b); }
    } finally { t.disabled = false; }
  };
}
async function vstup(r) {
  await r.over();
  const d = await r.nactiJson(['data/web.json', 'data/cisla.json']);
  if (d['data/web.json']) data.web = d['data/web.json'];
  zaklad = data.cisla = d['data/cisla.json'] || []; repo = r; data.plna.clear(); await prehled(); ec = data.cislo;
  prekresli(); kresli(); scrollTo(0, 0);
}
function odhadRepa() {
  const h = location.hostname.match(/^([^.]+)\.github\.io$/); if (!h) return '';
  return `${h[1]}/${location.pathname.split('/')[1] || h[1] + '.github.io'}`;
}
const navodKlic = r => `<ol class="a-navod"><li>Otevři <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">vytvoření klíče na GitHubu</a> (jsi přihlášený pod účtem, kterému repozitář patří).</li><li>Pojmenuj ho třeba Student revue a zvol platnost, nejdéle rok.</li><li>U <b>Repository access</b> vyber <b>Only select repositories</b> a jen repozitář webu${r ? ` (${esc(r)})` : ''}.</li><li>U <b>Permissions</b> přidej <b>Contents</b> a nastav <b>Read and write</b>. Nic dalšího.</li><li>Klikni na <b>Generate token</b> a klíč zkopíruj sem.</li></ol>`;
function formKlic(r, tl) {
  return `<form><label>Repozitář<input name="repo" value="${esc(r)}" placeholder="studentrevue-hub/student-revue" required pattern="[^\\/\\s]+\\/[^\\/\\s]+" spellcheck="false"></label>
    <label>Klíč z GitHubu<input name="token" type="password" autocomplete="off" required placeholder="github_pat_…"></label>
    <label>Heslo pro přihlašování<input name="heslo" type="password" autocomplete="new-password" required minlength="14"><small>Aspoň 14 znaků, nejlépe čtyři náhodná slova. Klíč se jím zašifruje a uloží na web, takže ho nikomu mimo redakci nedávej.</small></label>
    <label>Heslo znovu<input name="heslo2" type="password" autocomplete="new-password" required></label><button class="tl">${tl}</button><p class="zprava" role="alert"></p></form>`;
}
function odesliKlic(f, hotovo) {
  f.onsubmit = async e => {
    e.preventDefault(); if (f.heslo.value !== f.heslo2.value) return zpravaDo(f, 'Hesla se neshodují.');
    const t = $('button.tl', f); t.disabled = true; zpravaDo(f, 'Ověřuji klíč…', false);
    try {
      const r = new Repo(f.repo.value.trim(), f.token.value.trim()); await r.over();
      const z = await zasifruj(r.token, f.heslo.value);
      await r.uloz('Nastavení přístupu do administrace', { 'data/admin.json': JSON.stringify({ repo: r.repo, ...z }) + '\n' });
      await hotovo(r);
    } catch (x) { zpravaDo(f, x.message); } finally { t.disabled = false; }
  };
}
function nastaveni(r) {
  r ||= odhadRepa();
  el.innerHTML = `<div class="a-vstup siroky"><h1 class="tit t2">První <b>spuštění</b></h1><p>Aby se dal web upravovat rovnou tady, potřebuje klíč k repozitáři na GitHubu. Nastavuje se jednou, pak stačí heslo.</p>${navodKlic(r)}${formKlic(r, 'Uložit a přihlásit')}</div>`;
  odesliKlic($('form', el), vstup);
}

/* ---------- rám ---------- */
const ZAL = { cislo: 'Číslo a články', soutez: 'Soutěže', redakce: 'Redakce', aktuality: 'Aktuality', kontakt: 'Kontakt a sítě', pristup: 'Přístup' };
function kresli() {
  el.innerHTML = `<div class="admin"><nav class="a-zalozky" aria-label="Administrace">${Object.entries(ZAL).map(([k, t]) => `<button type="button" data-z="${k}" ${k === zalozka ? 'aria-current="true"' : ''}>${t}</button>`).join('')}<a href="logo.html" target="_blank">Generátor loga a příspěvků</a></nav><div class="a-obsah"></div><div class="a-lista" role="status"></div></div>`;
  $('.a-zalozky', el).onclick = e => { const b = e.target.closest('button'); if (b) { zalozka = b.dataset.z; upravovany = null; kresli(); scrollTo(0, 0); } };
  ({ cislo: zCislo, soutez: zSoutez, redakce: zRedakce, aktuality: zAktuality, kontakt: zKontakt, pristup: zPristup })[zalozka]($('.a-obsah', el));
  lista();
}
function lista(t) {
  const l = $('.a-lista', el); if (!l) return;
  if (nacitam) { l.hidden = false; if (t) l.innerHTML = `<span>${esc(t)}</span>`; return; }
  l.hidden = !zmeneno.size && !t;
  l.innerHTML = zmeneno.size ? `<span>${t ? esc(t) : 'Neuložené změny'}</span><button type="button" class="tl druhe" data-a="nahled">Prohlédnout na webu</button><button type="button" class="tl" data-a="uloz">Zveřejnit</button>` : `<span>${esc(t || '')}</span><a class="tl druhe" href="#/">Otevřít web</a>`;
  l.onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a === 'uloz') uloz(); if (a === 'nahled') nahled(); };
}
async function nahled() {
  try { await prehled(); } catch (e) { return lista(e.message); }
  prekresli(); location.hash = '#/';
  const p = prvek('<div class="a-lista nahled" id="lista-nahled"><span>Náhled, změny ještě nejsou zveřejněné</span><a class="tl" href="#/admin">Zpět do administrace</a></div>'); document.body.append(p);
}
async function uloz() {
  if (nacitam) return;
  const e = [...upravena], cisla = e.map(o => o.cislo);
  const chyb = e.some(o => !o.cislo) ? 'Doplň u nového čísla, kolikáté je.' : e.some(o => !o.clanky.length) ? 'Číslo nemá žádný článek.' : new Set(cisla).size < cisla.length || e.some(o => zaklad.some(z => z.cislo === o.cislo) && sl(o)?.puvodni !== o.cislo && !smazana.has(o.cislo)) ? 'Tohle číslo už na webu je. Zkontroluj pole Číslo.' : '';
  if (chyb) return lista(chyb);
  nacitam = true; el.querySelector('.admin').inert = true;
  try {
    const z = {}, sCisly = zmeneno.has('cislo'); if (sCisly) await prehled();
    const pouzite = obrazkyZ([data.web, ...e]), pryc = new Set();
    for (const [c, b] of nove) if (pouzite.has(c)) z[c] = b;
    if (sCisly) {
      for (const o of e) { z[`data/cisla/${o.cislo}.json`] = JSON.stringify(o, null, 1) + '\n'; const p = sl(o); if (p) { for (const x of p.obr) pryc.add(x); if (p.puvodni !== o.cislo) pryc.add(`data/cisla/${p.puvodni}.json`); } }
      for (const [n, obr] of smazana) { for (const x of obr) pryc.add(x); if (!cisla.includes(n)) pryc.add(`data/cisla/${n}.json`); }
      z['data/cisla.json'] = JSON.stringify(data.cisla, null, 1) + '\n';
    }
    if (zmeneno.has('web')) z['data/web.json'] = JSON.stringify(data.web, null, 1) + '\n';
    // maže jen to, co patřilo upravovanému číslu nebo webu a už se nepoužívá
    const uklid = s => s.filter(c => !pouzite.has(c) && (pryc.has(c) || (zmeneno.has('web') && /^obrazky\/(redakce|souteze|vlastni)\//.test(c))));
    await repo.uloz(e.length ? `Číslo ${cisla.join(', ')}` : sCisly ? `Odebrání čísla ${[...smazana.keys()].join(', ')}` : 'Úprava obsahu webu', z, { uklid, postup: t => lista(t + '…') });
    for (const o of e) sled.set(o, { puvodni: o.cislo, obr: obrazkyZ(o) });
    if (sCisly) zaklad = data.cisla; upravena.clear(); smazana.clear(); zmeneno.clear(); nove.clear(); prekresli(); nacitam = false; lista('Uloženo. Na webu se změny ukážou asi za minutu.');
  } catch (e) { nacitam = false; lista(e.message); }
  finally { $('.admin', el).inert = false; }
}

/* ---------- obrázky ---------- */
const platno = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const doBlobu = (c, q = .8) => new Promise(r => c.toBlob(r, 'image/jpeg', q));
function pridej(cesta, blob) { nove.set(cesta, blob); nahledy.set(cesta, URL.createObjectURL(blob)); }
async function zmensi(soubor, max) {
  let b; try { b = await createImageBitmap(soubor, { imageOrientation: 'from-image' }); } catch { throw new Error('Tenhle obrázek prohlížeč neumí otevřít. Použij JPG, PNG nebo WebP.'); }
  const k = Math.min(1, max / Math.max(b.width, b.height)), c = platno(Math.round(b.width * k), Math.round(b.height * k)), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height);
  return { blob: await doBlobu(c, .84), w: c.width, h: c.height };
}
async function novyObrazek(soubor, slozka, jmeno, max = 1600) {
  const o = await zmensi(soubor, max), cesta = `obrazky/${slozka}/${slug(jmeno || soubor.name.replace(/\.\w+$/, ''))}-${Date.now().toString(36)}.jpg`;
  pridej(cesta, o.blob); return { src: cesta, w: o.w, h: o.h };
}

/* ---------- formuláře ---------- */
// p: [klíč, popisek, typ, volby]
function pole(o, [k, popisek, typ = 'text', v = {}], co) {
  const i = id();
  if (typ === 'obr') {
    const e = prvek(`<div class="a-pole a-obrazek ${v.siroke ? 'siroke' : ''}"><span>${popisek}</span><div><div class="misto"></div><label class="tl druhe">Vybrat obrázek<input type="file" accept="image/*" hidden></label><button type="button" class="a-text">Odebrat</button></div><p class="zprava" role="alert"></p></div>`);
    const kr = () => { $('.misto', e).innerHTML = o[k] ? `<img src="${adresa(o[k])}" alt="">` : ''; $('button', e).hidden = !o[k]; };
    $('input', e).onchange = async x => { const s = x.target.files[0]; x.target.value = ''; if (!s) return; try { o[k] = (await novyObrazek(s, typeof v.slozka === 'function' ? v.slozka() : v.slozka, v.jmeno?.(o), v.max)).src; $('.zprava', e).textContent = ''; kr(); zmena(co); } catch (y) { $('.zprava', e).textContent = y.message; } };
    $('button', e).onclick = () => { o[k] = ''; kr(); zmena(co); }; kr(); return e;
  }
  if (typ === 'rubrika') {
    const zname = SKUPINY.flatMap(([, r]) => r.map(x => x.toUpperCase())), ted = o[k] || '';
    const e = prvek(`<div class="a-pole"><label for="${i}">${popisek}</label><select id="${i}"><option value="">Bez rubriky</option>${ted && !zname.includes(ted) ? `<option selected value="${esc(ted)}">${esc(ted)}</option>` : ''}${SKUPINY.map(([n, r]) => `<optgroup label="${n}">${r.map(x => `<option value="${x.toUpperCase()}" ${x.toUpperCase() === ted ? 'selected' : ''}>${x}</option>`).join('')}</optgroup>`).join('')}<option value="*">Napsat jinou…</option></select></div>`);
    $('select', e).onchange = x => {
      if (x.target.value !== '*') { o[k] = x.target.value; zmena(co); return; }
      const n = prvek(`<input id="${i}" type="text" placeholder="Název rubriky">`); n.oninput = () => { o[k] = n.value.trim().toUpperCase(); zmena(co); }; x.target.replaceWith(n); n.focus();
    };
    return e;
  }
  const val = esc(o[k] ?? '');
  const e = prvek(`<div class="a-pole ${v.siroke || typ === 'dlouhy' ? 'siroke' : ''}"><label for="${i}">${popisek}</label>${typ === 'dlouhy' ? `<textarea id="${i}" rows="${v.radky || 4}">${val}</textarea>` : typ === 'vyber' ? `<select id="${i}">${Object.entries(v.moznosti).map(([a, b]) => `<option value="${a}" ${a === o[k] ? 'selected' : ''}>${b}</option>`).join('')}</select>` : `<input id="${i}" type="${typ === 'cislo' ? 'number' : typ}" value="${val}" ${v.ph ? `placeholder="${esc(v.ph)}"` : ''}>`}${v.rada ? `<small>${v.rada}</small>` : ''}</div>`);
  e.lastElementChild.closest('.a-pole').addEventListener('input', x => { o[k] = typ === 'cislo' ? +x.target.value : x.target.value; v.po?.(); zmena(co); });
  return e;
}
const formular = (o, popis, co) => { const f = prvek('<div class="a-form"></div>'); f.append(...popis.map(p => pole(o, p, co))); return f; };
function seznam(arr, { popis, nazev, nova, pridat, co = 'web', nahoru = false }) {
  const e = prvek(`<div class="a-seznam"><div class="polozky"></div><button type="button" class="tl druhe">${pridat}</button></div>`), m = $('.polozky', e);
  const kr = otevrena => {
    m.replaceChildren(...arr.map((o, i) => {
      const d = prvek(`<details ${o === otevrena ? 'open' : ''}><summary><span class="jm"></span><span class="akce"><button type="button" data-s="-1" aria-label="Posunout výš" ${i ? '' : 'disabled'}>↑</button><button type="button" data-s="1" aria-label="Posunout níž" ${i < arr.length - 1 ? '' : 'disabled'}>↓</button><button type="button" data-x class="smaz">Smazat</button></span></summary></details>`);
      const jm = () => $('.jm', d).textContent = nazev(o, i) || 'Bez názvu'; jm();
      let plny = false; const napln = () => { if (!plny) { plny = true; d.append(formular(o, popis, co)); } };
      if (d.open) napln(); d.ontoggle = () => d.open && napln(); d.addEventListener('input', jm);
      $('.akce', d).onclick = x => {
        const b = x.target.closest('button'); if (!b) return; x.preventDefault();
        if (b.dataset.s) { const j = i + +b.dataset.s; [arr[i], arr[j]] = [arr[j], arr[i]]; }
        else if (b.dataset.jiste) arr.splice(i, 1);
        else { b.dataset.jiste = 1; b.textContent = 'Opravdu smazat?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.jiste; b.textContent = 'Smazat'; } }, 3500); return; }
        zmena(co); kr();
      };
      return d;
    }));
  };
  e.lastElementChild.onclick = () => { const o = nova(); nahoru ? arr.unshift(o) : arr.push(o); zmena(co); kr(o); (nahoru ? m.firstElementChild : m.lastElementChild).scrollIntoView({ block: 'center' }); };
  kr(); return e;
}
const oddil = (m, nadpis, popis, ...co) => { const s = prvek(`<section class="a-oddil"><h2>${nadpis}</h2>${popis ? `<p>${popis}</p>` : ''}</section>`); s.append(...co); m.append(s); };

/* ---------- číslo a články ---------- */
function zCislo(m) {
  if (upravovany) return zClanek(m, upravovany);
  const nahr = prvek(`<label class="a-pdf"><input type="file" accept="application/pdf"><b>Nahrát číslo</b><span>Přetáhni sem PDF časopisu, nebo klikni a vyber ho. Přidá se k ostatním číslům. Když už na webu je, nahradí se.</span><progress max="1" value="0" hidden></progress></label>`);
  const vst = $('input', nahr); vst.onchange = () => { if (vst.files[0]) importuj(vst.files[0], nahr); vst.value = ''; };
  for (const u of ['dragenter', 'dragover']) nahr.addEventListener(u, e => { e.preventDefault(); nahr.classList.add('nad'); });
  for (const u of ['dragleave', 'drop']) nahr.addEventListener(u, e => { e.preventDefault(); nahr.classList.remove('nad'); });
  nahr.addEventListener('drop', e => { const s = [...e.dataTransfer.files].find(x => /pdf$/i.test(x.name)); if (s) importuj(s, nahr); });
  m.append(nahr);
  const rozdel = [...upravena].filter(o => !o.cislo), v = [...zaklad.filter(z => !smazana.has(z.cislo) && ![...upravena].some(o => o.cislo === z.cislo || sl(o)?.puvodni === z.cislo)), ...[...upravena].filter(o => o.cislo)].sort((a, b) => b.cislo - a.cislo);
  if (!ec && !v.length) return;
  const vy = prvek(`<div class="a-vyber"><label>Upravit číslo<select>${rozdel.map(() => '<option value="nove">Nové číslo bez označení</option>').join('')}${v.map(o => `<option value="${o.cislo}">${o.cislo}: ${esc(o.tema)}${[...upravena].some(x => x.cislo === o.cislo) ? ' (neuložené změny)' : ''}</option>`).join('')}</select></label><button type="button" class="a-text smaz">Smazat číslo z webu</button></div>`);
  const sel = $('select', vy); sel.value = ec?.cislo || 'nove';
  sel.onchange = async () => { sel.disabled = true; try { ec = sel.value === 'nove' ? rozdel[0] : await otevriCislo(+sel.value); obarvi(ec.barva, ec.akcent); kresli(); } catch (e) { sel.disabled = false; lista(e.message); } };
  $('button', vy).onclick = async x => {
    const b = x.target; if (!b.dataset.jiste) { b.dataset.jiste = 1; b.textContent = `Opravdu smazat všechny články čísla ${ec.cislo || ''}?`; setTimeout(() => { if (b.isConnected) { delete b.dataset.jiste; b.textContent = 'Smazat číslo z webu'; } }, 4000); return; }
    const p = sl(ec); if (p) smazana.set(p.puvodni, p.obr); upravena.delete(ec); sled.delete(ec); ec = null; zmeneno.add('cislo');
    try { await prehled(); } catch {} ec = data.cislo; prekresli(); kresli();
  };
  m.append(vy); const c = ec; if (!c) return;
  oddil(m, `Číslo ${esc(c.cislo ?? '')}`, '', formular(c, [['cislo', 'Číslo', 'cislo'], ['obdobi', 'Období', 'text', { ph: 'leden/únor 2027' }], ['vydano', 'Datum vydání (prázdné se doplní podle období)', 'text', { ph: '1. 3. 2027' }], ['tema', 'Hlavní téma'], ['temaText', 'Text pod tématem'], ['barva', 'Hlavní barva webu', 'color', { po: () => obarvi(c.barva, c.akcent) }], ['akcent', 'Doplňková barva', 'color', { po: () => obarvi(c.barva, c.akcent) }], ['temaObr', 'Velká fotka k tématu', 'obr', { slozka: () => `cislo/${c.cislo || 'nove'}`, jmeno: () => 'tema', max: 2400, siroke: true }]], 'cislo'));
  const s = prvek('<ul class="a-clanky"></ul>');
  const kr = () => s.replaceChildren(...c.clanky.map((k, i) => {
    const o = prvniObr(k), txt = k.bloky.some(b => b.t !== 'obr');
    const pozor = [!RUBRIKY.includes(k.rubrika) && 'zkontroluj rubriku', !k.autor && txt && 'bez autora', !txt && o && 'jen obrázek', !txt && !o && 'prázdný'].filter(Boolean).join(', ');
    const l = prvek(`<li>${o ? `<img src="${adresa(o.src)}" alt="" loading="lazy">` : '<span class="bez"></span>'}<div><b class="tit">${titulek(k.nazev)}</b><span>${esc([k.rubrika, k.autor, k.strana && `str. ${k.strana}`].filter(Boolean).join(', '))}${pozor ? ` <em>${pozor}</em>` : ''}</span></div>
      <label class="hl"><input type="radio" name="hlavni" ${k.id === c.hlavni ? 'checked' : ''}> hlavní</label><span class="akce"><button type="button" data-u>Upravit</button><button type="button" data-s="-1" aria-label="Posunout výš" ${i ? '' : 'disabled'}>↑</button><button type="button" data-s="1" aria-label="Posunout níž" ${i < c.clanky.length - 1 ? '' : 'disabled'}>↓</button><button type="button" class="smaz" data-x>Smazat</button></span></li>`);
    $('input', l).onchange = () => { c.hlavni = k.id; zmena('cislo'); };
    $('.akce', l).onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if ('u' in b.dataset) { upravovany = k; kresli(); scrollTo(0, 0); return; }
      if (b.dataset.s) { const j = i + +b.dataset.s; [c.clanky[i], c.clanky[j]] = [c.clanky[j], c.clanky[i]]; }
      else if (b.dataset.jiste) c.clanky.splice(i, 1); else { b.dataset.jiste = 1; b.textContent = 'Opravdu?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.jiste; b.textContent = 'Smazat'; } }, 3500); return; }
      zmena('cislo'); kr();
    };
    return l;
  }));
  kr();
  const p = prvek('<button type="button" class="tl druhe">Přidat článek ručně</button>');
  p.onclick = () => { const k = { id: 'clanek-' + Date.now().toString(36), nazev: 'Nový článek', podtitul: '', rubrika: '', autor: '', zdroj: '', spoluprace: '', podklady: '', uvodnik: '', strana: '', bloky: [{ t: 'p', h: '' }] }; c.clanky.push(k); zmena('cislo'); upravovany = k; kresli(); scrollTo(0, 0); };
  oddil(m, 'Články', 'Hlavní článek je na webu první a největší. Pořadí ostatních odpovídá tomuto seznamu.', s, p);
}

async function importuj(soubor, nahr) {
  const st = $('span', nahr), pr = $('progress', nahr); pr.hidden = false; nahr.classList.add('bezi'); st.textContent = 'Otevírám PDF…';
  try {
    const [pdfjs, imp] = await Promise.all([import('../vendor/pdf.min.mjs'), import('./pdf-import.js')]);
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf.worker.min.mjs', import.meta.url).href;
    const r = await imp.nactiCasopis(pdfjs, new Uint8Array(await soubor.arrayBuffer()), { platno, postup: (t, v) => { st.textContent = t; pr.value = v * .9; } });
    if (!r.clanky.length) throw new Error('V PDF jsem nenašel žádný článek. Je to export z Affinity s textem, ne jen obrázky?');
    const v = r.vydani; if (!jeBarva(v.barva)) v.barva = ec?.barva || '#22345f'; v.akcent = akcentZ(r.obalka, v.barva);
    const t = v.temaObr; delete v.temaObr; if (t) { v.temaObr = `obrazky/cislo/${v.cislo || 'nove'}/tema-${Date.now().toString(36)}.jpg`; pridej(v.temaObr, await doBlobu(t, .76)); }
    const pre = `${v.cislo || 'nove'}/${Date.now().toString(36).slice(-4)}`, uz = new Set();
    let i = 0;
    for (const c of r.clanky) {
      i++; st.textContent = `Zmenšuji obrázky (${i} z ${r.clanky.length})`; pr.value = .9 + .1 * i / r.clanky.length;
      let s = slug(c.nazev), n = 2; while (uz.has(s)) s = `${slug(c.nazev)}-${n++}`; uz.add(s); c.id = s;
      let k = 0; for (const b of c.bloky) if (b.t === 'obr') { const p = b.data; b.src = `obrazky/cislo/${pre}-${i}-${++k}.jpg`; b.w = p.width; b.h = p.height; pridej(b.src, await doBlobu(p)); delete b.data; p.width = 0; }
    }
    const vhodny = c => c.uvodnik && prvniObr(c);
    const nahr2 = v.cislo && (zaklad.some(z => z.cislo === v.cislo) || [...upravena].some(o => o.cislo === v.cislo)) && !smazana.has(v.cislo) ? await otevriCislo(v.cislo) : null;
    const nov = { ...v, hlavni: (r.clanky.find(c => /^TÉMA/.test(c.rubrika) && vhodny(c)) || r.clanky.find(vhodny) || r.clanky[0]).id, clanky: r.clanky };
    for (const c of r.clanky) c.rubrika = urciRubriku(c);
    if (nahr2) { if (sled.has(nahr2)) sled.set(nov, { ...sled.get(nahr2), zPdf: true }); sled.delete(nahr2); upravena.delete(nahr2); }
    ec = nov; zmena('cislo'); try { await prehled(); } catch {} prekresli(); obarvi(ec.barva, ec.akcent); kresli(); lista(`Našel jsem ${r.clanky.length} článků. Projdi je a zveřejni.`);
  } catch (e) { nahr.classList.remove('bezi'); pr.hidden = true; st.textContent = e.message; console.error(e); }
}

function zClanek(m, k) {
  const z = prvek('<button type="button" class="a-text zpatky">← Zpět na seznam článků</button>'); z.onclick = () => { upravovany = null; kresli(); }; m.append(z);
  const nahl = prvek('<p class="tit t2 a-nahled-tit"></p>'), kn = () => nahl.innerHTML = titulek(k.nazev); kn(); m.append(nahl);
  m.append(formular(k, [['nazev', 'Titulek', 'text', { siroke: true, rada: 'Část mezi dvojicemi hvězdiček bude tučně modrá: Jak se jede **do Brna!**', po: kn }], ['podtitul', 'Podtitulek', 'text', { siroke: true }], ['rubrika', 'Rubrika podle obsahu', 'rubrika'], ['autor', 'Autor'], ['zdroj', 'Foto (ikona foťáku)'], ['spoluprace', 'Spolupráce'], ['podklady', 'Zdroje informací'], ['strana', 'Strana v časopise'], ['uvodnik', 'Úvodník', 'dlouhy', { radky: 4 }]], 'cislo'));
  const e = prvek(`<div class="a-editor"><div class="listek" role="toolbar" aria-label="Úpravy textu"><button type="button" data-p="bold"><b>Tučně</b></button><button type="button" data-p="italic"><i>Kurzíva</i></button><button type="button" data-p="H3">Mezititulek</button><button type="button" data-p="P">Odstavec</button><button type="button" data-p="ul">Odrážky</button><button type="button" data-p="hl">Hláška</button><label>Vložit obrázek<input type="file" accept="image/*" hidden></label></div><div class="plocha telo" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Text článku"></div></div>`);
  const pl = $('.plocha', e);
  const fig = b => { const f = prvek(`<figure contenteditable="false"><img src="${adresa(b.src)}" alt=""><div class="fa"><input value="${esc(b.popis)}" placeholder="Popisek" aria-label="Popisek"><label><input type="radio" name="uvodka"> úvodní</label><button type="button" data-f="-1" aria-label="Posunout výš">↑</button><button type="button" data-f="1" aria-label="Posunout níž">↓</button><button type="button" class="smaz" data-f="x">Smazat</button></div></figure>`); f.blok = b; $('input[type=radio]', f).checked = prvniObr(k)?.src === b.src; return f; };
  const hlaska = b => { const q = document.createElement('blockquote'), p = document.createElement('p'), c = document.createElement('p'); p.innerHTML = vycisti(b.h) || '<br>'; c.className = 'kdo'; c.innerHTML = vycisti(b.kdo) || '<br>'; q.append(p, c); return q; };
  let ul = null;
  for (const b of k.bloky) {
    if (b.t === 'li') { if (!ul) { ul = document.createElement('ul'); pl.append(ul); } const l = document.createElement('li'); l.innerHTML = vycisti(b.h); ul.append(l); continue; }
    if (b.t === 'hl') { ul = null; pl.append(hlaska(b)); continue; }
    ul = null; if (b.t === 'obr') pl.append(fig(b)); else { const p = document.createElement(b.t === 'h' ? 'h3' : 'p'); p.innerHTML = vycisti(b.h) || '<br>'; pl.append(p); }
  }
  const sber = () => {
    const out = [];
    for (const u of pl.childNodes) {
      if (u.nodeType === 3) { if (u.textContent.trim()) out.push({ t: 'p', h: esc(u.textContent.trim()) }); continue; }
      if (u.tagName === 'FIGURE') { u.blok.popis = $('.fa input', u).value; out.push(u.blok); continue; }
      if (u.tagName === 'BLOCKQUOTE') { const [p, ...z] = [...u.children]; const o = x => vycisti(x?.innerHTML || '').replace(/(<br>)+$/, '').trim(); if (p && o(p)) out.push({ t: 'hl', h: o(p), kdo: z.map(o).filter(Boolean).join(' ') }); continue; }
      if (/^(UL|OL)$/.test(u.tagName)) { for (const l of u.children) { const h = vycisti(l.innerHTML).trim(); if (h) out.push({ t: 'li', h }); } continue; }
      const h = vycisti(u.innerHTML).replace(/(<br>)+$/, '').trim(); if (h) out.push({ t: u.tagName === 'H3' ? 'h' : 'p', h });
    }
    k.bloky = out; if (k.uvodka && !out.some(b => b.src === k.uvodka)) delete k.uvodka; zmena('cislo');
  };
  document.execCommand('defaultParagraphSeparator', false, 'p');
  pl.addEventListener('input', sber);
  pl.addEventListener('paste', x => { if (x.target.closest('figure')) return; x.preventDefault(); const t = x.clipboardData.getData('text/plain'); document.execCommand('insertHTML', false, t.split(/\n\s*\n/).map(o => `<p>${esc(o.replace(/\s*\n\s*/g, ' '))}</p>`).join('')); });
  pl.addEventListener('change', x => { if (x.target.type === 'radio') { k.uvodka = x.target.closest('figure').blok.src; zmena('cislo'); } });
  pl.addEventListener('click', x => { const b = x.target.closest('[data-f]'); if (!b) return; const f = b.closest('figure'); if (b.dataset.f === 'x') f.remove(); else if (b.dataset.f === '-1') f.previousElementSibling?.before(f); else f.nextElementSibling?.after(f); sber(); f.isConnected && f.scrollIntoView({ block: 'nearest' }); });
  $('.listek', e).onmousedown = x => { if (x.target.closest('button')) x.preventDefault(); };
  $('.listek', e).onclick = x => { const p = x.target.closest('button')?.dataset.p; if (!p) return; pl.focus(); if (p === 'hl') { const v = getSelection(); let u = v.rangeCount && pl.contains(v.anchorNode) ? v.anchorNode : null; while (u && u.parentNode !== pl) u = u.parentNode; const q = hlaska({ h: '„Citát“', kdo: 'Kdo a kdy' }); u ? u.after(q) : pl.append(q); } else if (p === 'ul') document.execCommand('insertUnorderedList'); else if (/^[HP]/.test(p)) document.execCommand('formatBlock', false, p); else { document.execCommand('styleWithCSS', false, false); document.execCommand(p); } sber(); };
  $('.listek input', e).onchange = async x => { const s = x.target.files[0]; x.target.value = ''; if (!s) return; try { const o = await novyObrazek(s, `cislo/${ec.cislo || 'nove'}`); const f = fig({ t: 'obr', popis: '', ...o }); const v = getSelection(); let u = v.rangeCount && pl.contains(v.anchorNode) ? v.anchorNode : null; while (u && u.parentNode !== pl) u = u.parentNode; u ? u.after(f) : pl.append(f); sber(); } catch (y) { lista(y.message); } };
  m.append(e);
}

/* ---------- ostatní záložky ---------- */
function zSoutez(m) {
  oddil(m, 'Soutěže', 'První soutěž v seznamu je na webu jako velký baner, ostatní jsou v archivu soutěží. Novou proto přidej nahoru a starou nech být.', seznam(data.web.souteze, {
    pridat: 'Přidat novou soutěž', nahoru: true, nazev: (o, i) => (i ? '' : 'Právě běží: ') + o.nazev,
    nova: () => ({ id: Date.now().toString(36), nazev: 'Název soutěže', stitek: `Soutěž k číslu ${data.cislo?.cislo || ''}`, text: '', odkaz: '', tlacitko: 'Soutěžit', obrazek: '', efekt: 'zadny', obdobi: data.cislo?.obdobi || '' }),
    popis: [['nazev', 'Název'], ['stitek', 'Řádek nad názvem'], ['text', 'Text', 'dlouhy', { radky: 3 }], ['odkaz', 'Odkaz na soutěž', 'url', { ph: 'https://studentrevue-hub.github.io/…' }], ['tlacitko', 'Text tlačítka'], ['obdobi', 'Období'], ['efekt', 'Efekt', 'vyber', { moznosti: { zadny: 'Žádný', snih: 'Padající sníh', konfety: 'Konfety' } }], ['obrazek', 'Pozadí baneru (na šířku, aspoň 1920 px)', 'obr', { slozka: 'souteze', jmeno: o => o.nazev, max: 2400, siroke: true }]] }));
}
function zRedakce(m) {
  const r = data.web.redakce;
  oddil(m, 'O časopise', '', formular(r, [['onas', 'Úvodní text', 'dlouhy', { radky: 5 }], ['foto', 'Společná fotka redakce', 'obr', { slozka: 'redakce', jmeno: () => 'redakce', max: 2000, siroke: true }], ['fotoPopis', 'Popisek fotky', 'text', { siroke: true }]], 'web'));
  oddil(m, 'Členové', 'Kdo má vyplněný medailonek, má na webu vlastní kartu s fotkou. Ostatní jsou uvedeni jménem pod nimi.', seznam(r.clenove, { pridat: 'Přidat člena', nazev: o => o.jmeno + (o.text ? '' : ' (bez medailonku)'), nova: () => ({ jmeno: 'Jméno Příjmení', trida: '', role: '', text: '', foto: '' }), popis: [['jmeno', 'Jméno'], ['trida', 'Třída'], ['role', 'Funkce v redakci'], ['text', 'Medailonek', 'dlouhy', { radky: 5 }], ['foto', 'Fotka', 'obr', { slozka: 'redakce', jmeno: o => o.jmeno, max: 500 }]] }));
  oddil(m, 'Časová osa', '', seznam(r.osa, { pridat: 'Přidat událost', nazev: o => `${o.rok} ${o.nadpis}`, nova: () => ({ rok: String(new Date().getFullYear()), nadpis: '', text: '', obrazek: '' }), popis: [['rok', 'Rok'], ['nadpis', 'Nadpis'], ['text', 'Text', 'dlouhy', { radky: 3 }], ['obrazek', 'Obrázek', 'obr', { slozka: 'redakce', jmeno: o => 'osa ' + o.rok, max: 900 }]] }));
  oddil(m, 'Úspěchy', '', seznam(r.uspechy ||= [], { pridat: 'Přidat úspěch', nahoru: true, nazev: o => `${o.misto} místo, ${o.nadpis} ${o.rok}`, nova: () => ({ misto: '1.', nadpis: 'Školní časopis roku', text: '', rok: String(new Date().getFullYear()) }), popis: [['misto', 'Umístění', 'text', { ph: '1.' }], ['rok', 'Rok'], ['nadpis', 'Soutěž'], ['text', 'Upřesnění']] }));
  oddil(m, 'Galerie diplomů', '', seznam(r.galerie ||= [], { pridat: 'Přidat diplom', nahoru: true, nazev: o => o.popis, nova: () => ({ popis: `Diplom ${new Date().getFullYear()}`, obrazek: '' }), popis: [['popis', 'Popisek', 'text', { siroke: true }], ['obrazek', 'Sken nebo fotka', 'obr', { slozka: 'redakce', jmeno: o => o.popis, max: 1800, siroke: true }]] }));
}
function zAktuality(m) {
  const t = prvek('<button type="button" class="tl">Načíst ze školního webu hned</button>'), z = prvek('<p class="zprava" role="status"></p>');
  t.onclick = async () => { t.disabled = true; z.textContent = 'Odesílám…'; try { await repo.uloz('Načíst školní web', { 'data/obnovit.json': JSON.stringify({ cas: new Date().toISOString() }) + '\n' }); z.textContent = 'Hotovo. Nové aktuality a čísla se objeví asi za dvě minuty.'; } catch (e) { z.textContent = e.message; t.disabled = false; } };
  oddil(m, 'Aktuality ze školního webu', `Aktuality se štítkem Školní časopis i archiv čísel se stahují samy každé dvě hodiny. Teď jich je na webu ${data.aktuality.length} a poslední je „${esc(data.aktuality[0]?.nadpis || '')}“ (${esc(data.aktuality[0]?.datum || '')}).`, t, z);
  oddil(m, 'Vlastní aktuality', 'Když chceš na webu časopisu oznámit něco, co na školním webu není. Řadí se podle data mezi ostatní.', seznam(data.web.vlastniAktuality ||= [], { pridat: 'Přidat vlastní aktualitu', nahoru: true, nazev: o => `${o.datum} ${o.nadpis}`, nova: () => { const d = new Date(); return { datum: `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}`, nadpis: '', text: '', obrazek: '', tlacitko: '', tlacitkoOdkaz: '' }; }, popis: [['nadpis', 'Nadpis', 'text', { siroke: true }], ['datum', 'Datum', 'text', { ph: '15. 1. 2027' }], ['text', 'Text', 'dlouhy', { radky: 5 }], ['tlacitko', 'Text tlačítka (nepovinné)'], ['tlacitkoOdkaz', 'Odkaz tlačítka', 'url'], ['obrazek', 'Obrázek', 'obr', { slozka: 'vlastni', jmeno: o => o.nadpis }]] }));
}
function zKontakt(m) {
  oddil(m, 'Kontakty', '', seznam(data.web.kontakt.osoby, { pridat: 'Přidat kontakt', nazev: o => o.role, nova: () => ({ role: '', jmeno: '', email: '', telefon: '' }), popis: [['role', 'Nadpis'], ['jmeno', 'Jméno'], ['email', 'E-mail', 'email'], ['telefon', 'Telefon', 'tel']] }));
  oddil(m, 'Tlačítko pro redaktory', 'V hlavičce webu.', formular(data.web.odkazy, [['odevzdaniText', 'Text tlačítka'], ['odevzdani', 'Odkaz', 'url'], ['odevzdaniZpusob', 'Jak se otevře', 'vyber', { moznosti: { web: 'Uvnitř webu', karta: 'V nové kartě' } }], ['odevzdaniMail', 'E-mail pro články lidí mimo redakci', 'text', { ph: 'ja.krovacek@pekcloud.cz' }]], 'web'));
  oddil(m, 'Sociální sítě', '', formular(data.web.site, [['nadpis', 'Nadpis baneru'], ['text', 'Text baneru', 'dlouhy', { radky: 2 }]], 'web'), formular(data.web.odkazy, [['instagram', 'Odkaz na Instagram', 'url'], ['instagramNazev', 'Název účtu na Instagramu'], ['facebook', 'Odkaz na Facebook', 'url']], 'web'));
}
function zPristup(m) {
  const f = prvek(`<div class="a-vstup siroky">${navodKlic(repo.repo)}${formKlic(repo.repo, 'Uložit nový klíč a heslo')}</div>`);
  oddil(m, 'Nový klíč nebo heslo', 'Použij, když klíči na GitHubu končí platnost, nebo když chceš změnit heslo.', f);
  odesliKlic($('form', f), async r => { r.sha = repo.sha; repo = r; $('form', f).reset(); zpravaDo($('form', f), 'Uloženo. Nové heslo začne platit asi za minutu.', false); });
  const o = prvek('<button type="button" class="tl druhe">Odhlásit</button>'); o.onclick = () => { if (zmeneno.size) return lista('Nejdřív zveřejni změny, nebo obnov stránku a zahoď je.'); location.hash = '#/'; location.reload(); };
  oddil(m, 'Odhlášení', 'Přihlášení platí, dokud je stránka otevřená.', o);
}
