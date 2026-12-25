# Web časopisu Student revue

Statický web pro GitHub Pages. Obsah je v `data/` a `obrazky/`, upravuje se přímo na webu v administraci.

## Nasazení

1. GitHub bere přes prohlížeč nejvýš 100 souborů najednou, proto je ZIP rozdělený na dvě části. V repozitáři zvol **Add file > Upload files**, přetáhni tam obsah složky `1-nahraj-prvni` a potvrď **Commit changes**. Totéž zopakuj s obsahem složky `2-nahraj-druhe` včetně složky `.github`. Staré soubory `assets` a `project.mobirise` pak můžeš smazat.
2. **Settings > Pages**: Deploy from a branch, větev `main`, složka `/ (root)`.
3. **Settings > Actions > General > Workflow permissions**: Read and write permissions.
4. Záložka **Actions**, úloha **Aktuality a archiv ze školního webu**, tlačítko **Run workflow**. Tím ověříš, že stahování ze školního webu funguje.
5. Na webu klikni v patičce na **Přihlášení pro redakci**. Poprvé tě stránka provede vytvořením klíče a hesla.

## Google Sites

Vložit > Vložit > Podle adresy URL, nebo stránka typu Celostránkové vložení, s adresou `https://<účet>.github.io/<repozitář>/`. Do administrace choď raději přímo na adrese GitHubu.

## Odevzdávací systém

Tlačítko v hlavičce ho otevře přímo uvnitř webu. Přihlášení může některý prohlížeč ve vložené stránce zablokovat, proto je nad ním odkaz na otevření v nové kartě. V administraci v záložce **Kontakt a sítě** jde přepnout, aby se rovnou otevíral v nové kartě.

## Každé nové číslo

1. V administraci otevři **Číslo a články** a přetáhni tam PDF z Affinity.
2. Web se sám přebarví podle barvy titulků v čísle a převezme fotku z předělové strany tématu. Obojí jde v administraci změnit.
3. Projdi články, oprav, co nesedí, a vyber hlavní článek.
4. **Zveřejnit**. Staré články i jejich obrázky se smažou.
5. V záložce **Soutěže** přidej novou soutěž. Předchozí se sama přesune do archivu.

Aktualitu a záznam v archivu čísel není potřeba dělat, stáhnou se ze školního webu.

## Podle čeho se PDF čte

Písma a velikosti z časopisu: velký titulek (Swiss 721 Condensed), řádek autora s ikonou tužky, tučný úvodník Roboto 20 b., text 10 b., popisky fotek na výšku vedle fotky a obsah s čísly stran. Ikony v řádku autora: pero je text, foťák fotografie, skupina lidí spolupráce. Editorial se vynechává, z Perličkárny se berou hlášky jako text, z luštění a komiksu obrázek strany. Fotopříloha má autora podle iniciál v závorce na konci textu.

Když se sazba výrazně změní, je potřeba upravit `js/pdf-import.js`.

## Bezpečnost

Klíč ke GitHubu je v `data/admin.json` zašifrovaný heslem (PBKDF2 a AES-GCM). Soubor je veřejný, takže bezpečnost stojí na síle hesla. Klíč omez jen na tenhle repozitář a jen na Contents. Když ho chceš zrušit, smaž ho na GitHubu v Settings > Developer settings.

Písma Archivo a Roboto jsou pod licencí SIL OFL.
