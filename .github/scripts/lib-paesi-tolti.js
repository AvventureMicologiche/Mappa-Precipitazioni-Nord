/**
 * lib-paesi-tolti.js — LE PAGINE FUNGHI DI PAESE TOLTE (29/11/2026, scheda 147).
 *
 * PERCHE'. Sua decisione del 31/10/2026, nata da Carpe (frazione a 445 m sopra Toirano): «finita la stagione fra
 * 1 mese quelle con zero click o click ridicoli le togliamo». La soglia l'ha scelta lui il 29/11 coi numeri davanti:
 * AL MASSIMO 2 CLIC da Search Console dal 1/9 al 27/11/2026, cioe' meno di uno al mese in tutta la stagione. Tenute
 * comunque le 55 con la pagina «Meteo <paese>» e le 77 nate il 1/11 (quasi tutte al Sud, un mese di vita appena).
 * ⚠️ E SOLO LE PAGINE INDICIZZATE DA MESI. Regola sua, stessa sera: «non vanno tolte schede che google non ha
 * indicizzato, vanno solo tolte quelle che sono indicizzate da mesi e nessuno clicca». Il primo taglio (497) aveva
 * preso anche pagine mai mostrate da Google o mostrate da poco: rimesse 294 e poi altre 73 indicizzate solo da
 * ottobre (Controllo URL della GA4 5: quasi tutte chieste a mano da lei fra il 28/9 e il 15/10).
 * 130 pagine su 985: prima impressione in Search Console dal 6/9 al 30/9. L'elenco e' paesi-tolti.json
 * («<regione>/<slug>», come l'indirizzo).
 *
 * COSA SPARISCE: SOLO LA PAGINA. Il pluviometro resta in mappa, nei dati, nelle medie di zona e nelle classifiche.
 *   - genera-pagine-localita.js non la scrive (e se trova la cartella la cancella) e non la mette fra i vicini;
 *   - gli elenchi di link la saltano (la regione funghi, la mappa forestale);
 *   - tabelle e classifiche tengono il nome, SENZA link (zone funghi, zone piogge, valli meteo, /funghi/, «posti
 *     piu' bagnati» delle pagine di paese): la media della zona li conta, e il primo della zona puo' essere uno di loro;
 *   - genera-funghi.js: niente «vai alla scheda» in mappa (indice.json), e il segno «senza pagina» nell'anagrafe dei
 *     giorni (nono campo) e nelle righe di italia.json (ottavo), che le pagine leggono per non fare il link;
 *   - _redirects: 301 alla pagina funghi della regione. La sitemap guarda le cartelle e da sola non le ha piu'.
 *
 * ⚠️ IL RINNOVO (rinnova-pagine.yml, dal 2 al 6 di ogni mese) rifa' tutte le pagine coi generatori: e' per questo che
 * l'elenco sta QUI e non basta cancellare le cartelle, se no le ricrea.
 * ⚠️ Per rimettere una pagina: toglierla da paesi-tolti.json, togliere il suo 301 da _redirects, rinnovo delle pagine.
 * ⚠️ La chiave e' lo slug: se un ente rinomina la stazione e lo slug cambia, la pagina rinasce con l'indirizzo nuovo.
 */
const fs = require('fs');
const path = require('path');

const TOLTI = new Set(JSON.parse(fs.readFileSync(path.join(__dirname, 'paesi-tolti.json'), 'utf8')));

// true se il posto ha (ancora) la sua pagina /funghi/<reg>/<slug>/
function haPagina(reg, slug) { return !TOLTI.has(reg + '/' + slug); }

module.exports = { TOLTI, haPagina };
