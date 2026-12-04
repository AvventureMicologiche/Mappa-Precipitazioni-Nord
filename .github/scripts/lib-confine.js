/**
 * IL CONFINE DI UNA REGIONE: quali pluviometri contano «in Liguria» (libreria comune dal 4/12/2026, scheda 148 quinquies).
 *
 * Prima la regola stava solo in genera-riepiloghi.js (19/10/2026, quarto check B6, sua scelta): le pagine regione
 * contavano solo i pluviometri dentro la regione o a meno di 2 km dal confine. Lo storico (genera-pagine-storico.js,
 * 21/11) non l'aveva presa e metteva in cima alla Liguria di novembre tre pluviometri della Lunigiana toscana (Passo
 * del Cerreto, Novegigola, Minucciano), e ad agosto Bagnone. Adesso la regola e' una sola, qui, e la usano tutti e due.
 *
 * ⚠️ LA REGOLA (4/12/2026, sua scelta «la 2»). Un pluviometro che non sta dentro il poligono della sua regione e' FUORI se:
 *  - sta a piu' di FUORI_KM (2 km) dal confine, oppure
 *  - sta DENTRO UN'ALTRA REGIONE (o uno Stato con il confine qui sotto) a piu' di DENTRO_ALTRA_KM (300 m) dal confine.
 * I 2 km servono ai moli in mare (Trieste, Muggia, Grado, Livorno, San Vincenzo): in mare non c'e' un'altra regione e
 * restano. Ma lasciavano dentro pluviometri a terra di un'altra regione: Novegigola, Parana, Bosco di Rossano (Massa) e
 * Alto (Cuneo) in Liguria; Lago Paduli, Pracchia, Treppio, Piancaldoli, S. Stefano d'Aveto, Alpe Gorreto, Romagnese,
 * Conca 1 e Monte Cerignone in Emilia-Romagna, Conca 2 nelle Marche. A novembre 2026 Lago Paduli era 2° in Emilia.
 * I 300 m tengono i pluviometri sulla linea, dove e' il confine disegnato a sbagliare: Casoni di Suvero 60 m, Passo
 * Valles 40 m, Passo Radici 30 m, Foce a Giovo 10 m. Fra 60 m e 410 m (Alto, il piu' vicino dei veri fuori) non c'e'
 * nessuno: se un giorno serve tararla, la soglia e' qui.
 * Le coordinate sono quelle del giorno piu' recente in cui il pluviometro compare: i giorni si passano dal piu' nuovo.
 */
const fs = require('fs');
const path = require('path');
const { leggi } = require('./lib-giorni.js');

const FUORI_KM = 2;
const DENTRO_ALTRA_KM = 0.3;
const RADICE = path.join(__dirname, '..', '..');

// gli anelli di ogni regione (e Stato), come liste di [lon, lat]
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

// Il pluviometro in (lon, lat) e' fuori dalla regione k? Senza confine (regione sconosciuta) nessuno e' fuori.
function eFuori(k, lon, lat) {
  const anelli = CONFINI[k];
  if (!anelli || !anelli.length || typeof lat !== 'number' || typeof lon !== 'number' || dentro(anelli, lon, lat)) return false;
  const km = kmDalBordo(anelli, lon, lat);
  if (km > FUORI_KM) return true;
  return km > DENTRO_ALTRA_KM && Object.keys(CONFINI).some(o => o !== k && CONFINI[o].length && dentro(CONFINI[o], lon, lat));
}

/* Aggiunge a `fuori` (Set di 'cartella:id') i pluviometri della regione r che stanno fuori dal confine, guardando i
   giorni nell'ordine dato (dal piu' nuovo: vince la posizione piu' recente). `conta`, se c'e', raccoglie i nomi. */
function fuoriConfine(r, giorni, fuori, conta) {
  if (!CONFINI[r.k] || !CONFINI[r.k].length) return fuori;
  const visti = new Set();
  for (const dir of r.dirs) for (const g of giorni) for (const s of leggi(dir, g) || []) {
    const id = dir + ':' + s.id; if (visti.has(id) || typeof s.lat !== 'number') continue; visti.add(id);
    if (eFuori(r.k, s.lon, s.lat)) { fuori.add(id); if (conta) (conta[r.k] = conta[r.k] || []).push(s.n); }
  }
  return fuori;
}

module.exports = { CONFINI, FUORI_KM, DENTRO_ALTRA_KM, dentro, kmDalBordo, eFuori, fuoriConfine };
