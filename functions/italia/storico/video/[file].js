// I video della pagina «Storico precipitazioni Italia» A PEZZI (6/12/2026, scheda 151).
//
//   /italia/storico/video/<AAAA-MM>.mp4 e <AAAA-MM>-largo.mp4  (i file veri sono statici, li spinge il PC ogni mese)
//
// ⚠️ PERCHE' C'E': i file statici di Cloudflare Pages ignorano la richiesta «Range» (provato il 6/12: «Range: bytes=0-1»
// → 200 e tutti i 7 MB, nessun Accept-Ranges). Safari su iPhone e iPad chiede SEMPRE il video a pezzi e senza la
// risposta 206 non lo fa partire. Qui si prende il file statico (env.ASSETS) e se ne manda solo il pezzo chiesto.
// Il file e' piccolo (~7 MB, fino a 25 MB accettati da Pages): si legge intero in memoria e si taglia, che e' meno
// lavoro di processore che tagliarlo mentre scorre. Senza «Range» si manda tutto, come prima.
export async function onRequest({ request, env }) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  const asset = await env.ASSETS.fetch(new Request(request.url, { method: 'GET' }));   // senza Range: il file intero
  if (!asset.ok) return asset;
  const buf = await asset.arrayBuffer(), size = buf.byteLength;
  const h = new Headers();
  h.set('Content-Type', 'video/mp4');
  h.set('Accept-Ranges', 'bytes');
  h.set('Cache-Control', 'public, max-age=86400');
  const etag = asset.headers.get('ETag'); if (etag) h.set('ETag', etag);
  const range = request.headers.get('Range');
  const m = range && /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!m || (m[1] === '' && m[2] === '')) {
    h.set('Content-Length', String(size));
    return new Response(request.method === 'HEAD' ? null : buf, { status: 200, headers: h });
  }
  let inizio, fine;
  if (m[1] === '') { inizio = Math.max(0, size - Number(m[2])); fine = size - 1; }          // «bytes=-500»: gli ultimi 500
  else { inizio = Number(m[1]); fine = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1); }
  if (inizio >= size || inizio > fine) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}`, 'Accept-Ranges': 'bytes' } });
  h.set('Content-Range', `bytes ${inizio}-${fine}/${size}`);
  h.set('Content-Length', String(fine - inizio + 1));
  return new Response(request.method === 'HEAD' ? null : buf.slice(inizio, fine + 1), { status: 206, headers: h });
}
