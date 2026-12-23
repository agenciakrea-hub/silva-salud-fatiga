/* ═══════════════════════════════════════════════════════════════
   Silva Salud Fatiga — Service Worker
   ▸ SUBÍ ESTE NÚMERO CADA VEZ QUE ACTUALICES LA APP  ◂
   (debe coincidir conceptualmente con APP_VERSION del index.html)
   ═══════════════════════════════════════════════════════════════ */
const VERSION = 'v592';
const CACHE = 'silva-fatiga-' + VERSION;

const ASSETS = [
  /* ⚠️ P322 · `./` YA NO SE GUARDA. Desde P322 la navegación a la raíz y a `index.html` se sirve siempre de `./index.html`
     (`APP_URL`, `appNavegar`): la copia de `./` no la leía nadie y costaba bajar la app entera una vez más en cada publicación
     (medido con el banco de actualización, `pruebas/banco-actualizacion.js`, E3: tres descargas completas, dos de la instalación). */
  './index.html',
  './manifest.json',
  './logo.png',
  /* ⚠️ El SVG de Escudo 360 va al caché igual que el PNG: si no está, la app instalada abre sin
     logo cuando no hay señal — y el logo es lo primero que se ve. El `logo.png` se queda porque
     lo sigue usando la pantalla de pre-arranque (pedido de Franco: ése no se toca). */
  './escudo360.svg',
  /* ⚠️ ESTOS DOS NOMBRES ESTABAN MAL Y ROMPÍAN LA APP ENTERA SIN DECIR NADA (2026-09-03, auditoría).
     Decían `ic192v2.png` / `ic512v2.png`; los archivos del repo son `icon-192.png` / `icon-512.png`
     (manifest.json ya apuntaba bien). Medido contra producción: los dos daban 404.
     `cache.addAll()` RECHAZA ENTERO si cualquier recurso no responde 200. El rechazo viaja por
     `waitUntil` → el evento `install` falla → el worker queda `redundant` → `skipWaiting()` nunca
     corre. Resultado: NINGÚN service worker controlando la página y el caché vacío. O sea que la
     app no tenía caché offline — justo lo que necesita un piloto que abre la app en pista sin
     señal, y lo que todo el diseño "offline primero" da por sentado.
     Y era mudo por construcción: `register()` RESUELVE igual (la registración se crea; lo que falla
     es el install), así que el `.catch` del index nunca se disparaba.
     ⚠️ Si agregás un archivo acá, verificá que exista: un solo 404 apaga el offline completo. */
  './icon-192.png',
  './icon-512.png'
];

// Instala y activa de inmediato la nueva versión
self.addEventListener('install', event => {
  /* ⚠️ P191 · `cache: 'reload'` PARA LA APP (`./` y `./index.html`), y esto es lo que evitaba una tercera recarga
     con vuelta atrás. `addAll` pide con el modo de caché por defecto, y el hosting responde `cache-control:
     max-age=600`: el caché HTTP del navegador podía entregar el `index.html` VIEJO al worker nuevo (el
     `fetch(no-store)` de la revalidación no alimenta ese caché). Entonces el caché nuevo nacía con la app vieja: la
     recarga que sigue al `controllerchange` servía la vieja, la revalidación avisaba «versión nueva» y venía otra
     recarga más. Con `reload` se pide siempre a la red y de paso se actualiza el caché HTTP. Los íconos, el logo y
     el manifest siguen como antes (verificador: con señal débil, un asset que no responda hace fallar `addAll`
     entero, y en la PRIMERA instalación eso deja sin caché offline; la app es lo único que puede cambiar). */
  event.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS.map(a => new Request(a, { cache: /index\.html$|\/$/.test(a) ? 'reload' : 'default' })))).then(() => self.skipWaiting())
  );
});

