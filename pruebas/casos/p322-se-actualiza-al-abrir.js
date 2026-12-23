PRUEBAS.grupo('P322 · la app se actualiza al abrir, y nunca mientras se usa (F065)');

/* ══════════════════════════════════════════════════════════════════════════════════════════════
   Franco (F065): «que se fuerce actualizar cuando la persona abre la app (que no se vea tipo que se refresca, que
   simplemente tarde un poco más en abrir pero que actualice bien; o sea, si está usándola no debe actualizarse ahí porque le
   corta lo que hace)».

   Dos mitades, y cada una entra por su camino real:
   · EL WORKER decide al abrir. Es el `sw.js` REAL, cargado con un `self`, un caché, una red y una conexión de mentira
     (`p322Sw`). La red la maneja cada caso: 304, 200, cabeceras lentas, cuerpo lento, hosting caído, réplica vieja.
   · LA APP, al volver del fondo. El `visibilitychange` se despacha de verdad, con `document.hidden` reemplazado como en
     `p394b`, y la app se conecta a ese mismo worker con un controlador de mentira que le pasa los mensajes con el puerto
     REAL del MessageChannel. `versionRecargar` está espiada.

   Los topes del worker se acortan reemplazando su texto (1500 → 120 ms, 6000 → 500 ms). Si su forma cambia, el reemplazo no
   encuentra nada, y la guarda de cada caso lo dice. Los de la app son `const` del index y no se pueden acortar: los casos
   que los esperan tardan lo que tardan (1,5 s y 8 s; el marco da 10 s por caso).
   ══════════════════════════════════════════════════════════════════════════════════════════════ */

const P322_RESP = 120, P322_TOTAL = 500;
/* Una «app» de mentira: lo único que el worker lee de ella es la forma de `APP_VERSION`. */
const p322App = v => '<!doctype html><p>app ' + v + '</p><script>const APP_VERSION = \'' + v + '\';';
const p322Dormir = ms => new Promise(r => setTimeout(r, ms));
function p322Resp(texto, etag, status){
  return new Response(texto, { status: status || 200, headers: etag ? { etag: etag } : {} });
}
/* Las cabeceras llegan en el acto y el cuerpo a los `ms`: la señal débil que baja un mega. */
function p322CuerpoLento(texto, etag, ms){
  const bytes = new TextEncoder().encode(texto);
  const cuerpo = new ReadableStream({ start(c){ setTimeout(() => { c.enqueue(bytes); c.close(); }, ms); } });
  return new Response(cuerpo, { status: 200, headers: etag ? { etag: etag } : {} });
}
const p322_304 = () => new Response(null, { status: 304 });

/* El `sw.js` real con todo lo de afuera en manos del caso. `op`: { red(pedido) → Response | Promise, online, resp, total, fresca,
   putMs (el caché tarda en guardar: dos escrituras se solapan de verdad) }.
   Cada pedido queda anotado con su `If-None-Match`, su `If-Modified-Since` y su modo de caché. */
async function p322Sw(op){
  op = op || {};
  let src = await (await fetch('/sw.js?v=' + Date.now())).text();
  const topes = { RED_RESPUESTA_MS: op.resp != null ? op.resp : P322_RESP, RED_TOTAL_MS: op.total != null ? op.total : P322_TOTAL,
                  REVISION_FRESCA_MS: op.fresca != null ? op.fresca : 15000 };
  const sinReemplazo = [];
  Object.keys(topes).forEach(k => {
    const re = new RegExp('const ' + k + ' = \\d+;');
    if (!re.test(src)) sinReemplazo.push(k);
    src = src.replace(re, 'const ' + k + ' = ' + topes[k] + ';');
  });
  const BASE = location.origin + '/';
  const clave = r => new URL(typeof r === 'string' ? r : r.url, BASE).href;
  const almacen = new Map(), pedidos = [], avisos = [];
  let manejar = op.red || (() => Promise.reject(new TypeError('sin red')));
  function red(req, init){
    const h = new Headers((init && init.headers) || {});
    const pedido = { url: clave(req), inm: h.get('If-None-Match'), ims: h.get('If-Modified-Since'), cache: (init && init.cache) || null };
    pedidos.push(pedido);
    return new Promise((res, rej) => {
      const s = init && init.signal;
      if (s) s.addEventListener('abort', () => rej(new DOMException('abortado', 'AbortError')));
      Promise.resolve().then(() => manejar(pedido)).then(res, rej);
    });
  }
  const cache = {
    match: async r => { const x = almacen.get(clave(r)); return x ? x.clone() : undefined; },
    put: async (r, resp) => { const b = await resp.arrayBuffer(); if (op.putMs) await p322Dormir(op.putMs); almacen.set(clave(r), new Response(b, { status: resp.status, headers: resp.headers })); },
    addAll: async reqs => { for (const q of reqs) await cache.put(q, await red(q, {})); }
  };
  const cachesFalso = { open: async () => cache, keys: async () => [], delete: async () => true, match: r => cache.match(r) };
  const oyentes = {}, navegador = { onLine: op.online !== false };
  const cliente = { postMessage: m => { avisos.push(m); } };
  const selfFalso = { addEventListener: (k, f) => { oyentes[k] = f; }, skipWaiting: () => Promise.resolve(), navigator: navegador,
                      clients: { claim: () => Promise.resolve(), matchAll: () => Promise.resolve([cliente]) } };
  const api = new Function('self', 'caches', 'fetch',
    src + '\n;return { swAppVersionDe: swAppVersionDe, swVersionEsMasNueva: swVersionEsMasNueva };')(selfFalso, cachesFalso, red);
  const APP = clave('./index.html');
  return {
    sinReemplazo: sinReemplazo, oyentes: oyentes, pedidos: pedidos, avisos: avisos, navegador: navegador, api: api,
    redCon: f => { manejar = f; },
    guardar: (texto, cab) => { almacen.set(APP, new Response(texto, { status: 200, headers: cab || {} })); },
    guardadoTexto: async () => { const r = almacen.get(APP); return r ? r.clone().text() : null; },
    guardadoEtag: () => { const r = almacen.get(APP); return r ? r.headers.get('etag') : null; },
    /* Una navegación: { texto, ms, fondo }. `fondo` es el `waitUntil` del evento: resuelve cuando terminó TODO, también lo que
       pasó el tope. */
    navegar: async ruta => {
      let respuesta = null; const esperas = [];
      const t0 = performance.now();
      oyentes.fetch({ request: { url: new URL(ruta || './', BASE).href, mode: 'navigate', method: 'GET' },
                      respondWith: p => { respuesta = p; }, waitUntil: p => { esperas.push(p); } });
      const resp = await respuesta;
      const ms = Math.round(performance.now() - t0);
      return { texto: resp ? await resp.text() : null, ms: ms, fondo: Promise.all(esperas) };
    },
    /* El mensaje `revisar` que manda la app: { msgs, estado, fondo }. */
    revisar: app => new Promise(res => {
      const msgs = [], esperas = [];
      oyentes.message({ data: { tipo: 'revisar', app: app },
        ports: [{ postMessage: m => { msgs.push(m); if (m && m.tipo === 'revisado') res({ msgs: msgs, estado: m.estado, fondo: Promise.all(esperas) }); } }],
        waitUntil: p => { esperas.push(p); } });
    })
  };
}

/* ── el worker, al abrir ──────────────────────────────────────────────────────────────────────── */

