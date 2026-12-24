# Inventaris: analyse perswijn.nl en gebruikte inhoud

Geïnspecteerd op 24-12-2026 via publiek bereikbare HTML (geen CMS-toegang).

## Wel geïnspecteerd
- **Homepage**: rubrieken (Achtergrond & Interviews, Columns, Eten & Drinken, Nieuws, Geproefd & Beoordeeld, Reportages & Reizen, Wijnkennis), uitgelichte artikelen, footer (Informatie: Wijnimporteurs, Proefnotities, Abonnees, Agenda, Artikelen; Algemene voorwaarden, Privacy, Disclaimer, Contact), nieuwsbriefformulier (liefhebber/zakelijk).
- **Huisstijl**: stylesheet-variabelen: primair bordeaux `#9b1d4e` (secondary-500, donkerder tot `#310414`), blush/tertiary `#fbf4f3`, `#ecc6c0`, neutrale grijzen; lettertypen **Geist** (sans) en **STIX Two Text** (serif); witte vaste header met logo (inline SVG, PERS grijs + WIJN bordeaux).
- **Een artikel** (Pinot Blanc in België), **een aanbevolen-wijnen-bericht** (Belgische Chardonnay), **Abonnementen** (`/abonnement/`), **Agenda** (`/agenda/`).
## Niet (volledig) geïnspecteerd
- Alleen-abonnees-inhoud en volledige proefnotities (achter inlog), `mijn-account`, checkout/betaling, Wijnimporteurs, Proefnotities-database, Wijngids/koopgids, zoekfunctie, de exacte desktop-hoofdmenu-items (menu wordt deels via JavaScript opgebouwd), mobiele weergave van de live site (niet in een echte browser vergeleken), afbeeldingen (bewust niet overgenomen).
- Opmerking: de site toont bij een bot-check soms eerst een wachtscherm; pagina's zijn met sessie-cookie opgehaald.

## Gebruikte inhoud in het concept
| Onderdeel | Herkomst | Status |
|---|---|---|
| Logo (inline SVG), kleuren, lettertypen | perswijn.nl | **Gebruiksrechten bevestigen** (merk van opdrachtgever) |
| Slogan, meta-omschrijving, kerncijfers (34.000 proefnotities, 8 edities, 500+ wijnen, bijna 40 jaar) | perswijn.nl | Feitelijk overgenomen, EN-vertaling door ons |
| Abonnementen: namen, prijzen, voordelen | perswijn.nl/abonnement | Ongewijzigd; EN is vertaling. **Let op:** "Digital Only" toont op de live site "8 termijnen van € 10,-" naast "€ 92,- per jaar" (8×10 ≠ 92). Overgenomen zoals getoond; navragen bij Perswijn |
| Agenda: 3 evenementen (titel, datum, plaats) | perswijn.nl/agenda | Feiten overgenomen; korte omschrijvingen herschreven door ons, EN is voorstel |
| 6 koppen + korte inleidingen "Recent op perswijn.nl" | perswijn.nl | Alleen ter referentie, linken naar de live site, **niet vertaald**; rechten bevestigen |
| 4 voorbeeldartikelen, 6 voorbeeldwijnen (fictieve producenten, fictieve scores) | **Door ons geschreven demo-inhoud** | Duidelijk gelabeld "demo"; geen echte Perswijn-publicaties of -beoordelingen |
| Beelden | CSS-placeholders | Geen foto's van perswijn.nl gebruikt |

## Overzicht vertalingen
| Item | NL | EN |
|---|---|---|
| Chenin blanc (artikel), Rioja lezen (artikel) | bron | gepubliceerd (demovertaling, redactiecontrole nodig) |
| Wijn bij kaas (artikel) | rev 2 | **verouderd** (vertaald vanaf rev 1; demonstreert waarschuwing) |
| Douro (artikel) | bron | **ontbreekt** (demonstreert melding) |
| 5 demo-wijnen | bron | gepubliceerd |
| Oude Steen 2024 (wijn) | rev 2 | **verouderd** |
| UI, abonnementen, agenda, SEO | bron | volledig vertaald |
| Echte live-artikelen | live site | bewust niet vertaald (toont "Alleen in het Nederlands") |