/* P191 · la app pregunta, al cambiar de controlador, qué `APP_VERSION` tiene ESTE worker en su caché. Si es la
   misma que ya tiene cargada, no recarga: antes el flujo normal era mensaje `version-nueva` → recarga (ya nueva)
   → el `sw.js` nuevo se instala → `controllerchange` → SEGUNDA recarga de una app que ya era la nueva. Se contesta
   por el puerto que manda la app (MessageChannel), no por `postMessage` a todos los clientes, para que la respuesta
   llegue a quien preguntó y sólo a él.
   ⚠️ P322 · `version?` QUEDA POR LAS PÁGINAS VIEJAS. Desde P322 la app no recarga en la sesión y ya no pregunta esto para
   decidir; pero una app de antes que siga abierta en un teléfono, cuando este worker la toma (`clients.claim`), lo pregunta en
   su `controllerchange`. Sin respuesta, su código viejo recargaría «por las dudas».
   P322 · `revisar`: la app vuelve del fondo después de una apertura (`versionAlVolver`) y pregunta si hay versión nueva. Se
   contesta DOS veces por el mismo puerto: `revisando` en el acto —así la app distingue a un worker viejo, que no conoce este
   mensaje y no contesta nada, y no deja la pantalla tapada esperándolo— y `revisado` con el resultado. */
self.addEventListener('message', event => {
  const d = event.data;
  if (!d || !event.ports || !event.ports[0]) return;
  const puerto = event.ports[0];
  if (d.tipo === 'version?'){
    event.waitUntil(
      caches.open(CACHE)
        .then(c => c.match('./index.html'))
        .then(r => r ? r.text() : '')
        .then(txt => { puerto.postMessage({ tipo: 'version', app: swAppVersionDe(txt) }); })
        .catch(() => { puerto.postMessage({ tipo: 'version', app: null }); })
    );
    return;
  }
  if (d.tipo === 'revisar'){
    try { puerto.postMessage({ tipo: 'revisando' }); } catch (e) {}
    let soltar;
    event.waitUntil(new Promise(r => { soltar = r; }));
    appRevisarParaLaApp(String(d.app || ''), soltar)
      .then(r => { try { puerto.postMessage({ tipo: 'revisado', estado: r.estado, app: r.app || null }); } catch (e) {} });
  }
});
/* Lee `APP_VERSION` del texto del index. La forma exacta (`const APP_VERSION = '6.69';`) la vigila la suite
   (`p191-textos-y-recarga.js`, contrato sw ↔ index): si alguien la cambia, falla ahí y no en producción. */
function swAppVersionDe(txt) {
  const m = /const APP_VERSION = '([0-9][0-9.]*)'/.exec(String(txt || ''));
  return m ? m[1] : null;
}
/* ¿`a` es más nueva que `b`? Por tramos numéricos: '6.70' > '6.69', '7.0' > '6.99'. Con algo que no sea una versión, false.
   Era `versionEsMasNueva` del index (P191), que la app ya no usa desde P322: decide el worker.
   ⚠️ '7.9' es MENOR que '7.83': la versión sube de a centésimos, y una que «baja» el worker la toma por una réplica vieja. */
function swVersionEsMasNueva(a, b) {
  const pa = String(a || '').split('.').map(Number), pb = String(b || '').split('.').map(Number);
  if (!pa.length || pa.some(isNaN) || pb.some(isNaN)) return false;
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] || 0, y = pb[i] || 0;
    if (x !== y) return x > y;
  }
  return false;
}