PRUEBAS.caso('🔴 P322 · el worker de los casos es el `sw.js` real: lee la APP_VERSION de la fuente y compara versiones por tramos', async () => {
  const sw = await p322Sw();
  PRUEBAS.igual(sw.sinReemplazo, [], 'guarda: los tres topes se encontraron y se acortaron (si cambia su forma, esto lo dice)');
  const index = await (await fetch('/index.html?v=' + Date.now())).text();
  PRUEBAS.igual(sw.api.swAppVersionDe(index), APP_VERSION, 'la regex del worker encuentra la APP_VERSION real (' + APP_VERSION + ')');
  PRUEBAS.igual(sw.api.swAppVersionDe(p322App('7.84')), '7.84', 'y la de las apps de mentira de estos casos');
  const tabla = [['6.70', '6.69', true], ['7.0', '6.99', true], ['6.69', '6.69', false], ['6.68', '6.69', false], ['x', '6.69', false],
                 ['7.10', '7.9', true], ['7.83', '7.9', true], ['7.84', '7.83', true], ['7.83', '7.84', false], ['99.0', '7.83', true]];
  const malos = tabla.filter(x => sw.api.swVersionEsMasNueva(x[0], x[1]) !== x[2]).map(x => x.join(' '));
  PRUEBAS.igual(malos, [], 'compara por tramos numéricos (⚠️ 7.83 es MÁS NUEVA que 7.9: la versión sube de a centésimos)');
});

PRUEBAS.caso('🔴 P322 · abrir sin nada nuevo: el worker pregunta con el ETag de lo guardado, el hosting contesta 304 y se abre lo guardado', async () => {
  const A = p322App('7.83'), red = p => p.inm === 'W/"A"' ? p322_304() : p322Resp(p322App('7.84'), 'W/"B"');
  const sw = await p322Sw({ red: red });
  sw.guardar(A, { etag: 'W/"A"' });
  const n = await sw.navegar('./');
  PRUEBAS.igual(n.texto, A, '🔴 se abre lo guardado');
  PRUEBAS.igual(sw.pedidos.map(p => [p.inm, p.cache]), [['W/"A"', 'no-store']],
    'con UN pedido condicional y sin el caché HTTP: el 304 no trae cuerpo (antes se bajaba la app entera en cada apertura)');
  PRUEBAS.cierto(n.ms < P322_RESP + 150, 'y no espera ningún tope · ' + n.ms + ' ms');
  /* DISCRIMINADOR · lo que decide es el ETag: con otro guardado, el mismo hosting manda la nueva */
  const sw2 = await p322Sw({ red: red });
  sw2.guardar(A, { etag: 'W/"viejo"' });
  PRUEBAS.igual((await sw2.navegar('./')).texto, p322App('7.84'), 'DISCRIMINADOR · con otro ETag guardado, el hosting manda la 7.84 y se abre ésa');
  /* sin ETag, por la fecha */
  const sw3 = await p322Sw({ red: () => p322_304() });
  sw3.guardar(A, { 'last-modified': 'Wed, 23 Dec 2026 12:00:00 GMT' });
  await sw3.navegar('./');
  PRUEBAS.igual([sw3.pedidos[0].inm, sw3.pedidos[0].ims], [null, 'Wed, 23 Dec 2026 12:00:00 GMT'], 'lo guardado sin ETag pregunta por la fecha (If-Modified-Since)');
});

PRUEBAS.caso('🔴 P322 · abrir con una versión nueva que llega a tiempo: se abre ESA (sin recargar) y queda guardada con su ETag', async () => {
  const sw = await p322Sw({ red: () => p322Resp(p322App('7.84'), 'W/"B"') });
  sw.guardar(p322App('7.83'), { etag: 'W/"A"' });
  const n = await sw.navegar('./');
  await n.fondo;
  PRUEBAS.igual(n.texto, p322App('7.84'), '🔴 la página que se abre ya es la 7.84 (antes: la 7.83, y después una recarga a la vista)');
  PRUEBAS.igual([await sw.guardadoTexto(), sw.guardadoEtag()], [p322App('7.84'), 'W/"B"'], 'y quedó guardada con su ETag: la apertura siguiente pregunta por ésa');
  PRUEBAS.igual(sw.avisos, [], 'y no se le avisa nada a ninguna ventana (antes: `version-nueva`, que la recargaba en la sesión)');
});

PRUEBAS.caso('🔴 P322 · la nueva tarda más que el tope: se abre la guardada en el tope, la nueva termina de bajar sola y la abre la apertura siguiente', async () => {
  const sw = await p322Sw({ red: () => p322CuerpoLento(p322App('7.84'), 'W/"B"', P322_TOTAL + 300) });
  sw.guardar(p322App('7.83'), { etag: 'W/"A"' });
  const n = await sw.navegar('./');
  PRUEBAS.igual(n.texto, p322App('7.83'), '🔴 al tope se abre la guardada: con la señal débil, la pantalla no queda esperando');
  PRUEBAS.cierto(n.ms >= P322_TOTAL - 40 && n.ms < P322_TOTAL + 250, 'y lo que esperó fue el tope total · ' + n.ms + ' ms (tope ' + P322_TOTAL + ')');
  PRUEBAS.igual(await sw.guardadoTexto(), p322App('7.83'), 'guarda: en ese momento la nueva todavía no había llegado');
  await n.fondo;
  PRUEBAS.igual(await sw.guardadoTexto(), p322App('7.84'), '🔴 terminó de bajar en segundo plano (`waitUntil`) y quedó guardada');
  PRUEBAS.igual(sw.avisos, [], 'sin avisarle a la app abierta: en la sesión no se recarga');
  PRUEBAS.igual((await sw.navegar('./')).texto, p322App('7.84'), 'la apertura siguiente abre la 7.84');
  /* DISCRIMINADOR · el mismo cuerpo, a tiempo */
  const sw2 = await p322Sw({ red: () => p322CuerpoLento(p322App('7.84'), 'W/"B"', P322_TOTAL - 300) });
  sw2.guardar(p322App('7.83'), { etag: 'W/"A"' });
  PRUEBAS.igual((await sw2.navegar('./')).texto, p322App('7.84'), 'DISCRIMINADOR · con el cuerpo a tiempo, se abre la nueva en la misma apertura');
});

PRUEBAS.caso('P322 · el hosting tarda en contestar más que el tope de respuesta: se abre lo guardado en ese tope, y lo que conteste después queda para la siguiente', async () => {
  const sw = await p322Sw({ red: () => p322Dormir(P322_RESP + 250).then(() => p322Resp(p322App('7.84'), 'W/"B"')) });
  sw.guardar(p322App('7.83'), { etag: 'W/"A"' });
  const n = await sw.navegar('./');
  PRUEBAS.igual(n.texto, p322App('7.83'), 'se abre lo guardado');
  PRUEBAS.cierto(n.ms >= P322_RESP - 40 && n.ms < P322_RESP + 200, 'al tope de RESPUESTA, no al total · ' + n.ms + ' ms (tope ' + P322_RESP + ')');
  await n.fondo;
  PRUEBAS.igual(await sw.guardadoTexto(), p322App('7.84'), 'y lo que llegó después quedó guardado');
});

