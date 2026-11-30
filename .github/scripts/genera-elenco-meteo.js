#!/usr/bin/env node
/**
 * L'ELENCO DELLE PAGINE METEO PER /previsioni/ (30/11/2026, scheda 148, suo «Sì, 1 e 2»).
 *
 * PERCHE'. Per Google /previsioni/ era la mappa della pioggia con un altro titolo: testo uguale alla radice al 96% e
 * nessun link alle 124 pagine /meteo/ (analisi-148\RESOCONTO.md). La Function functions/previsioni/index.js legge
 * questo elenco e lo mette nella striscia in fondo alla mappa, al posto delle pagine funghi della radice.
 *
 * Scrive data/elenco-meteo.json: le regioni nell'ordine della striscia funghi, ognuna con le sue valli
 * (meteo/<valle>/) e i suoi paesi (meteo/<regione>/<paese>/). Il nome viene dall'H1 della pagina, la regione della
 * valle dal blocco dati della pagina ("slug":…,"reg":…). Nessuna data dentro: il file cambia solo se cambiano le pagine.
 *
 * Uso: node .github/scripts/genera-elenco-meteo.js   (lo richiama anche scriviSitemap di genera-sitemap.js)
 */
const fs = require('fs');
const path = require('path');

const RADICE = path.join(__dirname, '..', '..');
const ORDINE = ['lombardia', 'piemonte', 'valledaosta', 'liguria', 'emilia', 'veneto', 'friuli', 'trentino', 'altoadige',
  'toscana', 'umbria', 'marche', 'lazio', 'abruzzo', 'molise', 'campania', 'puglia', 'basilicata', 'calabria', 'sicilia', 'sardegna'];
const NOMI = { valledaosta: "Valle d'Aosta", altoadige: 'Alto Adige', emilia: 'Emilia-Romagna' };
const nomeReg = k => NOMI[k] || k.charAt(0).toUpperCase() + k.slice(1);

function nomeDa(file) {
  const m = /<h1>Meteo ([^<:]+)/.exec(fs.readFileSync(file, 'utf8'));
  return m ? m[1].trim() : null;
}

function scriviElencoMeteo() {
  const MZ = path.join(RADICE, 'meteo');
  if (!fs.existsSync(MZ)) return 0;
  const per = {};
  const metti = (reg, tipo, u, n) => { (per[reg] = per[reg] || { valli: [], paesi: [] })[tipo].push({ u, n }); };
  let tot = 0;
  for (const d of fs.readdirSync(MZ).sort()) {
    const f = path.join(MZ, d, 'index.html');
    if (fs.existsSync(f)) {   // una valle
      const h = fs.readFileSync(f, 'utf8');
      const reg = (/"slug":"[^"]+","reg":"([^"]+)"/.exec(h) || [])[1], n = nomeDa(f);
      if (reg && n) { metti(reg, 'valli', `/meteo/${d}/`, n); tot++; }
    } else if (fs.statSync(path.join(MZ, d)).isDirectory()) {   // una regione coi suoi paesi
      for (const s of fs.readdirSync(path.join(MZ, d)).sort()) {
        const g = path.join(MZ, d, s, 'index.html');
        const n = fs.existsSync(g) && nomeDa(g);
        if (n) { metti(d, 'paesi', `/meteo/${d}/${s}/`, n); tot++; }
      }
    }
  }
  const coll = (a, b) => a.n.localeCompare(b.n, 'it');
  const regioni = Object.keys(per).sort((a, b) => (ORDINE.indexOf(a) + 1 || 99) - (ORDINE.indexOf(b) + 1 || 99))
    .map(k => ({ k, nome: nomeReg(k), valli: per[k].valli.sort(coll), paesi: per[k].paesi.sort(coll) }));
  const testo = JSON.stringify({ totale: tot, regioni }, null, 1) + '\n';
  const out = path.join(RADICE, 'data', 'elenco-meteo.json');
  if (!fs.existsSync(out) || fs.readFileSync(out, 'utf8') !== testo) fs.writeFileSync(out, testo, 'utf8');
  return tot;
}

module.exports = { scriviElencoMeteo };
if (require.main === module) console.log(`Elenco meteo: ${scriviElencoMeteo()} pagine in data/elenco-meteo.json`);
