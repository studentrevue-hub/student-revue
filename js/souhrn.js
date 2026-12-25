// Stručný záznam o čísle do data/cisla.json. Z něj žije hledání a archiv, celé články se načítají až po otevření.
const cisti = h => String(h || '').replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const zkrat = (t, n) => t.length <= n ? t : t.slice(0, t.lastIndexOf(' ', n)).replace(/[\s,;:–-]+$/, '') + '…';
export function souhrn(c) {
  return { cislo: c.cislo, obdobi: c.obdobi, rocnik: c.rocnik, tema: c.tema, barva: c.barva, akcent: c.akcent, clanky: c.clanky.map(k => ({
    id: k.id, nazev: k.nazev, rubrika: k.rubrika, autor: k.autor, foto: k.zdroj || '',
    text: zkrat(k.uvodnik || cisti(k.bloky.find(b => (b.t === 'p' || b.t === 'hl') && b.h.length > 30)?.h) || k.podtitul || '', 170),
    ...(k.barva ? { barva: k.barva } : {}),
    obr: k.uvodka || k.bloky.find(b => b.t === 'obr')?.src || '',
  })) };
}