/* ═══════════════════════════════════════════════════════════════════════════════════════════════
   P322 · LA APP SE ACTUALIZA AL ABRIR, Y NUNCA MIENTRAS SE USA                         (2026-12-23)
   Franco: «que se fuerce actualizar cuando la persona abre la app (que no se vea tipo que se refresca, que simplemente tarde
   un poco más en abrir pero que actualice bien; o sea, si está usándola no debe actualizarse ahí porque le corta lo que hace)».

   Hasta acá el worker servía la app guardada AL INSTANTE y revalidaba por detrás: la versión nueva llegaba después, con la app
   vieja ya pintada, y la app RECARGABA a la vista —a veces con la persona usándola—. Ahora DECIDE ANTES DE PINTAR: le pregunta
   al hosting con un pedido CONDICIONAL (el ETag de lo guardado) y sirve la versión correcta. No hay recarga al abrir.
   · Lo común, sin nada nuevo: el hosting contesta 304, sin cuerpo (medido 2026-12-23: 0 bytes en 24 ms). Cuesta un viaje de ida
     y vuelta. Antes cada apertura bajaba la app entera (1.011.654 bytes comprimidos) porque la revalidación era `no-store` sin
     condicional.
   · Hay versión nueva: se espera a que baje entera, con tope, y se sirve ésa.
   · La red no contesta a tiempo (señal débil, red muerta pero «conectada»): al tope se sirve lo guardado. La revisión SIGUE en
     segundo plano (`waitUntil`): si trae una nueva, queda guardada para la próxima apertura. A la app abierta no se le avisa:
     en la sesión no se recarga nunca, y un aviso sólo serviría para que una app de antes de P322 recargara en el medio
     (lo hacía con `version-nueva`, que este worker ya no manda).
   · Sin conexión (`navigator.onLine === false`) o con el hosting caído (el `fetch` falla en el acto): lo guardado, sin esperar.
   Medido con un worker real en Chrome 159 (docs/specs/P322/investigacion.md): el 304 de un condicional manual con `no-store` le
   llega al worker; un `respondWith` que espera arranca bien la página; lo que pasa el tope termina en segundo plano.
   ⚠️ Un mensaje mandado DURANTE la navegación se pierde (la página todavía no existe): por eso, al volver del fondo, la app
   PREGUNTA (`revisar`) en vez de esperar un aviso. */
const RED_RESPUESTA_MS = 1500;    // lo que se espera la respuesta del hosting al abrir (un 304 es un viaje de ida y vuelta)
const RED_TOTAL_MS = 6000;        // y en total, cuando hay versión nueva y hay que bajarla entera (1 MB a 2 Mbps son 4 s)
const RED_FONDO_MS = 90000;       // lo que puede seguir en segundo plano: después se aborta (un worker despierto gasta batería)
const REVISION_FRESCA_MS = 15000; // una revisión recién terminada vale para la navegación que la sigue (la recarga de `revisar`)
const APP_URL = './index.html';
let _revisadaEn = 0;              // memoria del worker: se pierde si el navegador lo apaga, y entonces se revisa de nuevo

function swTope(promesa, ms, valor) {
  return Promise.race([promesa, new Promise(r => setTimeout(() => r(valor), Math.max(0, ms)))]);
}

/* Guarda la app que trajo la red SALVO que lo guardado EN ESTE MOMENTO sea más nuevo. Devuelve si la guardó.
   ⚠️ P322 · verificador, H2 · NO ALCANZA CON COMPARAR CONTRA LO QUE HABÍA AL EMPEZAR. Dos revisiones se solapan: una apertura con
   señal débil que pasó el tope sigue bajando en el fondo (hasta RED_FONDO_MS), y otra apertura, o un `revisar`, baja mientras
   tanto una versión más nueva y la guarda. Cuando la primera termina, su versión es más nueva que la que ELLA tenía al empezar
   y la guardaba ENCIMA: la app volvía atrás (medido con el `sw.js` real: 7.84 guardada, 7.83 encima, la apertura siguiente
   servía la 7.83). Por eso se relee el caché justo antes de guardar, y las escrituras van DE A UNA (`_appGuardando`): con dos
   relecturas antes de cualquier `put`, la carrera volvería a abrirse. */
let _appGuardando = Promise.resolve();
function appGuardarSiNoVuelveAtras(cache, resp, vNueva) {
  const paso = _appGuardando.then(async () => {
    const actual = await cache.match(APP_URL);
    const vActual = actual ? swAppVersionDe(await actual.text()) : null;
    if (vActual && swVersionEsMasNueva(vActual, vNueva)) return false;
    await cache.put(APP_URL, resp);
    return true;
  });
  _appGuardando = paso.catch(() => {});
  return paso;
}

