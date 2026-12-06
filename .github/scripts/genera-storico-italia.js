#!/usr/bin/env node
/**
 * La pagina «Storico precipitazioni Italia» (/italia/storico/): il video della pioggia del mese.
 *
 * PERCHE' ESISTE (6/12/2026, scheda 150-151, sua scelta). La 149 bis ha fatto un video animato della pioggia di novembre
 * 2026 (heatmap giorno per giorno, Italia intera); lui ha scelto di farne UNO AL MESE e di metterlo su una pagina nuova
 * della famiglia delle 20 /<regione>/storico/, col video in cima come contenuto principale, cosi' Google lo conta come
 * video. Mockup approvato il 6/12 (`claudio\mockup-storico-italia\`).
 *
 * COSA C'E', dall'alto: «Quanto è piovuto a <mese>» con la riga «▶ Guarda il video riepilogativo», il video (al PC il
 * largo 16:9, al telefono lo Short verticale; suo «A, orizzontale»), il riquadro blu coi numeri del mese, «La pioggia di
 * <mese> nella tua regione» (le 20 regioni a barre con la miniatura: al tocco la MAPPA di quel mese della regione; la
 * mappa della pioggia mostra al massimo 3 regioni, quindi niente «tutta Italia»), la riga coi link alle 20 storico, «I
 * mesi precedenti» (ogni mese col suo video), come sono fatti i numeri.
 *
 * DA DOVE VIENE OGNI COSA. Niente fonti, niente calcoli pesanti qui (gira nel giro del mattino):
 * - data/storico/italia.json: una riga per mese, scritta DAL PC dal giro mensile (claudio\pioggia-del-mese\
 *   giro-mensile.js, verso il 2 del mese): media d'Italia, giorno piu' piovoso, pluviometro piu' bagnato = i numeri del
 *   video (la griglia della heatmap, stessa matematica della mappa). Il PC spinge anche le due copertine
 *   (italia/storico/copertine/<AAAA-MM>.webp e -largo.webp, l'ultimo fotogramma).
 * - le regioni: data/storico/<regione>.json, gli stessi numeri delle 20 pagine storico (genera-pagine-storico.js gira
 *   prima di questo); le miniature sono quelle dello storico sul ramo `anteprime`.
 * - i video: li carica LUI su YouTube (Short e video normale, titoli pronti in «12 gg»). Qui si cercano nel feed del
 *   canale (/api/canale, lo stesso della cassetta dei video): titolo con «<mese> <anno>» e «pioggia»/«piovuto»; lo Short
 *   e il largo si distinguono dal campo `short`. Trovati, si scrivono in italia.json e restano (il feed ha solo gli
 *   ultimi 10). Finche' un mese non ha il video, la pagina mostra la copertina ferma.
 * ⚠️ NIENTE MP4 NEL REPO: Cloudflare Pages accetta file fino a 25 MB (un video ne pesa ~44) e il sito e' vicino al tetto
 *   dei 20.000 file. Il video si vede da YouTube (youtube-nocookie), e si carica solo al tocco: la pagina resta leggera.
 *
 * Uso: node .github/scripts/genera-storico-italia.js    (CANALE_URL=<url o file> per le prove col feed finto)
 */
const fs = require('fs');
const path = require('path');
const { REGIONI, ESTERE, SITO, GA_ID, CANALE, scrivi, briciolaJson, briciolaHtml, BRIC_CSS, STILE_BASE, STILE_IERI,
  IERI_GRANDE, navAltre } = require('./genera-pagine-regione.js');
const { STILE_NUOVO, RILIEVO } = require('./lib-pagina-funghi.js');
const { METEO_CSS } = require('./lib-meteo-regione.js');
const { TESTATA_CSS, testata } = require('./lib-testata.js');
const { senzaCommenti } = require('./lib-senza-commenti.js');

const RADICE = path.join(__dirname, '..', '..');
const STORICO = path.join(RADICE, 'data', 'storico');
const FILE_IT = path.join(STORICO, 'italia.json');
const ANTEPRIME = 'https://raw.githubusercontent.com/AvventureMicologiche/Mappa-Precipitazioni-Nord/anteprime';
const CANALE_URL = process.env.CANALE_URL || SITO + '/api/canale';
const LISTA = REGIONI.filter(r => !ESTERE.includes(r.k));
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

