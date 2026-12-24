#!/usr/bin/env node
/**
 * LA BARRA DI NATALE DEL LIBRO NELLE PAGINE GIA' FATTE (17/12/2026, scheda 157).
 * Le pagine nuove la prendono dalla testata (BARRA_NATALE in lib-testata.js); questo scrive la STESSA riga, nello
 * stesso posto (dentro <header class="tB">, prima di </header>), in tutte le pagine che hanno la testata, cosi' un
 * giro dei generatori non cambia niente. Rilanciarlo non la raddoppia.
 *   node .github/scripts/barra-natale-pagine.js          mette la riga
 *   node .github/scripts/barra-natale-pagine.js --togli  la toglie (dopo il 31/1/2027, insieme a BARRA_NATALE = '')
 * Rispetta i fini riga di ogni file (guida e fonti sono CRLF).
 */
const fs = require('fs'), path = require('path');
const RADICE = path.join(__dirname, '..', '..');
const RIGA = '  <script src="/barra-natale.js" defer></script>';
const togli = process.argv.includes('--togli');
const SALTA = new Set(['.git', 'node_modules', 'data', 'functions', 'netlify', 'lib', 'tessere-boschi', '.github']);

function giro(dir, fuori) {
  for (const n of fs.readdirSync(dir, { withFileTypes: true })) {
    if (n.isDirectory()) { if (!SALTA.has(n.name)) giro(path.join(dir, n.name), fuori); }
    else if (n.name.endsWith('.html')) fuori.push(path.join(dir, n.name));
  }
  return fuori;
}

let cambiate = 0, gia = 0, senza = 0;
for (const f of giro(RADICE, [])) {
  const h = fs.readFileSync(f, 'utf8');
  const a = h.indexOf('<header class="tB">');
  if (a < 0) { senza++; continue; }
  const z = h.indexOf('</header>', a);
  if (z < 0) throw new Error(f + ': testata senza </header>');
  const testa = h.slice(a, z), ha = testa.includes('/barra-natale.js');
  const nl = h[z - 1] === '\n' && h[z - 2] === '\r' ? '\r\n' : '\n';
  let nuovo;
  if (togli) {
    if (!ha) { gia++; continue; }
    nuovo = h.slice(0, a) + testa.replace(nl + RIGA, '') + h.slice(z);
    if (nuovo.slice(a, nuovo.indexOf('</header>', a)).includes('/barra-natale.js')) throw new Error(f + ': non riesco a togliere la riga');
  } else {
    if (ha) { gia++; continue; }
    if (!testa.endsWith(nl)) throw new Error(f + ': prima di </header> non c\'e\' un a capo');
    nuovo = h.slice(0, z - nl.length) + nl + RIGA + h.slice(z - nl.length);
  }
  fs.writeFileSync(f, nuovo);
  cambiate++;
}
console.log((togli ? 'tolta da ' : 'messa in ') + cambiate + ' pagine; ' + gia + (togli ? ' non l\'avevano' : ' l\'avevano gia\'') + '; ' + senza + ' senza testata');