/* Revisa la app guardada contra el hosting. Devuelve dos promesas que NUNCA rechazan:
   · `cabeceras`: '304' | '200' | 'error' | 'sin-red', apenas contesta el hosting;
   · `fin`: { estado, app }, con estado 'igual' | 'nueva' | 'mas-vieja' | 'no-es-la-app' | 'error' | 'sin-red'. Con 'nueva' la
     app nueva ya quedó guardada.
   ⚠️ NUNCA VUELVE ATRÁS. Una réplica atrasada del CDN puede contestar con una copia más vieja (P191 la vio en la instalación):
   eso es 'mas-vieja' y no se guarda. Y lo que no trae `APP_VERSION` no es la app (una página de error con 200): tampoco.
   Con el MISMO texto y un ETag nuevo (un despliegue cambia la fecha de todos los archivos aunque el index no cambie) se guarda
   igual, para que el próximo condicional dé 304 en vez de volver a bajarla entera. */
function appRevisar(cache, guardado, textoGuardado) {
  const h = {};
  const etag = guardado && guardado.headers.get('etag');
  const lm = guardado && guardado.headers.get('last-modified');
  if (etag) h['If-None-Match'] = etag; else if (lm) h['If-Modified-Since'] = lm;
  let avisarCab;
  const cabeceras = new Promise(r => { avisarCab = r; });
  /* ⚠️ EL RELOJ CUBRE TAMBIÉN EL CUERPO. `fetchConTope` (el de los avisos, más abajo) apaga su reloj cuando llegan las
     cabeceras: con la señal débil, el MEGA del cuerpo podía quedar colgado mientras el `waitUntil` mantenía despierto al worker. */
  const ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
  const reloj = setTimeout(() => { try { if (ctrl) ctrl.abort(); } catch (e) {} }, RED_FONDO_MS);
  const fin = fetch(APP_URL, Object.assign({ cache: 'no-store', headers: h }, ctrl ? { signal: ctrl.signal } : {})).then(async resp => {
    if (resp.status === 304) { avisarCab('304'); _revisadaEn = Date.now(); return { estado: 'igual', app: swAppVersionDe(textoGuardado) }; }
    if (!resp.ok) { avisarCab('error'); return { estado: 'error' }; }
    avisarCab('200');
    const nuevo = await resp.clone().text();
    const vNueva = swAppVersionDe(nuevo);
    if (!vNueva) return { estado: 'no-es-la-app' };
    const vVieja = swAppVersionDe(textoGuardado);
    if (vVieja && swVersionEsMasNueva(vVieja, vNueva)) return { estado: 'mas-vieja', app: vNueva };
    if (!(await appGuardarSiNoVuelveAtras(cache, resp, vNueva))) return { estado: 'mas-vieja', app: vNueva };   // H2
    _revisadaEn = Date.now();
    return { estado: nuevo === textoGuardado ? 'igual' : 'nueva', app: vNueva };
  }).catch(() => { avisarCab('sin-red'); return { estado: 'sin-red' }; })
    .then(r => { clearTimeout(reloj); return r; });
  return { cabeceras: cabeceras, fin: fin };
}

/* Espera la revisión con los dos topes: la respuesta del hosting hasta RED_RESPUESTA_MS y, si hay versión nueva, el cuerpo hasta
   RED_TOTAL_MS contado desde el principio. Devuelve el estado ('tope' si no llegó). */
async function appRevisarConTopes(rev, t0) {
  const cab = await swTope(rev.cabeceras, RED_RESPUESTA_MS - (Date.now() - t0), 'tope');
  if (cab !== '200') return { estado: cab === '304' ? 'igual' : cab };
  return swTope(rev.fin, RED_TOTAL_MS - (Date.now() - t0), { estado: 'tope' });
}