const attr = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const num = (x, d = 0) => Number(x).toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' });
const maiusc = s => s[0].toUpperCase() + s.slice(1);
const nomeMese = m => `${MESI[+m.slice(5, 7) - 1]} ${m.slice(0, 4)}`;
const corto = m => MESI[+m.slice(5, 7) - 1];
const aMese = m => (/^a/.test(m) ? 'ad ' : 'a ') + m;   // «ad agosto», «ad aprile», «a ottobre»
const ultimoDelMese = m => { const [a, mm] = m.split('-').map(Number); return `${m}-${String(new Date(a, mm, 0).getDate()).padStart(2, '0')}`; };
const leggi = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
// la durata del video: quella di pioggia-animata.js (1 s, 0,6 s per giorno, 0,6 + 4,2 + 3,4 s di finale, 0,8 s di coda)
const durata = giorni => Math.round(1 + giorni * 0.6 + 0.6 + 4.2 + 3.4 + 0.8);
const copertina = (m, largo) => `/italia/storico/copertine/${m}${largo ? '-largo' : ''}.webp`;

/* ── I LINK DEI VIDEO, DAL FEED DEL CANALE ─────────────────────────────────────────────────────────────────────── */
async function trovaVideo(I) {
  const manca = I.mesi.filter(m => !m.youtube || !m.youtube.short || !m.youtube.largo);
  if (!manca.length) return false;
  let lista = null;
  try {
    if (/^https?:/.test(CANALE_URL)) {
      const r = await fetch(CANALE_URL, { headers: { 'User-Agent': 'genera-storico-italia (giro del mattino)' }, signal: AbortSignal.timeout(10000) });
      if (r.ok) lista = (await r.json()).video;
    } else lista = JSON.parse(fs.readFileSync(CANALE_URL, 'utf8')).video;
  } catch (e) { lista = null; }
  if (!Array.isArray(lista) || !lista.length) { console.log('  feed del canale non raggiungibile: i video mancanti si cercano al prossimo giro'); return false; }
  let nuovi = 0;
  for (const m of manca) {
    const chiave = nomeMese(m.mese);
    m.youtube = m.youtube || {};
    for (const v of lista) {
      const t = String(v.titolo || '').toLowerCase();
      if (!t.includes(chiave) || !/piov|piogg/.test(t) || !/^[\w-]{11}$/.test(v.id || '')) continue;
      const tipo = v.short ? 'short' : 'largo';
      if (m.youtube[tipo]) continue;
      m.youtube[tipo] = v.id; m.youtube['uscita_' + tipo] = v.uscita; nuovi++;
      console.log(`  ${chiave}: trovato il video ${tipo} ${v.id} («${v.titolo}»)`);
    }
  }
  return nuovi > 0;
}

