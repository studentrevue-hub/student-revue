# Web časopisu Student revue

Statický web pro GitHub Pages. Obsah je v `data/` a `obrazky/`, upravuje se přímo na webu v administraci.

## Nasazení

1. GitHub bere přes prohlížeč nejvýš 100 souborů najednou, proto je ZIP rozdělený do očíslovaných složek. V repozitáři zvol **Add file > Upload files**, přetáhni tam obsah první složky a potvrď **Commit changes**. Totéž zopakuj postupně s dalšími složkami, poslední nahraj až nakonec.
2. **Settings > Pages**: Deploy from a branch, větev `main`, složka `/ (root)`.
3. **Settings > Actions > General > Workflow permissions**: Read and write permissions.
4. Záložka **Actions**, úloha **Aktuality a archiv ze školního webu**, tlačítko **Run workflow**. Tím ověříš, že stahování ze školního webu funguje.
5. Na webu klikni v patičce na **Přihlášení pro redakci**. Poprvé tě stránka provede vytvořením klíče a hesla.

## Google Sites

Vložit > Vložit > Podle adresy URL, nebo stránka typu Celostránkové vložení, s adresou `https://<účet>.github.io/<repozitář>/`. Do administrace choď raději přímo na adrese GitHubu.

## Odevzdávací systém

Tlačítko v hlavičce ho otevře přímo uvnitř webu. Přihlášení může některý prohlížeč ve vložené stránce zablokovat, proto je nad ním odkaz na otevření v nové kartě. V administraci v záložce **Kontakt a sítě** jde přepnout, aby se rovnou otevíral v nové kartě.

## Každé nové číslo

1. V administraci otevři **Číslo a články** a přetáhni tam PDF z Affinity. Přidá se k ostatním, starší čísla zůstanou. Když už číslo na webu je, nahradí se.
2. Na úvodní stránce je vždy číslo s nejvyšším pořadím. Web se přebarví podle barvy jeho titulků a převezme fotku z předělové strany tématu. Starší čísla mají své články v archivu, každé ve své barvě.
3. Projdi články, oprav, co nesedí, a vyber hlavní článek. Rubrika se navrhne podle obsahu článku, ne podle záhlaví strany. Kde si web není jistý, napíše u článku „zkontroluj rubriku“ a vybereš ji z nabídky. Seznam rubrik je v `js/rubriky.js`.
4. **Zveřejnit**.
5. V záložce **Soutěže** přidej novou soutěž. Předchozí se sama přesune do archivu.

Aktualitu a záznam v archivu čísel není potřeba dělat, stáhnou se ze školního webu.

Články jsou v `data/cisla/<číslo>.json`, jejich obrázky v `obrazky/cislo/<číslo>/`. Soubor `data/cisla.json` je stručný přehled pro hledání, administrace ho udržuje sama.

## Podle čeho se PDF čte

Písma a velikosti z časopisu: velký titulek (Swiss 721 Condensed), řádek autora s ikonou tužky, tučný úvodník Roboto 20 b., text 10 b., popisky fotek na výšku vedle fotky a obsah s čísly stran. Ikony v řádku autora: pero je text, foťák fotografie, skupina lidí spolupráce. Editorial se vynechává, z Perličkárny se berou hlášky jako text, z luštění a komiksu obrázek strany. Fotopříloha má autora podle iniciál v závorce na konci textu.

Když se sazba výrazně změní, je potřeba upravit `js/pdf-import.js`.

## Bezpečnost

Klíč ke GitHubu je v `data/admin.json` zašifrovaný heslem (PBKDF2 a AES-GCM). Soubor je veřejný, takže bezpečnost stojí na síle hesla. Klíč omez jen na tenhle repozitář a jen na Contents. Když ho chceš zrušit, smaž ho na GitHubu v Settings > Developer settings.

Písma Archivo a Roboto jsou pod licencí SIL OFL.
