# Engelse versie perswijn.nl: opties, taakverdeling en stappenplan

*Samenvatting voor de eigenaar. Aanname: de site draait op WordPress met WooCommerce; dit moet de beheerder nog bevestigen. Urenramingen zijn schattingen, geen offerte.*

## Kern
Houd de huidige site en voeg een taalplugin toe (bijv. Polylang of WPML). Nederlands blijft ongewijzigd. Webshop, accounts, abonnementen en betalingen blijven hetzelfde. Vertaal niet alles: menu's, knoppen, ±10 belangrijke pagina's en een selectie artikelen. De ±34.000 proefnotities blijven Nederlands.

## Wat is er al gedaan
- Demo met echte pagina's (home, abonnementen, één artikel) en alleen een taalschakelaar NL | EN erbij (`replica/`).
- Een apart concept met een volledig meertalige architectuur, voorbereid op Frans en Duits (`dist/`).
- Plan, terminologielijst, inventaris en urenraming (`docs/`).
- Op de echte website is **niets** aangepast.

## Drie opties
| | 1. Huidige partij | 2. Hybride (advies) | 3. Zelf met Claude |
|---|---|---|---|
| Teksten vertalen | partij | Claude + redacteur | Claude + redacteur |
| Plugin en inrichting | partij | Claude op testkopie | Claude op testkopie |
| Live zetten, back-up, caching, echte testbetaling | partij | beheerder (±8–14 u) | eigenaar of freelancer |
| Kosten | 22 u (specificatie opvragen) | alleen techniek | alleen techniek, indien extern |
| Eigen inspanning | laag | middel | hoog |
| Risico | laag | laag | middel |

## Stappenplan (opties 2 en 3)
1. Toegang bevestigen: wie heeft WordPress-beheer en hosting?
2. Volledige back-up (bestanden + database).
3. Testkopie op apart adres. Daar: betalingen in testmodus, e-mails en automatische verlengingen uit, persoonsgegevens liefst geanonimiseerd.
4. Apart beheerdersaccount met tweestapsverificatie voor de testkopie; wachtwoord nooit via chat.
5. Taalplugin, URL's `/en/`, taalschakelaar, vertalingen, hreflang/SEO inrichten.
6. Testen: nieuwsbrief, inloggen, winkelmand, betaling (testmodus), mobiel/desktop, Nederlands ongewijzigd.
7. Redactionele controle Engelse teksten.
8. Live: nieuwe back-up, rustig moment, plugin en instellingen op de live site zetten, vertalingen importeren. **Niet** de kopie over de live site heen zetten (nieuwe bestellingen en abonnementen zouden verloren gaan). Daarna echte testbetaling.
9. Controle na livegang; toegang testaccount intrekken.

Doorlooptijd ±3–4 weken, vooral wachttijd op toegang en nakijken.

## Risico's
- Plugin-compatibiliteit met WooCommerce/abonnementen moet getest worden (soms betaalde uitbreiding).
- Een fout bij live zetten raakt de webshop: altijd back-up en iemand die kan terugdraaien.
- Rechten: logo, teksten en artikelen van auteurs/freelancers.

## Wat wij nodig hebben
- Akkoord op aanpak en keuze tussen optie 1, 2 of 3.
- De specificatie van de 22 uur van de huidige partij.
- Weten wie beheerders- en hostingtoegang heeft; testkopie met beheerdersaccount.
- Toestemming voor gebruik van logo en teksten in de demo.
