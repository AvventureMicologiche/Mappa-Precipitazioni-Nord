/* L'ANTEPRIMA DEL LIBRO SULLA MAPPA: LA SCHEDA PICCOLA (29/11/2026, scheda Promo libro, mockup approvato da lui).
   Prende il posto dell'anteprima a tutto schermo del 27/11 (vista da 357 persone in due giorni, 2 clic, 287 chiusure).

   COSA FA
   - Una scheda sopra la mappa (al telefono in basso a tutta larghezza, al computer in basso a destra): PRIMA la foto di
     Archie che abbraccia il libro, dopo 2,6 s arriva nell'angolo della foto il libro che gira (come la vetrina del PC).
   - TESTO DAL 5/12/2026 (scheda Promo libro 2, sua scelta «A, recensione»): la prima recensione Amazon, tale e quale.
     Il testo di prima («Questo sito è gratis e senza pubblicità.» / «Regala il nostro libro a un amico…») il 4/12 era
     stato visto da 41 persone: 0 clic, 29 chiusure. ⚠️ È UNA recensione: mai «5 stelle» come media, mai il nome di
     chi l'ha scritta. Se ne arrivano altre, si sceglie insieme a lui quale mostrare.
   - QUANDO: 10 s (con la pagina in vista) dopo la prima analisi, anche partita da un link; senza analisi a 60 s solo al
     telefono (al computer nella vista Italia c'è la vetrina del libro: mai tutte e due, suo 29/11). Non
     mentre la pioggia carica (tetto 30 s), non sopra le Novità o la cassetta dei video, non mentre si scrive.
   - DOVE: SOLO NELLO STORICO (suo, 29/11). Nei boschi (col loro satellite), nel radar e nelle previsioni aspetta che si
     torni allo storico; se è già fuori e si cambia sezione, si nasconde e ricompare al ritorno.
   - OGNI 2 GIORNI (suo, 29/11): localStorage «libroSchedaVista», segnato quando esce davvero. Se non esce, non conta.
   - Mai: browser automatici, dentro un iframe (le pagine funghi incorporano la mappa), con #libro. ?anteprima=1 la fa
     uscire dopo 1,5 s (prove).

   IL PROMEMORIA (solo telefono, suo 29/11): chiusa la scheda con la ×, nel posto sotto la legenda dove al telefono si
   danno il turno il tasto «E nei prossimi giorni? Previsioni» e la pillola, compare «Se ci ripensi, siamo qui.» /
   «La mappa resta gratis lo stesso.» con la copertina e la freccia (→ Amazon). Se ne va alla prossima analisi.

   IL TURNO DELLA PILLOLA AL TELEFONO (suo, 29/11; riscrive window._turnoPillola di index.html):
   - giorno CON la scheda: 1a analisi previsioni (+ scheda, promemoria se chiusa), 2a ancora previsioni, 3a pillola,
     4a previsioni, poi alternanza (pillola sulle dispari dalla 3a);
   - giorno SENZA scheda (vista meno di 2 giorni fa): pillola alla 1a analisi, poi alternanza (dispari = pillola).

   GA4: libro_anteprima (uscita), libro_amazon_anteprima, libro_anteprima_chiusa, libro_promemoria, libro_amazon_promemoria.
   Percorsi ASSOLUTI (/data/vetrine/...): lo stesso index.html è servito anche su /previsioni/ (difetto del check 146 bis:
   col percorso relativo lo script dava 404). Se un'immagine non arriva, la scheda non esce.
   Classi e id col prefisso ul- (il 27/11 l'anteprima si era stirata per classi uguali a quelle della vetrina).
   Da togliere quando finisce la promo: questo file + la riga <script src="/uscita-libro.js"> in fondo a index.html. */