PRUEBAS.caso('🔴 P322 · sin señal: con el hosting caído se abre lo guardado en el acto, y sin conexión ni se intenta', async () => {
  const sw = await p322Sw({ red: () => Promise.reject(new TypeError('Failed to fetch')) });
  sw.guardar(p322App('7.83'), { etag: 'W/"A"' });
  const n = await sw.navegar('./');
  PRUEBAS.igual(n.texto, p322App('7.83'), '🔴 el hosting caído: lo guardado');
  PRUEBAS.cierto(n.ms < P322_RESP, 'sin esperar el tope · ' + n.ms + ' ms');
  const sw2 = await p322Sw({ online: false, red: () => p322Resp(p322App('7.84'), 'W/"B"') });
  sw2.guardar(p322App('7.83'), { etag: 'W/"A"' });
  PRUEBAS.igual([(await sw2.navegar('./')).texto, sw2.pedidos.length], [p322App('7.83'), 0], '🔴 sin conexión (`navigator.onLine` falso): lo guardado, sin un solo pedido');
  sw2.navegador.onLine = true;
  PRUEBAS.igual([(await sw2.navegar('./')).texto, sw2.pedidos.length], [p322App('7.84'), 1], 'DISCRIMINADOR · con conexión, el mismo worker pregunta y abre la nueva');
});

PRUEBAS.caso('🔴 P322 · nunca vuelve atrás: una réplica vieja, una página de error con 200, un 500 o un 404 no reemplazan a la app guardada', async () => {
  const casos = [['réplica vieja (7.82)', () => p322Resp(p322App('7.82'), 'W/"V"')],
                 ['página de error con 200, sin APP_VERSION', () => p322Resp('<html>Error del sitio</html>', 'W/"E"')],
                 ['500', () => p322Resp('falla', null, 500)], ['404', () => p322Resp('no está', null, 404)]];
  for (const c of casos) {
    const sw = await p322Sw({ red: c[1] });
    sw.guardar(p322App('7.83'), { etag: 'W/"A"' });
    const n = await sw.navegar('./');
    await n.fondo;
    PRUEBAS.igual([n.texto, await sw.guardadoTexto(), sw.guardadoEtag()], [p322App('7.83'), p322App('7.83'), 'W/"A"'], '🔴 ' + c[0] + ': se abre y se queda la 7.83');
  }
  const sw = await p322Sw({ red: () => p322Resp(p322App('7.84'), 'W/"B"') });
  sw.guardar(p322App('7.83'), { etag: 'W/"A"' });
  PRUEBAS.igual((await sw.navegar('./')).texto, p322App('7.84'), 'DISCRIMINADOR · una más nueva sí entra');
  /* Y las guardas no traban la salida: si lo guardado no es la app (la instalación guarda lo que conteste el hosting, y una
     página de error con 200 pasa `addAll`), la app de verdad lo reemplaza en la apertura siguiente. */
  const sw2 = await p322Sw({ red: () => p322Resp(p322App('7.84'), 'W/"B"') });
  sw2.guardar('<html>Error del sitio</html>', { etag: 'W/"E"' });
  const n2 = await sw2.navegar('./');
  await n2.fondo;
  PRUEBAS.igual([n2.texto, await sw2.guardadoTexto()], [p322App('7.84'), p322App('7.84')], 'lo guardado era una página de error: la app que trae la red se abre y la reemplaza');
});

/* ⚠️ VERIFICADOR, H2 · «nunca vuelve atrás» también entre DOS revisiones. La de arriba compara contra lo guardado al empezar; éstas,
   contra lo que se guardó MIENTRAS tanto. */
PRUEBAS.caso('🔴 P322 · H2 · una apertura con señal débil que termina en el fondo no pisa la versión más nueva que guardó otra apertura', async () => {
  const sw = await p322Sw();
  PRUEBAS.igual(sw.sinReemplazo, [], 'guarda: los topes del worker se acortaron');
  sw.guardar(p322App('7.82'), { etag: 'W/"A"' });
  let publicada = '7.83';
  sw.redCon(() => publicada === '7.83' ? p322CuerpoLento(p322App('7.83'), 'W/"B"', P322_TOTAL + 300) : p322Resp(p322App('7.84'), 'W/"C"'));
  const a = await sw.navegar('./');
  PRUEBAS.igual(a.texto, p322App('7.82'), 'guarda: con la señal débil, la apertura 1 pasó el tope y abrió la guardada (la 7.83 sigue bajando en el fondo)');
  publicada = '7.84';
  const b = await sw.navegar('./');
  PRUEBAS.igual(b.texto, p322App('7.84'), 'guarda: la apertura 2, después de publicar la 7.84, la abre y la guarda');
  await a.fondo;
  PRUEBAS.igual(await sw.guardadoTexto(), p322App('7.84'), '🔴 H2 · cuando la 1 termina de bajar la 7.83, lo guardado SIGUE siendo la 7.84 (antes: la 7.83 encima)');
  PRUEBAS.igual((await sw.navegar('./')).texto, p322App('7.84'), '🔴 y la apertura siguiente abre la 7.84: no vuelve atrás');
});

PRUEBAS.caso('🔴 P322 · H2 · dos revisiones que guardan al mismo tiempo van de a una: queda la más nueva', async () => {
  /* Las dos contestan juntas, la más nueva primero, y el caché tarda en guardar: sin ir DE A UNA, las dos releen la 7.82 antes de
     que ninguna guarde, y la última en guardar (la 7.83) gana. */
  const sw = await p322Sw({ putMs: 40 });
  sw.guardar(p322App('7.82'), { etag: 'W/"A"' });
  const pend = [];
  sw.redCon(() => new Promise(res => pend.push(res)));
  const a = await sw.navegar('./');
  const b = await sw.navegar('./');
  PRUEBAS.igual([a.texto, b.texto, pend.length], [p322App('7.82'), p322App('7.82'), 2], 'guarda: las dos aperturas pasaron el tope con la guardada y siguen esperando a la red');
  pend[1](p322Resp(p322App('7.84'), 'W/"C"'));
  pend[0](p322Resp(p322App('7.83'), 'W/"B"'));
  await Promise.all([a.fondo, b.fondo]);
  PRUEBAS.igual(await sw.guardadoTexto(), p322App('7.84'), '🔴 H2 · lo guardado es la 7.84: la 7.83, que llegó al mismo tiempo, no la pisó');
  PRUEBAS.igual(sw.guardadoEtag(), 'W/"C"', 'y con su ETag: la apertura siguiente pregunta por la 7.84');
});

PRUEBAS.caso('P322 · el mismo texto con otro ETag (un despliegue que no tocó la app) se guarda igual: la apertura siguiente da 304 en vez de bajarla entera', async () => {
  const A = p322App('7.83');
  const sw = await p322Sw({ fresca: 0, red: p => p.inm === 'W/"A2"' ? p322_304() : p322Resp(A, 'W/"A2"') });
  sw.guardar(A, { etag: 'W/"A"' });
  const n = await sw.navegar('./');
  await n.fondo;
  PRUEBAS.igual([n.texto, sw.guardadoEtag()], [A, 'W/"A2"'], 'se abre la misma app y queda guardada con el ETag nuevo');
  await sw.navegar('./');
  PRUEBAS.igual(sw.pedidos.map(p => p.inm), ['W/"A"', 'W/"A2"'], 'y la apertura siguiente pregunta por ése (y recibe 304)');
});

