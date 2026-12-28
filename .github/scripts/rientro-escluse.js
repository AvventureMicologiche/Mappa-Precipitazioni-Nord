/**
 * rientro-escluse.js — GitHub Actions, il LUNEDI' dentro alert-fonti.yml (9/12/2026, scheda 152)
 *
 * I PLUVIOMETRI ESCLUSI RIENTRANO DA SOLI. Le liste *_ESCLUSE di index.html tolgono dalla mappa (e dalle
 * pagine, via lib-escluse.js) i pluviometri guasti. Le esclusioni le decide lui, a mano, dalla mail del lunedi'
 * (check-stazioni-ferme.js). Il rientro invece era un ricontrollo fatto a mano ogni tanto: il 30/11 Colle Barant
 * doveva rientrare «dopo l'8/11» e nessuno l'aveva fatto, e il 9/12 S.Severo era in riga da tre settimane senza che
 * nessuno lo sapesse. Lui (9/12): «non possiamo fare che si fa rientrare automaticamente senza che te lo devo dire io?».
 *
 * COSA FA. Ogni lunedi' ripassa tutte le escluse con l'esame che si faceva a mano (storia-sospette.js delle schede
 * 96 e 148): giorno per giorno contro la mediana dei 5 vicini piu' prossimi, sulle ultime 4 settimane. Chi passa
 * esce dalla lista: al posto della voce resta un commento «rientrata da sola il <data>», e il giro del mattino dopo
 * (pagine-regione.yml, che pubblica tutto main) la rimette online. Togliere la voce e non cambiarle il valore e'
 * voluto: i tre lettori delle liste (la mappa, lib-escluse.js, le due letture di check-stazioni-ferme.js) capiscono
 * tutti una voce che non c'e', mentre una voce a 0 la terza porta la conterebbe ancora come esclusa.
 *
 * L'ESAME (tutte e cinque le condizioni):
 *   1. dato consegnato in almeno il 90% dei 28 giorni (Imola2, che consegna a buchi, resta fuori);
 *   2. almeno 5 giorni di pioggia: giorni in cui la mediana dei vicini col dato (almeno 3) fa 5 mm o piu';
 *   3. in riga in TUTTI: almeno il 25% della mediana, e col dato (un giorno di pioggia senza dato non vale);
 *   4. sul totale di quei giorni almeno il 60% delle mediane (scarta gli imbuti che si intasano piano);
 *   5. almeno un giorno di pioggia forte, mediana da 10 mm: scopre chi regge le piogge piccole e si intasa
 *      coi nubifragi (Pomezzana, novembre 2026).
 * Senza pioggia nessuno rientra: senza pioggia non c'e' prova.
 *
 * CHI NON RIENTRA MAI DA SOLA. Le esclusioni che non dipendono da un pluviometro rotto (MAI_DA_SOLE qui sotto):
 * coordinate corrotte, doppioni, gemelle, la decisione sua su Monte Malanotte. Per un doppione nuovo dimenticato
 * fuori da questa lista c'e' la guardia delle GEMELLE: uguale al decimo a un vicino entro 5 km in quasi tutti i
 * giorni bagnati = doppione, non rientra.
 *
 * L'ESCLUSIONE RESTA A MANO (sua regola): qui si fa solo rientrare. Se una rientrata si riguasta, la ritrova la
 * mail del lunedi' come una stazione qualsiasi.
 *
 * NON CHIAMA NESSUNA FONTE: legge i nostri file. NON manda mail (le mail solo per i problemi): le rientrate stanno
 * nel commit e nel registro del giro.
 *
 * Prova in locale:  PROVA=1 node .github/scripts/rientro-escluse.js        (stampa e basta, non scrive)
 *                   OGGI=2026-12-14 PROVA=1 node ...                         (come se fosse quel giorno)
 *                   DATA_DIR=<cartella> INDICE=<index.html> ...               (dati e liste di un altro posto)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { blocco } = require('./lib-escluse.js');

const RADICE   = path.join(__dirname, '..', '..');
const DATA_DIR = process.env.DATA_DIR || path.join(RADICE, 'data');
const INDICE   = process.env.INDICE || path.join(RADICE, 'index.html');
const PROVA    = process.env.PROVA === '1';
const OGGI     = process.env.OGGI ? new Date(process.env.OGGI + 'T12:00:00Z') : new Date();

const FINESTRA    = 28;     // giorni guardati, fino a ieri
const COPERTURA   = 0.9;    // dato in almeno il 90% dei giorni
const RAGGIO      = 25;     // km dei vicini
const N_VICINI    = 5;
const MIN_VICINI  = 3;      // vicini col dato quel giorno, perche' il giorno faccia testo
const BAGNATO_MM  = 5;      // mediana dei vicini: da qui e' un giorno di pioggia
const MIN_BAGNATI = 5;
const FORTE_MM    = 10;     // almeno un giorno cosi'
const IN_RIGA     = 0.25;   // ogni giorno di pioggia almeno il 25% della mediana
const TOTALE_MIN  = 0.6;    // e sul totale almeno il 60%
const GEMELLA_KM  = 5, GEMELLA_RAP = 0.9, GEMELLA_MIN = 5;

/* ⚠️ MAI DA SOLE: escluse per un motivo che non e' un pluviometro rotto. Passerebbero l'esame (misurano bene),
   ma rimetterle in mappa sarebbe un errore. Una voce nuova di questo tipo va aggiunta QUI, oltre che in index.html. */
