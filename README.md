# Perswijn meertalig concept (NL/EN, voorbereid op FR/DE)

Klikbaar, zelfstandig websiteconcept. **Geen koppeling met perswijn.nl of het CMS; niets op de live site is aangepast.**

## Bekijken
Open `dist/index.html` in een browser (werkt lokaal, zonder server). Engelse versie: `dist/en/index.html`.
Opnieuw bouwen: `npm run build` (Node 18+, geen dependencies). Controles: `npm test`.

## Wat werkt echt
Navigatie tussen alle pagina's, NL⇄EN-wissel (blijft op hetzelfde artikel/dezelfde wijn), taalkeuze bewaard (links zijn taalspecifiek + `localStorage`), mobiel menu, rubriek-/kleurfilters, nieuwsbriefvalidatie (vertaald, verstuurt niets), vertaalstatussen (beschikbaar / verouderd / ontbreekt).
**Alleen demo (gemarkeerd met label):** inloggen, wijn insturen, abonnement afsluiten, nieuwsbrief verzenden. Niets is gekoppeld.

## Structuur
```
src/config/languages.json   taalregister (nl,en actief; fr,de uitgeschakeld) + route-namen per taal
src/locales/{nl,en,fr,de}.json   interface-teksten per taal (fr/de = lege stubs)
src/content/*.json          gedeelde contentgegevens; één entiteit, vertalingen eraan gekoppeld
scripts/build.mjs           statische generator: /, /en/ (later /fr/, /de/)
scripts/test.mjs            dode links, hreflang, taalschakelaar, vertaalmeldingen
src/assets/                 CSS, JS, logo
docs/                       inventaris, terminologie, implementatie
```
**Inhoudsmodel:** een artikel heeft één bron (`nl`, met `rev`) en `translations.{taal}` met `sourceRev`. De status wordt *afgeleid*: geen vertaling = `missing`; `sourceRev < rev` = `outdated`; anders `published`. Een ontbrekende vertaling toont een melding plus alleen de Nederlandse inleiding (nooit verzonnen tekst), staat niet in `hreflang`.
**Frans/Duits activeren:** vul `locales/fr.json`, zet `enabled: true`, voeg `translations.fr` toe aan content. Geen componenten opnieuw bouwen.
**SEO:** per taal eigen `<html lang>`, vertaalde title/description, `hreflang` + `x-default`, vertaalde URL-slugs, JSON-LD met `inLanguage`. Het concept is bewust `noindex`.

Zie `docs/` voor inventaris, terminologie en het implementatieplan.

## Replica (zelfde site + taalschakelaar)
`replica/` bevat echte Perswijn-pagina's met alleen een NL/EN-schakelaar en Engelse tekst. Zie `docs/PLAN-ENGELSE-VERSIE.md`.