PRUEBAS.caso('P322 · una revisión de hace segundos vale para la navegación que la sigue (la recarga después de `revisar`): no vuelve a la red', async () => {
  const sw = await p322Sw({ red: () => p322_304() });
  sw.guardar(p322App('7.83'), { etag: 'W/"A"' });
  await sw.navegar('./'); await sw.navegar('./');
  PRUEBAS.igual(sw.pedidos.length, 1, 'dos aperturas seguidas, un solo pedido');
  const sw2 = await p322Sw({ fresca: 0, red: () => p322_304() });
  sw2.guardar(p322App('7.83'), { etag: 'W/"A"' });
  await sw2.navegar('./'); await sw2.navegar('./');
  PRUEBAS.igual(sw2.pedidos.length, 2, 'DISCRIMINADOR · con la ventana en 0, cada apertura pregunta');
});

PRUEBAS.caso('P322 · sin nada guardado (el navegador vació el almacenamiento): espera a la red, y guarda sólo si es la app', async () => {
  const sw = await p322Sw({ red: () => p322Resp(p322App('7.83'), 'W/"A"') });
  const n = await sw.navegar('./');
  PRUEBAS.igual([n.texto, await sw.guardadoTexto()], [p322App('7.83'), p322App('7.83')], 'la app que trae la red se abre y se guarda');
  const sw2 = await p322Sw({ red: () => p322Resp('<html>Error del sitio</html>', 'W/"E"') });
  const n2 = await sw2.navegar('./');
  PRUEBAS.igual([n2.texto, await sw2.guardadoTexto()], ['<html>Error del sitio</html>', null],
    'una página de error se muestra, pero no se guarda: no queda servida en cada apertura sin señal');
});

PRUEBAS.caso('P322 · otra página del mismo sitio (el panel de pruebas) va a la red: no se le sirve la app', async () => {
  const sw = await p322Sw({ red: p => p322Resp('panel ' + p.url, null) });
  sw.guardar(p322App('7.83'), { etag: 'W/"A"' });
  const n = await sw.navegar('./pruebas/panel.html');
  PRUEBAS.cierto(/^panel .*\/pruebas\/panel\.html$/.test(n.texto || ''), 'se abre lo que se pidió · ' + n.texto);
});

PRUEBAS.caso('🔴 P322 · `revisar` (lo que pregunta la app al volver del fondo): acusa en el acto y compara con LA VERSIÓN ABIERTA', async () => {
  /* 1 · lo guardado ya es más nuevo que la abierta (lo trajo una apertura que pasó el tope, o el `sw.js` nuevo): sin red */
  let sw = await p322Sw({ red: () => Promise.reject(new TypeError('no debería ir a la red')) });
  sw.guardar(p322App('7.84'), { etag: 'W/"B"' });
  let r = await sw.revisar('7.83');
  PRUEBAS.igual(r.msgs[0], { tipo: 'revisando' }, 'el primer mensaje es el acuse: así la app distingue a un worker de antes de P322, que no contesta');
  PRUEBAS.igual([r.estado, sw.pedidos.length], ['nueva', 0], '🔴 guardada 7.84 y abierta 7.83: «nueva», sin ir a la red');
  /* 2 · iguales, y el hosting da 304 */
  sw = await p322Sw({ red: () => p322_304() });
  sw.guardar(p322App('7.83'), { etag: 'W/"A"' });
  r = await sw.revisar('7.83');
  PRUEBAS.igual([r.estado, sw.pedidos.length], ['igual', 1], 'guardada y abierta iguales, hosting 304: «igual»');
  /* 3 · la red trae una más nueva: «nueva», y queda guardada para la recarga */
  sw = await p322Sw({ red: () => p322Resp(p322App('7.84'), 'W/"B"') });
  sw.guardar(p322App('7.83'), { etag: 'W/"A"' });
  r = await sw.revisar('7.83');
  PRUEBAS.igual([r.estado, await sw.guardadoTexto()], ['nueva', p322App('7.84')], '🔴 la red trae la 7.84: «nueva», y queda guardada');
  const n = await sw.navegar('./');
  PRUEBAS.igual([n.texto, sw.pedidos.length], [p322App('7.84'), 1], 'la recarga que sigue abre la 7.84 sin otro pedido');
  /* 4 · el worker nació con una copia atrasada (P191) y la red trae la que ya está abierta */
  sw = await p322Sw({ red: () => p322Resp(p322App('7.83'), 'W/"A"') });
  sw.guardar(p322App('7.82'), { etag: 'W/"V"' });
  PRUEBAS.igual((await sw.revisar('7.83')).estado, 'igual', '🔴 guardada 7.82 (atrasada) y la red trae la 7.83 que ya está abierta: «igual», no recarga en vano');
  sw = await p322Sw({ red: () => p322Resp(p322App('7.84'), 'W/"B"') });
  sw.guardar(p322App('7.82'), { etag: 'W/"V"' });
  PRUEBAS.igual((await sw.revisar('7.83')).estado, 'nueva', 'DISCRIMINADOR · si la red trae una más nueva que la abierta, «nueva»');
  /* 5 · lo que no recarga */
  sw = await p322Sw({ online: false });
  sw.guardar(p322App('7.83'), { etag: 'W/"A"' });
  PRUEBAS.igual((await sw.revisar('7.83')).estado, 'sin-red', 'sin conexión: «sin-red»');
  sw = await p322Sw();
  PRUEBAS.igual((await sw.revisar('7.83')).estado, 'sin-guardado', 'sin nada guardado: «sin-guardado»');
  sw = await p322Sw({ red: () => p322Dormir(P322_RESP + 250).then(() => p322_304()) });
  sw.guardar(p322App('7.83'), { etag: 'W/"A"' });
  PRUEBAS.igual((await sw.revisar('7.83')).estado, 'tope', 'el hosting no contesta a tiempo: «tope»');
  /* 6 · la guarda «no es la app», SOLA. Lo guardado no trae versión (una página de error que guardó la instalación) y el hosting
     contesta otra cosa que no es la app: un portal cautivo de wifi responde 200 a cualquier dirección. Sin la guarda, eso era
     «nueva» y la app recargaba hacia esa página. Con lo guardado normal la frena también `mas-vieja`, porque el comparador toma
     la versión ausente por 0: por eso hace falta este estado para medirla (sabotaje SW3 del 2026-12-23). */
  sw = await p322Sw({ red: () => p322Resp('<html>Inicia sesión en el wifi del aeropuerto</html>', 'W/"P"') });
  sw.guardar('<html>Error del sitio</html>', { etag: 'W/"E"' });
  PRUEBAS.igual([(await sw.revisar('7.83')).estado, await sw.guardadoTexto()], ['no-es-la-app', '<html>Error del sitio</html>'],
    '🔴 lo guardado no es la app y la red trae un portal de wifi: «no-es-la-app», sin guardarlo ni recargar hacia él');
});

/* ── la app, al volver del fondo ──────────────────────────────────────────────────────────────── */

/* R18 · lo que dejen abierto otros casos no puede decidir éste: se esconden las ventanas abiertas (y se devuelven al salir) y
   se sueltan las marcas de envíos que la suite deja colgadas. Lo que el `visibilitychange` le pide al servidor (las tareas,
   la contraseña de P394b) no sale: no es lo que se mide. */