/* ── LA PAGINA ──────────────────────────────────────────────────────────────────────────────────────────────────── */
const CSS = `
.vm-guarda{display:block;margin:-4px 0 12px;padding:0;border:0;background:none;font:inherit;font-weight:700;font-size:17px;color:var(--blu);cursor:pointer;text-align:left}
.vm-guarda:hover{text-decoration:underline}.vm-guarda small{font-weight:500;color:#5a7192;font-size:15px}
.vm{margin:8px 0 6px}.vm .verdetto{margin:16px 0 0}
.vid{position:relative;width:100%;aspect-ratio:9/16;border-radius:14px;overflow:hidden;background:#0c1a2b;box-shadow:0 4px 18px rgba(15,61,110,.18);border:0;padding:0;display:block}
button.vid{cursor:pointer}
.vid img,.vid iframe{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border:0}
.vid .play{position:absolute;left:50%;top:58%;transform:translate(-50%,-50%);width:76px;height:54px;border-radius:14px;background:rgba(220,0,0,.92);display:grid;place-items:center;box-shadow:0 3px 12px rgba(0,0,0,.35)}
.vid .play:after{content:"";border-style:solid;border-width:12px 0 12px 21px;border-color:transparent transparent transparent #fff;margin-left:5px}
.vid .eti{position:absolute;left:0;right:0;bottom:0;padding:26px 12px 11px;background:linear-gradient(transparent,rgba(0,0,0,.72));color:#fff;font-weight:700;font-size:15px;text-align:center}
.vid.largo{aspect-ratio:16/9}.vid.largo .play{top:50%}
@media(min-width:760px){.vid.alto{display:none}}
@media(max-width:759px){.vid.largo{display:none}}
.vm-reg{display:grid;gap:2px;margin:10px 0 4px}
.vm-reg a{display:grid;grid-template-columns:104px 1fr 70px 16px;gap:14px;align-items:center;text-decoration:none;color:inherit;padding:6px 8px;margin:0 -8px;border-radius:10px;transition:background .15s}
.vm-reg img{display:block;width:104px;height:59px;object-fit:cover;border-radius:7px;border:1px solid #c9d6e6;background:#e9f0f7}
.vm-reg .t{display:grid;gap:6px;min-width:0}.vm-reg .n{font-weight:700;color:var(--blu)}
.vm-reg .b{height:14px;background:#eef3f8;border-radius:5px;overflow:hidden}.vm-reg .b i{display:block;height:100%;background:#2f74e8;border-radius:5px}
.vm-reg .v{text-align:right;font-weight:700;white-space:nowrap}
.vm-reg .fr{color:#9fb3cc;font-weight:700;font-size:22px;line-height:1;text-align:right}
.vm-reg a:hover,.vm-reg a:focus-visible{background:#e6f0fc}
.vm-reg a:hover .n{text-decoration:underline}.vm-reg a:hover img{border-color:#2f74e8}
.vm-reg a:hover .b i{background:#1b5fd0}.vm-reg a:hover .fr{color:var(--blu)}
.vm-storici{font-size:15px;line-height:1.8;margin:14px 0 4px}.vm-storici a{color:var(--blu);font-weight:600}
.vm-arch{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:12px 0 4px}
.vm-arch .c{background:#fff;border:1px solid var(--bordo);border-radius:12px;padding:8px;box-shadow:0 1px 4px rgba(15,61,110,.06)}
.vm-arch .vid{border-radius:9px;box-shadow:none}.vm-arch .vid .play{width:52px;height:38px;border-radius:10px}.vm-arch .vid .play:after{border-width:9px 0 9px 15px}
.vm-arch h3{margin:8px 2px 0;font-size:17px;text-transform:capitalize}.vm-arch p{margin:2px 2px 2px;font-size:14px;color:#5a7192}.vm-arch p b{font-weight:600}
@media(max-width:759px){.vm-guarda small{display:block;margin-top:2px}.vm-guarda .pt{display:none}.vm .vidbox{width:min(300px,82vw);margin:0 auto}
.vm-reg a{grid-template-columns:76px 1fr 60px 12px;gap:10px}.vm-reg img{width:76px;height:43px}
.vm-arch{gap:8px}.vm-arch .c{padding:5px}.vm-arch h3{font-size:15px}.vm-arch p{font-size:13px}.vm-arch h3 span,.vm-arch p span{display:block}.vm-arch h3 span{font-weight:600;font-size:13px;color:#5a7192}}
`;
/* ⚠️ IL VIDEO SI CARICA SOLO AL TOCCO (6/12/2026, sua scelta «incorporato leggero»): fino ad allora c'e' la copertina
   nostra (pochi KB); il lettore di YouTube pesa ~1 MB e lo paga solo chi guarda. youtube-nocookie: niente cookie
   finche' non si guarda. Lo stesso bottone vale per il riquadro grande e per i mesi precedenti. */
