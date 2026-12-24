# Implementatie op perswijn.nl

De live site draait op WordPress (WooCommerce-stijlen, LiteSpeed-cache, Gravity-/cookie-plugins zichtbaar in de HTML). **Verifieer dit en alle onderstaande punten met de huidige websitebeheerder; er is niets op de live site gewijzigd.**

## Benodigde rechten en koppelingen
1. Beheerderstoegang tot WordPress/hosting (staging eerst) en DNS/server-config voor `/en/`, `/fr/`, `/de/`.
2. Toestemming/rechten: logo, huisstijl, fotografie (alleen gebruiken met licentie), vertaling van artikelen door de auteursrechthebbende redactie/freelancers.
3. Koppeling met bestaande **accounts, WooCommerce/abonnementen en betalingen**: geen tweede systeem. Taalversies hergebruiken dezelfde producten, betaalflow en klantaccounts (alleen vertaalde labels/teksten).
4. Paywall-/proefnotitie-database: Engelstalige weergave zonder kopie van gegevens (scores, prijzen, jaargangen blijven gedeelde velden).
5. Nieuwsbriefdienst (formulierlabels per taal; aparte lijst/segment per taal beslissen).
6. Analytics/consent (GTM/Consent Mode) uitbreiden met taaldimensie.
7. Vertalers/eindredactie en vertaalworkflow (wie keurt goed).

## Aanbevolen aanpak
Vertaalplugin die **één bericht ↔ meerdere talen** koppelt met aparte URL's, bijvoorbeeld Polylang of WPML (keuze samen met beheerder; compatibiliteit met WooCommerce/abonnementen toetsen). Dit concept is het ontwerp/gedragsvoorbeeld; de gedeelde contentgegevens, statussen en hreflang-logica uit `src/` worden daar 1-op-1 op afgebeeld: een veld `bronversie` voor "verouderd", ontbrekend = geen hreflang + melding.

## Stappenplan
1. **Akkoord** opdrachtgever op concept; bevestig rechten (logo, teksten, afbeeldingen) en URL-structuur `/en/` (taal-submap, NL blijft op `/`).
2. **Technische check** met websitebeheer: plugin, permalinks, caching (LiteSpeed per taal), WooCommerce-compatibiliteit, sitemap, canonical/hreflang.
3. **Staging**: taalplugin installeren, NL ongewijzigd laten, `/en/` aanmaken, Engelse thema-teksten (menu, knoppen, formulieren) uit `src/locales/en.json` laden.
4. **Content**: pilot met 10–20 sleutelpagina's (home, abonnementen, rubrieken, topartikelen); terminologielijst gebruiken; redactionele review.
5. **Koppelingen testen**: inloggen, winkelmand, betaling, nieuwsbrief, per taal; geen dubbele accounts.
6. **SEO**: vertaalde titel/meta/slugs, hreflang + x-default (alleen goedgekeurde vertalingen), taalspecifieke XML-sitemap, `noindex` weghalen pas na akkoord; geen automatische taalredirect voor zoekbots (concept bewaart voorkeur alleen client-side).
7. **QA**: mobiel/desktop, toegankelijkheid (WCAG 2.1 AA), lange EN-teksten, NL-regressietest.
8. **Livegang** gefaseerd; monitor Search Console per taal.
9. **FR/DE**: taal in plugin/config activeren, `fr.json`/`de.json` vertalen, content stapsgewijs; geen nieuwe componenten.
