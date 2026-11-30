// /previsioni/: la mappa aperta sulle previsioni, con un indirizzo suo per Google (28/10/2026, suo «sì, fase A»).
// Non e' una copia di index.html (1 MB da tenere uguale a mano): si prende LO STESSO index.html del sito e qui si
// riscrivono solo titolo, descrizione, canonico e anteprima social. La mappa capisce da sola dall'indirizzo che deve
// aprire le previsioni (index.html, «LINK ALLE PREVISIONI» e il «link con ?m=prev»), come con ?m=prev.
// Perche' non un sottodominio: per Google sarebbe un sito nuovo, ripartirebbe da zero e dividerebbe i segnali.
//   /previsioni             → 301 a /previsioni/ (la query resta)
//   /previsioni/            → la vista Italia delle previsioni
//   /previsioni/?r=toscana  → le previsioni della Toscana, come ?r=toscana&m=prev
//
// ⚠️ 30/11/2026 (scheda 148, suo «Sì, 1 e 2»): per Google /previsioni/ era la mappa della pioggia con un altro titolo
// (testo uguale alla radice al 96%, nessun link alle 124 pagine /meteo/, H1 col «(v11.0)», descrizione di 190 caratteri:
// analisi-148\RESOCONTO.md). Ora la striscia in fondo alla mappa, che nella radice porta alle pagine funghi, qui ha il
// bottone «Schede approfondite di valli e paesi» con le pagine meteo regione per regione (data/elenco-meteo.json, da
// genera-elenco-meteo.js). Chiusa e' una riga sola come prima: l'elenco si apre sopra la mappa dal bottone, senza
// togliere spazio alla mappa. Dove la radice nasconde la striscia (telefono, telefono girato, finestra del PC sotto i
// 900 px) resta nascosta anche qui. Senza il file dell'elenco la striscia resta quella della radice.

const SITO = 'https://precipitazioni.avventuremicologiche.it';
const URL_PAGINA = SITO + '/previsioni/';
const TITOLO = 'Previsioni meteo in Italia, paese per paese e ora per ora';
// ⚠️ entro i ~155 caratteri che Google mostra (era di 190 e veniva tagliata, 30/11/2026)
const DESCR = 'Previsioni meteo dei prossimi 7 giorni su una mappa: tocca una città o una regione, o cerca il tuo '
  + 'paese. Pioggia, temperature e vento ora per ora.';

class Contenuto {
  constructor(valore) { this.valore = valore; }
  element(el) { el.setAttribute(el.tagName === 'link' ? 'href' : 'content', this.valore); }
}
class Titolo {
  element(el) { el.setInnerContent(TITOLO); }
}
// la scritta grande (1/11/2026): «Mappa Pluviometrica · Previsioni meteo», il testo che index.html mette nello span dei
// paesi quando si entra nelle previsioni (data-prev). Uscendo verso lo storico la pagina rimette data-storico.
class Sezione {
  element(el) { const t = el.getAttribute('data-prev'); if (t) el.setInnerContent(t); }
}
// il numero di versione dentro l'H1 («(v11.0)»): per Google faceva parte del titolo della pagina (30/11/2026)
class Via {
  element(el) { el.remove(); }
}
class Striscia {
  constructor(html) { this.html = html; }
  element(el) { el.setAttribute('class', 'fonte fonte-reg fonte-prev'); el.setInnerContent(this.html, { html: true }); }
}

