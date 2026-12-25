// Stáhne ze školního webu aktuality se štítkem Školní časopis a archiv čísel
// a uloží je do data/aktuality.json a data/archiv.json. Spouští ho GitHub Actions.
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';

const WEB = 'https://www.pekargmb.cz';
const AKTUALITY = '/archiv?category=36&year=0&month=0&sort=newest';
const PUBLIKACE = p => `/archiv_publikaci?category_id=1&sort=year_desc&view=list&p=${p}`;
const koren = new URL('../', import.meta.url);
const soubor = c => new URL(c, koren);

let sharp = null;
try { sharp = (await import('sharp')).default; } catch { console.log('Bez knihovny sharp: obrázky zůstanou odkazem na školní web.'); }

// sjednotí zápis atributů na dvojité uvozovky
const uvozovky = h => h.replace(/<[a-z][^>]*>/gi, t => t.replace(/=\s*'([^'"]*)'/g, '="$1"'));

async function stahni(cesta, binarne) {
  const url = new URL(cesta, WEB);
  for (let pokus = 1; ; pokus++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'StudentRevue-web (casopis.pekcloud.cz)' }, signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return binarne ? Buffer.from(await r.arrayBuffer()) : uvozovky(await r.text());
    } catch (e) {
      if (pokus === 3) throw new Error(`${url} nejde načíst: ${e.message}`);
      await new Promise(h => setTimeout(h, 3000 * pokus));
    }
  }
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', ndash: '–', mdash: '—', hellip: '…', bdquo: '„', ldquo: '“', rdquo: '”', rsquo: '’' };
const dekoduj = s => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&([a-z]+);/gi, (m, j) => ENT[j] ?? m);
const text = s => dekoduj((s || '').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const absolutni = u => new URL(dekoduj(u), WEB + '/').href;
const atribut = (tag, a) => (tag.match(new RegExp(`\\b${a}="([^"]*)"`, 'i')) || [])[1] || '';

// ponechá jen základní značky, všechny atributy kromě odkazu zahodí
function vycisti(html) {
  return html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|iframe|svg)[\s\S]*?<\/\1>/gi, '')
    .replace(/<(\/?)([a-z0-9]+)([^>]*)>/gi, (_, k, z, a) => {
      z = z.toLowerCase(); if (z === 'strong') z = 'b'; if (z === 'em') z = 'i'; if (/^h[1-6]$/.test(z)) z = 'h3';
      if (z === 'br') return '<br>';
      if (!['p', 'b', 'i', 'u', 'ul', 'ol', 'li', 'h3', 'a', 'blockquote'].includes(z)) return '';
      if (k) return `</${z}>`;
      if (z === 'a') { const h = atribut(a, 'href'); if (!h || /^\s*(javascript|data):/i.test(h)) return '<a>'; return `<a href="${absolutni(h).replace(/"/g, '%22')}">`; }
      return `<${z}>`;
    }).replace(/&nbsp;/g, '\u00a0').replace(/<p>\s*<\/p>/g, '').replace(/[ \t\r\n]+/g, ' ').trim();
}

// obsah prvku s danou třídou včetně vnořených prvků téhož druhu
function prvek(html, znacka, trida) {
  const z = new RegExp(`<${znacka}\\b[^>]*class="(?:[^"]*\\s)?${trida}(?:\\s[^"]*)?"[^>]*>`, 'i').exec(html);
  if (!z) return null;
  const re = new RegExp(`<(/?)${znacka}\\b[^>]*>`, 'gi'); re.lastIndex = z.index + z[0].length;
  let h = 1, m;
  while ((m = re.exec(html))) { h += m[1] ? -1 : 1; if (!h) return { cely: html.slice(z.index, re.lastIndex), vnitrek: html.slice(z.index + z[0].length, m.index) }; }
  return null;
}

async function obrazek(url, cil, sirka) {
  try { await access(soubor(cil)); return cil; } catch {}
  if (!sharp) return url;
  try {
    const d = await sharp(await stahni(url, true)).rotate().resize({ width: sirka, withoutEnlargement: true }).flatten({ background: '#fff' }).webp({ quality: 80 }).toBuffer();
    await mkdir(soubor(cil.replace(/[^/]+$/, '')), { recursive: true });
    await writeFile(soubor(cil), d); return cil;
  } catch (e) { console.log(`Obrázek ${url}: ${e.message}`); return url; }
}

const nacti = async (c, v) => { try { return JSON.parse(await readFile(soubor(c), 'utf8')); } catch { return v; } };
async function uloz(c, d) {
  const n = JSON.stringify(d, null, 1) + '\n';
  let s = ''; try { s = await readFile(soubor(c), 'utf8'); } catch {}
  if (s === n) return false;
  await writeFile(soubor(c), n); return true;
}