const SCRIPT = `<script>
(function(){
  function apri(b){
    if(b.dataset.fatto) return; b.dataset.fatto=1;
    var f=document.createElement('iframe');
    f.src='https://www.youtube-nocookie.com/embed/'+b.dataset.yt+'?autoplay=1&playsinline=1&rel=0';
    f.title=b.getAttribute('aria-label'); f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen=true;
    b.innerHTML=''; b.appendChild(f);
    try{gtag('event','video_storico',{mese:b.dataset.mese,formato:b.classList.contains('largo')?'largo':'short'})}catch(e){}
  }
  document.querySelectorAll('button.vid[data-yt]').forEach(function(b){ b.addEventListener('click',function(){ apri(b); }); });
  var g=document.querySelector('.vm-guarda');
  if(g) g.addEventListener('click',function(){
    var v=[].filter.call(document.querySelectorAll('.vm button.vid[data-yt]'),function(x){return x.offsetParent})[0];
    if(v){ v.scrollIntoView({block:'center',behavior:'smooth'}); apri(v); }
  });
})();
</script>`;

function pagina(I) {
  const M = I.mesi[I.mesi.length - 1], mese = M.mese, cm = corto(mese);
  const regioni = LISTA.map(r => {
    const S = leggi(path.join(STORICO, r.k + '.json')), m = S && S.mesi.find(x => x.mese === mese);
    return m ? { k: r.k, nome: r.nomeTitolo || r.nome, media: m.media } : null;
  }).filter(Boolean).sort((a, b) => b.media - a.media);
  const maxR = regioni.length ? regioni[0].media : 1, asciutta = regioni[regioni.length - 1];
  const yt = m => m.youtube || {};
  const idDi = (m, largo) => largo ? (yt(m).largo || yt(m).short) : (yt(m).short || yt(m).largo);
  const ga = da => `onclick="try{gtag('event','apri_mappa',{da:'storico-italia-${da}'})}catch(e){}"`;
  const video = (m, grande, largo) => {
    const id = idDi(m, largo), w = largo ? 'width="960" height="540"' : 'width="540" height="960"';
    const img = `<img src="${copertina(m.mese, largo)}" alt="La pioggia di ${nomeMese(m.mese)} in Italia: la mappa del mese intero" ${w}${grande ? '' : ' loading="lazy"'}>`;
    if (!id) return `<div class="vid ${largo ? 'largo' : 'alto'}">${img}</div>`;
    return `<button class="vid ${largo ? 'largo' : 'alto'}" type="button" data-yt="${id}" data-mese="${m.mese}" aria-label="Guarda il video della pioggia di ${nomeMese(m.mese)} in Italia">`
      + `${img}<span class="play"></span>${grande ? `<span class="eti">${maiusc(cm)} giorno per giorno · ${durata(m.giorni || 30)} s</span>` : ''}</button>`;
  };
  const conVideo = !!(yt(M).short || yt(M).largo);
  const il = n => ([1, 8, 11].includes(+n) ? "l'" : 'il ') + (+n);
  const st = (M.stime || []).map(il);
  const stime = st.length ? ` (${aMese(cm)}: ${st.length === 1 ? st[0] : st.slice(0, -1).join(', ') + ' e ' + st[st.length - 1]})` : '';
  const g = M.giorno, ilGiorno = il(g.g.slice(8)) + ' ' + cm;

  const verdetto = `<div class="verdetto"><div class="si">${maiusc(nomeMese(mese))}</div><div class="gr">${num(M.media)} mm<small>di media in Italia</small></div>`
    + (regioni.length ? `<div class="top">Dove ha piovuto di più: ${regioni.slice(0, 3).map(r => `<b>${attr(r.nome)}</b> ${num(r.media)} mm`).join(', ')}.</div>` : '')
    + `<div class="dett">Il pluviometro più bagnato: <b>${attr(M.piuBagnato.n)} (${attr(M.piuBagnato.r)})</b>, ${num(M.piuBagnato.mm)} mm in un mese. Il giorno più piovoso ${ilGiorno}, con ${num(g.mm, 1)} mm di media in tutta Italia.`
    + (asciutta ? ` La regione più asciutta: ${attr(asciutta.nome)}, ${num(asciutta.media)} mm.` : '') + `</div></div>`;
  const barre = !regioni.length ? '' : `<h2>La pioggia di ${cm} nella tua regione</h2>
<p class="nota">Tocca la tua regione: si apre la mappa di ${cm}, con la pioggia di ogni pluviometro.</p>
<div class="vm-reg">${regioni.map(r => `<a href="${SITO}/?r=${r.k}&amp;da=${mese}-01&amp;a=${ultimoDelMese(mese)}&amp;s=p" title="Apri la mappa di ${cm}: ${attr(r.nome)}" ${ga('regione')}>`
    + `<img src="${ANTEPRIME}/${r.k}-storico-${mese}-mini.webp" loading="lazy" width="640" height="366" alt="La mappa della pioggia di ${cm}: ${attr(r.nome)}" onerror="this.style.visibility='hidden'">`
    + `<span class="t"><span class="n">${attr(r.nome)}</span><span class="b"><i style="width:${Math.max(2, Math.round(r.media / maxR * 100))}%"></i></span></span>`
    + `<span class="v">${num(r.media)} mm</span><span class="fr">›</span></a>`).join('')}</div>
<p class="nota">Media dei pluviometri di ogni regione, gli stessi numeri delle pagine storico.</p>`;
  const storici = `<p class="vm-storici">Lo storico mese per mese di ogni regione: ${LISTA.slice().sort((a, b) => (a.nomeTitolo || a.nome).localeCompare(b.nomeTitolo || b.nome, 'it'))
    .map(r => `<a href="${SITO}/${r.k}/storico/">${attr(r.nomeTitolo || r.nome)}</a>`).join(' · ')}</p>`;
  const prima = I.mesi.slice(0, -1).reverse();
  const archivio = !prima.length ? '' : `<h2>I mesi precedenti</h2>
<p class="nota">Ogni mese il suo video: la pioggia giorno per giorno, poi il mese intero.</p>
<div class="vm-arch">${prima.map(m => `<div class="c">${video(m, false, false)}${video(m, false, true)}<h3>${corto(m.mese)} <span>${m.mese.slice(0, 4)}</span></h3><p><b>${num(m.media)} mm</b> <span>di media</span></p></div>`).join('')}</div>`;

  // i dati strutturati del video in cima (VideoObject): il largo se c'e', se no lo Short
  const idTop = idDi(M, true), largoTop = !!yt(M).largo;
  const usc = (largoTop ? yt(M).uscita_largo : yt(M).uscita_short) || '';
  const videoLd = !idTop ? '' : `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org', '@type': 'VideoObject',
    name: `La pioggia di ${nomeMese(mese)} in Italia, giorno per giorno`,
    description: `La pioggia caduta in Italia ${aMese(nomeMese(mese))}, giorno per giorno, da circa ${num(M.stazioni)} pluviometri delle reti regionali: ${num(M.media)} mm di media, il più bagnato ${M.piuBagnato.n} (${M.piuBagnato.r}) con ${num(M.piuBagnato.mm)} mm.`,
    thumbnailUrl: [SITO + copertina(mese, true), SITO + copertina(mese, false)],
    uploadDate: usc || ultimoDelMese(mese), duration: `PT${durata(M.giorni || 30)}S`,
    embedUrl: `https://www.youtube.com/embed/${idTop}`, url: `https://www.youtube.com/watch?v=${idTop}`
  })}</script>`;

  const BRICIOLA = [['Mappa pluviometrica', SITO + '/'], ['Storico Italia', null]];
  const titolo = 'Storico precipitazioni Italia: la pioggia mese per mese';
  const descr = `Quanta pioggia è caduta in Italia mese per mese: il video giorno per giorno, la media d'Italia, le regioni e i pluviometri più bagnati, la mappa di ogni regione.`;
  // la data della sitemap: quando la pagina e' cambiata davvero (il mese nuovo dal PC, poi i video trovati)
  const fine = [ultimoDelMese(mese), M.fatto || '', (yt(M).uscita_largo || '').slice(0, 10), (yt(M).uscita_short || '').slice(0, 10)].sort().pop();
  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${attr(titolo)}</title>
