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
 * - ⚠️ I VIDEO STANNO SUL SITO, NON SU YOUTUBE (6/12/2026, suo: «io non carico un cazzo» e «cosa metto sul canale dei
 *   funghi questi video?»; il primo giro della pagina li aspettava da YouTube ed e' andato online SENZA video). Il PC li
 *   spinge in piccolo (720p, ~7 MB: Pages accetta file fino a 25 MB) in italia/storico/video/<AAAA-MM>.mp4 (verticale,
 *   telefono) e <AAAA-MM>-largo.mp4 (16:9, PC), con claudio\pioggia-del-mese\video-per-sito.js. Il repo cresce di ~14 MB
 *   al mese. Se un mese non ha il suo mp4, la pagina mostra la copertina ferma e niente riga «Guarda».
 * - Il video in cima e' un <video preload="none"> vero nell'HTML: non scarica niente finche' non si tocca ▶. Quelli
 *   dei mesi precedenti nascono al tocco (copertina lazy fino ad allora). I dati VideoObject NON sono qui ma nella
 *   pagina del video di ogni mese, /italia/storico/<AAAA-MM>/video/ (paginaVideo, 7/12/2026: Google scartava il video
 *   dello storico come «contenuto supplementare»).
 *
 * Uso: node .github/scripts/genera-storico-italia.js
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

// il video del mese sul sito, se il PC l'ha spinto: '/italia/storico/video/2026-11-largo.mp4' oppure null
const mp4 = (m, largo) => {
  const p = `/italia/storico/video/${m}${largo ? '-largo' : ''}.mp4`;
  return fs.existsSync(path.join(RADICE, p)) ? p : null;
};

/* ── LA PAGINA ──────────────────────────────────────────────────────────────────────────────────────────────────── */
const CSS = `
.vm-guarda{display:block;margin:-4px 0 12px;padding:0;border:0;background:none;font:inherit;font-weight:700;font-size:17px;color:var(--blu);cursor:pointer;text-align:left}
.vm-guarda:hover{text-decoration:underline}.vm-guarda small{font-weight:500;color:#5a7192;font-size:15px}
.vm{margin:8px 0 6px}.vm .verdetto{margin:16px 0 0}
.vid{position:relative;width:100%;aspect-ratio:9/16;border-radius:14px;overflow:hidden;background:#0c1a2b;box-shadow:0 4px 18px rgba(15,61,110,.18);border:0;padding:0;display:block}
button.vid{cursor:pointer}
.vid img,.vid video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border:0;background:#0c1a2b}
.vid .via{position:absolute;inset:0;border:0;padding:0;background:none;cursor:pointer;font:inherit}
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
.vm-arch a.c{display:block;text-decoration:none;color:inherit;transition:border-color .15s,box-shadow .15s}
.vm-arch a.c h3{color:var(--blu)}.vm-arch a.c:hover,.vm-arch a.c:focus-visible{border-color:#2f74e8;box-shadow:0 3px 12px rgba(15,61,110,.16)}
.vm-arch a.c:hover h3{text-decoration:underline}.vm-arch .fr{color:#9fb3cc;font-weight:700}
.vm-anno{margin:0;border-bottom:1px solid var(--bordo)}.vm-anno summary{cursor:pointer;font-weight:700;color:var(--blu);font-size:20px;padding:10px 0}.vm-anno[open]{padding-bottom:14px}
.sotto .vm-ultimo{color:var(--blu);font-weight:700}
.vm-vp{margin:8px 0 0;text-align:right;font-size:15px}.vm-vp a{color:var(--blu);font-weight:600}
.vp{position:relative;width:100%;aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:#0c1a2b;box-shadow:0 4px 18px rgba(15,61,110,.18);margin:4px 0 12px}
.vp video{display:block;width:100%;height:100%;object-fit:contain;background:#0c1a2b}
.vp-info{color:#5a7192;font-size:15px;margin:0 0 6px}
.vp-num{display:block;margin:14px 0 6px;padding:12px 16px;border:1px solid var(--bordo);border-radius:12px;background:#fff;color:var(--blu);font-weight:700;text-decoration:none;box-shadow:0 1px 4px rgba(15,61,110,.06)}
.vp-num:hover,.vp-num:focus-visible{border-color:#2f74e8;background:#e6f0fc}
.vp-altri{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:10px 0 4px}
.vp-altri a{display:block;text-decoration:none;color:var(--blu);font-weight:700;font-size:15px}
.vp-altri img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;border-radius:9px;border:1px solid #c9d6e6;background:#e9f0f7;margin-bottom:4px}
.vp-altri a:hover span{text-decoration:underline}.vp-altri a:hover img{border-color:#2f74e8}
@media(max-width:759px){.vm-vp{text-align:center}.vp{border-radius:10px}.vp-altri{grid-template-columns:repeat(2,1fr);gap:10px}.vm-guarda small{display:block;margin-top:2px}.vm-guarda .pt{display:none}.vm .vidbox{width:min(300px,82vw);margin:0 auto}
.vm-reg a{grid-template-columns:76px 1fr 60px 12px;gap:10px}.vm-reg img{width:76px;height:43px}
.vm-arch{gap:8px}.vm-arch .c{padding:5px}.vm-arch h3{font-size:15px}.vm-arch p{font-size:13px}.vm-arch h3 span,.vm-arch p span{display:block}.vm-arch h3 span{font-weight:600;font-size:13px;color:#5a7192}.vm-arch p .fr{display:none}}
`;
/* ⚠️ IL VIDEO SI SCARICA SOLO AL TOCCO (6/12/2026): ~7 MB, li paga solo chi guarda. In cima il <video preload="none">
   c'e' gia' (col ▶ sopra); nei mesi precedenti al tocco la copertina diventa il <video>. Muto: i video non hanno audio,
   e cosi' il play parte anche sui telefoni che lo bloccano. */
const SCRIPT = `<script>
(function(){
  function apri(box){
    if(box.dataset.fatto) return; box.dataset.fatto=1;
    var v=box.querySelector('video');
    if(!v){ v=document.createElement('video'); v.src=box.dataset.mp4; v.poster=box.querySelector('img').src; v.preload='auto'; box.insertBefore(v,box.firstChild); }
    var b=box.querySelector('.via'); if(b) b.remove(); var im=box.querySelector('img'); if(im) im.remove();
    v.muted=true; v.playsInline=true; v.controls=true; v.play();
    try{gtag('event','video_storico',{mese:box.dataset.mese,formato:box.classList.contains('largo')?'largo':'short'})}catch(e){}
  }
  document.querySelectorAll('.vid[data-mp4] .via').forEach(function(b){ b.addEventListener('click',function(){ apri(b.parentNode); }); });
  var g=document.querySelector('.vm-guarda');
  if(g) g.addEventListener('click',function(){
    var v=[].filter.call(document.querySelectorAll('.vm .vid[data-mp4]'),function(x){return x.offsetParent})[0];
    if(v){ v.scrollIntoView({block:'center',behavior:'smooth'}); apri(v); }
  });
})();
</script>`;

/* ⚠️ UNA PAGINA PER MESE (7/12/2026, scheda 152, sue scelte). /italia/storico/ e' la porta: in cima l'ultimo mese.
   Quando arriva il mese dopo, quello di prima va nella SUA pagina, /italia/storico/<AAAA-MM>/, uguale a com'era in cima
   (cambiano solo indirizzo, titolo e briciole). Sotto, «I mesi precedenti» sono schede che portano a quelle pagine,
   niente piu' video piccolo. NOVEMBRE 2026 RESTA COM'ERA (suo: «novembre la lasciamo così»): sotto ha agosto, settembre e
   ottobre coi video piccoli, che non hanno una pagina loro. Da dicembre la lista parte da novembre e cresce di uno al mese:
   in vista gli ultimi 12 (RECENTI), poi «L'archivio» con una tendina per ogni anno finito, come le 20 storico delle
   regioni (genera-pagine-storico.js, scheda 142). Le pagine dei mesi non si cancellano: sono l'archivio. */
const PRIMA_PAGINA = '2026-11';
const RECENTI = 12;
const indirizzo = (m, porta) => porta ? `${SITO}/italia/storico/` : `${SITO}/italia/storico/${m}/`;

function pagina(I, idx = I.mesi.length - 1) {
  const M = I.mesi[idx], mese = M.mese, cm = corto(mese), porta = idx === I.mesi.length - 1, URL = indirizzo(mese, porta);
  const vecchio = mese <= PRIMA_PAGINA;   // novembre 2026: i mesi prima coi video piccoli, come il 6/12
  const regioni = LISTA.map(r => {
    const S = leggi(path.join(STORICO, r.k + '.json')), m = S && S.mesi.find(x => x.mese === mese);
    return m ? { k: r.k, nome: r.nomeTitolo || r.nome, media: m.media } : null;
  }).filter(Boolean).sort((a, b) => b.media - a.media);
  const maxR = regioni.length ? regioni[0].media : 1, asciutta = regioni[regioni.length - 1];
  const ga = da => `onclick="try{gtag('event','apri_mappa',{da:'storico-italia-${da}'})}catch(e){}"`;
  // un riquadro video: in cima il <video> vero (poster = copertina), nei mesi precedenti la copertina che al tocco
  // diventa il video; senza mp4 la copertina ferma
  const video = (m, grande, largo) => {
    const src = mp4(m.mese, largo), cl = `vid ${largo ? 'largo' : 'alto'}`, w = largo ? 'width="1280" height="720"' : 'width="720" height="1280"';
    const alt = `La pioggia di ${nomeMese(m.mese)} in Italia: la mappa del mese intero`;
    const img = `<img src="${copertina(m.mese, largo)}" alt="${alt}" ${w}${grande ? '' : ' loading="lazy"'}>`;
    if (!src) return `<div class="${cl}">${img}</div>`;
    const via = `<button class="via" type="button" aria-label="Guarda il video della pioggia di ${nomeMese(m.mese)} in Italia"><span class="play"></span>`
      + `${grande ? `<span class="eti">${maiusc(corto(m.mese))} giorno per giorno · ${durata(m.giorni || 30)} s</span>` : ''}</button>`;
    if (!grande) return `<div class="${cl}" data-mp4="${src}" data-mese="${m.mese}">${img}${via}</div>`;
    return `<div class="${cl}" data-mp4="${src}" data-mese="${m.mese}"><video src="${src}" poster="${copertina(m.mese, largo)}" preload="none" muted playsinline ${w} title="${alt}"></video>${via}</div>`;
  };
  const conVideo = !!(mp4(mese, true) || mp4(mese, false));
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
  const prima = I.mesi.slice(0, idx).reverse();   // dal piu' recente
  // la scheda che porta alla pagina del mese: la copertina (verticale al telefono, larga al PC), il mese, i mm
  const cop = (m, largo) => `<div class="vid ${largo ? 'largo' : 'alto'}"><img src="${copertina(m.mese, largo)}" alt="La pioggia di ${nomeMese(m.mese)} in Italia: la mappa del mese intero" ${largo ? 'width="1280" height="720"' : 'width="720" height="1280"'} loading="lazy"></div>`;
  const schedaPag = m => `<a class="c" href="${indirizzo(m.mese)}" onclick="try{gtag('event','storico_mese',{mese:'${m.mese}'})}catch(e){}">${cop(m, false)}${cop(m, true)}`
    + `<h3>${corto(m.mese)} <span>${m.mese.slice(0, 4)}</span></h3><p><b>${num(m.media)} mm</b> <span>di media</span> <span class="fr">›</span></p></a>`;
  let archivio = '';
  if (vecchio) {
    archivio = !prima.length ? '' : `<h2>I mesi precedenti</h2>
<p class="nota">Ogni mese il suo video: la pioggia giorno per giorno, poi il mese intero.</p>
<div class="vm-arch">${prima.map(m => `<div class="c">${video(m, false, false)}${video(m, false, true)}<h3>${corto(m.mese)} <span>${m.mese.slice(0, 4)}</span></h3><p><b>${num(m.media)} mm</b> <span>di media</span></p></div>`).join('')}</div>`;
  } else {
    const conPagina = prima.filter(m => m.mese >= PRIMA_PAGINA);
    const anni = [...new Set(conPagina.map(m => m.mese.slice(0, 4)))].filter(a => a < mese.slice(0, 4)).sort();
    archivio = !conPagina.length ? '' : `<h2>I mesi precedenti</h2>
<p class="nota">Ogni mese la sua pagina: il video, le regioni, i pluviometri più bagnati.</p>
<div class="vm-arch">${conPagina.slice(0, RECENTI).map(schedaPag).join('')}</div>`
      + (!anni.length ? '' : `\n<h2>L'archivio</h2>
<p class="nota">Gli anni passati, mese per mese: tocca un anno per aprirlo.</p>
${anni.map(a => `<details class="vm-anno"><summary>${a}</summary><div class="vm-arch">${conPagina.filter(m => m.mese.startsWith(a)).reverse().map(schedaPag).join('')}</div></details>`).join('\n')}`);
  }

  // ⚠️ NIENTE VideoObject qui (7/12/2026): i dati strutturati del video stanno nella sua pagina, paginaVideo() sotto.
  // Qui Google lo scartava («contenuto supplementare»); sotto il video c'e' il link a quella pagina.
  const vp = mp4(mese, true) ? `<p class="vm-vp"><a href="${indVideo(mese)}" onclick="try{gtag('event','video_pagina',{mese:'${mese}'})}catch(e){}">Apri il video nella sua pagina ›</a></p>` : '';

  const BRICIOLA = porta ? [['Mappa pluviometrica', SITO + '/'], ['Storico Italia', null]]
    : [['Mappa pluviometrica', SITO + '/'], ['Storico Italia', indirizzo(null, true)], [maiusc(nomeMese(mese)), null]];
  const titolo = porta ? 'Storico precipitazioni Italia: la pioggia mese per mese'
    : `Pioggia di ${nomeMese(mese)} in Italia: quanto è piovuto, regione per regione`;
  const descr = porta ? `Quanta pioggia è caduta in Italia mese per mese: il video giorno per giorno, la media d'Italia, le regioni e i pluviometri più bagnati, la mappa di ogni regione.`
    : [`Quanta pioggia è caduta in Italia ${aMese(nomeMese(mese))}: ${num(M.media)} mm di media, il video giorno per giorno, le regioni e il pluviometro più bagnato (${M.piuBagnato.n}, ${num(M.piuBagnato.mm)} mm).`,
       `Quanta pioggia è caduta in Italia ${aMese(nomeMese(mese))}: ${num(M.media)} mm di media, il video giorno per giorno, le regioni e i pluviometri più bagnati.`]
      .find(t => t.length <= 160) || `La pioggia di ${nomeMese(mese)} in Italia: ${num(M.media)} mm di media, il video giorno per giorno e le regioni.`;
  const ultimo = I.mesi[I.mesi.length - 1].mese;
  const sotto = porta ? `<b>Quanta pioggia è caduta in Italia, mese per mese</b>: il video del mese giorno per giorno, la media d'Italia, le regioni e i pluviometri più bagnati, da circa ${num(M.stazioni)} pluviometri delle reti regionali. Ogni mese un video nuovo.`
    : `<b>Quanta pioggia è caduta in Italia ${aMese(nomeMese(mese))}</b>: il video giorno per giorno, la media d'Italia, le regioni e i pluviometri più bagnati, da circa ${num(M.stazioni)} pluviometri delle reti regionali. <a class="vm-ultimo" href="${indirizzo(null, true)}">Il mese più recente: ${nomeMese(ultimo)} →</a>`;
  // la data della sitemap: quando la pagina e' cambiata davvero (il mese nuovo dal PC)
  const fine = [ultimoDelMese(mese), M.fatto || ''].sort().pop();
  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${attr(titolo)}</title>
<meta name="description" content="${attr(descr)}">
<link rel="canonical" href="${URL}">
${briciolaJson(BRICIOLA)}
<meta property="og:title" content="${attr(titolo)}">
<meta property="og:description" content="${attr(descr)}">
<meta property="og:image" content="${SITO}${copertina(mese, true)}">
<meta name="twitter:card" content="summary_large_image">
<meta property="og:url" content="${URL}">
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
<p class="sotto">${sotto}</p>
<h2>Quanto è piovuto ${aMese(cm)}</h2>
${conVideo ? `<button class="vm-guarda" type="button">▶ Guarda il video riepilogativo di ${cm} <small><span class="pt">· </span>la pioggia giorno per giorno, in ${durata(M.giorni || 30)} secondi</small></button>\n` : ''}<div class="vm"><div class="vidbox">${video(M, true, false)}${video(M, true, true)}</div>${vp}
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
${conVideo || (vecchio && prima.some(m => mp4(m.mese, true) || mp4(m.mese, false))) ? SCRIPT : ''}
</body>
</html>
`;
}

/* ⚠️ LA PAGINA DEL VIDEO, /italia/storico/<AAAA-MM>/video/ (7/12/2026, scheda 152, suo «procediamo a sistemare»).
   Search Console (scheda GA4 6, 6/12): /italia/storico/ indicizzata, il video NO: «il video non si trova su una pagina
   di visualizzazione», «e' un contenuto supplementare della pagina». Google mette nei risultati video solo i video che
   sono IL contenuto principale della loro pagina, e lo storico e' una pagina di numeri. In piu' vedeva due file diversi:
   il largo nei dati strutturati, il verticale nel <video> che mostra il telefono. Qui: UN solo <video>, il largo 16:9
   anche al telefono, in cima sotto il titolo, e i dati VideoObject con lo STESSO file. Le pagine dello storico tengono
   il loro video per chi guarda, senza VideoObject, e sotto il video portano qui. Una pagina per ogni mese col largo.
   ⚠️ NON sotto /italia/storico/video/: li' ogni indirizzo lo prende la funzione che serve gli mp4 a pezzi
   (functions/italia/storico/video/[file].js). Per agosto-ottobre 2026 /italia/storico/<mese>/ non esiste: va bene. */
const indVideo = m => `${SITO}/italia/storico/${m}/video/`;
const nomeVideo = m => `La pioggia di ${nomeMese(m)} in Italia, giorno per giorno`;
const SCRIPT_VIDEO = `<script>
(function(){ var v=document.querySelector('.vp video'), m=v&&v.dataset.mese, ok;
  if(v) v.addEventListener('play',function(){ if(ok) return; ok=1; try{gtag('event','video_storico',{mese:m,formato:'pagina'})}catch(e){} });
})();
</script>`;

function paginaVideo(I, idx) {
  const M = I.mesi[idx], mese = M.mese, cm = corto(mese), URL = indVideo(mese), src = mp4(mese, true);
  const ultimo = idx === I.mesi.length - 1, conPagina = ultimo || mese >= PRIMA_PAGINA;
  const sec = durata(M.giorni || 30);
  const titolo = `Video: la pioggia di ${nomeMese(mese)} in Italia, giorno per giorno`;
  const descr = [`Il video della pioggia di ${nomeMese(mese)} in Italia, giorno per giorno, in ${sec} secondi: ${num(M.media)} mm di media da circa ${num(M.stazioni)} pluviometri delle reti regionali.`,
    `Il video della pioggia di ${nomeMese(mese)} in Italia, giorno per giorno, in ${sec} secondi: ${num(M.media)} mm di media.`].find(t => t.length <= 160);
  const testo = `La pioggia caduta in Italia ${aMese(nomeMese(mese))}, giorno per giorno, da circa ${num(M.stazioni)} pluviometri delle reti regionali: ${num(M.media)} mm di media, il più bagnato ${M.piuBagnato.n} (${M.piuBagnato.r}) con ${num(M.piuBagnato.mm)} mm.`;
  const ld = `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org', '@type': 'VideoObject',
    name: nomeVideo(mese), description: testo,
    thumbnailUrl: [SITO + copertina(mese, true), SITO + copertina(mese, false)],
    uploadDate: `${M.fatto || ultimoDelMese(mese)}T12:00:00+01:00`, duration: `PT${sec}S`,
    contentUrl: SITO + src
  }).replace(/</g, '\\u003c')}</script>`;
  const BRICIOLA = [['Mappa pluviometrica', SITO + '/'], ['Storico Italia', indirizzo(null, true)], [`Video di ${nomeMese(mese)}`, null]];
  const g = M.giorno, gg = +g.g.slice(8);
  const numeri = conPagina
    ? `<a class="vp-num" href="${indirizzo(mese, ultimo)}">Tutti i numeri di ${nomeMese(mese)}: le regioni, i pluviometri più bagnati, la mappa ›</a>`
    : `<a class="vp-num" href="${indirizzo(null, true)}">Lo storico della pioggia in Italia, mese per mese ›</a>`;
  const altri = I.mesi.filter((m, i) => i !== idx && mp4(m.mese, true)).reverse();
  const altriHtml = !altri.length ? '' : `<h2>Gli altri video</h2>
