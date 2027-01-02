/* Il fungo del mese (21/11/2026, scheda 141). Una o più specie per mese.
   Una sezione uguale in TUTTE le pagine funghi (zona, paese, /funghi/): la specie del mese, una descrizione riassunta
   da Wikipedia e i video del canale su quella specie, più un richiamo in cima alla pagina che porta giù alla sezione.
   I video NON sono legati ai posti: chi legge in Sardegna vede gli stessi video di chi legge in Piemonte, anche se da
   lui quel fungo non c'è (scelta sua). Mai video diversi per zona: farebbero capire dove raccoglie.
   ⚠️ Nella descrizione NIENTE zone vocate (suo, 21/11/2026), anche se Wikipedia le elenca.
   Il mese è quello di CHI LEGGE: un mese senza voce qui sotto = niente sezione e niente richiamo. Per aggiungere un
   mese basta una voce qui, alzare ?v= in .github/scripts/lib-fungo-mese.js e rifare le pagine.
   Il testo arriva col JavaScript apposta: lo stesso testo scritto in 1.100 pagine sarebbe un doppione per Google.
   Copertine: quelle di YouTube (i.ytimg.com), nessuna chiamata alle fonti dei dati.
   Per vedere un altro mese: ?fungomese=11 */
(function () {
  // Ogni mese: una o più specie. Con due specie il titolo va al plurale («I funghi del mese»), ognuna ha il suo
  // sottotitolo, copertina e descrizione; i video stanno tutti insieme sotto (scelta sua, 21/11/2026: dicembre col
  // tartufo bianco e il nero pregiato, due video per uno).
  // ⚠️ descrizioni dalla voce di Wikipedia, coi termini della micologia (peridio, gleba, ipogeo…): lui vuole un testo
  // scientifico, non parole a orecchio. Niente misure e niente zone vocate (suo, 21/11/2026)
  var BIANCO = { nome: 'tartufo bianco', lat: 'Tuber magnatum', aut: 'Pico', foto: 'chKmM1sLzhs',
      testo: '<p>Fungo ipogeo e micorrizico, della famiglia delle Tuberaceae. Il corpo fruttifero si '
        + 'sviluppa interrato, da pochi centimetri fino a oltre un metro di profondità, in simbiosi con latifoglie '
        + 'quali pioppo, tiglio, querce (cerro, rovere, roverella), salice, nocciolo e carpino. Predilige terreni '
        + 'argillosi e marnoso-calcarei, spesso lungo i corsi d’acqua; matura da fine estate all’inverno.</p>'
        + '<p>Il peridio è liscio, di colore giallo ocra o giallo-oliva, talvolta grigio-verdastro. La gleba è bianca e '
        + 'marmorizzata; con la maturazione si macchia di rossastro. L’odore è intenso e caratteristico. '
        + 'Le spore sono ovoidali e reticolate, gialle in massa.</p>'
        + '<p>Commestibile, è tra i funghi più pregiati; si consuma crudo, affettato sottilmente. La ricerca si fa '
        + 'con il cane, nei periodi fissati dai calendari regionali.</p>' };
  var NERO = { nome: 'tartufo nero pregiato', lat: 'Tuber melanosporum', aut: 'Vittad.', foto: 'VsFqrrwGcpw',
      testo: '<p>Fungo ipogeo e micorrizico, della famiglia delle Tuberaceae. Vive in simbiosi soprattutto con '
        + 'roverella e leccio, ma anche con carpino nero e nocciolo; predilige terreni sedimentari ben drenati, '
        + 'brecciosi e molto calcarei. Inizia a svilupparsi a settembre e matura in pieno inverno, da dicembre '
        + 'all’inizio di marzo.</p>'
        + '<p>Il peridio è nero, talvolta con sfumature ferruginose, coperto di verruche piramidali con l’apice '
        + 'depresso. La gleba è nero-bruna con riflessi violacei o '
        + 'rossicci, attraversata da venature biancastre fitte e sottili. Le spore sono nere in massa e spinulate.</p>'
        + '<p>Commestibile, ritenuto di qualità ottima. La ricerca si fa con il cane, nei periodi fissati dai '
        + 'calendari regionali.</p>' };
  // il bianchetto (28/11/2026, scheda 144 ter): dalla voce Wikipedia «Tuber borchii», senza misure né zone
  var BIANCHETTO = { nome: 'tartufo bianchetto', lat: 'Tuber borchii', aut: 'Vittad.', foto: 'LpLnFd-X5pI',
      testo: '<p>Detto anche marzuolo, è un fungo ipogeo e micorrizico della famiglia delle Tuberaceae. Il corpo '
        + 'fruttifero è globoso o subgloboso, senza orifizi né cavità. Cresce in simbiosi con conifere e latifoglie '
        + 'quali querce in special modo leccio, carpino nero, carpino, tiglio; matura in inverno, da gennaio a marzo.</p>'
        + '<p>Il peridio è sottile, liscio e pruinoso, biancastro, giallo-marrone chiaro o giallo-rossastro. La gleba '
        + 'è bruno-violacea o bruno-rossastra, marmorizzata da vene biancastre e bianco-rossicce. L’odore è intenso e '
        + 'agliaceo. Le spore sono ellissoidali o subglobose, finemente alveolate-reticolate, giallo-brune in massa.</p>'
        + '<p>Commestibile, ritenuto di discreta qualità. Si distingue dal tartufo bianco pregiato per l’odore '
        + 'agliaceo, il periodo di maturazione e l’ornamentazione delle spore. La ricerca si fa con il cane, nei '
        + 'periodi fissati dai calendari regionali.</p>' };
  // il dormiente (1/1/2027, scheda 164, suo: febbraio = «l'hygrophorus marzuolus o dormiente o marzuolo più il
  // bianchetto»): dalla voce Wikipedia «Hygrophorus marzuolus», senza misure né zone. Copertina = quella del video lungo
  // del 2026 («Maledetti dormienti»), in maxresdefault come gennaio
  var DORMIENTE = { nome: 'dormiente', lat: 'Hygrophorus marzuolus', aut: '(Fr.) Bres.', foto: 'xcMY_mYYiV0', fotoQ: 'maxresdefault',
      testo: '<p>Conosciuto come dormiente o marzuolo, è un fungo della famiglia delle Hygrophoraceae. Cresce in gruppi '
        + 'numerosi, spesso nascosto sotto il fogliame o gli aghi di conifera, di preferenza nei boschi misti; compare a '
        + 'fine inverno, subito dopo il disgelo, e più in alto dura fino alla primavera inoltrata.</p>'
        + '<p>Il cappello, prima convesso poi aperto, ha il margine ondulato; è carnoso, sodo e liscio, non igrofano né '
        + 'viscoso, di colore dal bianco al grigio. Le lamelle, bianche poi grigiastre, sono fitte e ventricose, poi '
        + 'spaziate, decorrenti sul gambo. Il gambo è pieno e carnoso, bianco o grigio satinato, pruinoso verso l’alto. '
        + 'La carne è bianca, spessa ma tenera, grigiastra sotto la cuticola; l’odore è lieve e gradevole. Le spore sono '
        + 'ellittiche, bianche in massa.</p>'
        + '<p>Commestibile, da molti considerato eccellente; è molto ricercato per la sua precocità. Il nome viene dal '
        + 'latino <i>marzuolus</i>, «di marzo», il mese in cui compare.</p>' };
  function con(o, x) { var r = {}, k; for (k in o) r[k] = o[k]; for (k in x) r[k] = x[k]; return r; }
  var MESI = {
    11: { quando: 'novembre', specie: [BIANCO], cerca: 'tartufo bianco',
      video: [
        ['Amc9fHriz9g', 'TARTUFO BIANCO PREGIATO: AGGIORNAMENTO DI NOVEMBRE'],
        ['bq8tyRNS6JI', 'TARTUFO BIANCO PREGIATO: AGGIORNAMENTO FINE OTTOBRE'],
        ['m84Y1jb-r80', 'TARTUFO BIANCO: IL LAGOTTO ARCHIE A CACCIA DOPO LA PIOGGIA'],
        ['mN2aw83PHwE', 'Apertura tartufo bianco col lagotto: illusione e realtà']
      ] },
    // dicembre (suo, 21/11/2026): PRIMA il nero pregiato, POI il bianco, in testi, descrizioni e video; nero = i due link suoi; bianco = i due video sul bianco con più visualizzazioni
    // (al 21/11: 97.045 e 19.119). La copertina del bianco qui è un'altra, per non ripetere un video della fila sotto.
    // ⚠️ copertine: MAI una con scritto un altro mese («Tartufi a gennaio» a dicembre: suo «che cazzo la metti?»).
    // Il nero a dicembre: fotogramma a 3/4 dello short «fa troppo freddo» (i tartufi sul telo), ritagliato al centro
    // con `fondo` (scelta sua, versione B, 21/11/2026)
    12: { quando: 'dicembre', specie: [con(NERO, { foto: 'VsFqrrwGcpw', fondo: 'url(https://i.ytimg.com/vi/VsFqrrwGcpw/maxres3.jpg) 50% 72%/316% auto' }), con(BIANCO, { foto: 'Amc9fHriz9g' })], cerca: 'tartufo',
      video: [
        ['B8LSnSkYLfA', 'TARTUFO NERO A MILANO E\' POSSIBILE?'],
        ['VsFqrrwGcpw', 'TARTUFO NERO PREGIATO Portami a casa #@#!!! fa troppo freddo'],
        ['chKmM1sLzhs', 'ALLA RICERCA DEL TARTUFO BIANCO: 2 GIORNI A CACCIA CON ARCHIE'],
        ['mN2aw83PHwE', 'Apertura tartufo bianco col lagotto: illusione e realtà']
      ] },
    // gennaio (suo, 28/11/2026, scheda 144 ter): PRIMA il bianchetto, POI il nero pregiato. Bianchetto = i due link suoi,
    // copertina = quella del primo video sui bianchetti (scelta sua). Nero = i due video scelti da me, che lui ha tenuto.
    // Copertina del nero «Tartufi a gennaio»: qui il mese scritto è quello giusto. Copertine in maxresdefault: nella
    // hqdefault «Tartufi a gennaio» esce tagliata in alto
    1: { quando: 'gennaio', specie: [con(BIANCHETTO, { fotoQ: 'maxresdefault' }), con(NERO, { foto: '9Z_veF7-hg0', fotoQ: 'maxresdefault' })], cerca: 'tartufo',
      video: [
        ['LpLnFd-X5pI', 'Tartufo Bianchetto Liguria prima uscita della stagione'],
        ['pI3Rd1P57rw', 'TARTUFO BIANCHETTO: ARCHIE CONTRO I CINGHIALI IN LIGURIA!'],
        ['9Z_veF7-hg0', 'Tartufo Nero Pregiato e Bianchetto aggiornamento fine Gennaio 2025'],
        ['8cOim_oSi_8', 'TARTUFO NERO PREGIATO ULTIMA USCITA FOLLE']
      ] },
    // febbraio (suo, 1/1/2027, scheda 164): PRIMA il dormiente, POI il bianchetto. Dormiente = il corto e il lungo del
    // 2026 (suo). Bianchetto = video di al massimo 2 anni e diversi da gennaio (suo): il corto del 2026 più visto e
    // l'unico lungo rimasto (inizio 2025); copertina = quella del lungo, così non ripete gennaio. Titoli senza posti.
    // Il dormiente non è un tartufo: «Tutti i video» qui sono due link (`tutti`), la ricerca del canale con due parole
    // insieme non trova niente
    2: { quando: 'febbraio', specie: [DORMIENTE, con(BIANCHETTO, { foto: 'YAkq2G0k5VE', fotoQ: 'maxresdefault' })],
      tutti: [['Tutti i video sul dormiente', 'dormienti'], ['Tutti i video sul bianchetto', 'bianchetto']],
      video: [
        ['Qa-Pde4Kgak', 'Dormienti il fungo più dispettoso di tutti Hygrophorus Marzuolus'],
        ['xcMY_mYYiV0', 'DORMIENTI Che fatica trovarli! Marzuoli in Liguria con Archie'],
        ['Zp0rNMgGGWA', 'Tartufo Bianchetto 60 secondi di fantastica Liguria!!!!'],
        ['YAkq2G0k5VE', 'Asparagi Selvatici e Tartufo Bianchetto in Liguria è quasi primavera']
      ] }
  };
  var q = /[?&]fungomese=(\d+)/.exec(location.search);
  var f = MESI[q ? +q[1] : new Date().getMonth() + 1]; if (!f) return;
  var giu = document.getElementById('fungo-mese'), su = document.getElementById('fungo-mese-su');
  if (!giu) return;
  var piu = f.specie.length > 1;
  var maiu = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  var elenca = function (a) { return a.length > 1 ? a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1] : a[0]; };
  var yt = function (id, q) { return 'https://i.ytimg.com/vi/' + id + '/' + (q || 'mqdefault') + '.jpg'; };
  var clic = function (p) { return 'onclick="try{gtag(\'event\',\'click_youtube\',{pulsante:\'' + p + '\'})}catch(e){}"'; };
  var css = '.fdm-inv{font-size:16px;margin-top:10px;line-height:1.5}.fdm-inv a{color:#fff;font-weight:700;text-decoration:underline}'
    + '.fdm-stag{display:block;margin-top:6px;padding-top:6px;border-top:1px solid rgba(27,63,110,.15)}.fdm-stag a{color:var(--blu,#1b3f6e);font-weight:700}'
    + '.fdm-su{margin:12px 0 4px;font-size:16px;line-height:1.5}.fdm-su a{color:var(--blu,#1b3f6e);font-weight:700}'
    + '.fdm-et{display:inline-block;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;background:var(--verde,#2e7d32);color:#fff;border-radius:4px;padding:2px 7px;margin-right:8px;vertical-align:2px}'
    + '.fdm{margin-top:36px;scroll-margin-top:12px}'
    // il titolo: GRANDE, sul carattere della pagina, con una fascia di colore sotto (lui, 21/11/2026: «è un titolo,
    // scrivilo grande»; il serif NO, «quel carattere lo odio»). Verde come l etichetta «Fungo del mese» (lui: «non blu come i bottoni, fai verde»)
    // il titolo CENTRATO in altezza nella fascia e il mese più piccolo in cima, nel margine sopra (suo, 28/11/2026, scheda
    // 144 ter): il mese sta fuori dal flusso (absolute), così sopra e sotto il titolo restano 22px uguali
    + '.fdm-testa{position:relative;text-align:center;margin:0 0 20px;padding:22px 16px;border-radius:12px;background:linear-gradient(#43a047,#2e7d32 55%,#256b29);box-shadow:0 5px 0 #1b5e20,0 8px 14px rgba(0,0,0,.25);color:#fff}'
    + '.fdm-mese{position:absolute;left:0;right:0;top:5px;font-size:11px;line-height:13px;font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:#d7efd8}'
    + '.fdm h2{font-size:40px;font-weight:900;line-height:1;margin:0;color:#fff;text-transform:uppercase;white-space:nowrap;letter-spacing:.01em;text-shadow:0 1px 0 #1b5e20,0 2px 0 #1b5e20,0 3px 0 #174f1b,0 4px 0 #134517,0 6px 8px rgba(0,0,0,.35)}'
    + '.fdm-prem{font-size:18px;line-height:1.5;margin:0 0 14px}'
    + '.fdm-desc{overflow:hidden}'
    + '.fdm-foto{float:left;width:300px;aspect-ratio:16/9;height:auto;object-fit:cover;border-radius:10px;margin:4px 18px 10px 0;display:block}'
    + '.fdm-desc p{margin:0 0 10px;font-size:16px;line-height:1.6}'
    + '.fdm h3{color:var(--blu-scuro,#123252);font-size:18px;margin:18px 0 10px}'
    + '.fdm h3.fdm-sp{font-size:22px;margin:22px 0 10px;padding-bottom:6px;border-bottom:2px solid var(--bordo,#d0d8e8)}.fdm h3.fdm-sp i{font-weight:400;color:#555;font-size:17px}'
    + '.fdm-vid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}'
    + '.fdm-vid a{display:block;text-decoration:none;color:#222}'
    + '.fdm-pre{position:relative;aspect-ratio:16/9;border-radius:8px;overflow:hidden;background:#ddd}'
    + '.fdm-pre img{width:100%;height:100%;object-fit:cover;display:block}'
    + '.fdm-pre:after{content:"";position:absolute;left:50%;top:50%;width:46px;height:32px;margin:-16px 0 0 -23px;border-radius:9px;background:rgba(220,0,0,.88)}'
    + '.fdm-pre:before{content:"";position:absolute;left:50%;top:50%;margin:-7px 0 0 -4px;border-left:13px solid #fff;border-top:7px solid transparent;border-bottom:7px solid transparent;z-index:1}'
    + '.fdm-vid span{display:block;font-size:14px;line-height:1.35;margin-top:6px;font-weight:600}'
    + '.fdm-tutti{display:inline-block;margin-top:14px;font-size:15px;font-weight:700;color:var(--blu,#1b3f6e)}.fdm-tutti:not(:last-child){margin-right:28px}'
    + '.fdm-fonte{font-size:13px;color:#777;margin-top:10px}.fdm-fonte a{color:#777}'
    + '@media(max-width:600px){.fdm-foto{float:none;width:100%;margin:0 0 12px}}'
    + '@media(max-width:483px){.fdm-testa{padding:19px 12px}.fdm-mese{font-size:10px;line-height:12px;top:4px}.fdm-prem{font-size:17px}'
    + '.fdm-vid{grid-template-columns:1fr 1fr;gap:10px}.fdm-vid span{font-size:13px}}';
  // il richiamo: d'inverno dentro il riquadro della pausa, prima di «Da marzo…» (suo, 21/11/2026); in stagione una riga
  // sotto la riga di stagione
  var st, inv = document.documentElement.classList.contains('funghi-inverno') && document.getElementById('fungo-mese-inv');
  var giuLink = elenca(f.specie.map(function (s) { return 'il <a href="#fungo-del-mese">' + s.nome + ' (<i>' + s.lat + '</i>)</a>'; }));
  var frase = piu ? 'I funghi del mese sono ' : 'Il fungo del mese è ';
  if (inv) inv.innerHTML = '<div class="fdm-inv">' + frase + giuLink + '.</div>';
  // in stagione: la stessa frase DENTRO il riquadro della riga di stagione (#stagione), sotto il suo testo, come d'inverno
  // (suo, 21/11/2026: l'etichetta verde a parte «è messa lì a caso, dobbiamo integrarla meglio»)
  else if ((st = document.getElementById('stagione')) && st.style.display === 'block' && st.innerHTML)
    st.insertAdjacentHTML('beforeend', '<span class="fdm-stag">' + frase + giuLink + '.</span>');
  // mesi senza riga di stagione: etichetta verde «Fungo del mese» + link (versione D, 21/11/2026)
  else if (su) su.innerHTML = '<div class="fdm-su"><span class="fdm-et">' + (piu ? 'Funghi del mese' : 'Fungo del mese') + '</span>' + giuLink.replace(/^il /, '') + '</div>';
  var v = f.video.map(function (x) {
    return '<a href="https://youtu.be/' + x[0] + '" target="_blank" rel="noopener" ' + clic('fungo-mese') + '><div class="fdm-pre">'
      + '<img src="' + yt(x[0]) + '" alt="" loading="lazy" width="320" height="180"></div><span>' + x[1] + '</span></a>';
  }).join('');
  var nomi = elenca(f.specie.map(function (s) { return 'il <b>' + s.nome + '</b> (<i>' + s.lat + '</i> ' + s.aut + ')'; }));
  var schede = f.specie.map(function (s) {
    return (piu ? '<h3 class="fdm-sp">' + maiu(s.nome) + ' <i>' + s.lat + '</i></h3>' : '')
      + '<div class="fdm-desc"><a href="https://youtu.be/' + s.foto + '" target="_blank" rel="noopener" ' + clic('fungo-mese-copertina') + '>'
      + (s.fondo
        // un fotogramma di uno short (verticale, con le bande nere dentro l'immagine): si ritaglia il centro come sfondo
        ? '<span class="fdm-foto" role="img" aria-label="' + maiu(s.nome) + '" style="background:#333 ' + s.fondo + '"></span></a>'
        : '<img class="fdm-foto" src="' + yt(s.foto, s.fotoQ || 'hqdefault') + '" alt="' + maiu(s.nome) + '" width="480" height="270" loading="lazy"></a>')
      + s.testo + '</div>';
  }).join('');
  var sul = elenca(f.specie.map(function (s) { return s.nome; })).replace(' e ', ' e sul ');
  giu.innerHTML = '<style>' + css + '</style>'
    + '<section class="fdm" id="fungo-del-mese"><div class="fdm-testa"><div class="fdm-mese">' + f.quando + '</div><h2>'
    + (piu ? 'I funghi del mese' : 'Il fungo del mese') + '</h2></div>'
    + '<p class="fdm-prem">Sul territorio italiano ' + (piu ? 'i funghi di ' + f.quando + ' sono ' : 'il fungo di ' + f.quando + ' è ') + nomi + '.</p>'
    + schede
    + '<h3>I nostri video sul ' + sul + '</h3><div class="fdm-vid">' + v + '</div>'
    // `tutti` (febbraio 2027): più link, uno per specie; senza, il link unico di sempre
    + (f.tutti || [['Tutti i video sul ' + (piu ? 'tartufo' : f.specie[0].nome), f.cerca]]).map(function (t) {
      return '<a class="fdm-tutti" href="https://www.youtube.com/@avventuremicologiche/search?query=' + encodeURIComponent(t[1])
        + '" target="_blank" rel="noopener" ' + clic('fungo-mese') + '>' + t[0] + ' →</a>';
    }).join('') + '</section>';
  // ⚠️ niente riga «Descrizione riassunta da Wikipedia» sotto la sezione: tolta su sua richiesta (21/11/2026)
  // il titolo MAIUSCOLO che riempie tutta la fascia (lui: «scrivi maiuscolo, riempi gli spazi»): si misura e si
  // allarga il carattere finché la scritta occupa la larghezza della fascia, a ogni cambio di larghezza
  var h = giu.querySelector('.fdm h2');
  function riempi() {
    if (!h) return;
    var w = (h.parentNode.clientWidth - 32) * 0.55; if (w <= 0) return;   // «un po' meno», poi «più piccola tutta la fascia», «ancora più piccolo e fallo 3d»: 55%, fascia in rilievo come i bottoni
    h.style.fontSize = '100px';
    h.style.fontSize = Math.max(22, Math.min(110, Math.floor(100 * w / h.scrollWidth))) + 'px';
  }
  riempi(); addEventListener('resize', riempi);
})();