function p322Preparar(){
  const abiertas = [...document.querySelectorAll('.overlay.show, .ios-modal.show')];
  abiertas.forEach(o => o.classList.remove('show'));
  [_colaEnVuelo, _empEnVuelo, _gestEnVuelo, _bitEnVuelo].forEach(m => { try { Object.keys(m).forEach(k => { delete m[k]; }); } catch (e) {} });
  const html = document.documentElement, teniaSinAnim = html.classList.contains('sin-animaciones');
  const o = { rec: window.versionRecargar, tar: window.tareasCargar, mis: window.misSincronizar };
  const est = { recargas: 0 };
  window.versionRecargar = () => { est.recargas++; };
  window.tareasCargar = () => {};
  window.misSincronizar = () => Promise.resolve(false);
  est.fin = () => {
    window.versionRecargar = o.rec; window.tareasCargar = o.tar; window.misSincronizar = o.mis;
    try { versionTapar(false); } catch (e) {}
    try { cicloTickStop(); } catch (e) {}
    if (teniaSinAnim) html.classList.add('sin-animaciones');
    abiertas.forEach(x => x.classList.add('show'));
    try { syncScrollLock(); } catch (e) {}
  };
  return est;
}
/* El controlador de la página: le pasa al worker de mentira lo que la app manda, con el puerto REAL del MessageChannel.
   `op.mudo`: un worker de antes de P322, que no conoce `revisar`. `op.soloAcuse`: acusa y no termina nunca. `op.tira`. */
function p322Controlador(sw, op){
  op = op || {};
  const visto = [];
  const ctrl = { postMessage: (m, ports) => {
    visto.push(m && m.tipo);
    if (op.tira) throw new Error('postMessage');
    if (op.mudo) return;
    if (op.soloAcuse) { ports[0].postMessage({ tipo: 'revisando' }); return; }
    sw.oyentes.message({ data: m, ports: [ports[0]], waitUntil: () => {} });
  } };
  Object.defineProperty(navigator.serviceWorker, 'controller', { value: ctrl, configurable: true });
  return { visto: visto, quitar: () => { delete navigator.serviceWorker.controller; } };
}
/* Volver del fondo por el camino real: el `visibilitychange` despachado de verdad, en los dos sentidos. Entre las dos mitades se
   corre la marca de cuándo se fue (`_versionOcultaDesde`), como `p394b` corre la suya. `versionAlVolver` se envuelve SÓLO para
   esperar su promesa: el oyente la llama por su nombre y la envoltura llama a la real. */
async function p322Volver(minutos, alMedio){
  let oculto = true;
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => oculto });
  const orig = window.versionAlVolver;
  let promesa = null, arg = null;
  window.versionAlVolver = function (ms){ arg = ms; promesa = orig.apply(this, arguments); return promesa; };
  try {
    document.dispatchEvent(new Event('visibilitychange'));
    const anotada = _versionOcultaDesde;
    _versionOcultaDesde = Date.now() - minutos * 60000;
    if (alMedio) alMedio();   // lo demás que la app anotó al irse también pasó hace `minutos` (el toast pendiente, P188)
    oculto = false;
    const t0 = performance.now();
    document.dispatchEvent(new Event('visibilitychange'));
    const tapadaEnElActo = document.body.classList.contains('abriendo');
    const r = promesa ? await promesa : '(el oyente no la llamó)';
    return { r: r, arg: arg, anotada: anotada, tapadaEnElActo: tapadaEnElActo, despues: _versionOcultaDesde,
             tapadaAlFinal: document.body.classList.contains('abriendo'), ms: Math.round(performance.now() - t0) };
  } finally {
    window.versionAlVolver = orig;
    delete document.hidden;
  }
}

PRUEBAS.caso('🔴 P322 · volver del fondo después de 11 minutos con una versión nueva guardada: tapa en el mismo turno y recarga debajo', async () => {
  const sw = await p322Sw();
  PRUEBAS.igual(sw.sinReemplazo, [], 'guarda: los topes del worker se acortaron');
  sw.guardar(p322App('99.0'), { etag: 'W/"N"' });
  const est = p322Preparar(), c = p322Controlador(sw);
  try {
    const v = await p322Volver(11);
    PRUEBAS.cierto(v.anotada > 0 && Math.abs(Date.now() - v.anotada) < 60000, 'al ocultarse, la app anotó cuándo se iba · ' + v.anotada);
    PRUEBAS.cierto(Math.abs(v.arg - 11 * 60000) < 5000, 'y al volver midió cuánto estuvo oculta · ' + v.arg + ' ms');
    PRUEBAS.igual(v.despues, 0, 'y borró la marca: la vuelta siguiente se mide de cero');
    PRUEBAS.cierto(v.tapadaEnElActo, '🔴 la pantalla se tapa en el mismo turno del evento: no llega a verse la app de antes');
    PRUEBAS.igual(v.r, 'recarga', '🔴 había una versión nueva: recarga');
    PRUEBAS.igual(est.recargas, 1, 'una sola vez');
    PRUEBAS.cierto(v.tapadaAlFinal, 'y la tapa queda puesta: la recarga ocurre debajo, y la persona ve abrir la app');
    PRUEBAS.igual([c.visto, sw.pedidos.length], [['revisar'], 0], 'la app le preguntó una vez, y el worker contestó con lo guardado sin ir a la red');
  } finally { c.quitar(); est.fin(); }
});

PRUEBAS.caso('🔴 P322 · DISCRIMINADOR · volver a los 5 minutos no es abrir la app: ni tapa ni pregunta, aunque haya una versión nueva', async () => {
  const sw = await p322Sw();
  sw.guardar(p322App('99.0'), { etag: 'W/"N"' });
  const est = p322Preparar(), c = p322Controlador(sw);
  try {
    const v = await p322Volver(5);
    PRUEBAS.igual([v.r, v.tapadaEnElActo, est.recargas, c.visto], ['no-es-apertura', false, 0, []],
      '🔴 «si está usándola no debe actualizarse ahí»: cinco minutos en el fondo son la misma sesión (CLV_APERTURA_MIN = ' + CLV_APERTURA_MIN + ')');
  } finally { c.quitar(); est.fin(); }
});

PRUEBAS.caso('🔴 P322 · volver del fondo sin nada nuevo: tapa mientras el worker revisa (un 304), destapa y no recarga', async () => {
  const sw = await p322Sw({ red: p => p.inm === 'W/"A"' ? p322_304() : p322Resp(p322App('99.0'), 'W/"N"') });
  sw.guardar(p322App(APP_VERSION), { etag: 'W/"A"' });
  const est = p322Preparar(), c = p322Controlador(sw);
  try {
    const v = await p322Volver(11);
    PRUEBAS.igual([v.r, est.recargas], ['igual', 0], '🔴 «igual»: no recarga');
    PRUEBAS.cierto(v.tapadaEnElActo && !v.tapadaAlFinal, 'tapó mientras preguntaba y destapó al saber');
    PRUEBAS.igual(sw.pedidos.map(p => p.inm), ['W/"A"'], 'con un pedido condicional por el ETag de lo guardado');
  } finally { c.quitar(); est.fin(); }
});

PRUEBAS.caso('P322 · volver del fondo cuando la versión nueva la trae la red en ese momento: el worker la baja, la guarda, y la app recarga', async () => {
  const sw = await p322Sw({ red: () => p322Resp(p322App('99.0'), 'W/"N"') });
  sw.guardar(p322App(APP_VERSION), { etag: 'W/"A"' });
  const est = p322Preparar(), c = p322Controlador(sw);
  try {
    const v = await p322Volver(11);
    PRUEBAS.igual([v.r, est.recargas, await sw.guardadoTexto()], ['recarga', 1, p322App('99.0')], 'recarga, con la nueva ya guardada para servirla');
    const n = await sw.navegar('./');
    PRUEBAS.igual([n.texto, sw.pedidos.length], [p322App('99.0'), 1], 'y la navegación de esa recarga abre la nueva sin volver a la red');
  } finally { c.quitar(); est.fin(); }
});

