#!/usr/bin/env node
/**
 * Scrive i riepiloghi delle pagine regione: data/riepiloghi/<regione>.json
 *
 * PERCHE' ESISTE. Ogni pagina regione (/friuli/, /toscana/, ...) si calcolava i
 * suoi due numeri scaricando i file giornalieri UNO PER UNO dal browser del
 * visitatore: 20 giorni per ogni cartella dati, cioe' 20 richieste a
 * raw.githubusercontent per la maggior parte delle regioni e 40 per Friuli e
 * Svizzera, che di cartelle ne hanno due. Funzionava, ma:
 *  - raw limita le raffiche per IP e risponde 429 (misurato il 18/8/2026: su
 *    120 file in raffica, 2-3 lo prendono davvero). Sulla mappa c'e' la riserva
 *    sulla copia Netlify; sulle pagine no, e un 429 fa sparire in silenzio il
 *    giorno di quella cartella — cioe' una media piu' bassa senza dirlo;
 *  - la scheda comparve dopo qualche secondo invece che subito.
 * Con questo script il conto si fa UNA VOLTA AL GIORNO qui, sui file gia' nel
 * checkout (nessuna rete, nessuna API di nessun ente), e la pagina fa UNA sola
 * richiesta. La vecchia strada resta nella pagina come ripiego, se il riepilogo
 * manca o e' piu' vecchio di due giorni.
 *
 * DOVE SCRIVE E QUANTO COSTA. `data/riepiloghi/`, che sta dentro `data/` e
 * quindi e' nella regola ignore di netlify.toml: **nessun deploy**, come per i
 * collector. I file sono ~1 KB l'uno.
 *
 * ⚠️ L'ANAGRAFE DELLE REGIONI NON SI RICOPIA: si prende da
 * `genera-pagine-regione.js` (module.exports). Se le due liste di cartelle
 * divergessero, la pagina direbbe una cosa e il riepilogo un'altra sullo stesso
 * indirizzo, e nessuno se ne accorgerebbe.
 *
 * ⚠️ LE GEMELLE: quando una regione legge piu' cartelle si unisce per POSIZIONE
 * e non per cartella+id, se no il Friuli conta due volte i 37 pluviometri che
 * MeteoHub ripubblica dall'OSMER. Stessa regola della mappa e del ripiego dentro
 * la pagina: le tre copie devono restare gemelle.
 *
 * Uso: `node .github/scripts/genera-riepiloghi.js` (nessun parametro).
 */

const fs = require('fs');
const path = require('path');
const { REGIONI } = require('./genera-pagine-regione.js');
const { DATI, oggiItalia, giorniIndietro, leggi } = require('./lib-giorni.js');

const USCITA = path.join(DATI, 'riepiloghi');
// 1 = l'ultimo giorno COMPLETO, di solito ieri (13/9/2026). 30 dal 13/9/2026.
const PERIODI = [1, 7, 20, 30];
// Due giorni di margine oltre i 30: quando ieri non e' ancora completo le
// finestre partono da altroieri, e servono i giorni per contarlo.
const FINESTRA = 34;

// Il calendario (che giorno e' in Italia, quali sono gli ultimi N giorni, come
// si legge il file di una cartella) sta in lib-giorni.js dal 2/9/2026: lo usa
// anche genera-funghi.js, e due copie che divergessero darebbero due pagine
// con finestre diverse sullo stesso giorno.

// Le stazioni delle cartelle successive che cadono entro ~1 km da una della
// PRIMA cartella sono la stessa stazione fisica letta da un'altra porta: si
// tengono quelle della prima, che e' la fonte di casa. Tolleranza larga
// apposta (le due fonti arrotondano le coordinate in modo diverso, e due
// pluviometri veri non stanno mai cosi' vicini).
function gemelleDaScartare(dirs, giorni) {
  const fuori = new Set();
  if (dirs.length < 2) return fuori;
  const casa = new Map();
  for (const g of giorni) {
    for (const s of leggi(dirs[0], g) || []) casa.set(s.id, [s.lat, s.lon]);
  }
  const pos = [...casa.values()];
  const visti = new Set();
  for (const dir of dirs.slice(1)) {
    for (const g of giorni) {
      for (const s of leggi(dir, g) || []) {
        const id = dir + ':' + s.id;
        if (visti.has(id)) continue;
        visti.add(id);
        if (pos.some(q => Math.abs(q[0] - s.lat) < 0.009 && Math.abs(q[1] - s.lon) < 0.013)) fuori.add(id);
      }
    }
  }
  return fuori;
}

