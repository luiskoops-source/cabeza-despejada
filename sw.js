/* Service worker: un pequeño programa que el navegador deja corriendo "detrás" de la app.
   Guarda una copia de todos los archivos para que la app abra sin internet, y la mantiene al día.
   Estrategia: la app abre SIEMPRE desde la copia guardada de su versión (rápido y sin mezclar archivos).
   Cuando se publica una versión nueva (cambia CACHE), el teléfono baja todos los archivos juntos y la app avisa. */
const CACHE = "cabeza-despejada-v227";
/* Las grabaciones de voz van en su propio caché: se guardan la primera vez que se escuchan y no se borran con cada versión */
const CACHE_VOZ = "cabeza-despejada-voz";
const ARCHIVOS = ["./", "./index.html", "./css/estilos.css", "./js/calculos.js", "./js/respaldo.js", "./js/app.js", "./js/simple.js", "./js/escuchar.js", "./voz/indice.json", "./js/respira.js", "./js/rato.js", "./js/paseo.js", "./datos/hechos.js", "./datos/buenas.js", "./datos/fiestas.js", "./datos/sustancias.js", "./datos/mati.js", "./js/mati.js", "./datos/preguntas.js", "./datos/actualidad.js", "./datos/primeros-dias.js", "./datos/historia.js", "./datos/ofrecieron.js", "./datos/primeros-auxilios.js", "./datos/senales.js", "./datos/antes-de-salir.js", "./datos/rato.js", "./datos/discusion.js", "./datos/familia.js", "./datos/paranoia.js", "./datos/limites.js", "./datos/voz.js", "./datos/novedades.js", "./datos/cuentan.js", "./datos/foros.js", "./datos/no-eres-el-unico.js", "./datos/otras-historias.js", "./datos/no-recaer.js", "./datos/si-recaiste.js", "./datos/artistas.js", "./manifest.json", "./iconos/icono-192.png", "./iconos/icono-512.png", "./iconos/icono-maskable-192.png", "./iconos/icono-maskable-512.png", "./privacidad.html", "./fuentes/bricolage-grotesque-latin-500.woff2", "./fuentes/bricolage-grotesque-latin-700.woff2", "./fuentes/bricolage-grotesque-latin-800.woff2", "./fuentes/instrument-sans-latin-400.woff2", "./fuentes/instrument-sans-latin-500.woff2", "./fuentes/instrument-sans-latin-600.woff2", "./fuentes/jetbrains-mono-latin-500.woff2", "./fuentes/jetbrains-mono-latin-700.woff2"];

/* Al instalarse una versión nueva, descarga el juego completo de archivos a un caché nuevo.
   cache: "reload" obliga a pedirlos a internet, no a la memoria del navegador, que podría tener copias de hace unos minutos. */
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, { cache: "reload" })))).then(() => self.skipWaiting()));
});

/* Al activarse, borra los cachés de versiones anteriores. Las pestañas ya abiertas siguen con lo que cargaron. */
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== CACHE_VOZ).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

/* Cada vez que la app pide un archivo propio: responde SOLO desde la copia de esta versión, sin tocarla.
   Así todos los archivos son siempre de la misma versión. Antes se actualizaban de a uno en segundo plano
   y podían quedar mezclados (página nueva con estilos viejos). La versión nueva llega completa cuando cambia CACHE.
   ignoreSearch: los atajos del ícono (index.html?ir=ganas) usan la misma copia de index.html. */
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  /* Un archivo de voz: si ya se escuchó antes, sale de la copia del teléfono; si no, se baja y se guarda para la próxima, incluso sin internet */
  if (/\/voz\/[^/]+\.mp3$/.test(new URL(e.request.url).pathname)) {
    e.respondWith(caches.open(CACHE_VOZ).then(async c => {
      const guardado = await c.match(e.request);
      if (guardado) return guardado;
      const r = await fetch(e.request);
      if (r.ok) c.put(e.request, r.clone()).catch(() => {}); /* sin espacio en el teléfono, igual suena */
      return r;
    }));
    return;
  }
  e.respondWith(
    caches.open(CACHE).then(async c => {
      const guardado = await c.match(e.request, { ignoreSearch: true });
      if (guardado) return guardado;
      /* Lo que no está en la copia (por ejemplo panel.html) se pide a internet; sin internet, abre la app */
      try { return await fetch(e.request); } catch (err) { return (await c.match("./index.html")) || Response.error(); }
    })
  );
});