/* La navegación a la app. `soltar` libera el `waitUntil` del evento: se llama cuando termina TODO, también lo que pasó el tope. */
async function appNavegar(event, soltar) {
  let fondo = null;
  try {
    const cache = await caches.open(CACHE);
    const guardado = await cache.match(APP_URL);
    if (!guardado) {
      /* Sin nada guardado (el navegador vació el almacenamiento): no queda otra que esperar a la red. Se guarda sólo si es la
         app: una página de error con 200 quedaría servida en cada apertura sin red. */
      const deLaRed = await fetch(event.request, { cache: 'no-store' }).catch(() => null);
      if (deLaRed && deLaRed.ok) {
        try { const v = swAppVersionDe(await deLaRed.clone().text()); if (v) await appGuardarSiNoVuelveAtras(cache, deLaRed.clone(), v); } catch (e) {}
      }
      return deLaRed || fetch(event.request);
    }
    /* ⚠️ EL TEXTO SE LEE ANTES DE ENTREGAR LA RESPUESTA. `respondWith` BLOQUEA el body de lo que se devuelve, así que un
       `guardado.clone()` posterior lanza `Response body is already used` — y como el `.catch` de la revalidación se lo
       tragaba, el `cache.put` no corría NUNCA: el caché no se actualizaba y el aviso de versión nueva no se mandaba jamás. */
    if (Date.now() - _revisadaEn < REVISION_FRESCA_MS) return guardado;
    if (self.navigator && self.navigator.onLine === false) return guardado;
    const textoGuardado = await guardado.clone().text();
    const t0 = Date.now();
    const rev = appRevisar(cache, guardado, textoGuardado);
    fondo = rev.fin;                 // lo que pase el tope sigue solo, y deja la nueva guardada para la próxima apertura
    const r = await appRevisarConTopes(rev, t0);
    if (r.estado === 'nueva') {
      const nueva = await cache.match(APP_URL);
      if (nueva) return nueva;
    }
    return guardado;
  } finally {
    if (fondo) fondo.catch(() => {}).then(soltar, soltar); else soltar();
  }
}

/* `revisar`, que pide la app al volver del fondo (P322). Contesta { estado, app }:
   · 'nueva' si lo guardado ya es más nuevo que la app abierta (lo trajo una apertura que pasó el tope, o el `sw.js` nuevo), sin
     ir a la red; o si la red trajo una más nueva que la abierta;
   · 'igual' si no hay nada más nuevo que la abierta. ⚠️ Se compara con LA ABIERTA, no con lo guardado: si el worker nuevo nació
     con una copia atrasada (P191) y la red trae la que la app ya está mostrando, eso no es «nueva» para ella, y recargar no le
     cambiaría nada;
   · 'sin-red' · 'error' · 'tope' · 'mas-vieja' · 'no-es-la-app' · 'sin-guardado': no recarga. */
async function appRevisarParaLaApp(appAbierta, soltar) {
  let fondo = null;
  try {
    const cache = await caches.open(CACHE);
    const guardado = await cache.match(APP_URL);
    if (!guardado) return { estado: 'sin-guardado' };
    const texto = await guardado.clone().text();
    const vG = swAppVersionDe(texto);
    if (vG && appAbierta && swVersionEsMasNueva(vG, appAbierta)) return { estado: 'nueva', app: vG };
    if (self.navigator && self.navigator.onLine === false) return { estado: 'sin-red' };
    const rev = appRevisar(cache, guardado, texto);
    fondo = rev.fin;
    const r = await appRevisarConTopes(rev, Date.now());
    if (r.estado === 'nueva' && r.app && appAbierta && !swVersionEsMasNueva(r.app, appAbierta)) return { estado: 'igual', app: r.app };
    return r;
  } catch (e) {
    return { estado: 'error' };
  } finally {
    if (fondo) fondo.catch(() => {}).then(soltar, soltar); else soltar();
  }
}