(function () {
  var AMAZON = 'https://www.amazon.it/dp/B0HSZ41P8S';
  var Q = location.search, forza = /[?&]anteprima=1/.test(Q);
  // sessionStorage «uscitaLibroMappa»: la mettono genera-anteprime.js e prove-veloci.js per avere le foto senza scheda
  try { if (!forza && (navigator.webdriver || window.self !== window.top || location.hash === '#libro' || sessionStorage.getItem('uscitaLibroMappa'))) return; } catch (e) { return; }
  function tel() { return innerWidth <= 600; }

  var CHIAVE = 'libroSchedaVista', GIORNI = 2;
  var vistaDaPoco = false;
  try { vistaDaPoco = Date.now() - (+localStorage.getItem(CHIAVE) || 0) < GIORNI * 864e5; } catch (e) {}
  // ⚠️ LA BARRA DI NATALE (17/12/2026, scheda 157, sua scelta «A, come il Corriere»): fino al 31/12 al posto di questa
  // scheda esce la barra rossa di barra-natale.js, nello stesso momento e nello stesso posto, una volta per visita
  // (sessionStorage «barraNataleMappa»); chiusa la barra, al telefono il promemoria come prima. Se la barra è stata
  // chiusa da meno di 24 ore, niente barra e niente scheda. Dopo il 31/12 barra-natale.js non c'è più (BarraNatale
  // non esiste) e torna da sola la scheda. Da togliere dopo: questo ramo e le righe con BARRA qui sotto.
  // ⚠️ DAL 24/12/2026 LA BARRA È QUELLA DEL KINDLE (stesso file, BN.kindle), fino al 31/1/2027: stesso posto e stessi tempi.
  var BN = window.BarraNatale, BARRA = !!BN, KINDLE = BARRA && !!BN.kindle;
  if (BARRA) { vistaDaPoco = !BN.attiva(); try { if (sessionStorage.getItem('barraNataleMappa')) vistaDaPoco = true; } catch (e) {} }

  // il turno della pillola al telefono: lo si rimette anche dopo, nel caso index.html lo riscriva più tardi
  // ⚠️ COL KINDLE «MENO PILLOLA» (suo, 24/12): una analisi su tre la pillola, due su tre il tasto delle Previsioni.
  // Visita con la barra: pillola alla 3a, 6a, 9a; le altre visite: alla 1a, 4a, 7a. Prima era metà e metà (qui sotto).
  var turno = KINDLE
    ? (vistaDaPoco && !forza
      ? function () { var n = window._analisiN || 0; return tel() && n % 3 === 1; }
      : function () { var n = window._analisiN || 0; return tel() && n >= 3 && n % 3 === 0; })
    : vistaDaPoco && !forza
    ? function () { var n = window._analisiN || 0; return tel() && n % 2 === 1; }                 // giorno senza scheda
    : function () { var n = window._analisiN || 0; return tel() && n >= 3 && n % 2 === 1; };     // giorno con la scheda
  function metti() { window._turnoPillola = turno; }
  metti(); document.addEventListener('DOMContentLoaded', metti); addEventListener('load', metti); setTimeout(metti, 3000);
  if (vistaDaPoco && !forza) return;

  var COP = '/data/vetrine/libro-copertina.webp', DORSO = '/data/vetrine/libro-dorso.webp', FOTO = '/data/vetrine/libro-archie-muso.jpg';
  var OCC = 'A funghi con delitto', TIT = 'Ottima lettura';
  var REC = '«Libro bellissimo. Punto di vista particolare e narrativa molto coinvolgente. Complimenti!!!»';
  var VER = 'Recensione su Amazon · acquisto verificato';
  var BTN = 'SCOPRILO SU AMAZON';
  // ⚠️ NATALE (7/12/2026, Promo libro 2): fino al 31/12 la scheda e il promemoria sono rossi con la neve e i campanelli,
  // come la striscia di Natale; dicono «Idea regalo per chi va a funghi» e le 2 valutazioni a 5 stelle (vere: 5,0 su 2 il 6/12).
  // Dopo il 31/12 torna da sola la scheda blu con la recensione. Niente neve sotto il testo: si leggeva male (suo 7/12).
  var NATALE = !KINDLE && Date.now() < Date.parse('2026-12-31T23:59:59+01:00');   // col Kindle (24/12) il Natale finisce
  if (NATALE) { OCC = 'Idea regalo per chi va a funghi'; TIT = 'A funghi con delitto'; REC = 'Un gruppo micologico. Vent’anni di amicizia, troppi segreti e una cena finita male.'; VER = 'Se ami i funghi e i gialli, non&nbsp;perdertelo.'; BTN = 'REGALALO · SU AMAZON'; }
  function conta(n) { try { if (typeof gtag === 'function') gtag('event', n); } catch (e) {} }
  function storico() { var b = document.body.classList; return !b.contains('modo-boschi') && !b.contains('modo-radar') && !b.contains('modo-prev') && !b.contains('sat-on'); }

  var css = document.createElement('style');
  css.textContent =
    '#ul-sch{position:fixed;z-index:1200;box-sizing:border-box;font-family:"Segoe UI",-apple-system,Arial,sans-serif;display:flex;align-items:center;gap:22px;' +
      'padding:14px 16px 15px 14px;background:linear-gradient(160deg,#24507f 0%,#1b3f6e 55%,#15325a 100%);border-radius:13px;box-shadow:0 8px 26px rgba(0,0,0,.38);' +
      'opacity:0;transform:translateY(14px);transition:opacity .5s,transform .5s cubic-bezier(.2,.8,.2,1)}' +
    'body.modo-boschi #ul-sch,body.modo-radar #ul-sch,body.modo-prev #ul-sch,body.sat-on #ul-sch{display:none !important}' +
    '#ul-sch.ul-su{opacity:1;transform:none}#ul-sch.ul-via{opacity:0;transform:translateY(14px);pointer-events:none}' +
    '#ul-sch .ul-x{position:absolute;top:-10px;right:-10px;width:28px;height:28px;border-radius:50%;border:2px solid #fff;background:#1b3f6e;color:#fff;' +
      'font:700 18px/23px Arial,sans-serif;padding:0;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.35);z-index:3}' +
    '#ul-sch .ul-x::before{content:"";position:absolute;inset:-9px}' +
    '#ul-sch .ul-vis{position:relative;flex:none;width:128px;height:186px;display:block}' +
    '#ul-sch .ul-foto{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 50%;border-radius:10px;border:2px solid #ecb91a;' +
      'box-sizing:border-box;box-shadow:0 4px 14px rgba(0,0,0,.45)}' +
    '#ul-sch .ul-lb{position:absolute;right:-14px;bottom:-10px;height:96px;aspect-ratio:5/8;perspective:700px;opacity:0;transform:scale(.4);transform-origin:100% 100%;' +
      'filter:drop-shadow(0 3px 6px rgba(0,0,0,.55));transition:opacity .6s,transform .9s cubic-bezier(.2,.9,.3,1.2)}' +
    '#ul-sch.ul-poi .ul-lb{opacity:1;transform:none}' +
    '@keyframes ulGira{0%,100%{transform:rotateY(42deg) rotateX(3deg)}50%{transform:rotateY(16deg) rotateX(1deg)}}' +
    '#ul-sch .ul-l3{position:absolute;inset:0;transform-style:preserve-3d;transform:rotateY(32deg) rotateX(3deg)}' +
    '@media (prefers-reduced-motion:no-preference){#ul-sch .ul-l3{animation:ulGira 7s ease-in-out infinite}}' +
    '#ul-sch .ul-lf,#ul-sch .ul-ld,#ul-sch .ul-lr{position:absolute;top:0;height:100%}' +
    '#ul-sch .ul-lf{left:0;width:100%;background:#ecb91a url(' + COP + ') center/100% 100% no-repeat;border-radius:1px 2px 2px 1px}' +
    '#ul-sch .ul-lf::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.28) 0,rgba(255,255,255,.18) 2%,rgba(255,255,255,0) 8%,rgba(0,0,0,.12) 100%)}' +
    '#ul-sch .ul-ld{left:0;background:#b98f12 url(' + DORSO + ') center/100% 100% no-repeat;filter:brightness(.7)}' +
    '#ul-sch .ul-lr{left:0;width:100%;background:#b98f12;box-shadow:3px 5px 9px rgba(0,0,0,.45)}' +
    '#ul-sch .ul-dx{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;text-align:left}' +
    '#ul-sch .ul-occ{font-size:11.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#9fc0e6;margin-bottom:6px}' +
    '#ul-sch .ul-rt{display:flex;align-items:center;gap:8px;margin-bottom:5px}' +
    '#ul-sch .ul-st{color:#F7C93A;letter-spacing:2px;font-size:17px;line-height:1;text-shadow:0 1px 0 #0e2747}' +
    '#ul-sch .ul-tit{font:400 24px/1 "Bebas Neue",Impact,sans-serif;letter-spacing:.04em;color:#fff;text-transform:uppercase}' +
    '#ul-sch .ul-q{font-size:15px;line-height:1.36;color:#fff;font-style:italic;text-wrap:pretty}' +
    '#ul-sch .ul-v{font-size:11.5px;color:#9fc0e6;margin:6px 0 11px}#ul-sch .ul-v::before{content:"✓ ";color:#7fd08a;font-weight:700}' +
    '#ul-sch .ul-btn{display:block;box-sizing:border-box;width:100%;padding:9px 8px 10px;color:#1a1a1a;font-size:15px;font-weight:800;letter-spacing:.02em;white-space:nowrap;' +
      'text-decoration:none;border-radius:8px;border:1px solid #C99A0C;background:linear-gradient(#F7C93A,#E3A812);box-shadow:0 3px 0 #A87A06}' +
    '#ul-sch .ul-btn:active{transform:translateY(2px);box-shadow:0 1px 0 #A87A06}' +
    '@media (max-width:600px){#ul-sch{gap:16px;padding:11px 12px 12px 10px}#ul-sch .ul-vis{width:88px;height:128px}#ul-sch .ul-lb{height:68px;right:-10px;bottom:-8px}' +
      '#ul-sch .ul-occ{font-size:10px;margin-bottom:4px}#ul-sch .ul-tit{font-size:19px}#ul-sch .ul-st{font-size:14px}' +
      '#ul-sch .ul-q{font-size:13px;line-height:1.3}#ul-sch .ul-v{font-size:10.5px;margin:4px 0 8px}#ul-sch .ul-btn{font-size:13px;padding:7px 6px 8px}}' +
    // il promemoria del telefono
    'body.ul-prom-on #legend-panel .inv-prev,body.ul-prom-on #channel-pill{display:none !important}' +
    '#ul-prom{display:flex;align-items:center;gap:10px;margin:10px 10px 0;padding:8px 12px 8px 8px;border-radius:12px;text-decoration:none;' +
      'background:linear-gradient(160deg,#24507f 0%,#1b3f6e 55%,#15325a 100%);box-shadow:0 3px 10px rgba(0,0,0,.25);opacity:0;transform:translateY(8px);transition:opacity .5s,transform .5s}' +
    '#ul-prom.ul-su{opacity:1;transform:none}' +
    '#ul-prom img{width:38px;height:54px;object-fit:cover;border-radius:3px;flex:none;box-shadow:0 2px 5px rgba(0,0,0,.4)}' +
    '#ul-prom .ul-pt{flex:1;min-width:0;color:#fff;font:700 17px/1.15 "Segoe UI",Arial,sans-serif}' +
    '#ul-prom .ul-pt small{display:block;font-weight:400;font-size:13.5px;line-height:1.3;opacity:.9;margin-top:2px}' +
    '#ul-prom .ul-pf{color:#F7C93A;font:700 30px/1 Arial,sans-serif;padding-bottom:3px}'
  if (NATALE) css.textContent += '#ul-sch.ul-nat,#ul-prom.ul-nat{background:linear-gradient(160deg,#b3121f 0%,#8f0d19 60%,#6d0a14 100%);box-shadow:0 0 0 2px #f7c93a inset,0 8px 26px rgba(0,0,0,.38)}#ul-sch.ul-nat::after{content:"";position:absolute;left:-14px;top:-18px;width:44px;height:41px;background:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 64 60%27%3E%3Cg stroke=%27%238a5a00%27 stroke-width=%271.6%27 fill=%27%23f7c93a%27%3E%3Cpath transform=%27rotate(-18 24 34)%27 d=%27M12 44c0-13 5-23 12-23s12 10 12 23l4 4H8z%27/%3E%3Cpath transform=%27rotate(18 40 34)%27 d=%27M28 44c0-13 5-23 12-23s12 10 12 23l4 4H24z%27/%3E%3C/g%3E%3Ccircle cx=%2719%27 cy=%2753%27 r=%273.2%27 fill=%27%238a5a00%27/%3E%3Ccircle cx=%2745%27 cy=%2753%27 r=%273.2%27 fill=%27%238a5a00%27/%3E%3Cpath d=%27M32 15c-7-9-17-6-14 1 2 4 9 4 14-1zm0 0c7-9 17-6 14 1-2 4-9 4-14-1z%27 fill=%27%23d61f2c%27 stroke=%27%23fff%27 stroke-width=%271.2%27/%3E%3Cpath d=%27M30 17l-6 12M34 17l6 12%27 stroke=%27%23d61f2c%27 stroke-width=%273%27 stroke-linecap=%27round%27/%3E%3Ccircle cx=%2732%27 cy=%2715.5%27 r=%273.4%27 fill=%27%23d61f2c%27 stroke=%27%23fff%27 stroke-width=%271.2%27/%3E%3C/svg%3E") center/contain no-repeat;transform:rotate(-12deg);filter:drop-shadow(0 2px 2px rgba(0,0,0,.35));pointer-events:none;z-index:3}#ul-sch.ul-nat .ul-occ{color:#ffe08a}#ul-sch.ul-nat .ul-st{text-shadow:0 1px 0 #6d0a14}#ul-sch.ul-nat .ul-st{display:none}#ul-sch.ul-nat .ul-tit{color:#ffe08a}#ul-sch.ul-nat .ul-q{font-style:normal;font-size:16px;line-height:1.4}#ul-sch.ul-nat .ul-v{color:#fff;font-weight:700;font-size:13px}#ul-sch.ul-nat .ul-v::before{content:none}#ul-sch.ul-nat .ul-x{background:#b3121f}@media (max-width:600px){#ul-sch.ul-nat::after{left:-10px;top:-14px;width:34px;height:32px}#ul-sch.ul-nat .ul-q{font-size:14px;line-height:1.35}#ul-sch.ul-nat .ul-v{font-size:12px}}';

  function libro() { var T = Math.max(3, Math.round(176 * 0.625 * 0.088));
    return '<div class="ul-lb"><div class="ul-l3">' +
      '<div class="ul-lr" style="transform:translateZ(' + (-T / 2) + 'px)"></div>' +
      '<div class="ul-ld" style="width:' + T + 'px;transform:translateX(-50%) rotateY(-90deg)"></div>' +
      '<div class="ul-lf" style="transform:translateZ(' + (T / 2) + 'px)"></div></div></div>'; }

  var o, giroColloca;
  function costruisci() {
    o = document.createElement('div'); o.id = 'ul-sch'; if (NATALE) o.className = 'ul-nat';
    o.setAttribute('role', 'complementary'); o.setAttribute('aria-label', 'Il nostro libro');
    o.innerHTML = '<button class="ul-x" aria-label="Chiudi">×</button>' +
      '<a class="ul-vis" href="' + AMAZON + '" target="_blank" rel="noopener"><img class="ul-foto" src="' + FOTO + '" alt="Archie abbraccia il libro">' + libro() + '</a>' +
      '<div class="ul-dx"><div class="ul-occ">' + OCC + '</div>' +
        '<div class="ul-rt"><span class="ul-st" aria-label="5 stelle su 5">★★★★★</span><div class="ul-tit">' + TIT + '</div></div>' +
        '<div class="ul-q">' + REC + '</div><div class="ul-v">' + VER + '</div>' +
        '<a class="ul-btn" href="' + AMAZON + '" target="_blank" rel="noopener">' + BTN + '</a></div>';
    o.querySelector('.ul-x').onclick = function (e) { e.stopPropagation(); chiudi(); };
    o.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { conta('libro_amazon_anteprima'); }); });
    document.body.appendChild(o);
  }
  function chiudi() {
    if (!o) return; conta('libro_anteprima_chiusa'); clearInterval(giroColloca); o.classList.add('ul-via');
    setTimeout(function () { o && o.remove(); o = null; }, 550);
    if (tel()) setTimeout(promemoria, 650);
  }
  function promemoria() {
    var lp = document.getElementById('legend-panel'); if (!lp || document.getElementById('ul-prom')) return;
    // col Kindle (24/12) il promemoria dice l'eBook e porta all'eBook: un link solo, quindi nomina il formato (niente sbagli)
    var a = document.createElement('a'); a.id = 'ul-prom'; a.href = KINDLE ? BN.eBook : AMAZON; a.target = '_blank'; a.rel = 'noopener';
    a.innerHTML = '<img src="' + COP + '" alt=""><span class="ul-pt">' + (KINDLE ? 'Ora anche su Kindle<small>L’eBook a 2,99 €, su Amazon.</small>' : NATALE ? 'Un regalo per chi va a funghi?<small>Il nostro giallo, su Amazon.</small>' : 'Se ci ripensi, siamo qui.<small>La mappa resta gratis lo stesso.</small>') + '</span><span class="ul-pf">›</span>';
    if (NATALE) a.className = 'ul-nat';
    a.addEventListener('click', function () { conta('libro_amazon_promemoria'); });
    var inv = lp.querySelector('.inv-prev'), pill = document.getElementById('channel-pill');
    var prima = inv || (pill && pill.parentNode === lp ? pill : null);
    if (prima) lp.insertBefore(a, prima); else lp.appendChild(a);
    document.body.classList.add('ul-prom-on'); conta('libro_promemoria');
    requestAnimationFrame(function () { requestAnimationFrame(function () { a.classList.add('ul-su'); }); });
    // se ne va alla prossima analisi, poi riprende il giro normale (previsioni / pillola)
    var n0 = window._analisiN || 0, via = setInterval(function () {
      if ((window._analisiN || 0) > n0) { clearInterval(via); a.remove(); document.body.classList.remove('ul-prom-on'); } }, 500);
  }
  function box(sel) { var e = document.querySelector(sel); if (!e) return null; var c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden') return null; var r = e.getBoundingClientRect(); return r.width && r.height ? r : null; }
  // telefono: in basso a tutta larghezza, sopra il tasto delle temperature («ieri») e i crediti; computer: in basso a destra
  function colloca() {
    if (!o) return;
    var s = o.style, H = innerHeight, mapR = box('#map') || { bottom: H }, tq = box('#tq-btn'), leg = box('#legend-panel'), attr = box('.leaflet-control-attribution');
    if (tel()) { s.left = '10px'; s.right = '10px'; s.width = ''; s.bottom = (H - (tq ? tq.top : (leg ? leg.top : mapR.bottom)) + 12) + 'px'; }
    else { s.left = ''; s.right = '14px'; s.width = '452px'; s.bottom = (H - (attr ? attr.top : mapR.bottom) + 12) + 'px';
      s.visibility = box('#channel-logo') ? 'hidden' : ''; }   // computer: se si torna alla vista Italia c'è la vetrina, la scheda si fa da parte
  }

  // la barra di Natale sulla mappa: dove starebbe la scheda (telefono sopra il tasto «ieri», computer sopra i crediti);
  // al computer si fa da parte se si torna alla vista Italia, dove c'è la vetrina del libro
  function postoBarra() {
    var H = innerHeight, mapR = box('#map') || { bottom: H }, tq = box('#tq-btn'), leg = box('#legend-panel'), attr = box('.leaflet-control-attribution');
    if (tel()) return { bottom: H - (tq ? tq.top : (leg ? leg.top : mapR.bottom)) + 12 };
    return { bottom: H - (attr ? attr.top : mapR.bottom) + 12, nascosta: !!box('#channel-logo') };
  }

  function parti() {
    var mancano = BARRA ? 2 : 4, fatto = false, rotto = false;
    function uno() { if (--mancano <= 0) entra(); }
    function carattere() { try { document.fonts.load('400 30px "Bebas Neue"').then(uno, uno); } catch (e) { uno(); } }
    if (!BARRA) { if (!document.getElementById('font-libro')) { var fl = document.createElement('link'); fl.id = 'font-libro'; fl.rel = 'stylesheet'; fl.onload = carattere; fl.onerror = uno;
      fl.href = 'https://fonts.googleapis.com/css2?family=Bebas+Neue&display=swap'; document.head.appendChild(fl); } else carattere(); }
    (BARRA ? [COP, DORSO] : [COP, DORSO, FOTO]).forEach(function (u) { var i = new Image(); i.onload = uno; i.onerror = function () { rotto = true; uno(); }; i.src = u; });
    function entra() {
      if (fatto) return;
      if (rotto) { fatto = true; return; }                       // un'immagine non è arrivata: niente scheda
      if (!storico()) { setTimeout(entra, 1000); return; }      // aspetta che si torni allo storico
      fatto = true;
      if (BARRA) {                                               // fino al 31/1 (Kindle): la barra al posto della scheda
        try { sessionStorage.setItem('barraNataleMappa', '1'); } catch (e) {}
        document.head.appendChild(css);                          // per il promemoria
        BN.apri({ posto: postoBarra, chiusa: function () { if (tel()) setTimeout(promemoria, 650); } });
        return;
      }
      try { if (!forza) localStorage.setItem(CHIAVE, String(Date.now())); } catch (e) {}
      document.head.appendChild(css); costruisci(); colloca(); giroColloca = setInterval(colloca, 700);
      requestAnimationFrame(function () { requestAnimationFrame(function () { o && o.classList.add('ul-su'); }); });
      setTimeout(function () { o && o.classList.add('ul-poi'); }, 2600);      // prima Archie, poi il libro
      conta('libro_anteprima');
    }
    setTimeout(entra, 4000);                                     // i caratteri lenti non la tengono ferma
  }

  var DOPO = 10, TETTO = 30, SENZA = 60;                        // secondi con la pagina in vista
  function libero() {
    var a = document.activeElement;
    if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return false;
    return !document.querySelector('#nv-velo.su, .cas.on');
  }
  function carica() { var s = document.getElementById('map-spinner'); return !!s && s.style.display === 'flex'; }
  function aspetta() {
    var s = 0, da = -1, t = setInterval(function () {
      if (document.visibilityState === 'hidden') return;
      s++;
      if (da < 0 && window._analisiN > 0) da = s;
      // al computer MAI senza analisi (suo, 29/11): nella vista Italia c'è già la vetrina del libro, insieme sarebbero due
      var ora = forza ? s >= 2 : (da >= 0 ? (s - da >= DOPO && (!carica() || s - da >= TETTO)) : (tel() && s >= SENZA));
      if (ora && libero() && storico()) { clearInterval(t); parti(); }
    }, 1000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', aspetta); else aspetta();
  addEventListener('resize', function () { colloca(); });
})();