<div class="vp-altri">${altri.map(m => `<a href="${indVideo(m.mese)}"><img src="${copertina(m.mese, true)}" alt="${attr(nomeVideo(m.mese))}" width="1280" height="720" loading="lazy"><span>${maiusc(nomeMese(m.mese))}</span></a>`).join('')}</div>`;
  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${attr(titolo)}</title>
<meta name="description" content="${attr(descr)}">
<link rel="canonical" href="${URL}">
${briciolaJson(BRICIOLA)}
${ld}
<meta property="og:title" content="${attr(titolo)}">
<meta property="og:description" content="${attr(descr)}">
<meta property="og:image" content="${SITO}${copertina(mese, true)}">
<meta property="og:video" content="${SITO}${src}">
<meta property="og:video:type" content="video/mp4">
<meta property="og:video:width" content="1280">
<meta property="og:video:height" content="720">
<meta name="twitter:card" content="summary_large_image">
<meta property="og:url" content="${URL}">
<meta property="og:type" content="video.other">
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
${testata({ sito: SITO, canale: CANALE, reg: 'toscana', ga: 'storico-italia-video', attiva: 'storico' })}
<main data-fine="${[ultimoDelMese(mese), M.fatto || ''].sort().pop()}">
${briciolaHtml(BRICIOLA)}
<h1>${attr(nomeVideo(mese))}</h1>
<div class="vp"><video src="${src}" poster="${copertina(mese, true)}" controls preload="none" muted playsinline width="1280" height="720" title="${attr(nomeVideo(mese))}" data-mese="${mese}"></video></div>
<p class="vp-info">${sec} secondi · ogni giorno ${aMese(cm).replace(/^ad? /, 'di ')}, poi il mese intero · circa ${num(M.stazioni)} pluviometri</p>
<p>${attr(testo)} Il giorno più piovoso è stato ${(([1, 8, 11].includes(gg) ? "l'" : 'il ') + gg)} ${cm}, con ${num(g.mm, 1)} mm di media in tutta Italia.</p>
${numeri}
${altriHtml}
</main>

<footer>
${navAltre('piogge')}
  Dati: le reti regionali dei pluviometri ·
  <a href="${SITO}/fonti">tutte le fonti e licenze</a> ·
  <a href="https://avventuremicologiche.it">Avventure Micologiche</a><br>
  La mappa copre Italia, Svizzera, Austria, Francia e Slovenia — 5000+ stazioni.
</footer>
${SCRIPT_VIDEO}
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
    scrivi(path.join(RADICE, 'italia', 'storico', 'index.html'), senzaCommenti(pagina(I)), true);
    // le pagine dei mesi passati, da novembre 2026 (l'ultimo mese sta nella porta)
    const pagine = [];
    I.mesi.forEach((m, i) => {
      if (i === I.mesi.length - 1 || m.mese < PRIMA_PAGINA) return;
      scrivi(path.join(RADICE, 'italia', 'storico', m.mese, 'index.html'), senzaCommenti(pagina(I, i)), true);
      pagine.push(m.mese);
    });
    // la pagina del video di ogni mese che ha il video largo (paginaVideo, 7/12/2026)
    const video = [];
    I.mesi.forEach((m, i) => {
      if (!mp4(m.mese, true)) return;
      scrivi(path.join(RADICE, 'italia', 'storico', m.mese, 'video', 'index.html'), senzaCommenti(paginaVideo(I, i)), true);
      video.push(m.mese);
    });
    const M = I.mesi[I.mesi.length - 1];
    console.log(`Storico Italia: ${I.mesi.length} mesi, in cima ${M.mese} (${num(M.media)} mm), video ${mp4(M.mese, true) ? 'sì' : 'NO (manca italia/storico/video/' + M.mese + '-largo.mp4)'}; pagine dei mesi: ${pagine.join(', ') || 'nessuna'}; pagine dei video: ${video.join(', ') || 'nessuna'}.`);
  })().catch(e => { console.error(e); process.exit(1); });
}

module.exports = { pagina, ultimoMeseItalia, aMese };