const MAI_DA_SOLE = {
  LOMB_ESCLUSE: ['2239', '2206', '2535'],               // coordinate corrotte nell'anagrafe ARPA
  LIGURIA_ESCLUSE: ['PARAN'],                           // Parana: la stessa stazione la porta il SIR (Toscana)
  EMILIA_ESCLUSE: ['5317', '5565', '5566', '5561', '5568', '3080', '3077', '12307',   // gemelle liguri (OMIRL)
                   '3730'],                             // Giralda: due pluviometri nello stesso punto
  PIEMONTE_ESCLUSE: ['MONTE MALANOTTE'],                // esclusa per sempre, decisione sua
  'MH_ESCLUSE.umbria': ['42.60810_12.54280', '42.72426_12.14214'],     // doppioni: S.Gemini, Ponte Adunata
  'MH_ESCLUSE.campania': ['40.78694_14.91222', '40.82944_14.61417'],   // doppioni: Giffoni, Sarno SPM20
};
const mai = (lista, k) => (MAI_DA_SOLE[lista] || []).includes(k);

const fmt = d => d.toISOString().slice(0, 10);
const giorni = [];
for (let i = FINESTRA; i >= 1; i--) giorni.push(fmt(new Date(Date.UTC(OGGI.getUTCFullYear(), OGGI.getUTCMonth(), OGGI.getUTCDate() - i))));
const km = (a, b) => { const R = 6371, r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lon - a.lon) * r;
  const s = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(s)); };
const med = a => { const v = [...a].sort((x, y) => x - y), m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };
const eStima = j => !!j && typeof j.source === 'string' && /open-meteo|icon-2i-gapfill/i.test(j.source);
const eStimaStaz = s => s.om || s.stima || s.rete === 'icon' || (s.src && /open-meteo|bollettino|icon/i.test(s.src));
const d1 = x => x.toFixed(1).replace('.', ',');
const gg = n => n + (n === 1 ? ' giorno' : ' giorni');