PRUEBAS.caso('🔴 P322 · con un test abierto, volver del fondo no tapa ni pregunta: la apertura queda para cuando termine', async () => {
  const sw = await p322Sw();
  sw.guardar(p322App('99.0'), { etag: 'W/"N"' });
  const est = p322Preparar(), c = p322Controlador(sw), test = document.getElementById('testOverlay');
  try {
    test.classList.add('show');
    const v = await p322Volver(11);
    PRUEBAS.igual([v.r, v.tapadaEnElActo, est.recargas, c.visto], ['ocupada', false, 0, []], '🔴 el cuestionario a medio contestar se queda');
    test.classList.remove('show');
    const v2 = await p322Volver(11);
    PRUEBAS.igual([v2.r, est.recargas], ['recarga', 1], 'DISCRIMINADOR · cerrado el test, la vuelta siguiente recarga');
  } finally { test.classList.remove('show'); c.quitar(); est.fin(); }
});

PRUEBAS.caso('🔴 P322 · un worker de antes de P322 (no conoce `revisar`): la app destapa sola a los 1,5 s y sigue con lo que tiene', async () => {
  const sw = await p322Sw();
  const est = p322Preparar(), c = p322Controlador(sw, { mudo: true });
  try {
    const v = await p322Volver(11);
    PRUEBAS.igual([v.r, est.recargas, c.visto], ['sin-acuse', 0, ['revisar']], '🔴 sin acuse: «sin-acuse», no recarga');
    PRUEBAS.cierto(v.tapadaEnElActo && !v.tapadaAlFinal, 'tapó y destapó');
    PRUEBAS.cierto(v.ms >= VERSION_ACUSE_MS - 100 && v.ms < VERSION_ACUSE_MS + 800, 'a los ' + v.ms + ' ms (el tope del acuse es ' + VERSION_ACUSE_MS + ')');
  } finally { c.quitar(); est.fin(); }
});

PRUEBAS.caso('P322 · sin worker controlando la página, o con uno que tira al preguntarle: no tapa, o destapa en el acto', async () => {
  const est = p322Preparar();
  try {
    /* ⚠️ Se fija en `null` a propósito: según cómo se corra la suite, la página SÍ queda controlada por el `sw.js` real (lo
       registra el arranque de la app y `clients.claim` toma el iframe). Medido el 2026-12-23 con `correr-detalle.js`: el
       worker real contestó «igual». No hay que suponer que no hay worker. */
    Object.defineProperty(navigator.serviceWorker, 'controller', { value: null, configurable: true });
    let v;
    try { v = await p322Volver(11); } finally { delete navigator.serviceWorker.controller; }
    PRUEBAS.igual([v.r, v.tapadaEnElActo, est.recargas], ['sin-worker', false, 0], 'sin controlador (la primera visita, o un navegador sin workers): «sin-worker», sin tapa');
    const sw = await p322Sw(), c = p322Controlador(sw, { tira: true });
    try {
      const v2 = await p322Volver(11);
      PRUEBAS.igual([v2.r, v2.tapadaAlFinal, est.recargas], ['error', false, 0], 'el mensaje tira: «error», destapada, sin recargar');
    } finally { c.quitar(); }
  } finally { est.fin(); }
});

PRUEBAS.caso('🔴 P322 · el worker acusa y no termina nunca: a los 8 s la app destapa sola (no queda tapada)', async () => {
  const sw = await p322Sw();
  const est = p322Preparar(), c = p322Controlador(sw, { soloAcuse: true });
  try {
    const v = await p322Volver(11);
    PRUEBAS.igual([v.r, v.tapadaAlFinal, est.recargas], ['sin-respuesta', false, 0], '🔴 «sin-respuesta»: destapada y sin recargar');
    PRUEBAS.cierto(v.ms >= VERSION_REVISION_MS - 100 && v.ms < VERSION_REVISION_MS + 900, 'a los ' + v.ms + ' ms (el tope es ' + VERSION_REVISION_MS + ')');
  } finally { c.quitar(); est.fin(); }
});

PRUEBAS.caso('🔴 P322 · la tapa queda encima de TODO lo que se fija a la pantalla y toma los toques (inventario, R24)', () => {
  const pre = document.getElementById('preCarga'), po = document.getElementById('portalOverlay');
  const poTenia = po.classList.contains('show');
  PRUEBAS.cierto(document.body.classList.contains('listo'), 'guarda: la app terminó de arrancar (`body.listo`): la pantalla de arranque ya se había ido');
  try {
    po.classList.add('show');
    versionTapar(true);
    const cs = getComputedStyle(pre);
    PRUEBAS.igual([cs.display, cs.position, cs.zIndex, cs.pointerEvents], ['flex', 'fixed', '2000', 'auto'], 'la tapa: a la vista, fija, a 2000 y tomando los toques');
    /* R12 · cubre la pantalla entera al ancho que sea (la suite se corre a 375, 768 y 1366 con `W`/`H`) · R13 · su fondo es el token
       de la pantalla de arranque, el mismo en los dos temas a propósito (= `background_color` del manifiesto). */
    const rr = pre.getBoundingClientRect();
    PRUEBAS.igual([Math.round(rr.left), Math.round(rr.top), Math.round(rr.width), Math.round(rr.height)], [0, 0, innerWidth, innerHeight],
      'cubre la pantalla entera (' + innerWidth + '×' + innerHeight + ')');
    const fondo = cs.backgroundColor, html = document.documentElement, temaAntes = html.getAttribute('data-tema');
    PRUEBAS.cierto(!!fondo && fondo !== 'rgba(0, 0, 0, 0)' && fondo !== 'transparent', 'con fondo propio · ' + fondo);
    try { html.setAttribute('data-tema', 'oscuro');
      PRUEBAS.igual(getComputedStyle(pre).backgroundColor, fondo, 'y el mismo en el tema oscuro (`--arranque-bg` no cambia con el tema)');
    } finally { if (temaAntes === null) html.removeAttribute('data-tema'); else html.setAttribute('data-tema', temaAntes); }
    /* R24 · el inventario de todo lo que hoy se fija a la pantalla, con su z-index calculado */
    const fijos = [...document.querySelectorAll('body *')].filter(el => el !== pre && !pre.contains(el) && getComputedStyle(el).position === 'fixed');
    const z = fijos.map(el => ({ q: el.id || String(el.className || el.tagName).slice(0, 40), z: parseInt(getComputedStyle(el).zIndex, 10) || 0 }));
    z.sort((a, b) => b.z - a.z);
    PRUEBAS.alMenos(fijos.length, 5, 'guarda: el inventario encontró ' + fijos.length + ' elementos fijos');
    PRUEBAS.igual(z.filter(x => x.z >= 2000), [], '🔴 ninguno queda a la altura de la tapa o encima · los más altos: ' + JSON.stringify(z.slice(0, 3)));
    const r = pre.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height * 0.8;   // abajo del logo: donde estaría un botón del portal
    const toca = document.elementFromPoint(x, y);
    PRUEBAS.cierto(!!toca && (toca === pre || pre.contains(toca)), '🔴 un toque cae en la tapa, no atraviesa al portal · ' + (toca && (toca.id || toca.className)));
    versionTapar(false);
    PRUEBAS.igual(getComputedStyle(pre).display, 'none', 'DISCRIMINADOR · destapada, la pantalla de arranque no está');
    const toca2 = document.elementFromPoint(x, y);
    PRUEBAS.cierto(!!toca2 && !(toca2 === pre || pre.contains(toca2)), 'DISCRIMINADOR · y el mismo toque llega a lo que hay debajo · ' + (toca2 && (toca2.id || toca2.className)));
  } finally { versionTapar(false); po.classList.toggle('show', poTenia); try { syncScrollLock(); } catch (e) {} }
});