<meta name="description" content="${attr(descr)}">
<link rel="canonical" href="${SITO}/italia/storico/">
${briciolaJson(BRICIOLA)}
${videoLd}
<meta property="og:title" content="${attr(titolo)}">
<meta property="og:description" content="${attr(descr)}">
<meta property="og:image" content="${SITO}${copertina(mese, true)}">
<meta name="twitter:card" content="summary_large_image">
<meta property="og:url" content="${SITO}/italia/storico/">
<meta property="og:type" content="website">
<!-- Google tag: il config solo sul dominio vero, come nelle pagine regione -->
<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_ID}"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  if (/(^|\\.)avventuremicologiche\\.it$/.test(location.hostname)) {
    gtag('config', '${GA_ID}');
  }
</script>
<style>
${STILE_BASE}
${STILE_NUOVO}
${STILE_IERI}
${RILIEVO}${IERI_GRANDE}${METEO_CSS}${BRIC_CSS}${TESTATA_CSS}${CSS}</style>
</head>
<body>
${testata({ sito: SITO, canale: CANALE, reg: regioni.length ? regioni[0].k : 'toscana', ga: 'storico-italia', attiva: 'storico' })}
<main data-fine="${fine}">
${briciolaHtml(BRICIOLA)}
<h1>${attr(titolo)}</h1>
<p class="sotto"><b>Quanta pioggia è caduta in Italia, mese per mese</b>: il video del mese giorno per giorno, la media d'Italia, le regioni e i pluviometri più bagnati, da circa ${num(M.stazioni)} pluviometri delle reti regionali. Ogni mese un video nuovo.</p>
<h2>Quanto è piovuto ${aMese(cm)}</h2>
${conVideo ? `<button class="vm-guarda" type="button">▶ Guarda il video riepilogativo di ${cm} <small><span class="pt">· </span>la pioggia giorno per giorno, in ${durata(M.giorni || 30)} secondi</small></button>\n` : ''}<div class="vm"><div class="vidbox">${video(M, true, false)}${video(M, true, true)}</div>
${verdetto}</div>
${barre}
${storici}
${archivio}
<div class="noioso">
<h2>Come sono fatti questi numeri</h2>
<p>La media d'Italia è quella della mappa: la pioggia di ogni pluviometro stesa sul territorio, giorno per giorno, poi sommata nel mese; è la stessa del video. Le regioni sono la media dei loro pluviometri, come nelle pagine storico. I pluviometri che la mappa esclude non contano; i giorni in cui una rete era ferma sono coperti da una stima del modello ICON-2I, segnata sulla mappa${stime}. Ogni mese, a mese finito, si aggiunge da solo.</p>
</div>
</main>