// La provincia si scrive solo se DICE qualcosa: le reti MeteoHub ci mettono la
// sigla della REGIONE (tutte le siciliane «SIC»), il Friuli «FVG», la VdA «AO».
// Ripetere lo stesso valore su ogni riga e' rumore. Il Piemonte scrive
// «PROVINCIA DI ALESSANDRIA» in maiuscolo, la Liguria il comune.
function etichette(prov) {
  const distinti = new Set(Object.values(prov));
  const mostra = distinti.size > 1;
  return (id, nome) => {
    if (!mostra || !prov[id]) return nome;
    // ⚠️ anche «PROVINCIA DEL/DELLA/DELL'» (19/10/2026, quinto check, bug 8): il Verbano-Cusio-Ossola usciva
    // «Sambughetto (Provincia del verbano cusio os)»; la maiuscola va anche dopo il trattino
    // ⚠️ 20/10/2026, sesto check, bug 17: le alternative dalla piu' lunga (con «DEL» prima di «DELLA», «PROVINCIA
    // DELLA X» diventava «LA X»); maiuscola su ogni parola, anche dopo trattino e apostrofo; soglia > 3 («ASTI»
    // restava maiuscolo, le sigle di due e tre lettere come «BG» e «FVG» restano); «PROVINCIA DI F» (Moncenisio
    // Lago, in Francia) non dice niente: niente parentesi.
    let p = String(prov[id]).replace(/^PROVINCIA\s+(DELLA|DELL'|DEL|DI)\s*/i, '').trim();
    if (p.length < 2) return nome;
    if (p === p.toUpperCase() && p.length > 3) p = p.toLowerCase().replace(/(^|[\s'’-])([a-zà-ü])/g, (m, a, c) => a + c.toUpperCase());
    return nome + ' (' + p + ')';
  };
}

/* ⚠️ LA COPERTURA (18/10/2026): un totale su N giorni vale solo se il pluviometro c'era
   almeno il 60% dei giorni in cui la regione ha il file, la stessa soglia della mappa
   (copFiltro) e di genera-funghi.js (coperto). Fino a oggi qui entrava chiunque avesse UN
   giorno: /toscana/ diceva «1º Campagrina 27,6 mm» nei 7 giorni con Campagrina muta
   dall'11/10 (un giorno su sette), e la Val Gallina metteva Erto e Casso primo nei 7
   giorni con 17 giorni nulli su 25, mentre la pagina funghi della stessa zona lo
   escludeva: due pagine, due numeri. Vale per le regioni (riepilogo) e per le zone. */
const COPERTURA_MIN = 0.6;
/* ⚠️ IL FRIULI ALL'80% (31/10/2026, controllo della scheda 103): la mappa del Friuli tiene un pluviometro solo se c'e'
   almeno l'80% dei giorni (COV_MIN di loadOSMERFriuliRegion, scelta scritta nel CLAUDE.md: le stazioni OSMER a serie
   bucata davano macchie asciutte false). Qui c'era il 60% di tutte le regioni, e la pagina contava pluviometri che la
   mappa non mostra (30 giorni al 29/10: 144 contro 142, media 124,6 contro 125,6). Vale per la regione e per le zone. */
const COPERTURA_REGIONE = { friuli: 0.8 };
const copertura = k => COPERTURA_REGIONE[k] || COPERTURA_MIN;

/* ⚠️ LE STIME, COME LA MAPPA (31/10/2026, controllo della scheda 103). Dal 26 al 29/10 la rete pugliese era spenta e i
   file di quei giorni sono stime Open-Meteo (`open-meteo-gapfill`, ogni stazione `om`): la pagina scriveva «Il 29
   ottobre 2,9 mm a Monopoli» e «strumenti a terra, non stime da modello», e il suo bottone apriva la mappa su «Nessun
   dato». La regola e' quella di usaGiorno() in index.html: su UN giorno le stazioni stimate non contano, e se in una
   cartella ne restano meno di 5 quella cartella quel giorno non conta (il giorno «ieri» puo' non uscire, come per la
   Slovenia); sui periodi lunghi le stime restano e il riepilogo dice quali giorni sono (`stime`, come avvisoStime()
   della mappa: la catena di giorni `open-meteo-gapfill` che arriva fino a 2 giorni dalla fine del periodo). */
const STIME_MIN_REALI = 5;
function soloVere(staz) {
  if (!staz) return staz;
  const vere = staz.filter(s => !s.om);
  return vere.length === staz.length ? staz : vere.length >= STIME_MIN_REALI ? vere : null;
}
const fonteCache = {};
function stimato(dir, g) {
  const k = dir + '/' + g;
  if (!(k in fonteCache)) {
    let s = ''; try { s = JSON.parse(fs.readFileSync(path.join(DATI, dir, g + '.json'), 'utf8')).source || ''; } catch (e) {}
    fonteCache[k] = /-gapfill$/.test(s);   // open-meteo-gapfill fino al 2/11/2026, poi icon-2i-gapfill
  }
  return fonteCache[k];
}
// gg dal piu' recente; { dal, al } oppure null
function stimeInCoda(dirs, gg) {
  const st = g => dirs.some(d => stimato(d, g));
  const i = gg.findIndex(st);
  if (i < 0 || i > 2) return null;
  let j = i; while (j + 1 < gg.length && st(gg[j + 1])) j++;
  return { dal: gg[j], al: gg[i] };
}

// A parita' di millimetri: nome in ordine alfabetico, poi id. Un ordine che non dipende
// dall'ordine in cui arrivano i file (19/10/2026).
function pariMerito(na, nb, a, b) {
  return String(na || '').localeCompare(String(nb || ''), 'it') || (a < b ? -1 : a > b ? 1 : 0);
}

function riepilogo(r, giorni, fuori) {
  const somma = {}, nomi = {}, prov = {}, conDato = {};
  let presenti = 0, primo = null, ultimo = null;
  const unGiorno = giorni.length === 1;   // su un giorno solo le stime non contano, vedi soloVere
  for (const g of giorni) {
    let qualcosa = false;
    for (const dir of r.dirs) {
      const staz = unGiorno ? soloVere(leggi(dir, g)) : leggi(dir, g);
      if (!staz) continue;
      qualcosa = true;
      for (const s of staz) {
        if (s.mm == null) continue;
        const id = dir + ':' + s.id;
        if (fuori.has(id)) continue;
        somma[id] = (somma[id] || 0) + s.mm;
        conDato[id] = (conDato[id] || 0) + 1;
        nomi[id] = s.n;
        if (s.p) prov[id] = s.p;
      }
    }
    if (!qualcosa) continue;
    presenti++;
    if (!ultimo) ultimo = g;      // giorni e' ordinato dal piu' recente
    primo = g;
  }
  if (!presenti) return null;
  const chiavi = Object.keys(somma).filter(id => conDato[id] >= presenti * copertura(r.k));   // copertura, vedi sopra
  if (!chiavi.length) return null;
  const et = etichette(prov);
  const media = chiavi.slice().sort().reduce((a, id) => a + somma[id], 0) / chiavi.length;   // sempre nello stesso ordine: vedi pariMerito
  // Pari merito (19/10/2026): si confrontano i millimetri COME SI LEGGONO (al decimo) e poi
  // il nome e l'id. Ordinando sulla somma grezza, due pluviometri a 12,3 mm si scambiavano
  // di posto da un giro all'altro (12,299999 contro 12,3 secondo l'ordine dei file): il
  // «massimo» della scheda cambiava e partiva un commit senza dati nuovi (Liguria, 18/10 09:07).
  const top = chiavi.sort((a, b) => Math.round(somma[b] * 10) - Math.round(somma[a] * 10) || pariMerito(nomi[a], nomi[b], a, b)).slice(0, 5)
    .map(id => { const nb = require('./lib-nomi.js').bello(nomi[id]), n = et(id, nb);   // «Colle dell'Agnello», non «COLLE DELL'AGNELLO» (18/10/2026)
      // `nb` = il nome senza la provincia aggiunta qui, solo quando c'e': la meta description lo usa per stare nei 158
      // caratteri (bug 8, 19/10/2026; le parentesi dei nomi veri, «Monte Epomeo (Ischia)», non si toccano)
      return n === nb ? { n, mm: Math.round(somma[id] * 10) / 10 } : { n, nb, mm: Math.round(somma[id] * 10) / 10 }; });
  const stime = unGiorno ? null : stimeInCoda(r.dirs, giorni);
  return {
    media: Math.round(media * 10) / 10,
    giorni: presenti,
    stazioni: chiavi.length,
    primo, ultimo, top,
    ...(stime ? { stime } : {}),
  };
}

// ── LA SERIE GIORNO PER GIORNO (25/9/2026) ──────────────────────────────────
// Le pagine piogge nello schema «prima i dati» disegnano le barre degli ultimi
// 30 giorni, come le pagine funghi. Qui si scrive la MEDIA dei pluviometri
// giorno per giorno, dall'ultimo giorno completo all'indietro: serie[0] e'
// quel giorno. Un giorno senza file e' null, non zero: un buco non e' una
// giornata asciutta.
const GIORNI_SERIE = 30;
function mediaGiorno(r, g, fuori) {
  let t = 0, n = 0, qualcosa = false;
  for (const dir of r.dirs) {
    const staz = leggi(dir, g);
    if (!staz) continue;
    qualcosa = true;
    for (const s of staz) {
      if (s.mm == null || fuori.has(dir + ':' + s.id)) continue;
      t += s.mm; n++;
    }
  }
  return qualcosa && n ? Math.round(t / n * 10) / 10 : null;
}

const oggi = oggiItalia();
const giorni = giorniIndietro(oggi, FINESTRA);
fs.mkdirSync(USCITA, { recursive: true });

// ── L'ULTIMO GIORNO COMPLETO (13/9/2026) ────────────────────────────────────
// La scheda «Ieri» e' quella che si legge per prima, e un ieri a meta' e' la
// cosa peggiore da mostrare: una giornata piovosa che sembra asciutta. Due
// guardie, tutte e due gia' pagate altrove:
//  1. il giro di notte (23:20 UTC, cioe' fra mezzanotte e l'una e mezza
//     italiane) NON prende mai il giorno appena chiuso: i collector lo scrivono
//     la mattina dopo. E' la stessa trappola della riga «pluviometri letti» del
//     25/8/2026, sei ore col numero dimezzato;
//  2. un giorno vale se ha almeno il 90% delle stazioni dei due giorni dopo:
//     una rete che non ha ancora consegnato abbassa il conto e si vede.
// Se il giorno buono e' altroieri, TUTTE le finestre partono da li': 7 giorni
// sono i 7 giorni che finiscono con l'ultimo giorno completo. La pagina scrive
// la data vera accanto al numero, quindi non c'e' niente di nascosto.
const ORA_ITALIA = Number(new Intl.DateTimeFormat('en-GB',
  { timeZone: 'Europe/Rome', hour: '2-digit', hour12: false }).format(new Date()));
function stazioniDelGiorno(dirs, i) {
  return dirs.reduce((n, d) => n + ((leggi(d, giorni[i]) || []).length), 0);
}
function ultimoCompleto(dirs) {
  for (const i of (ORA_ITALIA >= 5 ? [0, 1, 2] : [1, 2])) {
    const n = stazioniDelGiorno(dirs, i);
    const dopo = Math.max(stazioniDelGiorno(dirs, i + 1), stazioniDelGiorno(dirs, i + 2));
    if (n && n >= 0.9 * dopo) return i;
  }
  return null;
}

// ── LETTURE DEL GIORNO, per la riga «5.584 pluviometri letti stamattina» ──
//
// PERCHE': il sito non aveva nessun modo di dire che dietro c'e' una macchina
// che si sveglia ogni mattina. Questa riga lo dice con un numero verificabile:
// torni domani e l'ora e' cambiata. Il conto e' gratis, i file sono gia' qui.
//
// ⚠️ SI CONTA UN GIORNO SOLO, IERI, non «l'ultimo giorno che ogni rete ha».
// Sommare l'ultimo giorno disponibile cartella per cartella gonfierebbe il
// totale mescolando giorni diversi. Cosi' invece le reti in ritardo dichiarato
// (Slovenia 34 ore, Puglia quando MeteoHub salta) semplicemente non entrano, e
// il numero esce piu' BASSO del vero: e' il verso giusto in cui sbagliare.
//
// ⚠️ `letto` e' l'istante in cui gira QUESTO script, non l'ora dei collector:
// e' l'ora in cui abbiamo guardato, ed e' quella che la pagina scrive.
// ⚠️ LE RETI COL RITARDO DICHIARATO NON CONTANO NEL CONFRONTO (8/10/2026): la Slovenia (ARSO, ~34 ore) ieri non
// ce l'ha MAI, quindi ieri perdeva sempre di una cartella e il conto mostrava quasi sempre l'ALTROIERI (trovato
// al check generale della v11.0: «5.501 letti» era il 6/10 l'8/10). Stessa lista del guardiano.
const RITARDO_DICHIARATO = new Set(['slovenia']);
// ⚠️ FUORI DAL CONTO (controllo del 31/10/2026): la cartella di PROVA dell'Abruzzo (la mappa non la legge, e 145 dei
// suoi 160 punti sono stime del modello ICON) e i file di stima Open-Meteo (Puglia 26-29/10: 131 «pluviometri» che
// erano stime). Il 31/10 il conto diceva «6.011 letti» del 29/10: l'Abruzzo di prova non aveva ancora il 30 e faceva
// perdere a ieri il confronto.
const NON_PLUVIOMETRI = new Set(['abruzzo']);
function letture(giorno) {
  let stazioni = 0, cartelle = 0, confronto = 0;
  for (const d of fs.readdirSync(DATI)) {
    if (d === 'riepiloghi' || NON_PLUVIOMETRI.has(d)) continue;
    let st;
    try {
      if (!fs.statSync(path.join(DATI, d)).isDirectory()) continue;
      const j = JSON.parse(fs.readFileSync(path.join(DATI, d, giorno + '.json'), 'utf8'));
      if (/open-meteo/.test(j.source || '')) continue;
      st = leggi(d, giorno);
    } catch (e) { continue; }
    if (!st) continue;
    stazioni += st.filter(s => !s.om && !/open-meteo/.test(s.src || '')).length;   // le stazioni stimate dentro un file vero
    cartelle++;
    if (!RITARDO_DICHIARATO.has(d)) confronto++;
  }
  return { giorno, stazioni, cartelle, confronto, letto: new Date().toISOString() };
}
// ⚠️ NON «ieri» e basta: questo script gira DUE volte, alle 7:10 e all'1:20.
// All'1:20 il giorno di ieri e' appena finito ma i collector lo devono ancora
// scrivere — girano fra le 6:00 e le 7:15 della mattina dopo. Il 25/8/2026
// alle 1:40 il conto usciva 2.957 pluviometri in 19 cartelle, e restava
// esposto sul sito fino al giro del mattino: alle 7:42 lo stesso identico
// giorno ne dava 5.573 in 36. Quasi sei ore col numero dimezzato, proprio la
// fascia di chi apre presto (segnalato dall'utente alle 7:24).
//
// Si sceglie fra ieri e l'altroieri quello con piu' CARTELLE, non con piu'
// stazioni: le cartelle dicono quante reti hanno consegnato (19 contro 36 e'
// un giorno a meta'), mentre il totale delle stazioni oscilla di suo di qualche
// decina da un giorno all'altro (5.573 contro 5.597 il 24 e il 23) e sceglierlo
// come arbitro terrebbe fisso l'altroieri per una manciata di pluviometri.
// Resta comunque UN GIORNO SOLO: la regola di non mescolare giorni non si tocca.
const cIeri  = letture(giorni[0]);
const cPrima = letture(giorni[1]);
const conteggio = (cPrima.confronto > cIeri.confronto) ? cPrima : cIeri;
delete conteggio.confronto;   // serve solo a scegliere: il file resta come prima
// Questo file si riscrive SEMPRE, anche identico: l'ora e' il suo contenuto.
fs.writeFileSync(path.join(USCITA, 'letture.json'), JSON.stringify(conteggio, null, 1) + '\n', 'utf8');
console.log(`  letture: ${conteggio.stazioni} pluviometri in ${conteggio.cartelle} cartelle il ${conteggio.giorno}\n`);

// ⚠️ Le regioni si CALCOLANO qui ma si SCRIVONO dopo le zone (25/9/2026): il
// file di regione porta anche l'elenco delle sue zone coi loro numeri, per la
// lista «zona per zona» della pagina, e quei numeri escono dal giro delle zone.
// Cosi' la pagina regione resta a UNA richiesta.
const perRegione = {};
const saltati = [];
/* ⚠️ I PLUVIOMETRI CHE LA MAPPA ESCLUDE (17/10/2026): misurano male, e la mappa
   non li mostra (liste *_ESCLUSE di index.html, lette da lib-escluse.js). Qui
   entravano lo stesso, e le pagine regione e le zone delle piogge dicevano
   numeri diversi dalla mappa (la Calvana faceva la media con Cantagallo fermo
   a zero dal 19/9). Stesso insieme `fuori` dei doppioni fra due fonti. */
const { escluse, escluso } = require('./lib-escluse.js');
const ESCLUSE = escluse(path.join(__dirname, '..', '..'));
function esclusiDallaMappa(r, fuori) {
  for (const dir of r.dirs) for (const g of giorni)
    for (const s of leggi(dir, g) || []) if (escluso(ESCLUSE, r.k, [s.id, s.n])) fuori.add(dir + ':' + s.id);
  return fuori;
}
/* ⚠️ FUORI DAL CONFINE (19/10/2026, quarto check B6, sua scelta): una pagina che dice «in Liguria» conta solo
   i pluviometri che stanno in Liguria. La rete ligure pubblica anche 20 pluviometri della Lunigiana toscana
   (Villafranca, Minucciano...) e finivano fra i «piu' bagnati della Liguria», con la media a 52 invece di 49;
   l'Emilia ne ha 8 fra Firenze e la Lombardia. LA MAPPA NON CAMBIA: li' ogni regione carica la sua rete (21/8).
   Si esclude solo chi sta fuori di oltre FUORI_KM dal confine: i pluviometri sui moli e sulle dighe foranee
   (Trieste, Grado, Livorno) stanno appena fuori dal poligono e sono della regione. */
const FUORI_KM = 2;
const RADICE = path.join(__dirname, '..', '..');
const CONFINI = (() => {
  const leggiG = f => { try { return JSON.parse(fs.readFileSync(path.join(RADICE, f), 'utf8')).features; } catch (e) { return null; } };
  const ita = leggiG('italia-regioni-confine.geojson') || [], prov = leggiG('italia-province-tn-bz-confine.geojson') || [];
  const perNome = n => ita.filter(f => String(f.properties.reg_name || '').indexOf(n) === 0);
  const perProv = a => prov.filter(f => f.properties.prov_acr === a);
  const NOMI = { lombardia: 'Lombardia', piemonte: 'Piemonte', valledaosta: 'Valle', liguria: 'Liguria', emilia: 'Emilia',
    veneto: 'Veneto', friuli: 'Friuli', toscana: 'Toscana', umbria: 'Umbria', marche: 'Marche', lazio: 'Lazio', molise: 'Molise',
    campania: 'Campania', puglia: 'Puglia', basilicata: 'Basilicata', calabria: 'Calabria', sicilia: 'Sicilia', sardegna: 'Sardegna' };
  const out = {};
  for (const [k, n] of Object.entries(NOMI)) out[k] = perNome(n);
  out.trentino = perProv('TN'); out.altoadige = perProv('BZ');
  for (const k of ['svizzera', 'austria', 'slovenia']) out[k] = leggiG(k + '-confine.geojson') || [];
  // gli anelli, come liste di [lon, lat]
  for (const k of Object.keys(out)) out[k] = out[k].flatMap(f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).flat();
  return out;
})();
function dentro(anelli, lon, lat) {
  let d = false;
  for (const a of anelli) for (let i = 0, j = a.length - 1; i < a.length; j = i++) {
    const [xi, yi] = a[i], [xj, yj] = a[j];
    if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) d = !d;
  }
  return d;
}
function kmDalBordo(anelli, lon, lat) {
  const kx = 111.32 * Math.cos(lat * Math.PI / 180), ky = 110.57; let m = Infinity;
  for (const a of anelli) for (let i = 1; i < a.length; i++) {
    const ax = (a[i - 1][0] - lon) * kx, ay = (a[i - 1][1] - lat) * ky, bx = (a[i][0] - lon) * kx, by = (a[i][1] - lat) * ky;
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0;
    m = Math.min(m, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return m;
}
const fuoriConfineConta = {};
function fuoriConfine(r, fuori) {
  const anelli = CONFINI[r.k]; if (!anelli || !anelli.length) return fuori;
  const visti = new Set();
  for (const dir of r.dirs) for (const g of giorni) for (const s of leggi(dir, g) || []) {
    const id = dir + ':' + s.id; if (visti.has(id) || typeof s.lat !== 'number') continue; visti.add(id);
    if (!dentro(anelli, s.lon, s.lat) && kmDalBordo(anelli, s.lon, s.lat) > FUORI_KM) {
      fuori.add(id); (fuoriConfineConta[r.k] = fuoriConfineConta[r.k] || []).push(s.n);
    }
  }
  return fuori;
}
/* ── LA MODALITA' EVENTO (13/11/2026, scheda 132, sua idea dopo i nubifragi della tempesta del 9-12/11) ──────────
   Niente pagine nuove per i nubifragi: quando in una regione piove forte su piu' pluviometri, la sua pagina cambia da
   sola per qualche giorno (titolo, scritta grande, riquadro in cima, tabella giorno per giorno, foto della mappa sui
   giorni dell'evento) e poi torna normale. Qui si decide SE c'e' un evento e se ne scrivono i numeri nel riepilogo
   (campo `evento`): la pagina li disegna con numeriRegione, il giro delle anteprime ne scatta la foto, avviso-evento.js
   manda la mail. Una regola sola per tutti e tre.
   - SOGLIA: almeno 8 pluviometri della regione oltre i 200 mm in 48 ore (la pioggia di un giorno piu' quella del giorno
     prima, pluviometro per pluviometro). Sua scelta del 13/11 sulle soglie contate su tutto il 2026 con la regola della
     pagina (solo i pluviometri dentro la regione o a meno di 2 km dal confine, `fuori`): «5 oltre 100 mm in un giorno»,
     la prima, scattava 23 volte in un anno in tutta Italia («100 sono pochi, troppo pochi»); questa 7 volte, solo gli
     eventi grossi: Lombardia 21/8, Liguria 21/8, 21/10 e 12/11, Friuli 21-22/10, Emilia 12/11, Toscana 11-12/11. Con 10
     (la sua prima scelta) la Liguria si fermava a 9 il 12/11 e restava fuori dal nubifragio della Spezia: il primo conto
     prendeva anche la Lunigiana. Sulle 48 ore e non su un giorno: La Spezia ha preso oltre 100 mm l'11 e di nuovo il 12.
     Conti: proposte-132\attrezzi\soglie-48ore-confine.js nel banco.
   - DURATA: dalla mattina dopo il primo giorno oltre soglia a TRE mattine dopo l'ultimo (`fino`, compreso): chi cerca
     «quanta pioggia è caduta» lo fa nei due-tre giorni dopo. Un giorno nuovo oltre soglia la allunga.
   - I GIORNI DELL'EVENTO: dal primo all'ultimo giorno consecutivo con almeno 5 pluviometri oltre i 30 mm attorno
     all'ultimo giorno oltre soglia (la tempesta del 9-12/11: il 9 era gia' pioggia vera, anche se sotto i 100 mm).
   - Solo pluviometri veri (soloVere: niente stime), con la pioggia in TUTTI i giorni dell'evento; classifica E media
     solo con chi sta DENTRO il confine (sua scelta del 13/11: nella pagina Liguria in modalita' evento solo comuni liguri,
     la Lunigiana fuori). La soglia invece conta i pluviometri della pagina (`fuori`: dentro o a meno di 2 km). */
const EV = { sogliaMm: 200, sogliaN: 8, codaMm: 30, codaN: 5, dopo: 3, maxGiorni: 10, top: 10 };   // soglia sulle 48 ore
const giorniFra = (a, b) => Math.round((Date.parse(a + 'T12:00:00Z') - Date.parse(b + 'T12:00:00Z')) / 864e5);
function eventoRegione(r, da, fuori) {
  if (da === null) return null;
  const cache = {};
  const del = i => {
    const g = giorni[i]; if (!g) return null;
    if (cache[g]) return cache[g];
    const m = new Map();
    for (const dir of r.dirs) {
      const staz = soloVere(leggi(dir, g)); if (!staz) continue;
      for (const s of staz) {
        if (s.mm == null) continue; const id = dir + ':' + s.id; if (fuori.has(id)) continue;
        m.set(id, { mm: s.mm, n: s.n, p: s.p, lat: s.lat, lon: s.lon, punta: Array.isArray(s.i) && s.i[1] != null ? s.i[1] : null });
      }
    }
    return (cache[g] = m);
  };
  const oltre = (i, mm) => { const m = del(i); if (!m) return 0; let n = 0; for (const v of m.values()) if (v.mm >= mm) n++; return n; };
  // i pluviometri oltre la soglia in 48 ore: il giorno i piu' quello prima (giorni[i + 1]), stesso pluviometro
  const oltre48 = i => { const a = del(i), b = del(i + 1); if (!a || !b) return 0; let n = 0;
    for (const [id, v] of a) { const w = b.get(id); if (w && v.mm + w.mm >= EV.sogliaMm) n++; } return n; };
  // l'ultimo giorno oltre soglia, fra l'ultimo giorno completo e quelli che tengono ancora accesa la pagina oggi
  let s0 = -1;
  for (let i = da; i < giorni.length && giorniFra(oggi, giorni[i]) <= EV.dopo; i++) if (oltre48(i) >= EV.sogliaN) { s0 = i; break; }
  if (s0 < 0) return null;
  let iDal = s0, iAl = s0;   // giorni e' dal piu' recente: iDal e' l'indice piu' alto
  while (iDal + 1 < giorni.length && iDal - iAl + 1 < EV.maxGiorni && oltre(iDal + 1, EV.codaMm) >= EV.codaN) iDal++;
  while (iAl - 1 >= da && iDal - iAl + 1 < EV.maxGiorni && oltre(iAl - 1, EV.codaMm) >= EV.codaN) iAl--;
  /* ⚠️ NIENTE GIORNO ASCIUTTO IN CODA (18/11/2026, check-139). La soglia guarda 48 ore, quindi il giorno DOPO un nubifragio
     di un giorno solo la passa anche se e' asciutto (0 + 250 >= 200): diventava s0, entrava nell'evento senza il controllo
     dei 5 pluviometri oltre 30 mm che vale per gli altri giorni («due giorni di maltempo» con una colonna di zeri) e la
     pagina restava accesa un giorno in piu'. Ora in coda (i piu' recenti) restano solo i giorni bagnati come gli altri, e
     `fino` parte dall'ultimo giorno rimasto che passa la soglia (s1). */
  while (iAl < iDal && oltre(iAl, EV.codaMm) < EV.codaN) iAl++;
  let s1 = iAl; while (s1 < iDal && oltre48(s1) < EV.sogliaN) s1++;
  const gg = giorni.slice(iAl, iDal + 1).reverse();   // in ordine di calendario
  const idx = gg.map(g => giorni.indexOf(g));
  const soglia = idx.filter(i => oltre48(i) >= EV.sogliaN).map(i => giorni[i]);
  // i pluviometri con la pioggia in tutti i giorni dell'evento
  const tot = new Map();
  idx.forEach((i, k) => { for (const [id, v] of del(i)) {
    const t = tot.get(id) || { n: v.n, p: v.p, lat: v.lat, lon: v.lon, g: new Array(gg.length).fill(null), punta: null };
    t.g[k] = v.mm; if (v.punta != null && (!t.punta || v.punta > t.punta.mm)) t.punta = { g: gg[k], mm: v.punta };
    tot.set(id, t);
  } });
  const pieni = [...tot.entries()].filter(([, t]) => t.g.every(x => x != null)).map(([id, t]) => Object.assign(t, { id, tot: t.g.reduce((a, b) => a + b, 0) }));
  if (!pieni.length) return null;
  const anelli = CONFINI[r.k];
  const casa = anelli && anelli.length ? pieni.filter(t => typeof t.lat === 'number' && dentro(anelli, t.lon, t.lat)) : pieni;
  const prov = {}; for (const t of casa) if (t.p) prov[t.id] = t.p;
  const et = etichette(prov), bello = require('./lib-nomi.js').bello;
  // «Sarzana», non «Sarzana (Sarzana)»: la Liguria mette il comune in `p`, e a volte e' il nome stesso del pluviometro
  const nome = t => { const nb = bello(t.n), n = et(t.id, nb); return n === nb || n === nb + ' (' + nb + ')' ? { n: nb } : { n, nb }; };
  const top = casa.slice().sort((a, b) => Math.round(b.tot * 10) - Math.round(a.tot * 10) || pariMerito(a.n, b.n, a.id, b.id)).slice(0, EV.top)
    .map(t => Object.assign(nome(t), { mm: Math.round(t.tot * 10) / 10, g: t.g.map(x => Math.round(x * 10) / 10) }));
  let max24 = null, punta = null;
  for (const t of casa) {
    t.g.forEach((v, k) => { if (!max24 || v > max24.mm) max24 = Object.assign(nome(t), { g: gg[k], mm: Math.round(v * 10) / 10 }); });
    if (t.punta && (!punta || t.punta.mm > punta.mm)) punta = Object.assign(nome(t), t.punta);
  }
  const fino = new Date(Date.parse(giorni[s1] + 'T12:00:00Z') + EV.dopo * 864e5).toISOString().slice(0, 10);
  return {
    dal: gg[0], al: gg[gg.length - 1], fino, soglia, giorni: gg,
    // la media coi pluviometri DENTRO il confine, come la classifica (13/11/2026, suo: in Liguria «fissiamo» anche la
    // media, che contava ancora la Lunigiana). Senza confine (estere) tutti.
    stazioni: casa.length, media: Math.round(casa.reduce((a, t) => a + t.tot, 0) / Math.max(1, casa.length) * 10) / 10,
    oltre100: idx.map(i => oltre(i, 100)), top, max24, ...(punta ? { punta } : {}),
  };
}

for (const r of REGIONI) {
  const fuori = fuoriConfine(r, esclusiDallaMappa(r, gemelleDaScartare(r.dirs, giorni)));
  const periodi = {};
  const da = ultimoCompleto(r.dirs);
  if (da !== null) {
    for (const n of PERIODI) {
      const p = riepilogo(r, giorni.slice(da, da + n), fuori);
      if (p) periodi[String(n)] = p;
    }
  }
  // ⚠️ Se non e' uscito niente NON si scrive: si lascia il file di ieri e la
  // pagina, vedendolo vecchio, si ricalcola i numeri da sola. Sovrascrivere con
  // un riepilogo vuoto sarebbe il modo peggiore di gestire una fonte ferma —
  // la pagina direbbe «dati non disponibili» credendo di essere aggiornata.
  // ⚠️ Si guarda il 20 e non la FINESTRA: e' la scheda che la pagina esige per
  // fidarsi del riepilogo, e il 30 aggiunto il 13/9 non deve cambiare chi viene
  // saltato.
  if (!periodi['20']) { saltati.push(r.k); continue; }
  const serie = giorni.slice(da, da + GIORNI_SERIE).map(g => mediaGiorno(r, g, fuori));
  // serieDa (17/10/2026): la data di serie[0], scritta e non dedotta da periodi['1']
  perRegione[r.k] = { periodi, serie, serieDa: giorni[da] };
  // la modalita' evento (13/11/2026, vedi eventoRegione): il campo c'e' solo quando la pagina deve cambiare
  const ev = eventoRegione(r, da, fuori);
  if (ev) { perRegione[r.k].evento = ev; console.log(`  EVENTO ${r.k}: ${ev.dal} -> ${ev.al}, fino al ${ev.fino}, media ${ev.media} mm su ${ev.stazioni}, primo ${ev.top[0] && ev.top[0].n} ${ev.top[0] && ev.top[0].mm}`); }
}

// ── LE ZONE: i riepiloghi delle pagine «dove ha piovuto» di zona (13/9/2026) ──
//
// PERCHE'. Garfagnana, Lunigiana, Mugello si cercano anche per la pioggia, e
// fino a oggi di una zona esisteva solo la pagina FUNGHI (la finestra 13-20
// giorni fa). Queste sono le pagine della PIOGGIA: ieri, 7 e 30 giorni.
// Un file per zona, ~1 KB: la pagina fa UNA richiesta, come le regioni.
//
// ⚠️ UNA ZONA STA A CAVALLO DI PIU' REGIONI (la Garfagnana ha pluviometri
// dell'Emilia), quindi ogni pluviometro si legge dalle cartelle della SUA
// regione. I pluviometri sono quelli di funghi-zone.json, gli stessi della
// pagina funghi della zona: stessa zona, stessi strumenti, altro periodo.
// ⚠️ L'ULTIMO GIORNO COMPLETO della zona e' il piu' vecchio fra quelli delle
// sue regioni: se una delle due non ha ancora consegnato ieri, si parte da
// altroieri per tutte, e non si mescolano giorni diversi nella stessa media.
const { slug, bello, postiDellaZona } = require('./lib-nomi.js');
const ZONE = JSON.parse(fs.readFileSync(path.join(__dirname, 'funghi-zone.json'), 'utf8'));
const POSTI = JSON.parse(fs.readFileSync(path.join(__dirname, 'funghi-posti.json'), 'utf8'));
const { cartelleDi, cartelleConRete, regioneDati } = require('./lib-posti.js');   // posti con la rete di un'altra regione (bug 17)
const USCITA_ZONE = path.join(USCITA, 'zone');
fs.mkdirSync(USCITA_ZONE, { recursive: true });

// nomi per REGIONE+id: gli id non sono unici fra regioni (18/10/2026, vedi lib-nomi.js)
const nomeDi = {};
for (const k of Object.keys(POSTI)) for (const p of POSTI[k]) nomeDi[k + ':' + p[0]] = bello(p[1]);

const cache = {};
function datiRegione(k) {
  if (cache[k]) return cache[k];
  const r = REGIONI.find(x => x.k === k);
  // stime: gli id stimati (`om`) di quel giorno, che sul giorno singolo non contano (vedi soloVere, 31/10/2026)
  const out = { da: r ? ultimoCompleto(r.dirs) : null, mm: [], stime: [], dirs: r ? r.dirs : [] };
  for (let i = 0; i < FINESTRA; i++) {
    const m = new Map(), om = new Set();
    for (const { k: kr, dir: d } of cartelleConRete(r, POSTI[k], REGIONI)) {   // anche le reti dei posti «ospiti» (bug 17)
      const tutte = leggi(d, giorni[i]), vere = soloVere(tutte);
      for (const st of tutte || []) {
        if (escluso(ESCLUSE, kr, [st.id, st.n])) continue;   // esclusi dalla mappa, nella lista della LORO rete
        if (st.mm != null && !m.has(st.id)) { m.set(st.id, st.mm); if (!vere || (st.om && vere !== tutte)) om.add(st.id); }
      }
    }
    out.mm.push(m); out.stime.push(om);
  }
  return (cache[k] = out);
}
const uno = x => Math.round(x * 10) / 10;

// ⚠️ IDENTICO NON VUOL DIRE DA NON RISCRIVERE, PER SEMPRE (11/10/2026).
// Se il resto e' uguale il file non si riscrive, cosi' un giro in piu' non fa
// un commit di sole date. Ma le pagine giudicano il riepilogo dal campo
// `generato` (36 ore): quando una fonte e' ferma i numeri restano giustamente
// uguali (l'ultimo giorno COMPLETO non avanza) e il file invecchiava lo
// stesso. Trovato con la Svizzera: OASI muto dal 9/10, riepilogo fermo
// all'8/10, scritto l'ultima volta il 9/10; la pagina lo credeva vecchio e
// ricalcolava dai file mescolando giorni senza il Ticino. Quindi: identico si
// salta, ma non se e' stato scritto da piu' di 20 ore (il giro delle 23:20
// salta, quello del mattino dopo riscrive: un commit al giorno al massimo).
function daRiscrivere(prima, testo, re) {
  if (!prima) return true;
  if (prima.replace(re, '') !== testo.replace(re, '')) return true;
  const m = prima.match(/"generato":\s*"([^"]+)"/);
  return !m || Date.now() - new Date(m[1]).getTime() > 20 * 3600 * 1000;
}

let zScritte = 0, zSaltate = [];
const zonePer = {};
for (const r of REGIONI) if (perRegione[r.k]) zonePer[r.k] = [];
for (const z of ZONE) {
  const { ids, regDi } = postiDellaZona(POSTI, z);   // senza doppioni, regione per vicinanza
  const regs = [...new Set(ids.map(id => regDi[id]))];
  const inizi = regs.map(k => datiRegione(k).da).filter(x => x !== null);
  if (!ids.length || !inizi.length) { zSaltate.push(z.n); continue; }
  const da = Math.max(...inizi);

  const valori = {};                         // id -> [ieri, 7 giorni, 30 giorni]
  const periodi = {};
  for (const [j, n] of [[0, 1], [1, 7], [2, 30]]) {
    const giorniConDati = new Set();
    for (const id of ids) {
      const rd = datiRegione(regDi[id]);
      let somma = 0, visti = 0, disponibili = 0;
      for (let i = da; i < da + n; i++) {
        if (rd.mm[i].size) disponibili++;     // la sua regione ha il file quel giorno
        const v = rd.mm[i].get(id);
        if (v == null) continue;
        if (n === 1 && rd.stime[i].has(id)) continue;   // su un giorno solo le stime non contano (31/10/2026)
        somma += v; visti++; giorniConDati.add(i);
      }
      // copertura (18/10/2026): sotto il 60% dei giorni della sua regione il totale non vale, come in genera-funghi;
      // l'80% per il Friuli (31/10/2026, vedi COPERTURA_REGIONE)
      (valori[id] = valori[id] || [null, null, null])[j] = visti && visti >= disponibili * copertura(regDi[id]) ? uno(somma) : null;
    }
    const con = ids.filter(id => valori[id][j] != null);
    if (!con.length) continue;
    const ord = con.slice().sort((a, b) => valori[b][j] - valori[a][j] || pariMerito(nomeDi[regDi[a] + ':' + a], nomeDi[regDi[b] + ':' + b], a, b));   // pari merito, vedi riepilogo()
    const dentro = [...giorniConDati].sort((a, b) => a - b);
    const stime = n === 1 ? null : stimeInCoda([...new Set(regs.flatMap(k => datiRegione(k).dirs))], giorni.slice(da, da + n));
    periodi[String(n)] = {
      media: uno(con.slice().sort().reduce((t, id) => t + valori[id][j], 0) / con.length),   // stesso ordine a ogni giro (26,75 diventava 26,8 o 26,7)
      stazioni: con.length,
      giorni: dentro.length,
      primo: giorni[dentro[dentro.length - 1]],
      ultimo: giorni[dentro[0]],
      top: ord.slice(0, 3).map(id => ({ n: nomeDi[regDi[id] + ':' + id], mm: valori[id][j] })),
      ...(stime ? { stime } : {}),   // i giorni a stima in coda al periodo, vedi stimeInCoda
    };
  }
  if (!periodi['7']) { zSaltate.push(z.n); continue; }

  // La serie della zona: media dei suoi pluviometri giorno per giorno (25/9).
  const serie = [];
  for (let i = da; i < da + GIORNI_SERIE; i++) {
    let t = 0, n = 0;
    for (const id of ids) {
      const v = datiRegione(regDi[id]).mm[i].get(id);
      if (v != null) { t += v; n++; }
    }
    serie.push(n ? uno(t / n) : null);
  }

  const dest = path.join(USCITA_ZONE, slug(z.n) + '.json');
  const testo = JSON.stringify({ zona: z.n, generato: new Date().toISOString(),
    ultimoGiorno: giorni[da], periodi, posti: valori, serie }) + '\n';
  const prima = fs.existsSync(dest) ? fs.readFileSync(dest, 'utf8') : '';
  if (daRiscrivere(prima, testo, /"generato":"[^"]+",/)) { fs.writeFileSync(dest, testo, 'utf8'); zScritte++; }

  // ⚠️ Nella lista della regione vanno gli STESSI numeri della pagina di zona:
  // chi clicca deve trovare il numero che ha appena letto (la lezione delle 41
  // zone su 114 che non tornavano, 13/9/2026).
  // p1/p7/p30 (18/10/2026): «qualcuno ha misurato» nel periodo, per scrivere «meno di 0,1»
  // invece di «0» nella lista della regione, come fa la scheda grande (regola dei decimali del 17/10)
  const piovuto = n => !!(periodi[n] && periodi[n].top.length && periodi[n].top[0].mm > 0);
  if (zonePer[z.reg]) zonePer[z.reg].push({ s: slug(z.n), n: z.n, ultimo: giorni[da],
    m1: (periodi['1'] || {}).media ?? null, m7: periodi['7'].media, m30: (periodi['30'] || {}).media ?? null,
    p1: piovuto('1'), p7: piovuto('7'), p30: piovuto('30') });
}
console.log(`${zScritte} riepiloghi di zona scritti su ${ZONE.length}${zSaltate.length ? ', SALTATE: ' + zSaltate.join(', ') : ''}`);

// ── ORA LE REGIONI, con dentro le loro zone ─────────────────────────────────
let scritti = 0;
for (const r of REGIONI) {
  const x = perRegione[r.k];
  if (!x) continue;
  const dest = path.join(USCITA, r.k + '.json');
  const testo = JSON.stringify({ regione: r.k, generato: new Date().toISOString(),
    periodi: x.periodi, serie: x.serie, serieDa: x.serieDa, zone: zonePer[r.k] || [], ...(x.evento ? { evento: x.evento } : {}) }, null, 1) + '\n';
  const prima = fs.existsSync(dest) ? fs.readFileSync(dest, 'utf8') : '';
  // Il campo `generato` cambia a ogni giro: se il resto e' identico non si
  // riscrive, cosi' un run in piu' non produce un commit di sole date.
  const uguale = !daRiscrivere(prima, testo, /"generato":[^,]+,/);
  if (!uguale) { fs.writeFileSync(dest, testo, 'utf8'); scritti++; }
  const p20 = x.periodi['20'];
  console.log(`  ${r.k.padEnd(12)} ${String(p20.stazioni).padStart(4)} staz.  ${String(Math.round(p20.media)).padStart(3)} mm/20gg  ${p20.primo}→${p20.ultimo}${uguale ? '  (invariato)' : ''}`);
}
console.log('fuori dal confine (B6): ' + JSON.stringify(fuoriConfineConta));
console.log(`\n${scritti} riepiloghi scritti su ${REGIONI.length}${saltati.length ? ', SALTATI (nessun dato): ' + saltati.join(', ') : ''}`);
