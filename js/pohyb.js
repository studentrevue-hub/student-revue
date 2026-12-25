// Pohyb na stránce: odkrývání při posunu, připnutá časová osa, rozevírací fotka tématu, zvýraznění v navigaci.
const $ = (s, k = document) => k.querySelector(s), $$ = (s, k = document) => [...k.querySelectorAll(s)];
export const klid = matchMedia('(prefers-reduced-motion:reduce)');
const omez = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
let kroky = [], ceka = false, odkryvac = null;
const krok = () => { ceka = false; for (const k of kroky) k(); };
const naplanuj = () => { if (!ceka) { ceka = true; requestAnimationFrame(krok); } };
addEventListener('scroll', naplanuj, { passive: true }); addEventListener('resize', naplanuj);

export function odkryj(koren) {
  odkryvac ||= new IntersectionObserver(z => { let i = 0; for (const e of z.sort((a, b) => a.boundingClientRect.left - b.boundingClientRect.left)) if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.style.setProperty('--z', i++ % 6); e.target.classList.add('vid'); odkryvac.unobserve(e.target); } }, { rootMargin: '0px 0px -7% 0px', threshold: .04 });
  $$('.r:not(.vid)', koren).forEach(e => klid.matches ? e.classList.add('vid') : odkryvac.observe(e));
}
// slova titulku vyjíždějí postupně
export function poSlovech(t) {
  if (!t || klid.matches) return; let i = 0;
  const jdi = u => { for (const n of [...u.childNodes]) if (n.nodeType === 3) n.replaceWith(...n.textContent.split(/( )/).filter(Boolean).map(s => { if (s === ' ') return document.createTextNode(' '); const e = document.createElement('span'); e.className = 'slovo'; e.style.setProperty('--z', i++); e.textContent = s; return e; })); else jdi(n); };
  jdi(t);
}

export function zrus() { kroky = []; }
const HL = () => $('#hlava')?.offsetHeight || 72;

export function tema(s) {
  if (!s || klid.matches) return; s.classList.add('jede');
  kroky.push(() => { const r = s.getBoundingClientRect(), d = s.offsetHeight - innerHeight + HL(); s.style.setProperty('--p', omez((HL() + innerHeight * .55 - r.top) / (d + innerHeight * .55)).toFixed(4)); });
}

export function osa(s) {
  if (!s) return; const pas = $('.osa', s), pol = $$('li', pas), pr = $('.osa-prubeh i', s), tl = $$('.sipka', s); let delka = 0, pripnuto = false;
  const zmer = () => {
    s.classList.remove('pripnuto'); s.style.height = ''; pas.style.transform = '';
    pripnuto = !klid.matches && innerHeight > 540 && innerHeight < 1700; if (!pripnuto) return;
    s.classList.add('pripnuto'); delka = Math.max(0, pas.scrollWidth - innerWidth); s.style.height = `${$('.osa-pin', s).offsetHeight + delka}px`;
  };
  const podil = () => pripnuto ? omez((HL() - s.getBoundingClientRect().top) / (delka || 1)) : pas.scrollLeft / ((pas.scrollWidth - pas.clientWidth) || 1);
  const prekresli = () => {
    // u každého roku se osa na chvíli zastaví, mezi nimi se plynule přesune
    const f = podil() * (pol.length - 1), c = Math.min(pol.length - 2, Math.floor(f)), t = omez((f - c - .18) / .64), p = pripnuto ? (c + t * t * (3 - 2 * t)) / (pol.length - 1) : podil(); if (pripnuto) pas.style.transform = `translate3d(${-p * delka}px,0,0)`;
    pr.style.transform = `scaleX(${p})`; const n = Math.round(p * (pol.length - 1)); pol.forEach((l, i) => l.classList.toggle('ted', i === n)); tl[0].disabled = n === 0; tl[1].disabled = n === pol.length - 1;
  };
  const jdi = n => { n = omez(n, 0, pol.length - 1); const p = n / (pol.length - 1), b = klid.matches ? 'auto' : 'smooth'; pripnuto ? scrollTo({ top: scrollY + s.getBoundingClientRect().top - HL() + p * delka, behavior: b }) : pas.scrollTo({ left: p * (pas.scrollWidth - pas.clientWidth), behavior: b }); };
  tl.forEach(t => t.onclick = () => jdi(pol.findIndex(l => l.classList.contains('ted')) + +t.dataset.smer));
  pas.addEventListener('scroll', prekresli, { passive: true });
  zmer(); prekresli(); let sirka = innerWidth, vyska = innerHeight;
  // na mobilu se výška mění schováním lišty, tehdy se nic nepřeměřuje
  kroky.push(() => { if (innerWidth !== sirka || Math.abs(innerHeight - vyska) > 130) { sirka = innerWidth; vyska = innerHeight; zmer(); } prekresli(); });
}

// podtržení v navigaci klouže podle sekce, ve které čtenář je
export function podtrzeni(cil) {
  const m = $('#menu'), i = $('.ukazatel', m); if (!m || !i) return;
  const nastav = a => { $$('a[href^="#/"]', m).forEach(x => x === a ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current')); if (!a) { i.style.opacity = 0; return; } i.style.opacity = 1; i.style.width = a.offsetWidth + 'px'; i.style.transform = `translateX(${a.offsetLeft}px)`; };
  const najdi = k => $(`a[href="#/${k}"]`, m);
  if (cil !== null) { nastav(najdi(cil)); return kroky.push(() => nastav(najdi(cil))); }
  const sekce = ['aktuality', 'clanky', 'archiv', 'archiv-clanku', 'redakce', 'soutez', 'kontakt'];
  kroky.push(() => { let t = ''; for (const k of sekce) { const e = document.getElementById(k); if (e && e.getBoundingClientRect().top <= innerHeight * .42) t = k; } if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) t = 'kontakt'; nastav(najdi(t === 'aktuality' ? '' : t)); });
}

export function prubehCteni(c) {
  const l = $('#cteni'); if (!l) return; if (!c) { l.style.transform = 'scaleX(0)'; return; }
  kroky.push(() => { const r = c.getBoundingClientRect(); l.style.transform = `scaleX(${omez((HL() - r.top) / Math.max(1, r.height - innerHeight + HL()))})`; });
}

// titulní strana se naklání za kurzorem
export function naklon(k) {
  const p = k?.closest('.novinka'); if (!p || klid.matches || !matchMedia('(hover:hover)').matches) return;
  p.addEventListener('pointermove', e => { const r = p.getBoundingClientRect(); k.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - .5) * 22 - 6}deg`); k.style.setProperty('--rx', `${(.5 - (e.clientY - r.top) / r.height) * 12}deg`); });
  p.addEventListener('pointerleave', () => { k.style.removeProperty('--ry'); k.style.removeProperty('--rx'); });
}
export const spust = naplanuj;
