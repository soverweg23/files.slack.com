# Plan: Engelse versie van de bestaande site (zelfde website, alleen taalkeuze erbij)

Uitgangspunt: perswijn.nl blijft zoals hij is. Er komt een taalschakelaar en een `/en/`-versie van een **selectie** van de inhoud. Niets op de live site wordt gewijzigd zonder expliciete toestemming.

## 1. Wat te laten zien (replica, `replica/`)
Echte pagina's (home, abonnementen, één artikel) met alleen een taalschakelaar en de Engelse tekst erbij. Openen: `replica/index.html` (NL) en `replica/en/index.html` (EN). Opnieuw genereren: `python3 -I scripts/replica.py <momentopname>`.
- Opmaak, CSS en afbeeldingen worden **rechtstreeks van perswijn.nl geladen** in de browser. Daarom is internet nodig. Ik kon de stijl in mijn testomgeving niet visueel controleren (de site toont daar een bot-controle). Controleer dit zelf in een gewone browser; getest is wel de tekst en de NL⇄EN-schakelaar.
- Koppen van niet-vertaalde artikelen blijven Nederlands. De landenlijst in het nieuwsbriefformulier blijft Nederlands (WooCommerce heeft die lijst al vertaald beschikbaar).

## 2. Aanpak op de echte site
Taalplugin voor WordPress (bijv. Polylang of WPML): één bericht ↔ meerdere talen met eigen URL (`/en/...`), dezelfde thema's, WooCommerce, accounts en betalingen. **Eerst door de huidige beheerder te bevestigen**: platform, plugin-compatibiliteit met WooCommerce/abonnementen, caching.

## 3. Urenraming (mijn schatting, geen offerte)
Aannames: AI-concept door mij + controle door een redacteur met goede Engelse kennis. Zonder controle publiceren raad ik af.

| Onderdeel | Wie | Uren |
|---|---|---|
| A. Techniek: plugin, URL-structuur, taalschakelaar in thema, hreflang, sitemap, caching, staging | beheerder | 8–14 |
| B. Interface-teksten (menu, knoppen, formulieren, WooCommerce-/mailteksten) | ik (concept) + redactie | 3–6 |
| C. Sleutelpagina's (home, abonnementen, agenda, ±10 pagina's) | ik (concept) + redactie | 5–9 |
| D. Juridische pagina's (voorwaarden, privacy, disclaimer) | vertaler/jurist | 3–5 |
| E. Test: mobiel/desktop, betaalflow EN, SEO, NL-regressie | beheerder + redactie | 4–6 |
| **Subtotaal start (A–E)** | | **23–40** |
| F. Artikelen (optioneel, per artikel ±1000 woorden) | redactie | ±45–75 min per artikel |
| G. Proefnotities/archief | niet vertalen | 0 |

Let op: A en E zijn werk van de beheerder, ook als jullie het vertalen zelf doen. Het besparingspotentieel zit dus vooral in B–D en F. Dat de huidige partij 22 uur noemt, past bij A + E + een deel van B/C. **Vraag hun specificatie op**: wat zit er precies in (alleen vertalen of ook techniek, alle artikelen of selectie, review)? Pas daarna is een eerlijke vergelijking mogelijk.

## 4. Fasering
1. Demo tonen aan opdrachtgever (replica) en bevestigen: selectie in plaats van alles.
2. Beheerder: platform- en pluginscheck, staging.
3. Interface + sleutelpagina's vertalen (terminologie: `docs/TERMINOLOGIE.md`).
4. Juridische pagina's door vertaler/jurist.
5. Test en SEO (hreflang alleen voor goedgekeurde vertalingen, `noindex` weghalen pas na akkoord).
6. Livegang; daarna artikelen stapsgewijs (nieuwe artikelen direct tweetalig).
7. FR/DE later: dezelfde structuur, alleen taal toevoegen.

## 5. Open punten
- Rechten voor logo, huisstijl, vertalen van artikelen van auteurs/freelancers.
- Prijsinconsistentie "Digital Only" (zie `docs/INVENTARIS.md`).
- Welke artikelen en welke vermelding ("vertaald uit het Nederlands").