/* ---------- aktuality ---------- */
async function aktuality() {
  const html = await stahni(AKTUALITY);
  const karty = [...html.matchAll(/<a\b[^>]*href="[^"]*\/a\/(\d+)[^"]*"[^>]*class="[^"]*news-card[^"]*"[^>]*>([\s\S]*?)<\/a>/g)];
  if (!karty.length) throw new Error('Na školním webu jsem nenašel žádnou aktualitu se štítkem Školní časopis. Možná se změnil vzhled stránek.');
  const stare = new Map((await nacti('data/aktuality.json', [])).map(a => [a.id, a]));
  const out = [];
  for (const [i, [, id, telo]] of karty.entries()) {
    const nadpis = text((telo.match(/<h3[^>]*>([\s\S]*?)<\/h3>/) || [])[1]);
    const datum = text((telo.match(/<span[^>]*>([\s\S]*?)<\/span>/) || [])[1]);
    const st = stare.get(+id);
    const cele = st && (await Promise.all(st.obrazky.map(o => /^https?:/.test(o.src) || access(soubor(o.src)).then(() => true, () => false)))).every(Boolean);
    if (st && st.nadpis === nadpis && i > 2 && cele) { out.push(st); continue; } // starší už se nemění, leda by chyběl obrázek
    const s = await stahni(`/a/${id}?category=36`);
    let b = prvek(s, 'div', 'content-body')?.vnitrek || '';
    const autor = text((s.match(/<div class="author-box">([\s\S]*?)<\/div>/) || [])[1]).match(/Autor:\s*([^|]+)/)?.[1].trim() || '';
    let publikace = null, p;
    while ((p = prvek(b, 'div', 'publication-embed'))) {
      publikace ??= +(p.cely.match(/publikace\?id=(\d+)/) || [])[1] || null;
      b = b.replace(p.cely, '');
    }
    const obrazky = [];
    b = b.replace(/<figure[\s\S]*?<\/figure>|<img\b[^>]*>/gi, f => {
      const im = f.match(/<img\b[^>]*>/i); if (!im) return '';
      const pop = text((f.match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/i) || [])[1]);
      obrazky.push({ url: absolutni(atribut(im[0], 'src')), popis: pop }); return '';
    });
    if (!obrazky.length) { const im = telo.match(/<img\b[^>]*>/i); if (im && !/placeholder/.test(im[0])) obrazky.push({ url: absolutni(atribut(im[0], 'src')), popis: '' }); }
    const obr = [];
    for (const [k, o] of obrazky.entries()) obr.push({ src: await obrazek(o.url, `obrazky/aktuality/${id}-${k + 1}.webp`, 1400), popis: o.popis });
    out.push({ id: +id, datum, nadpis, autor, html: vycisti(b), obrazky: obr, publikace, odkaz: `${WEB}/a/${id}?category=36` });
  }
  return uloz('data/aktuality.json', out);
}

/* ---------- archiv čísel ---------- */
async function archiv() {
  const stare = new Map((await nacti('data/archiv.json', [])).map(a => [a.id, a]));
  const out = [], videne = new Set();
  for (let str = 1; str <= 40; str++) {
    const html = await stahni(PUBLIKACE(str));
    const cl = [...html.matchAll(/<article class="pub-list-item">([\s\S]*?)<\/article>/g)].map(m => m[1]);
    let nove = 0;
    for (const c of cl) {
      const id = +(c.match(/publikace\?id=(\d+)/) || [])[1];
      if (!id || videne.has(id)) continue;
      videne.add(id); nove++;
      const titul = text((c.match(/<h3[^>]*>([\s\S]*?)<\/h3>/) || [])[1]);
      const st = [...c.matchAll(/<span class="pub-pill">([\s\S]*?)<\/span>/g)].map(m => text(m[1]));
      const cr = st.join(' | ').match(/číslo\s*(\d+)\s*\/\s*ročník\s*([IVXLC]+)/i);
      const cislo = +(cr?.[1] || titul.match(/č\.\s*(\d+)/)?.[1] || 0);
      const s = stare.get(id);
      const pdf = absolutni(atribut((c.match(/<a\b[^>]*pub-btn-download[^>]*>/) || [''])[0], 'href'));
      const obalka = absolutni(atribut((c.match(/<img\b[^>]*>/) || [''])[0], 'src'));
      const z = { id, cislo, nazev: titul.replace(/^Student Revue\s*č\.\s*\d+:?\s*/i, ''), rocnik: cr?.[2].toUpperCase() || '', rok: st.find(x => /^\d{4}\/\d{4}$/.test(x)) || '', pdf, odkaz: `${WEB}/publikace?id=${id}` };
      if (s?.popis && s.pdf === pdf && out.length > 1) z.popis = s.popis;
      else z.popis = vycisti(prvek(await stahni(`/publikace?id=${id}`), 'div', 'publication-desc')?.vnitrek || '');
      z.obalka = await obrazek(obalka, `obrazky/obalky/${cislo || 'p' + id}.webp`, 560);
      out.push(z);
    }
    if (!nove) break;
  }
  if (!out.length) throw new Error('V archivu publikací na školním webu jsem nenašel žádné číslo. Možná se změnil vzhled stránek.');
  if (out.length < stare.size * 0.7) throw new Error(`Školní web vrátil jen ${out.length} čísel z ${stare.size}, archiv proto nechávám beze změny.`);
  out.sort((a, b) => b.cislo - a.cislo);
  return uloz('data/archiv.json', out);
}

let chyba = false;
for (const [n, f] of [['Aktuality', aktuality], ['Archiv čísel', archiv]]) {
  try { console.log(`${n}: ${await f() ? 'aktualizováno' : 'beze změny'}`); } catch (e) { chyba = true; console.error(`::error::${n}: ${e.message}`); }
}
process.exitCode = chyba ? 1 : 0;