PRUEBAS.caso('P322 · la tapa tiene su seguro: el reloj se arma al tapar y se desarma al destapar', () => {
  try {
    versionTapar(true);
    PRUEBAS.cierto(!!_versionTapaSeguro, 'al tapar se arma el seguro (destapa solo a los ' + (VERSION_REVISION_MS + 1000) + ' ms, pase lo que pase con el worker)');
    versionTapar(true);
    PRUEBAS.cierto(document.body.classList.contains('abriendo'), 'tapar dos veces no rompe nada');
    versionTapar(false);
    PRUEBAS.igual([_versionTapaSeguro, document.body.classList.contains('abriendo')], [null, false], 'al destapar se desarma: no queda un reloj que destape una tapa futura antes de tiempo');
  } finally { versionTapar(false); }
});

/* ── lo que la app precarga no frena la apertura (el defecto de P301) ─────────────────────────── */

PRUEBAS.caso('🔴 P322 · H3 · con la tapa puesta, el aviso del ciclo detenido no sale debajo ni queda marcado como visto: sale al destapar', () => {
  /* Verificador, H3: la tapa (z 2000) tapa al toast (z 1100), y `cicloDetenidoAvisar` marca el aviso como visto al mostrarlo. Con la
     tapa puesta y una recarga después, el aviso quedaba «visto» sin que nadie lo viera. Camino real: el mismo estado que arma
     `bugs-uso-real-2026-09-17.js` (un ciclo detenido por la regla de las 24 h) y la tapa de verdad (`versionTapar`). */
  const origToast = window.showToast, toasts = [];
  window.showToast = m => { toasts.push(m); };
  const prevLS = Object.assign({}, localStorage);
  const hace = h => new Date(Date.now() - h * 3600000).toISOString();
  const ev = (evento, h) => ({ evento, iso: hace(h), persona: 'Yo', empresa: 'Consorcio HELITEC', departamento: 'Operaciones', cargo: 'Piloto',
    fecha: hace(h).slice(0, 10), plan: '', test: '', resultado: null });
  const visto = () => { try { return JSON.parse(localStorage.getItem(K_CICLO_DETENIDO_VISTO)) || []; } catch (e) { return []; } };
  try {
    setProfile({ nombre: 'Yo', cedula: '12345678', empresa: 'Consorcio HELITEC', departamento: 'Operaciones', cargo: 'Piloto', sexo: 'F', edad: '34' });
    localStorage.removeItem(K_CICLO_MIO); localStorage.removeItem(K_NOTIF_LOCAL); localStorage.removeItem(K_CICLO_DETENIDO_VISTO);
    localStorage.setItem(K_CICLO_SRV, JSON.stringify([ev('salida_casa', 50), ev('llegada_aero', 49)]));
    PRUEBAS.igual(cicloEstado(cicloMio(), Date.now(), cicloPlan('')).estado, 'detenido', 'guarda: el ciclo está detenido');
    versionTapar(true);
    clearTimeout(_cicDetRevisarT); _cicDetRevisarT = 0;
    cicloDetenidoRevisarAhora();
    PRUEBAS.igual([toasts.length, visto().length], [0, 0], '🔴 con la tapa puesta, ni sale el aviso ni queda marcado como visto');
    PRUEBAS.cierto(!!_cicDetRevisarT, 'y la revisión queda armada otra vez (1,5 s): si no recarga, sale al destapar');
    clearTimeout(_cicDetRevisarT);
    versionTapar(false);
    cicloDetenidoRevisarAhora();
    PRUEBAS.igual(toasts.length, 1, '🔴 destapada, el aviso sale');
    PRUEBAS.igual(visto().length, 1, 'y recién ahí queda marcado como visto');
  } finally {
    window.showToast = origToast;
    try { versionTapar(false); } catch (e) {}
    try { clearTimeout(_cicDetRevisarT); } catch (e) {}
    try { localStorage.clear(); Object.keys(prevLS).forEach(k => localStorage.setItem(k, prevLS[k])); } catch (e) {}
  }
});

PRUEBAS.caso('🔴 P322 · H3 · con un «Deshacer» por reponer, volver del fondo no tapa ni recarga: el botón vuelve, y la apertura siguiente actualiza', async () => {
  /* Verificador, H3: el «Deshacer» que P188 repone al volver quedaba debajo de la tapa, y la recarga se lo quitaba. Camino real: el
     toast con botón de `showToastAccion` (el de la ausencia del panel, 4 s), el `visibilitychange` de verdad en los dos sentidos
     (`toastAnotarAlOcultarse` al irse, `toastReponerAlVolver` al volver) y una versión nueva guardada en el worker. Lo que el toast
     anotó al irse se corre para atrás lo mismo que la marca de la app: en un teléfono, las dos pasaron en el mismo momento. */
  const sw = await p322Sw();
  sw.guardar(p322App('99.0'), { etag: 'W/"N"' });
  const est = p322Preparar(), c = p322Controlador(sw);
  let deshizo = 0;
  const atras = min => () => { const p = _toastPendiente; if (p) { p.ocultoEn -= min * 60000; p.hasta -= min * 60000; } };
  const boton = () => { const b = document.querySelector('#toast.show .toast-btn'); return b ? b.textContent : null; };
  try {
    showToastAccion('Ausencia puesta', 'Deshacer', () => { deshizo++; }, 4000);
    let v = await p322Volver(11, atras(11));
    PRUEBAS.igual([v.r, v.tapadaEnElActo, est.recargas, c.visto.slice()], ['ocupada', false, 0, []],   // copia: el reporte guarda la referencia
      '🔴 a los 11 minutos, con el «Deshacer» por reponer: ni tapa, ni pregunta, ni recarga');
    PRUEBAS.igual(boton(), 'Deshacer', '🔴 y el botón vuelve a la vista (P188)');
    hideToast();
    v = await p322Volver(11);
    PRUEBAS.igual([v.r, est.recargas], ['recarga', 1], 'la apertura siguiente, sin el aviso, actualiza');
    versionTapar(false);
    /* DISCRIMINADOR · el aviso sin botón no frena */
    est.recargas = 0;
    showToast('Guardado', 4000);
    v = await p322Volver(11, atras(11));
    PRUEBAS.igual([v.r, est.recargas], ['recarga', 1], 'DISCRIMINADOR · un aviso sin botón no deja nada sin hacer: actualiza');
    versionTapar(false); hideToast();
    /* DISCRIMINADOR · pasados los 15 minutos el «Deshacer» ya no se repone, así que tampoco frena */
    est.recargas = 0;
    showToastAccion('Ausencia puesta', 'Deshacer', () => { deshizo++; }, 4000);
    v = await p322Volver(16, atras(16));
    PRUEBAS.igual([v.r, est.recargas, boton()], ['recarga', 1, null], 'DISCRIMINADOR · a los 16 minutos ya no se repone: actualiza');
    versionTapar(false);
    /* y el que está A LA VISTA también cuenta (con la pestaña visible: `showToast` anota el pendiente sólo si está oculta) */
    await PRUEBAS.conOculto(false, async () => {
      showToastAccion('Ausencia puesta', 'Deshacer', () => { deshizo++; }, 4000);
      PRUEBAS.cierto(appOcupada(), '🔴 con un «Deshacer» a la vista, la app está ocupada');
      hideToast();
      PRUEBAS.cierto(!appOcupada(), 'y al cerrarse, deja de estarlo');
    });
    PRUEBAS.igual(deshizo, 0, 'nadie tocó «Deshacer»');
  } finally { try { hideToast(); } catch (e) {} _toastPendiente = null; c.quitar(); est.fin(); }
});