// ── 1) Le liste, lette come le legge la mappa ──────────────────────────────────────────────────────────────────
const html = fs.readFileSync(INDICE, 'utf8');
const valuta = t => vm.runInNewContext('(' + t + ')', {}, { timeout: 1000 });
const vere = o => Object.keys(o).filter(k => o[k]);
const cartelle = fs.readdirSync(DATA_DIR, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
const LISTE = [
  { lista: 'LOMB_ESCLUSE', dirs: ['lombardia'] },
  { lista: 'PIEMONTE_ESCLUSE', dirs: ['piemonte'], perNome: true },   // per NOME, come la mappa (var key=s.n)
  { lista: 'LIGURIA_ESCLUSE', dirs: ['liguria'] },
  { lista: 'EMILIA_ESCLUSE', dirs: ['emilia'] },
  { lista: 'TOSCANA_ESCLUSE', dirs: ['toscana'], anchePerNome: true },  // la mappa usa s.id||s.n
  { lista: 'FRIULI_ESCLUSE', dirs: ['friuli-osmer', 'meteohub-friuli'] },
  { lista: 'TRENTINO_ESCLUSE', dirs: ['trentino'] },   // 28/12/2026 (scheda 163)
  { lista: 'FRANCIA_ESCLUSE', dirs: cartelle.filter(d => d.startsWith('francia-')) },
];
const voci = [];   // { lista, reg (solo MH), chiave, dirs, perNome, anchePerNome }
for (const L of LISTE) {
  const b = blocco(html, L.lista);
  if (b == null) { console.warn(`⚠️ ${L.lista} non trovata in index.html: saltata`); continue; }
  for (const k of vere(valuta(b))) voci.push({ ...L, chiave: k });
}
{
  const b = blocco(html, 'MH_ESCLUSE');
  if (b == null) console.warn('⚠️ MH_ESCLUSE non trovata in index.html: saltata');
  else {
    const o = valuta(b);
    for (const reg of Object.keys(o)) if (o[reg] && typeof o[reg] === 'object')
      for (const k of vere(o[reg])) voci.push({ lista: 'MH_ESCLUSE', reg, dirs: ['meteohub-' + reg], chiave: k });
  }
}
const nomeLista = v => v.reg ? `${v.lista}.${v.reg}` : v.lista;

// ── 2) I dati delle 4 settimane, tutte le cartelle ─────────────────────────────────────────────────────────────
const st = new Map();   // dir|id -> { dir, id, n, lat, lon, per: [mm|null] }
/* ⚠️ I giorni in cui la RETE intera e' una stima (file ICON-2I, 18 e 28-29/11/2026 in Puglia) non contano contro
   la stazione: non e' lei a non aver consegnato. Il 9/12 S.Severo cadeva sui 25 giorni su 28 per questo. */
const reali = new Map();   // dir -> [true|false] per giorno: c'e' un file vero della rete
for (const dir of cartelle) {
  reali.set(dir, new Array(giorni.length).fill(false));
  for (let gi = 0; gi < giorni.length; gi++) {
    const f = path.join(DATA_DIR, dir, giorni[gi] + '.json');
    if (!fs.existsSync(f)) continue;
    let j; try { j = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { continue; }
    if (eStima(j) || !Array.isArray(j.stations)) continue;
    reali.get(dir)[gi] = true;
    for (const s of j.stations) {
      if (typeof s.mm !== 'number' || typeof s.lat !== 'number' || typeof s.lon !== 'number' || eStimaStaz(s)) continue;
      const k = dir + '|' + s.id;
      let a = st.get(k);
      if (!a) { a = { dir, id: String(s.id), n: s.n, lat: s.lat, lon: s.lon, per: new Array(giorni.length).fill(null) }; st.set(k, a); }
      a.per[gi] = s.mm;
    }
  }
}
// le stazioni di ogni voce (Friuli: due cartelle; Toscana: id o nome; Piemonte: nome)
function stazioniDi(v) {
  const out = [];
  for (const a of st.values()) {
    if (!v.dirs.includes(a.dir)) continue;
    if (v.perNome ? a.n === v.chiave : (a.id === v.chiave || (v.anchePerNome && a.n === v.chiave))) out.push(a);
  }
  return out;
}
// le escluse non fanno da vicine: uno zero guasto abbasserebbe la mediana e farebbe passare un'altra guasta
const escluseTutte = new Set();
for (const v of voci) for (const a of stazioniDi(v)) escluseTutte.add(a);

// ── 3) L'esame ─────────────────────────────────────────────────────────────────────────────────────────────────
function esame(me) {
  const vero = reali.get(me.dir);   // i giorni in cui la sua rete c'era davvero
  const nVeri = vero.filter(Boolean).length;
  const conDato = me.per.filter((x, i) => x !== null && vero[i]).length;
  if (conDato < nVeri * COPERTURA || nVeri < FINESTRA / 2)
    return { ok: false, perche: `dato in ${conDato} giorni su ${nVeri}` + (nVeri < FINESTRA ? ` (${FINESTRA - nVeri === 1 ? "nell'altro la rete era una stima" : 'negli altri ' + (FINESTRA - nVeri) + ' la rete era una stima'})` : '') };
  const vic = [...st.values()].filter(v => v !== me && !escluseTutte.has(v) && km(me, v) <= RAGGIO)
    .map(v => ({ v, d: km(me, v), cop: v.per.filter((x, i) => x !== null && me.per[i] !== null).length }))
    .filter(o => o.cop >= conDato * 0.8)
    .sort((a, b) => a.d - b.d);
  // guardia delle gemelle: uguale al decimo a un vicino vicinissimo nei giorni bagnati = doppione
  for (const o of vic) {
    if (o.d > GEMELLA_KM) break;
    let pari = 0, tot = 0;
    me.per.forEach((x, i) => { const y = o.v.per[i]; if (x === null || y === null || (x < 1 && y < 1)) return; tot++; if (Math.abs(x - y) < 0.05) pari++; });
    if (tot >= GEMELLA_MIN && pari >= tot * GEMELLA_RAP)
      return { ok: false, perche: `uguale a ${o.v.n} (${o.d.toFixed(1)} km) in ${pari} giorni bagnati su ${tot}: doppione` };
  }
  const cinque = vic.slice(0, N_VICINI);
  if (cinque.length < MIN_VICINI) return { ok: false, perche: `solo ${cinque.length} vicini entro ${RAGGIO} km` };
  const bagnati = [];
  giorni.forEach((g, i) => {
    if (!vero[i]) return;   // la sua rete era una stima: quel giorno non prova niente
    const vv = cinque.map(o => o.v.per[i]).filter(x => x !== null);
    if (vv.length < MIN_VICINI) return;
    const m = med(vv);
    if (m >= BAGNATO_MM) bagnati.push({ g, lei: me.per[i], m });
  });
  const riga = b => b.lei !== null && b.lei >= b.m * IN_RIGA;
  const sordi = bagnati.filter(b => !riga(b));
  const lei = bagnati.reduce((t, b) => t + (b.lei || 0), 0), loro = bagnati.reduce((t, b) => t + b.m, 0);
  const forte = Math.max(0, ...bagnati.map(b => b.m));
  const rap = loro > 0 ? lei / loro : 0;
  const conti = `in riga in ${bagnati.length - sordi.length} giorni di pioggia su ${bagnati.length}, ${Math.round(rap * 100)}% dei vicini, il piu' forte ${d1(forte)} mm`;
  const giu = sordi.map(b => `${b.g.slice(8)}/${b.g.slice(5, 7)} ${b.lei === null ? 'senza dato' : d1(b.lei)} contro ${d1(b.m)}`).join('; ');
  if (bagnati.length < MIN_BAGNATI) return { ok: false, perche: `${gg(bagnati.length)} di pioggia, ne servono ${MIN_BAGNATI}`, conti };
  if (sordi.length) return { ok: false, perche: `fuori riga: ${giu}`, conti };
  if (rap < TOTALE_MIN) return { ok: false, perche: `sul totale ${Math.round(rap * 100)}%, serve il ${TOTALE_MIN * 100}%`, conti };
  if (forte < FORTE_MM) return { ok: false, perche: `nessun giorno da ${FORTE_MM} mm`, conti };
  return { ok: true, conti, vicini: cinque.map(o => `${o.v.n} ${o.d.toFixed(1)} km`).join(', ') };
}

console.log(`Rientro delle escluse: ${voci.length} voci, giorni ${giorni[0]} → ${giorni[giorni.length - 1]}\n`);
const rientrano = [];
for (const v of voci) {
  const etichetta = `${nomeLista(v)} ${v.chiave}`;
  if (mai(nomeLista(v), v.chiave)) { console.log(`  · ${etichetta}: non rientra mai da sola`); continue; }
  const sue = stazioniDi(v);
  if (!sue.length) { console.log(`  · ${etichetta}: nessun dato nelle 4 settimane`); continue; }
  const esiti = sue.map(a => ({ a, e: esame(a) }));
  const ok = esiti.every(x => x.e.ok);
  for (const { a, e } of esiti) console.log(`  ${e.ok ? '✅' : '·'} ${etichetta} «${a.n}» (${a.dir}): ${e.ok ? 'RIENTRA, ' + e.conti : e.perche + (e.conti ? ' (' + e.conti + ')' : '')}`);
  if (ok) rientrano.push({ v, nome: sue[0].n, conti: esiti[0].e.conti, vicini: esiti[0].e.vicini });
}

const out = process.env.GITHUB_OUTPUT;
const scrivi = (k, val) => { if (out) fs.appendFileSync(out, `${k}=${val}\n`); };
if (!rientrano.length) { console.log('\nNessuna rientra.'); scrivi('indice', 'false'); process.exit(0); }
if (PROVA) { console.log(`\nPROVA: ne rientrerebbero ${rientrano.length}, index.html non si tocca.`); scrivi('indice', 'false'); process.exit(0); }

// ── 4) index.html: la voce esce dalla sua lista, al suo posto un commento ──────────────────────────────────────
// Le stringhe fuori dai commenti, con la posizione: per trovare la voce vera e non una sua citazione in un commento.
function stringhe(t) {
  const out = [];
  for (let j = 0; j < t.length; j++) {
    const c = t[j];
    if (c === '/' && t[j + 1] === '/') { const f = t.indexOf('\n', j); j = f < 0 ? t.length : f; continue; }
    if (c === '/' && t[j + 1] === '*') { const f = t.indexOf('*/', j + 2); j = f < 0 ? t.length : f + 1; continue; }
    if (c === "'" || c === '"') { let k = j + 1; while (k < t.length && t[k] !== c) { if (t[k] === '\\') k++; k++; } out.push({ val: t.slice(j + 1, k), da: j, a: k + 1 }); j = k; }
  }
  return out;
}
// la graffa che chiude quella in posizione `da`, saltando stringhe e commenti
function chiude(t, da) {
  let d = 0;
  for (let j = da; j < t.length; j++) {
    const c = t[j];
    if (c === '/' && t[j + 1] === '/') { const f = t.indexOf('\n', j); j = f < 0 ? t.length : f; continue; }
    if (c === '/' && t[j + 1] === '*') { const f = t.indexOf('*/', j + 2); j = f < 0 ? t.length : f + 1; continue; }
    if (c === "'" || c === '"') { let k = j + 1; while (k < t.length && t[k] !== c) { if (t[k] === '\\') k++; k++; } j = k; continue; }
    if (c === '{') d++; else if (c === '}' && --d === 0) return j;
  }
  return -1;
}
const dataIt = fmt(OGGI);
let nuovo = html;
const fatte = [];
for (const r of rientrano) {
  const { v } = r;
  const m = new RegExp('var ' + v.lista + '\\s*=\\s*\\{').exec(nuovo);
  const b = m && blocco(nuovo, v.lista);
  if (!b) { console.warn(`⚠️ ${nomeLista(v)} ${v.chiave}: lista non trovata, salto`); continue; }
  const daB = nuovo.indexOf(b, m.index);
  let da = daB, a = daB + b.length;
  if (v.reg) {   // MH: dentro la sotto-lista della regione
    const t = nuovo.slice(da, a);
    const re = new RegExp("(^|[\\s,{])['\"]?" + v.reg + "['\"]?\\s*:\\s*\\{", 'g');
    let mm, sub = -1;
    while ((mm = re.exec(t))) {
      const p = mm.index + mm[0].length - 1;
      const riga = t.slice(t.lastIndexOf('\n', p) + 1, p);   // la regione non deve stare in un commento
      if (!riga.includes('//')) { sub = p; break; }
    }
    if (sub < 0) { console.warn(`⚠️ ${nomeLista(v)} ${v.chiave}: regione non trovata, salto`); continue; }
    const fine = chiude(t, sub);
    a = da + fine + 1; da = da + sub;
  }
  const t = nuovo.slice(da, a);
  const tok = stringhe(t).find(s => s.val === v.chiave && /^\s*:\s*(?:true|1|!0)\b/.test(t.slice(s.a)));
  if (!tok) { console.warn(`⚠️ ${nomeLista(v)} ${v.chiave}: voce non trovata, salto`); continue; }
  let fineVoce = tok.a + /^\s*:\s*(?:true|1|!0)\b/.exec(t.slice(tok.a))[0].length;
  const dopo = /^[ \t]*,/.exec(t.slice(fineVoce));   // la virgola dopo la voce se ne va con lei
  if (dopo) fineVoce += dopo[0].length;
  const pulita = String(v.chiave).replace(/['"{}*\/\\]/g, ' ');
  const commento = `/* rientrata da sola il ${dataIt} (rientro-escluse.js): era ${pulita} */ `;
  nuovo = nuovo.slice(0, da + tok.da) + commento + nuovo.slice(da + fineVoce);
  fatte.push(r);
}

// ── 5) Controllo prima di scrivere: le liste devono essere quelle di prima MENO le rientrate, e niente altro ────
function chiaviTutte(h) {
  const s = new Set();
  for (const L of LISTE) { const b = blocco(h, L.lista); if (b) for (const k of vere(valuta(b))) s.add(L.lista + ' ' + k); }
  const b = blocco(h, 'MH_ESCLUSE');
  if (b) { const o = valuta(b); for (const reg of Object.keys(o)) if (o[reg] && typeof o[reg] === 'object') for (const k of vere(o[reg])) s.add('MH_ESCLUSE ' + k); }
  return s;
}
const prima = chiaviTutte(html), dopo = chiaviTutte(nuovo);
const attese = new Set([...prima].filter(k => !fatte.some(r => k === r.v.lista + ' ' + r.v.chiave)));
const uguali = attese.size === dopo.size && [...attese].every(k => dopo.has(k));
const crlf = h => (h.match(/\r\n/g) || []).length, lf = h => (h.match(/\n/g) || []).length;
if (!uguali || crlf(nuovo) !== crlf(html) || lf(nuovo) !== lf(html)) {
  console.error('❌ index.html non torna come atteso (liste o fini riga): non scrivo niente.');
  scrivi('indice', 'false');
  process.exit(1);
}
if (!fatte.length) { scrivi('indice', 'false'); process.exit(0); }
fs.writeFileSync(INDICE, nuovo);
const righe = fatte.map(r => `- ${r.nome} (${nomeLista(r.v)}, ${r.v.chiave}): ${r.conti}. Vicini: ${r.vicini}.`);
fs.writeFileSync(path.join(path.dirname(INDICE), 'rientro-commit.txt'),   // accanto a index.html: il workflow lo usa come messaggio del commit
  `Escluse: ${fatte.length === 1 ? 'una rientra da sola' : fatte.length + ' rientrano da sole'} (controllo del lunedi')\n\n` +
  `Giorni ${giorni[0]} → ${giorni[giorni.length - 1]}, in riga coi vicini in tutti i giorni di pioggia.\n\n` +
  righe.join('\n') + '\n\nScritto da .github/scripts/rientro-escluse.js.\n');
console.log(`\nindex.html: ${fatte.length === 1 ? 'una voce tolta' : fatte.length + ' voci tolte'} dalle liste.\n` + righe.join('\n'));
scrivi('indice', 'true');