// Borra cachés viejos y toma control sin esperar
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k.startsWith('silva-fatiga-') && k !== CACHE).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  // ── HTML / navegación a la app: decide ANTES de pintar (P322, ver `appNavegar`).
  if (event.request.mode === 'navigate') {
    /* ⚠️ LA HISTORIA DE ESTE BLOQUE, PORQUE CADA VERSIÓN ARREGLÓ ALGO REAL:
       · Fue red-primero con un tope de 2,5 s: Franco reportó «se ponía azul el fondo durante unos segundos, vacío, con el link
         arriba». Ese hueco ya lo tapa `#preCarga` (index.html, 2026-09-03), que pinta el logo en el primer cuadro.
       · Pasó a caché-primero con revalidación detrás: abría al instante, pero la versión nueva llegaba DESPUÉS, con la app vieja
         ya pintada, y la app recargaba a la vista y a veces con la persona usándola (F065).
       · P322: condicional con tope. Lo común, un 304 sin cuerpo, cuesta un viaje de ida y vuelta; lo nuevo se sirve directo.
       ⚠️ LA PROMESA QUE NO SE ROMPE: «nunca queda una versión vieja pegada» es el error más caro que tuvo este proyecto. La
       revisión corre en CADA apertura, y lo que pasa el tope termina en segundo plano para la siguiente. */

    /* ⚠️ SE PIDE LA URL PEDIDA, NO SIEMPRE `./index.html`. Antes esto respondía con la app para CUALQUIER navegación dentro
       del scope: abrir `/pruebas/panel.html` en el mismo origen devolvía la app en vez del panel, y la suite dejaba de poder
       correrse hasta desregistrar el service worker a mano. Sólo la navegación a la raíz se sirve desde el caché de la app. */
    const url = new URL(event.request.url);
    const esLaApp = url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
    if (!esLaApp) {
      event.respondWith(fetch(event.request).catch(() => caches.open(CACHE).then(c => c.match(event.request))));
      return;
    }
    let soltar;
    event.waitUntil(new Promise(r => { soltar = r; }));
    /* Si algo de adentro tira (el caché, el almacenamiento lleno), la navegación no puede quedar en un error de red: va a la red. */
    event.respondWith(appNavegar(event, soltar).catch(() => { soltar(); return fetch(event.request); }));
    return;
  }

  // ── Otros assets: network-first, con fallback a caché (offline).
  event.respondWith(
    fetch(event.request)
      .then(resp => {
        if (resp && resp.status === 200 && resp.type === 'basic') {
          const clone = resp.clone();
          caches.open(CACHE).then(c => c.put(event.request, clone));
        }
        return resp;
      })
      .catch(() => caches.match(event.request))
  );
});

/* ═══════════════════════════════════════════════════════════════════════════════════════════════
   P194 · NOTIFICACIONES DEL SISTEMA (Web Push)
   El push llega VACÍO (el .gs no cifra nada): sólo despierta este worker. Acá se lee la configuración que la app dejó
   en IndexedDB (`silva-push` → `config` → `actual`: dispositivoId, url del endpoint, textos en el idioma de la persona)
   y se le pregunta al endpoint qué hay pendiente (`action=avisos`). Se muestra UNA notificación por hecho, con `tag`
   para que un push repetido reemplace en vez de apilar. Si no hay nada o algo falla, se muestra igual una genérica:
   Chrome exige mostrar una notificación por cada push que se acepta (si no, muestra una suya y luego revoca).
   Un toque en la notificación enfoca la app si está abierta (o la abre) y le dice a dónde ir. */
const VAPID_PUBLICA = 'BN0ELRLQM8Gs4CeaFKC2_VbpSlb81bnNtUOo6luDPo2BZduaUN8_k3bbD-F8bHYhyDv1Zh9Dottnkl3Qx6pbntw';
const PUSH_FETCH_MS = 25000;   // Apps Script en frío pasa de 20 s (el reloj de la app es de 90 s); el push tiene ~30 s de vida