const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const STILE = '<style>'
  + '.fonte-prev{position:relative}'
  + '.fonte-prev .fr-meteo{flex:0 0 auto}'
  // la pastiglia come quella verde dei funghi della radice (line-height:1: la striscia resta di 21 px), ma azzurra
  + '.fonte-prev .fr-meteo>summary{list-style:none;cursor:pointer;background:#eaf3fc;border:1px solid #b9d3ee;color:#1b3f6e;'
  + 'font-weight:700;border-radius:999px;padding:2px 10px;line-height:1;white-space:nowrap}'
  + '.fonte-prev .fr-meteo>summary::-webkit-details-marker{display:none}'
  + '.fonte-prev .fr-meteo>summary:hover,.fonte-prev .fr-meteo[open]>summary{background:#dbeaf9;border-color:#8db8e3}'
  + '.fonte-prev .fr-meteo-el{position:absolute;bottom:100%;left:50%;transform:translateX(-50%);margin-bottom:6px;'
  + 'width:min(760px,94vw);max-height:min(60vh,520px);overflow:auto;background:#fff;border:1px solid #c9d6e8;'
  + 'border-radius:10px;box-shadow:0 6px 24px rgba(20,40,80,.18);padding:10px 14px;font-size:12px;line-height:1.6;'
  + 'color:#33415c;text-align:left;z-index:2000}'
  + '.fonte-prev .fr-meteo-el p{margin:0 0 6px}'
  + '.fonte-prev .fr-meteo-el .fr-meteo-t{color:#42506a;margin-bottom:8px}'
  + '.fonte-prev .fr-meteo-el b{color:#42506a}'
  + '.fonte-prev .fr-meteo-el i{font-style:normal;color:#6b80a0}'
  + '.fonte-prev .fr-meteo-el a{color:#1b5fa8;text-decoration:none;white-space:nowrap}'
  + '.fonte-prev .fr-meteo-el a:hover{text-decoration:underline}'
  + '</style>';

function strisciaDa(elenco) {
  const link = v => v.map(x => `<a href="${esc(x.u)}">${esc(x.n)}</a>`).join(' · ');
  const righe = elenco.regioni.map(r => {
    const pezzi = [];
    if (r.valli.length) pezzi.push(link(r.valli));
    if (r.paesi.length) pezzi.push(`<i>paesi:</i> ${link(r.paesi)}`);
    return `<p><b>${esc(r.nome)}</b>: ${pezzi.join(' · ')}</p>`;
  }).join('');
  // la scritta del bottone e il testo dell'elenco sono suoi (30/11/2026): il bottone dice che dentro c'e' un'analisi
  // approfondita, non ripete «meteo» su una pagina che e' gia' di previsioni, e niente frase accanto
  return STILE
    + '<details class="fr-meteo"><summary>☀️ Schede approfondite di valli e paesi</summary><div class="fr-meteo-el">'
    + '<p class="fr-meteo-t">Una scheda per ogni valle e per ogni paese. Dentro trovi le previsioni dei prossimi 7 giorni '
    + 'paese per paese, con la quota e il dettaglio ora per ora, e la pioggia misurata dai pluviometri della zona, ieri e '
    + 'negli ultimi 7 giorni, accanto a quella in arrivo.</p>'
    + righe + '</div></details>';
}

export async function onRequest({ request, env }) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  const u = new URL(request.url);
  if (u.pathname !== '/previsioni/') return Response.redirect(u.origin + '/previsioni/' + u.search, 301);
  const [pagina, el] = await Promise.all([
    env.ASSETS.fetch(new URL('/', u.origin)),
    env.ASSETS.fetch(new URL('/data/elenco-meteo.json', u.origin)).then(r => r.ok ? r.json() : null).catch(() => null),
  ]);
  if (!pagina.ok) return pagina;
  const riscrivi = new HTMLRewriter()
    .on('title', new Titolo())
    .on('h1 .hdr-paesi', new Sezione())
    .on('h1 .ver-tag', new Via())
    .on('link[rel="canonical"]', new Contenuto(URL_PAGINA))
    .on('meta[name="description"]', new Contenuto(DESCR))
    .on('meta[property="og:title"]', new Contenuto(TITOLO + ' | Avventure Micologiche'))
    .on('meta[property="og:description"]', new Contenuto(DESCR))
    .on('meta[property="og:url"]', new Contenuto(URL_PAGINA));
  if (el && Array.isArray(el.regioni) && el.regioni.length) riscrivi.on('div.fonte-reg', new Striscia(strisciaDa(el)));
  return riscrivi.transform(pagina);
}
