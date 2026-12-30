/* LA BARRA DEL LIBRO, ORA KINDLE (24/12/2026, scheda 161). Il file si chiama ancora barra-natale.js apposta: la riga
   <script> sta in tutte le pagine (lib-testata.js) e cambiare nome vorrebbe dire rifarle tutte.
   Storia: barra di Natale rossa dal 17/12 (scheda 157, «A, come il Corriere»), allungata al 31/12 il 24/12 in attesa
   dell'eBook; il 24/12 l'eBook è uscito (B0HXL6Y5ZN, 2,99 €) e la barra è diventata quella del Kindle.
   Mockup in claudio\promo-libro\kindle\mockup.html, approvato da lui il 24/12 («Sì, preparalo»).

   COSA FA
   - Una barra blu (il fondo della vetrina del libro) fissa in fondo allo schermo: a sinistra il giallo che gira, sopra
     il titolo la scritta piccola del testo A o B, il titolo «A funghi con delitto», al computer largo una riga, a destra
     DUE TASTI LARGHI UGUALI: giallo «eBook Kindle 2,99 €» → pagina Kindle, bianco «Cartaceo 10,39 €» → pagina del
     cartaceo (suo «Due tasti subito», 24/12: su Amazon le due pagine non erano ancora collegate, così nessuno sbaglia).
     Il libro e il titolo portano all'eBook. La × la chiude.
   - TEST A/B (suo, 24/12): A «Ora anche su Kindle», B «Il sito è gratis. Sostienilo con un giallo» (sotto i 1200 px
     «Il sito è gratis. Sostienilo», se no va a capo). A OGNI VISITA SI CAMBIA (suo «a ogni visita si cambia»): una
     visita A, la successiva B, la prima a caso; dentro la stessa visita la stessa lettera dappertutto (barra, vetrina,
     pillola). sessionStorage «kindleTesto» = la lettera di questa visita, localStorage «kindleUltimo» = quella della
     visita prima. La stessa funzione sta in index.html (kindleTesto). ?t=a|b la forza (prove).
   - FINO AL 31/1/2027 alle 23:59 (FINE; durata non ancora decisa con lui: fine gennaio era la mia proposta). Dopo non
     fa più niente e tornano da sole le cose di prima: la striscia del libro nelle pagine funghi e nella home, la scheda
     del libro sulla mappa, l'anteprima della home.
   - DOVE: in TUTTE le pagine del sito (la riga <script> sta nella testata, lib-testata.js; le pagine già fatte la
     prendono da barra-natale-pagine.js), sulla mappa (index.html; la fa uscire uscita-libro.js nel momento della sua
     scheda, che quei giorni non esce) e nella home (repo home-page-sito, una COPIA UGUALE di questo file).
   - QUANDO: nelle pagine e nella home 2,5 s dopo l'apertura, a ogni pagina, finché non la si chiude. Chiusa con la ×
     non torna per 24 ore (localStorage «barraKindleChiusa», nuova: chi aveva chiuso quella di Natale la vede; la home
     ha il suo, è un altro dominio).
   - Mai: browser automatici, dentro un iframe (le pagine funghi incorporano la mappa). ?anteprima=1 la fa uscire
     comunque, subito (prove).
   - Le pagine: in fondo alla pagina uno spazio alto come la barra, così il piede si legge ancora. Nelle pagine funghi
     la striscia del libro (.fg-giallo di funghi/fungo-del-mese.js) si nasconde fino a FINE: le due insieme no.

   GA4: la lettera sta nel NOME dell'evento (i parametri nuovi in GA4 vanno registrati a mano, i nomi no), col parametro
   «da» (mappa | home | funghi | pagine): barra_kindle_a / _b (uscita), barra_kindle_a_ebook / _a_carta / _b_ebook /
   _b_carta (clic verso Amazon: libro, titolo e tasto giallo = ebook), barra_kindle_a_chiusa / _b_chiusa; kindle_visita_a /
   _b una volta per visita (chi pesca la lettera, qui o in index.html, la manda).
   ⚠️ PREZZI: quelli che si leggono sulle pagine Amazon (eBook 2,99 € dalla Promo libro 4 il 24/12, cartaceo 10,39 €
   suo del 17/12). Se cambiano, lo dice lui. «Kindle+» è il nome dell'abbonamento sulla pagina Amazon (sue foto, 24/12).
   Classi e id col prefisso bn- (mai nomi generici: la scheda del 27/11 si era stirata per classi uguali alla vetrina).
   Da togliere dopo il 31/1: questo file, la riga in lib-testata.js e nelle pagine (node .github/scripts/
   barra-natale-pagine.js --togli), la riga in index.html e il ramo «BARRA» di uscita-libro.js. */