PRUEBAS.caso('🔴 P322 · P301 · el usuario que el selector de paneles precarga no frena la actualización; lo que la persona escribe, sí', () => {
  const prevLS = Object.assign({}, localStorage), prevDash = DASH;
  const est = p322Preparar();
  try {
    setProfile({ nombre: 'Prueba P322', empresa: 'Aeroambulancias Silva', cedula: 'V-32200', esSupervisor: true, esServicioMedico: true });
    dashSaveCredsValues('Aeroambulancias Silva', '');
    openPortal();
    const us = document.getElementById('pEmpresa'), pw = document.getElementById('pPass');
    PRUEBAS.cierto(document.getElementById('portalOverlay').classList.contains('show') && document.getElementById('portalGate').style.display !== 'none',
      'guarda: con dos paneles, se abre el selector');
    PRUEBAS.igual([us.value, us.dataset.precargado], ['Aeroambulancias Silva', 'Aeroambulancias Silva'], 'el selector precargó el usuario, y lo marcó');
    PRUEBAS.falso(appOcupada(), '🔴 con sólo lo precargado, la app no está «ocupada»: la apertura puede actualizarla (P301: la frenaba toda la sesión)');
    us.removeAttribute('data-precargado');
    PRUEBAS.cierto(appOcupada(), 'DISCRIMINADOR · sin la marca, el mismo campo la frena (el defecto que midió P301)');
    us.dataset.precargado = us.value;
    us.value = 'Otra empresa';
    PRUEBAS.cierto(appOcupada(), '🔴 si la persona lo cambia, cuenta: ya es algo escrito por ella');
    us.value = 'Aeroambulancias Silva'; pw.value = 'a-medio';
    PRUEBAS.cierto(appOcupada(), 'y una contraseña a medio escribir, también');
    pw.value = '';
  } finally {
    try { closePortal(true); } catch (e) {}
    DASH = prevDash;
    est.fin();
    try { localStorage.clear(); Object.keys(prevLS).forEach(k => localStorage.setItem(k, prevLS[k])); } catch (e) {}
  }
});

PRUEBAS.caso('🔴 P322 · R24 · con el panel abierto (supervisor, servicio médico, Dirección y administrador) y nada escrito, la app no está «ocupada»', () => {
  /* La familia que más tiempo pasa con una ventana abierta es la del panel: `#portalOverlay` queda con `show` todo el rato que
     se lo mira. Si algún campo de adentro trajera un valor puesto por la app sin marcar, quien usa el panel no se actualizaría
     nunca al volver del fondo. Se pinta cada vista por el camino real (`onDashData`) y se listan los campos con algo. */
  const est = p322Preparar(), prevDash = DASH, prevLS = Object.assign({}, localStorage);
  const oFetch = window.fetch, oReloj = window.fetchConReloj, oReq = window.dashRequest;
  window.fetch = () => new Promise(() => {}); window.fetchConReloj = () => new Promise(() => {}); window.dashRequest = () => new Promise(() => {});
  const hoy = new Date().toISOString().substring(0, 10);
  const base = { ok: true, referencia: { kss: 5 }, metricas: ['kss'], comentarios: [], pvt: [], aptitud: [], operacional: [], turnos: [],
    config: {}, marca: null, duty: null, ausencias: {},
    registros: [{ persona: 'Ana Suárez', empresa: 'Consorcio HELITEC', departamento: 'Operaciones', cargo: 'Piloto', fecha: hoy, kss: 4 }] };
  const emp = { action: 'supervisor', usuario: 'Consorcio HELITEC', pass: 'ses_tok.x', dispositivoId: 'p322' };
  const vistas = [
    { q: 'supervisor', p: Object.assign({}, base, { rol: 'supervisor', vista: 'supervisor' }), v: 'supervisor', par: emp, e: 'Consorcio HELITEC' },
    { q: 'servicio médico', p: Object.assign({}, base, { rol: 'supervisor', vista: 'medico' }), v: 'medico', par: emp, e: 'Consorcio HELITEC' },
    { q: 'Dirección', p: Object.assign({}, base, { rol: 'supervisor', vista: 'hseq' }), v: 'hseq', par: emp, e: 'Consorcio HELITEC' },
    { q: 'administrador', v: 'medico', e: 'Todas las empresas',
      p: Object.assign({}, base, { rol: 'admin', vista: 'medico', combinada: false, atajosAdmin: [], visor: null, visorError: null,
        cuentas: [{ empresa: 'Consorcio HELITEC', combinada: false, tieneHseq: true }] }),
      par: { action: 'supervisor', usuario: '*', empresa: '*', pass: 'ses_tok.x', dispositivoId: 'p322' } }
  ];
  const escritos = () => [...document.querySelectorAll('.overlay.show, .ios-modal.show')].flatMap(o =>
    [...o.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([data-fijo]), textarea')]
      .filter(c => String(c.value || '').trim() && !(c.dataset.precargado !== undefined && c.value === c.dataset.precargado))
      .map(c => (o.id || o.className) + ' › ' + (c.id || c.name || c.type) + '=' + String(c.value).slice(0, 24)));
  const po = document.getElementById('portalOverlay');
  try {
    localStorage.clear();
    po.classList.add('show');
    vistas.forEach(x => {
      onDashData(x.p, x.e, x.par, x.v);
      PRUEBAS.cierto(document.getElementById('portalDash').style.display !== 'none', 'guarda: el panel de ' + x.q + ' está pintado');
      PRUEBAS.igual(escritos(), [], '🔴 ' + x.q + ': ningún campo con algo que no haya puesto la app');
      PRUEBAS.falso(appOcupada(), 'y appOcupada() lo confirma (' + x.q + ')');
    });
    /* DISCRIMINADOR · la lista ve un campo del panel con algo escrito */
    const campo = [...po.querySelectorAll('input[type=text], input[type=search], input:not([type]), textarea')].find(c => !c.hasAttribute('data-fijo'));
    PRUEBAS.cierto(!!campo, 'guarda: hay un campo de texto en el portal para el discriminador');
    if (campo) {
      const antes = campo.value;
      campo.value = 'algo escrito';
      PRUEBAS.cierto(escritos().length > 0 && appOcupada(), 'DISCRIMINADOR · con algo escrito en ' + (campo.id || campo.name) + ', la lista lo ve y la app queda «ocupada»');
      campo.value = antes;
    }
  } finally {
    window.fetch = oFetch; window.fetchConReloj = oReloj; window.dashRequest = oReq;
    try { closePortal(true); } catch (e) {}
    DASH = prevDash;
    est.fin();
    try { localStorage.clear(); Object.keys(prevLS).forEach(k => localStorage.setItem(k, prevLS[k])); } catch (e) {}
    try { visorPintar(); } catch (e) {}
  }
});