function pushConfigLeer() {
  return new Promise(res => {
    try {
      const req = indexedDB.open('silva-push', 1);
      req.onupgradeneeded = () => { try { req.result.createObjectStore('config', { keyPath: 'clave' }); } catch (e) {} };
      req.onsuccess = () => {
        try {
          const db = req.result;
          const r = db.transaction('config', 'readonly').objectStore('config').get('actual');
          r.onsuccess = () => { db.close(); res(r.result || null); };
          r.onerror = () => { db.close(); res(null); };
        } catch (e) { res(null); }
      };
      req.onerror = () => res(null);
    } catch (e) { res(null); }
  });
}
/* fetch con tope: al vencer se ABORTA el pedido (no queda un fetch vivo manteniendo despierto al worker) */
function fetchConTope(url, opts, ms) {
  const ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
  const timer = setTimeout(() => { try { if (ctrl) ctrl.abort(); } catch (e) {} }, ms);
  return fetch(url, Object.assign({}, opts, ctrl ? { signal: ctrl.signal } : {})).finally(() => clearTimeout(timer));
}
/* Los avisos del endpoint → notificaciones. Devuelve cuántas mostró (para las pruebas). */
async function avisosMostrar(config) {
  const cfg = config || await pushConfigLeer();
  const tx = (cfg && cfg.textos) || {};
  const titulo = tx.titulo || 'Silva Fatiga';
  const base = { icon: './icon-192.png', badge: './icon-192.png' };
  let avisos = null;
  if (cfg && cfg.url && cfg.dispositivoId) {
    try {
      const r = await fetchConTope(cfg.url + '?action=avisos&dispositivoId=' + encodeURIComponent(cfg.dispositivoId) + '&v=' + Date.now(), { cache: 'no-store' }, PUSH_FETCH_MS);
      const d = await r.json();
      if (d && d.ok && Array.isArray(d.avisos)) avisos = d.avisos;
    } catch (e) { avisos = null; }
  }
  const mostrar = [];
  if (avisos) {
    avisos.forEach(a => {
      // renotify: una tarea nueva sobre una que ya estaba avisada tiene que volver a sonar (el tag reemplaza la anterior)
      if (a.tipo === 'tareas' && a.n > 0) mostrar.push({ body: (a.n === 1 ? (tx.tarea_1 || 'Tienes 1 tarea pendiente') : String(tx.tarea_n || 'Tienes {n} tareas pendientes').split('{n}').join(a.n)), tag: 'tareas', ir: 'tareas', renotify: true });
      if (a.tipo === 'ciclo_detenido') mostrar.push({ body: tx.ciclo_detenido || 'Tu ciclo se detuvo: no se marcó la llegada a casa', tag: String(a.tag || 'ciclo'), ir: 'inicio' });
    });
  }
  // sin nada pendiente, o sin poder preguntar: igual hay que mostrar algo (ver arriba); la app en sí es el destino
  if (!mostrar.length) mostrar.push({ body: tx.generico || 'Tienes novedades en la app', tag: 'generico', ir: 'inicio' });
  await Promise.all(mostrar.map(m => self.registration.showNotification(titulo, Object.assign({}, base, { body: m.body, tag: m.tag, data: { ir: m.ir }, renotify: !!m.renotify }))));
  return mostrar.length;
}
self.addEventListener('push', event => {
  event.waitUntil(avisosMostrar());
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const ir = (event.notification.data && event.notification.data.ir) || 'inicio';
  event.waitUntil((async () => {
    const lista = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of lista) {
      if ('focus' in c) { try { await c.focus(); } catch (e) {} c.postMessage({ tipo: 'abrir', ir: ir }); return; }
    }
    if (self.clients.openWindow) { const c = await self.clients.openWindow('./'); if (c) { try { c.postMessage({ tipo: 'abrir', ir: ir }); } catch (e) {} } }
  })());
});
/* El navegador cambió la suscripción (rota las claves cada tanto): se vuelve a suscribir y se reenvía al endpoint con
   la identidad que la app dejó en la configuración. Sin esto la persona dejaría de recibir avisos sin enterarse. */
self.addEventListener('pushsubscriptionchange', event => {
  event.waitUntil((async () => {
    const cfg = await pushConfigLeer();
    if (!cfg || !cfg.url) return;
    const clave = b64urlABytesSw(cfg.vapid || VAPID_PUBLICA);
    const sub = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: clave });
    const j = sub.toJSON();
    await fetch(cfg.url, { method: 'POST', body: JSON.stringify({ action: 'suscripcion_guardar', dispositivoId: cfg.dispositivoId, endpoint: j.endpoint,
      p256dh: (j.keys && j.keys.p256dh) || '', auth: (j.keys && j.keys.auth) || '', persona: cfg.persona || '', cedula: cfg.cedula || '', empresa: cfg.empresa || '', idioma: cfg.idioma || 'es' }) });
  })());
});
function b64urlABytesSw(s) {
  const t = String(s || '').replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - String(s || '').length % 4) % 4);
  const bin = atob(t); const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
