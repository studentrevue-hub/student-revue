// Rubriky článků podle obsahu. Skupiny se ukazují ve výběru v hledání a jako nápověda v administraci.
export const SKUPINY = [
  ['Školní akce', ['Adaptační pobyty', 'Besedy a přednášky', 'DofE', 'Dobrovolnictví a sbírky', 'Dramatický kroužek', 'Erasmus+', 'Exkurze', 'Lyžařské kurzy', 'Maturita', 'Maturitní plesy', 'Olympiády a soutěže', 'Projekty a projektové dny', 'Sportovní kurzy', 'Studentský parlament', 'Školní časopis roku', 'Výběrové zájezdy', 'Výměnné pobyty', 'Zájezdy do Anglie a Skotska', 'Zájezdy za němčinou', 'Ze školy']],
  ['Lidé a názory', ['Ankety', 'Fejetony', 'Rozhovory', 'Slova Stanislava Zeleného', 'Společnost a média', 'Úvahy', 'Zdraví a psychologie']],
  ['Svět kolem nás', ['Cestování', 'Doba covidová', 'Historie', 'Historie školy', 'Příroda', 'Sport', 'Studium a práce v zahraničí', 'Vánoce a svátky', 'Věda a technika']],
  ['Kultura', ['Divadlo', 'Film a seriály', 'Hudba', 'Knihy', 'Umění a móda', 'Výtvarné okénko']],
  ['Vlastní tvorba', ['Poezie', 'Povídky', 'Tvůrčí psaní']],
  ['Zábava', ['Fotopříloha', 'Kalendárium', 'Komiks', 'Luštění', 'Perličkárna', 'Soutěže časopisu']],
];
const NAZVY = new Map(SKUPINY.flatMap(([, r]) => r.map(x => [x.toUpperCase(), x])));
export const RUBRIKY = [...NAZVY.keys()];
export const nazevRubriky = r => NAZVY.get(r) || (r && r === r.toUpperCase() ? r[0] + r.slice(1).toLowerCase() : r || '');

// Rubriky vytištěné v časopise, které obsah určují samy
const TISK = { FOTO: 'FOTOPŘÍLOHA', POVÍDKA: 'POVÍDKY', FEJETON: 'FEJETONY', ANKETA: 'ANKETY', ÚVAHA: 'ÚVAHY', ROZHOVOR: 'ROZHOVORY', 'MATURITNÍ PLES': 'MATURITNÍ PLESY', 'ADAPTAČNÍ POBYT': 'ADAPTAČNÍ POBYTY', 'VÝBĚROVÝ ZÁJEZD': 'VÝBĚROVÉ ZÁJEZDY', 'DOFE EXPEDICE': 'DOFE', SOČ: 'MATURITA', 'CESTOVATELSKÝ SERIÁL': 'CESTOVÁNÍ', VÁNOCE: 'VÁNOCE A SVÁTKY', FILM: 'FILM A SERIÁLY', MÓDA: 'UMĚNÍ A MÓDA' };
const PEVNE = /^(KOMIKS|LUŠTĚNÍ|FOTOPŘÍLOHA|FOTO)$/;
// [rubrika, hledá se v titulku, podtitulku a úvodníku, hledá se v celém textu (musí být aspoň dvakrát)]
const PRAVIDLA = [
  ['PERLIČKÁRNA', /perličkárn/i], ['SOUTĚŽE ČASOPISU', /fotografická soutěž|minihra/i], ['ANKETY', /\banketa/i],
  ['SLOVA STANISLAVA ZELENÉHO', /stanislava? zelen/i], ['ROZHOVORY', /\brozhovor (s|se)\b|\binterview\b|medailonek|^(mgr|ing|phdr|rndr|bc)\./i],
  ['ŠKOLNÍ ČASOPIS ROKU', /školní časopis roku/i, /školní(ho)? časopis(u)? roku/i], ['MATURITNÍ PLESY', /maturitní(ho|m)? ples/i, /maturitní(ho|m)? ples/i],
  ['ADAPTAČNÍ POBYTY', /adaptační|adapťák/i, /adaptační(ho|m)? (pobyt|kurz)/i], ['DOFE', /dofe|dofác|vévody z edinburghu/i, /dofe|vévody z edinburghu/i],
  ['ERASMUS+', /erasm/i, /erasm/i], ['VÝMĚNNÉ POBYTY', /výměnn(ý|ém|ého) (pobyt|program)|mannheim/i, /výměnn(ý|ém|ého) (pobyt|program)/i],
  ['VÝBĚROVÉ ZÁJEZDY', /výběrov(ý|ém|ého|é) zájezd/i, /výběrov(ý|ém|ého|é|ých) zájezd/i], ['LYŽAŘSKÉ KURZY', /lyžák|lyžařsk(ý|ém|ého) (kurz|výcvik)/i, /lyžák|lyžařsk(ý|ém|ého) (kurz|výcvik)/i],
  ['SPORTOVNÍ KURZY', /sporťák|sportovní(ho|m)? kurz/i], ['ZÁJEZDY DO ANGLIE A SKOTSKA', /(zájezd|cesta|týden).{0,40}(angli|skotsk|londýn)|o v anglii/i],
  ['STUDENTSKÝ PARLAMENT', /studentsk(ý|ého|ém) parlament/i, /studentsk(ý|ého|ém) parlament/i], ['OLYMPIÁDY A SOUTĚŽE', /(matematick|fyzikáln|dějepisn|chemick|biologick|zeměpisn|ekologick)\S* olympiád|olympiád\S* v českém/i, /(matematick|fyzikáln|dějepisn|chemick|biologick|zeměpisn|ekologick)\S* olympiád|olympiád\S* v českém/i],
  ['EXKURZE', /exkurz/i, /exkurz/i], ['BESEDY A PŘEDNÁŠKY', /besed|přednášk/i, /\bbesed/i], ['DRAMATICKÝ KROUŽEK', /dramatick(ý|ého|ém) krouž/i, /dramatick(ý|ého|ém) krouž/i],
  ['DOBROVOLNICTVÍ A SBÍRKY', /dobrovoln|sbírk[ay] (na|pro)/i], ['VÁNOCE A SVÁTKY', /vánoc|vánoč|velikono/i],
];
// Navrhne rubriku nově načteného článku. Když si není jistá, nechá tu z časopisu.
export function urciRubriku(k) {
  const r = (k.rubrika || '').trim().toUpperCase();
  if (PEVNE.test(r)) return TISK[r] || r;
  const hlava = [k.nazev, k.podtitul, k.uvodnik].join(' ').replace(/\*\*/g, ''), telo = (k.bloky || []).map(b => b.h || '').join(' ').replace(/<[^>]+>/g, '');
  if (/^ERASMUS/.test(r)) return 'ERASMUS+';
  const obecna = !NAZVY.has(r) && !TISK[r];
  for (const [n, vHlave] of PRAVIDLA.slice(0, 5)) if (vHlave.test(k.nazev.replace(/\*\*/g, ''))) return n;
  if (obecna) {
    for (const [n, vHlave] of PRAVIDLA.slice(5)) if (vHlave.test(hlava)) return n;
    for (const [n, , vTextu] of PRAVIDLA.slice(5)) if (vTextu && (telo.match(new RegExp(vTextu.source, 'gi')) || []).length > 1) return n;
  }
  return TISK[r] || r;
}