/* ---------- La striscia gialla del libro nelle pagine funghi (28/11/2026, scheda «Promo libro») ----------
   Come la striscia della home (sua scelta, al posto del riquadro bocciato): in cima alla pagina, sopra la testata, porta dritta ad Amazon.
   Una sola riga di codice qui per tutte le 1.100 pagine funghi, nessuna pagina da rigenerare. Classi fg- (mai nomi
   generici). Si spegne da sola dopo FINE_LIBRO. Con la × si chiude e non torna per 7 giorni (localStorage fgLibroChiusa). GA4: libro_amazon_funghi, libro_striscia_chiusa. */
(function () {
  var AMAZON = 'https://www.amazon.it/dp/B0HSZ41P8S', FINE_LIBRO = Date.parse('2027-03-31T23:59:59+02:00');
  // ⚠️ NATALE (7/12/2026, Promo libro 2, mockup approvato il 1/12 in promo-libro/natale/): fino al 31/12 la striscia e' rossa
  // con neve, alberello e campanelli e dice «Idea regalo per chi va a funghi». Dopo torna da sola quella gialla di sempre.
  var NATALE = Date.now() < Date.parse('2026-12-31T23:59:59+01:00');
  if (Date.now() > FINE_LIBRO || window.self !== window.top) return;
  var testa = document.querySelector('header.tB');   // SOPRA la testata, in cima alla pagina (sua scelta, 28/11)
  if (!testa || document.querySelector('.fg-striscia')) return;
  try { var chiusa = +localStorage.getItem('fgLibroChiusa'); if (chiusa && Date.now() - chiusa < 7 * 864e5) return; } catch (e) {}
  var css = '.fg-striscia{display:flex;align-items:center;justify-content:center;gap:14px;height:40px;padding:0 16px;background:#ecb91a;color:#111;text-decoration:none;font-size:14px;letter-spacing:-.01em;white-space:nowrap;overflow:hidden}'
    + '.fg-striscia img{height:30px;width:auto;margin:0;transform:rotate(-6deg);box-shadow:0 2px 5px rgba(0,0,0,.35);border-radius:1px}'
    + '.fg-striscia b{font-weight:700}.fg-striscia .fg-sep{opacity:.45}'
    + '.fg-striscia .fg-vai{font-weight:700;display:inline-flex;align-items:center;gap:4px}'
    + '.fg-striscia .fg-vai svg{width:14px;height:14px;transition:transform .2s}.fg-striscia:hover .fg-vai svg{transform:translateX(3px)}'
    + '.fg-striscia .fg-corto{display:none}'
    + '.fg-giallo{position:relative;z-index:2;background:#ecb91a;box-shadow:0 3px 6px rgba(0,0,0,.22)}.fg-giallo .fg-striscia{padding:0 44px}'
    + '.fg-x{position:absolute;right:6px;top:50%;transform:translateY(-50%);width:32px;height:32px;border:0;border-radius:50%;background:transparent;color:#111;font-size:22px;line-height:32px;cursor:pointer;opacity:.6}.fg-x:hover{opacity:1;background:rgba(0,0,0,.08)}'
    + '@media (max-width:734px){.fg-giallo .fg-striscia{gap:8px;font-size:13px;padding:0 38px 0 8px}.fg-striscia{gap:8px;font-size:13px}.fg-striscia .fg-lungo{display:none}.fg-striscia .fg-corto{display:inline}}';
  if (NATALE) css += ':root{ --n-rosso:linear-gradient(#8f0d19,#8f0d19); --n-neve:linear-gradient(90deg,rgba(143,13,25,0) 0,rgba(143,13,25,0) 10%,#8f0d19 24%,#8f0d19 76%,rgba(143,13,25,0) 90%,rgba(143,13,25,0) 100%),radial-gradient(circle at 12% 30%,rgba(255,255,255,.55) 0 1.3px,transparent 2px) 0 0/46px 34px,          radial-gradient(circle at 62% 70%,rgba(255,255,255,.4) 0 1px,transparent 1.8px) 0 0/38px 28px,          radial-gradient(circle at 40% 10%,rgba(255,255,255,.3) 0 .9px,transparent 1.6px) 0 0/27px 23px; --n-campanelli:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 64 60%27%3E%3Cg stroke=%27%238a5a00%27 stroke-width=%271.6%27 fill=%27%23f7c93a%27%3E%3Cpath transform=%27rotate(-18 24 34)%27 d=%27M12 44c0-13 5-23 12-23s12 10 12 23l4 4H8z%27/%3E%3Cpath transform=%27rotate(18 40 34)%27 d=%27M28 44c0-13 5-23 12-23s12 10 12 23l4 4H24z%27/%3E%3C/g%3E%3Ccircle cx=%2719%27 cy=%2753%27 r=%273.2%27 fill=%27%238a5a00%27/%3E%3Ccircle cx=%2745%27 cy=%2753%27 r=%273.2%27 fill=%27%238a5a00%27/%3E%3Cpath d=%27M32 15c-7-9-17-6-14 1 2 4 9 4 14-1zm0 0c7-9 17-6 14 1-2 4-9 4-14-1z%27 fill=%27%23d61f2c%27 stroke=%27%23fff%27 stroke-width=%271.2%27/%3E%3Cpath d=%27M30 17l-6 12M34 17l6 12%27 stroke=%27%23d61f2c%27 stroke-width=%273%27 stroke-linecap=%27round%27/%3E%3Ccircle cx=%2732%27 cy=%2715.5%27 r=%273.4%27 fill=%27%23d61f2c%27 stroke=%27%23fff%27 stroke-width=%271.2%27/%3E%3C/svg%3E"); --n-albero:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 40 56%27%3E%3Cpolygon points=%2720,7 33,24 26,24 37,40 3,40 14,24 7,24%27 fill=%27%2321863f%27 stroke=%27%23fff%27 stroke-width=%271.4%27 stroke-linejoin=%27round%27/%3E%3Crect x=%2716.5%27 y=%2740%27 width=%277%27 height=%278%27 rx=%271%27 fill=%27%237a4a1c%27 stroke=%27%23fff%27 stroke-width=%271.2%27/%3E%3Cpolygon points=%2720,0 22.2,5 27.5,5 23.3,8.4 25,13.5 20,10.4 15,13.5 16.7,8.4 12.5,5 17.8,5%27 fill=%27%23f7c93a%27/%3E%3Ccircle cx=%2714%27 cy=%2734%27 r=%272.2%27 fill=%27%23f7c93a%27/%3E%3Ccircle cx=%2726%27 cy=%2731%27 r=%272.2%27 fill=%27%23fff%27/%3E%3Ccircle cx=%2721%27 cy=%2721%27 r=%272%27 fill=%27%23f7c93a%27/%3E%3Ccircle cx=%2730%27 cy=%2737%27 r=%272%27 fill=%27%23ff6b6b%27/%3E%3C/svg%3E");}.nuovo .fg-striscia,.nuovo.fg-giallo{background:var(--n-neve),var(--n-rosso);color:#fff}.nuovo.fg-giallo{box-shadow:0 3px 6px rgba(0,0,0,.25);border-bottom:2px solid #f7c93a}.nuovo .fg-striscia b{color:#ffe08a}.nuovo .fg-striscia .fg-vai{color:#ffe08a}.nuovo .fg-x{color:#fff;opacity:.8}.nuovo .fg-striscia .n-alb,.nuovo .fg-striscia .n-cam{display:inline-block;flex:none;background:center/contain no-repeat}.nuovo .fg-striscia .n-alb{width:22px;height:30px;background-image:var(--n-albero)}.nuovo .fg-striscia .n-cam{width:30px;height:28px;background-image:var(--n-campanelli)}@media (max-width:734px){.nuovo .fg-striscia .n-cam{display:none}.nuovo .fg-striscia .n-alb{width:17px;height:24px}}@media (max-width:379px){.nuovo .fg-striscia .n-alb{width:15px;height:21px;margin-right:-2px}}@media (max-width:339px){.nuovo .fg-striscia .n-alb{display:none}}@media (max-width:379px){.nuovo .fg-striscia{gap:6px;font-size:12.5px}.nuovo.fg-giallo .fg-striscia{padding:0 36px 0 6px}.nuovo .fg-sep{display:none}.nuovo .fg-striscia img{height:26px}}@media (max-width:339px){.nuovo .fg-striscia{font-size:11.5px;letter-spacing:-.02em;gap:5px}.nuovo.fg-giallo .fg-striscia{padding:0 32px 0 4px}}';
  testa.insertAdjacentHTML('beforebegin', '<style>' + css + '</style><div class="fg-giallo' + (NATALE ? ' nuovo' : '') + '">'
    + '<a class="fg-striscia" href="' + AMAZON + '" target="_blank" rel="noopener" onclick="try{gtag(\'event\',\'libro_amazon_funghi\')}catch(e){}">'
    + (NATALE ? '<span class="n-alb"></span>' : '')
    + '<img src="/data/vetrine/libro-copertina.webp" alt="" width="500" height="800">'
    + (NATALE ? '<span class="fg-lungo"><b>Idea regalo per chi va a funghi:</b> il nostro giallo <b>A funghi con delitto</b></span><span class="fg-corto"><b>Idea regalo:</b> un giallo tra i funghi</span>'
              : '<span class="fg-lungo"><b>Sostienici</b> acquistando il nostro giallo tra i funghi, <b>A funghi con delitto</b></span><span class="fg-corto"><b>Il nostro giallo tra i funghi</b></span>')
    + '<span class="fg-sep">·</span><span class="fg-vai"><span class="fg-lungo">Ora su </span><span class="fg-corto">Su </span>Amazon<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' + (NATALE ? '<span class="n-cam"></span>' : '') + '</a><button class="fg-x" type="button" aria-label="Chiudi">×</button></div>');
  var g = testa.previousElementSibling;
  if (g && g.classList.contains('fg-giallo')) g.querySelector('.fg-x').onclick = function () {
    g.remove(); try { localStorage.setItem('fgLibroChiusa', Date.now()); } catch (e) {}
    try { gtag('event', 'libro_striscia_chiusa'); } catch (e) {}
  };
})();