(function () {
  var FINE = Date.parse('2027-01-31T23:59:59+01:00');
  var PREZZO = '2,99', CARTA = '10,39';   // eBook Kindle e cartaceo (quello che lui legge su Amazon, 17/12)
  var TESTI = { a: { kick: 'Ora anche su Kindle', corto: 'Ora anche su Kindle', riga: 'Il nostro giallo tra i funghi, adesso anche in eBook. Incluso in Kindle+.' },
    b: { kick: 'Il sito è gratis. Sostienilo con un giallo', corto: 'Il sito è gratis. Sostienilo', riga: 'Adesso anche in eBook, su Kindle. Incluso in Kindle+.' } };
  // la lettera di questa visita (vedi «TEST A/B» qui sopra; la stessa funzione in index.html)
  function kindleTesto() {
    var f = (location.search.match(/[?&]t=([ab])/) || [])[1]; if (f) return f;
    try {
      var t = sessionStorage.getItem('kindleTesto'); if (t === 'a' || t === 'b') return t;
      var u = localStorage.getItem('kindleUltimo');
      t = u === 'a' ? 'b' : u === 'b' ? 'a' : (Math.random() < .5 ? 'a' : 'b');
      sessionStorage.setItem('kindleTesto', t); localStorage.setItem('kindleUltimo', t);
      try { if (typeof gtag === 'function') gtag('event', 'kindle_visita_' + t); } catch (x) {}   // una volta per visita, lo manda chi pesca
      return t;
    } catch (e) { return Math.random() < .5 ? 'a' : 'b'; }
  }
  var AMAZON = 'https://www.amazon.it/dp/B0HXL6Y5ZN';  // eBook Kindle (24/12)
  var CARTACEO = 'https://www.amazon.it/dp/B0HSZ41P8S';  // cartaceo: due tasti, uno per formato (suo «Due tasti subito», 24/12)
  var forza = /[?&]anteprima=1/.test(location.search);
  if (Date.now() > FINE && !forza) return;
  var LETTERA = kindleTesto(), T = TESTI[LETTERA];                // dopo FINE niente lettera (e niente kindle_visita)

  var HOME = /(^|\.)avventuremicologiche\.it$/.test(location.hostname) && !/^precipitazioni\./.test(location.hostname)
    || !!document.querySelector('.striscia-libro');            // la home (anche in locale)
  var MAPPA = !HOME && !document.querySelector('header.tB') && !!document.getElementById('map');
  var DA = MAPPA ? 'mappa' : HOME ? 'home' : /^\/funghi(\/|$)/.test(location.pathname) ? 'funghi' : 'pagine';
  var IMG = HOME ? 'immagini/libro/' : '/data/vetrine/';
  var COP = IMG + (HOME ? 'copertina-500.webp' : 'libro-copertina.webp'), DORSO = IMG + (HOME ? 'dorso.webp' : 'libro-dorso.webp');
  var CHIAVE = 'barraKindleChiusa', ORE = 24;

  function conta(n) { try { if (typeof gtag === 'function') gtag('event', 'barra_kindle_' + LETTERA + (n ? '_' + n : ''), { da: DA }); } catch (e) {} }
  function chiusaDaPoco() { try { return Date.now() - (+localStorage.getItem(CHIAVE) || 0) < ORE * 36e5; } catch (e) { return false; } }
  var vietata = false;
  try { vietata = !forza && (navigator.webdriver || window.self !== window.top); } catch (e) { vietata = true; }

  var css = document.createElement('style');
  css.id = 'bn-css';
  css.textContent =
    // fino a FINE la striscia del libro delle pagine funghi lascia il posto alla barra
    '.fg-giallo{display:none !important}' +
    '#bn-barra{position:fixed;left:0;right:0;bottom:0;z-index:9000;box-sizing:border-box;color:#fff;font-family:"Segoe UI",-apple-system,Arial,sans-serif;' +
      'background:linear-gradient(160deg,#24507f 0%,#1b3f6e 55%,#15325a 100%);box-shadow:0 -4px 16px rgba(0,0,0,.28);' +
      'padding-bottom:env(safe-area-inset-bottom);transform:translateY(110%);transition:transform .55s cubic-bezier(.2,.8,.2,1);text-align:left}' +
    '#bn-barra.bn-su{transform:none}#bn-barra.bn-via{transform:translateY(110%)}' +
    '#bn-barra *{box-sizing:border-box}' +
    // sulla mappa: staccata dai bordi e coi bordi tondi, come la scheda del libro che sostituisce
    '#bn-barra.bn-mappa{left:10px;right:10px;z-index:1200;border-radius:12px;padding-bottom:0;box-shadow:0 8px 26px rgba(0,0,0,.38);opacity:0;transform:translateY(14px);transition:opacity .5s,transform .5s cubic-bezier(.2,.8,.2,1)}' +
    '#bn-barra.bn-mappa.bn-su{opacity:1;transform:none}#bn-barra.bn-mappa.bn-via{opacity:0;transform:translateY(14px);pointer-events:none}' +
    'body.modo-boschi #bn-barra.bn-mappa,body.modo-radar #bn-barra.bn-mappa,body.modo-prev #bn-barra.bn-mappa,body.sat-on #bn-barra.bn-mappa{display:none !important}' +
    '#bn-barra .bn-in{display:flex;align-items:center;justify-content:center;gap:38px;height:150px;padding:0 70px}' +
    '#bn-barra .bn-x{position:absolute;top:12px;right:16px;width:36px;height:36px;border:0;margin:0;background:transparent;color:#fff;font:300 38px/36px Arial,sans-serif;cursor:pointer;padding:0;opacity:.9;z-index:2}' +
    '#bn-barra .bn-x::before{content:"";position:absolute;inset:-8px}#bn-barra .bn-x:hover{opacity:1}' +
    '#bn-barra .bn-txt{display:block;min-width:0;color:#fff;text-decoration:none}' +
    '#bn-barra .bn-kick{display:block;font-size:13px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#ffd47a;margin:0 0 4px;line-height:1.3}' +
    '#bn-barra .bn-tit{display:block;margin:0;font:700 44px/1.02 Georgia,"Times New Roman",serif;letter-spacing:-.01em;color:#fff;white-space:nowrap}' +
    '#bn-barra .bn-riga{display:block;font-size:16px;line-height:1.35;margin-top:7px;color:#fff;opacity:.95;max-width:470px}' +
    // il giallo che gira (gli stessi CSS della scheda del libro, uscita-libro.js)
    '#bn-barra .bn-lb{position:relative;display:block;flex:none;height:124px;aspect-ratio:5/8;perspective:700px;filter:drop-shadow(0 5px 8px rgba(0,0,0,.55))}' +
    '@keyframes bnGira{0%,100%{transform:rotateY(42deg) rotateX(3deg)}50%{transform:rotateY(16deg) rotateX(1deg)}}' +
    '#bn-barra .bn-l3{position:absolute;inset:0;transform-style:preserve-3d;transform:rotateY(32deg) rotateX(3deg)}' +
    '@media (prefers-reduced-motion:no-preference){#bn-barra .bn-l3{animation:bnGira 7s ease-in-out infinite}}' +
    '#bn-barra .bn-lf,#bn-barra .bn-ld,#bn-barra .bn-lr{position:absolute;top:0;height:100%}' +
    '#bn-barra .bn-lf{left:0;width:100%;background:#ecb91a url(' + COP + ') center/100% 100% no-repeat;border-radius:1px 2px 2px 1px}' +
    '#bn-barra .bn-lf::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.28) 0,rgba(255,255,255,.18) 2%,rgba(255,255,255,0) 8%,rgba(0,0,0,.12) 100%)}' +
    '#bn-barra .bn-ld{left:0;background:#b98f12 url(' + DORSO + ') center/100% 100% no-repeat;filter:brightness(.7)}' +
    '#bn-barra .bn-lr{left:0;width:100%;background:#b98f12;box-shadow:3px 5px 9px rgba(0,0,0,.45)}' +
    // il prezzo grande e il tasto
    '#bn-barra .bn-giu{display:contents}' +
    '#bn-barra .bn-prezzo{display:flex;align-items:flex-start;color:#f7c93a;font-family:Georgia,"Times New Roman",serif;font-weight:700;line-height:.8;flex:none}' +
    '#bn-barra .bn-prezzo .e{font-size:96px;letter-spacing:-.03em}#bn-barra .bn-prezzo .c{font-size:48px;margin-left:1px;padding-top:5px}' +
    '#bn-barra .bn-prezzo .eu{font-size:34px;margin-left:3px;padding-top:7px}' +
    '#bn-barra .bn-btn{flex:none;display:inline-block;padding:14px 42px;border-radius:4px;background:#f7c93a;color:#111;font-size:24px;font-weight:800;letter-spacing:.03em;' +
      'line-height:1.2;text-decoration:none;box-shadow:0 3px 0 #b8890c;white-space:nowrap}' +
    '#bn-barra .bn-btn:hover{background:#ffd75a}#bn-barra .bn-btn:active{transform:translateY(2px);box-shadow:0 1px 0 #b8890c}' +
    // i due tasti, uno per formato: eBook giallo (la novità), cartaceo bianco, stessa misura
    '#bn-barra .bn-tasti{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:14px;flex:none}' +   // grid: i due tasti larghi uguali
    '#bn-barra .bn-t{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:176px;padding:11px 20px 12px;border-radius:6px;text-decoration:none;line-height:1;white-space:nowrap}' +
    '#bn-barra .bn-t .f{font-size:13px;font-weight:800;letter-spacing:.12em;text-transform:uppercase}' +
    '#bn-barra .bn-t .p{font:700 44px/1 Georgia,"Times New Roman",serif;letter-spacing:-.02em;margin-top:5px}' +
    '#bn-barra .bn-t .s{font-size:12px;font-weight:600;margin-top:5px;opacity:.75}' +
    '#bn-barra .bn-tk{background:#f7c93a;color:#111;box-shadow:0 3px 0 #b8890c}#bn-barra .bn-tk:hover{background:#ffd75a}' +
    '#bn-barra .bn-tc{background:#fff;color:#15325a;box-shadow:0 3px 0 #9fb2c8}#bn-barra .bn-tc:hover{background:#eef3f9}' +
    '#bn-barra .bn-t:active{transform:translateY(2px);box-shadow:0 1px 0 rgba(0,0,0,.3)}' +
    '@media (max-width:1199px){#bn-barra .bn-tasti{gap:12px}#bn-barra .bn-t{min-width:150px;padding:10px 16px 11px}#bn-barra .bn-t .p{font-size:36px}}' +
    '@media (max-width:899px){#bn-barra .bn-tasti{gap:10px}#bn-barra .bn-t{min-width:0;padding:8px 14px 9px}#bn-barra .bn-t .f{font-size:10.5px;letter-spacing:.08em}#bn-barra .bn-t .p{font-size:27px;margin-top:4px}#bn-barra .bn-t .s{display:none}}' +
    '@media (max-width:720px){#bn-barra .bn-tasti{flex:1;gap:8px}#bn-barra .bn-t{flex:1;padding:7px 6px 8px;border-radius:5px}#bn-barra .bn-t .f{font-size:9.5px;letter-spacing:.06em}#bn-barra .bn-t .p{font-size:21px;margin-top:3px}}' +
    '@media (max-height:500px) and (min-width:560px){#bn-barra .bn-tasti{flex:none;gap:8px}#bn-barra .bn-t{flex:none;padding:6px 12px 7px}#bn-barra .bn-t .f{font-size:9.5px}#bn-barra .bn-t .p{font-size:22px;margin-top:3px}#bn-barra .bn-t .s{display:none}}' +
    // computer piccolo e tablet: via la riga, poi tutto più piccolo
    '#bn-barra .bn-kc{display:none}' +'@media (max-width:1199px){#bn-barra .bn-riga{display:none}#bn-barra .bn-kl{display:none}#bn-barra .bn-kc{display:inline}#bn-barra .bn-in{gap:28px;padding:0 44px}#bn-barra .bn-tit{font-size:32px}' + '#bn-barra .bn-prezzo .e{font-size:78px}#bn-barra .bn-prezzo .c{font-size:39px;padding-top:4px}#bn-barra .bn-prezzo .eu{font-size:28px;padding-top:6px}#bn-barra .bn-btn{padding:13px 30px;font-size:22px}}' +
    // 900-959 px (30/12/2026, scheda 164): il tasto «Cartaceo» arrivava sotto la × e sotto la sua zona del tocco (sulla mappa,
    // larga 20 px meno, fino a 930): gli spazi e la × di sotto i 900, così un tocco sul tasto non chiude la barra
    '@media (min-width:900px) and (max-width:959px){#bn-barra .bn-in{gap:18px}#bn-barra .bn-x{top:6px;right:8px}}' +
    '@media (max-width:899px){#bn-barra .bn-in{gap:18px;height:112px;padding:0 52px 0 20px}#bn-barra .bn-lb{height:92px}#bn-barra .bn-kick{font-size:11.5px;letter-spacing:.1em}' +
      '#bn-barra .bn-tit{font-size:28px}#bn-barra .bn-prezzo .e{font-size:60px}#bn-barra .bn-prezzo .c{font-size:30px;padding-top:3px}#bn-barra .bn-prezzo .eu{font-size:22px;padding-top:4px;margin-left:2px}' +
      '#bn-barra .bn-btn{font-size:18px;padding:11px 22px}#bn-barra .bn-x{top:6px;right:8px}}' +
    // telefono: su due righe, il libro a sinistra
    '@media (max-width:720px){#bn-barra .bn-in{display:grid;grid-template-columns:58px 1fr;grid-template-rows:auto auto;column-gap:16px;row-gap:8px;height:auto;padding:12px 30px 12px 16px;justify-content:stretch;align-items:center}' +
      '#bn-barra .bn-lb{grid-row:1 / span 2;height:92px;justify-self:center}#bn-barra .bn-kick{font-size:10.5px;letter-spacing:.1em;margin-bottom:2px}' +
      '#bn-barra .bn-tit{font-size:min(23px,6vw)}#bn-barra .bn-giu{display:flex;align-items:center;gap:14px}' +
      '#bn-barra .bn-prezzo .e{font-size:44px}#bn-barra .bn-prezzo .c{font-size:22px;padding-top:2px}#bn-barra .bn-prezzo .eu{font-size:16px;padding-top:3px;margin-left:2px}' +
      '#bn-barra .bn-btn{padding:9px 16px;font-size:16px}#bn-barra .bn-x{top:3px;right:2px;width:28px;height:28px;font-size:28px;line-height:28px}}' +
    '@media (max-width:400px){#bn-barra .bn-kick{font-size:10px;letter-spacing:.05em}}' +   // a 360 sulla mappa (barra larga 340) «GIALLO» andava a capo
    // telefono girato: una riga sola e bassa, se no copre un terzo dello schermo
    '@media (max-height:500px) and (min-width:560px){#bn-barra .bn-in{display:flex;height:84px;gap:18px;padding:0 50px 0 18px}#bn-barra .bn-lb{grid-row:auto;height:68px}' +
      '#bn-barra .bn-kick{font-size:10.5px;margin-bottom:2px}#bn-barra .bn-tit{font-size:26px}#bn-barra .bn-riga{display:none}#bn-barra .bn-giu{display:contents}' +
      '#bn-barra .bn-prezzo .e{font-size:46px}#bn-barra .bn-prezzo .c{font-size:23px;padding-top:2px}#bn-barra .bn-prezzo .eu{font-size:17px;padding-top:3px;margin-left:2px}' +
      '#bn-barra .bn-btn{padding:9px 18px;font-size:16px}#bn-barra .bn-x{top:4px;right:6px;width:30px;height:30px;font-size:30px;line-height:30px}}';
  (document.head || document.documentElement).appendChild(css);

  function libro() {
    return '<a class="bn-lb" href="' + AMAZON + '" target="_blank" rel="noopener" aria-label="A funghi con delitto su Amazon"><span class="bn-l3">' +
      '<span class="bn-lr" style="transform:translateZ(-4px)"></span>' +
      '<span class="bn-ld" style="width:8px;transform:translateX(-50%) rotateY(-90deg)"></span>' +
      '<span class="bn-lf" style="transform:translateZ(4px)"></span></span></a>';
  }

  var o, spazio, giro, opz = {};
  function apri(op) {
    if (o || vietata || (chiusaDaPoco() && !forza) || (Date.now() > FINE && !forza)) return false;
    opz = op || {};
    o = document.createElement('div'); o.id = 'bn-barra'; if (MAPPA) o.className = 'bn-mappa';
    o.setAttribute('role', 'complementary'); o.setAttribute('aria-label', 'Il nostro libro, ora anche su Kindle');
    o.innerHTML = '<button class="bn-x" type="button" aria-label="Chiudi">×</button><div class="bn-in">' + libro() +
      '<a class="bn-txt" href="' + AMAZON + '" target="_blank" rel="noopener"><span class="bn-kick"><span class="bn-kl">' + T.kick + '</span><span class="bn-kc">' + T.corto + '</span></span>' +
        '<span class="bn-tit">A funghi con delitto</span>' +
        '<span class="bn-riga">' + T.riga + '</span></a>' +
      '<span class="bn-giu"><span class="bn-tasti">' +
        '<a class="bn-t bn-tk" href="' + AMAZON + '" target="_blank" rel="noopener" data-f="ebook"><span class="f">eBook Kindle</span><span class="p">' + PREZZO + ' €</span><span class="s">su Amazon</span></a>' +
        '<a class="bn-t bn-tc" href="' + CARTACEO + '" target="_blank" rel="noopener" data-f="cartaceo"><span class="f">Cartaceo</span><span class="p">' + CARTA + ' €</span><span class="s">su Amazon</span></a>' +
      '</span></span></div>';
    o.querySelector('.bn-x').onclick = function (e) { e.stopPropagation(); chiudi(); };
    o.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { conta(a.getAttribute('data-f') === 'cartaceo' ? 'carta' : 'ebook'); }); });
    document.body.appendChild(o);
    if (!MAPPA) { spazio = document.createElement('div'); spazio.id = 'bn-spazio'; spazio.setAttribute('aria-hidden', 'true'); document.body.appendChild(spazio); }
    colloca(); giro = setInterval(colloca, 700);
    requestAnimationFrame(function () { requestAnimationFrame(function () { o && o.classList.add('bn-su'); }); });
    conta('');
    return true;
  }
  // sulla mappa il posto lo dice uscita-libro.js (quello della sua scheda); nelle pagine solo lo spazio in fondo
  function colloca() {
    if (!o) return;
    if (opz.posto) { var p = opz.posto() || {}; o.style.bottom = (p.bottom || 0) + 'px'; o.style.visibility = p.nascosta ? 'hidden' : ''; }
    if (spazio) spazio.style.height = o.offsetHeight + 'px';
  }
  function chiudi() {
    if (!o) return;
    conta('chiusa'); clearInterval(giro);
    try { if (!forza) localStorage.setItem(CHIAVE, String(Date.now())); } catch (e) {}
    o.classList.add('bn-via');
    var x = o, s = spazio; o = null; spazio = null;
    setTimeout(function () { x.remove(); s && s.remove(); }, 600);
    if (opz.chiusa) opz.chiusa();
  }

  // per uscita-libro.js (la mappa): BarraNatale.attiva() dice se la barra uscirà, apri() la fa uscire; kindle = c'è il
  // Kindle (per il promemoria del telefono e il turno della pillola)
  window.BarraNatale = { kindle: true, eBook: AMAZON, lettera: LETTERA, attiva: function () { return !vietata && (forza || (Date.now() <= FINE && !chiusaDaPoco())); }, apri: apri };
  addEventListener('resize', colloca);

  if (MAPPA) return;                                            // sulla mappa aspetta uscita-libro.js
  function parti() {
    var s = 0, t = setInterval(function () {
      if (document.visibilityState === 'hidden') return;
      if (++s >= (forza ? 1 : 5)) { clearInterval(t); apri(); }
    }, 500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', parti); else parti();
})();