<footer>
${navAltre('piogge')}
  Dati: le reti regionali dei pluviometri ·
  <a href="${SITO}/fonti">tutte le fonti e licenze</a> ·
  <a href="https://avventuremicologiche.it">Avventure Micologiche</a><br>
  La mappa copre Italia, Svizzera, Austria, Francia e Slovenia — 5000+ stazioni.
</footer>
${conVideo || prima.some(m => yt(m).short || yt(m).largo) ? SCRIPT : ''}
</body>
</html>
`;
}

// per i rimandi delle altre pagine (genera-pagine-storico.js, genera-ieri-italia.js): l'ultimo mese che ha la pagina
function ultimoMeseItalia() {
  const I = leggi(FILE_IT);
  return I && I.mesi && I.mesi.length ? I.mesi[I.mesi.length - 1].mese : null;
}

if (require.main === module) {
  (async () => {
    const I = leggi(FILE_IT);
    if (!I || !I.mesi || !I.mesi.length) { console.log('Storico Italia: nessun mese in data/storico/italia.json, pagina non scritta.'); return; }
    I.mesi.sort((a, b) => a.mese.localeCompare(b.mese));
    if (await trovaVideo(I)) fs.writeFileSync(FILE_IT, JSON.stringify(I, null, 1) + '\n');
    scrivi(path.join(RADICE, 'italia', 'storico', 'index.html'), senzaCommenti(pagina(I)), true);
    const M = I.mesi[I.mesi.length - 1];
    console.log(`Storico Italia: ${I.mesi.length} mesi, in cima ${M.mese} (${num(M.media)} mm), video ${M.youtube && (M.youtube.short || M.youtube.largo) ? 'sì' : 'non ancora'}.`);
  })().catch(e => { console.error(e); process.exit(1); });
}

module.exports = { pagina, ultimoMeseItalia, trovaVideo, aMese };
