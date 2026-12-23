/* ══════════════════════════════════════════════════════════════════════════════════════════════
   BANCO DE ACTUALIZACIÓN · la app y su worker DE VERDAD, en un Chrome sin cabeza            (P322, 2026-12-23)

       node pruebas/banco-actualizacion.js [--motor chrome|webkit] [--app-vieja REF] [--app-nueva REF] [--salida RUTA]

   `--motor webkit` corre lo mismo en WebKit, el motor de Safari, emulando un iPhone (ver «WEBKIT» más abajo).

   PARA QUÉ. La suite carga el `sw.js` real en un worker de mentira (`p322-se-actualiza-al-abrir.js`): prueba cada decisión, pero
   no lo que hace Chrome con ellas. Esto lo mide con el worker registrado de verdad, el caché de verdad y navegaciones de verdad:
     · que al abrir con una versión nueva la página que se abre YA SEA la nueva, sin recarga;
     · que sin nada nuevo el hosting conteste 304 y no se baje la app entera;
     · los topes (cuerpo lento, hosting caído, sin conexión), la réplica vieja y una publicación en medio de la sesión;
     · la vuelta del fondo: la tapa, la recarga debajo y cuánto dura;
     · LA TRANSICIÓN: la primera apertura después de publicar todavía la decide el worker de antes (`v591`), con su código.

   Tres versiones, servidas desde el MISMO origen (así el worker y el caché sobreviven al cambio, como en un teléfono):
     · A, la de antes: `git show REF:index.html` y `REF:sw.js` (por defecto 54b850a, la 7.82 con `v591`);
     · B, la copia de trabajo (la 7.83 con `v592`);
     · C, una 7.84 de mentira: B con `APP_VERSION` y `VERSION` subidas, para publicar «algo nuevo» encima de B.
   El servidor contesta como GitHub Pages: `ETag` por contenido, `Last-Modified`, `Cache-Control: max-age=600` y 304 a los pedidos
   condicionales. Se le puede pedir que tarde en dar las cabeceras o el cuerpo, que se caiga, o que sirva una versión vieja de la
   app (una réplica atrasada del CDN).

   ⚠️ NADA SALE DE ESTA MÁQUINA: Chrome arranca con `--host-resolver-rules` que no resuelven nada salvo 127.0.0.1, así que ni la
   app ni su worker pueden llegar al endpoint ni a ningún otro lado. El perfil es descartable (un contexto nuevo por escenario).

   WEBKIT (`--motor webkit`, agregado el 2026-12-23 en P322: el iPhone de Rafael y los de los pilotos usan este motor).
   · WebKit no tiene `--host-resolver-rules`: la red sale por un proxy local que RECHAZA todo y anota qué se intentó alcanzar (se
     imprime al final). 127.0.0.1 va directo.
   · El perfil es PERSISTENTE, en un directorio temporal por escenario, como el de un teléfono. ⚠️ Con un contexto efímero, WebKit
     tira el Cache Storage cuando se cierra la última página (medido: el worker seguía registrado y su caché aparecía vacío), y el
     banco daba E2 y E3 en rojo por eso, no por la app.
   · ⚠️ E1 EN WEBKIT, CON EL CÓDIGO DE ANTES DE P322: 6 de 8 corridas recargaron una vez a la nueva (2026-12-23); en 2 la de antes
     siguió esa sesión (sin la recarga) y la apertura siguiente ya abrió la nueva (lo mide E2: la 7.83, una navegación, un 304). Es
     una carrera del código viejo (`v591` y la 7.82), no del worker nuevo: el de P322 se instaló con la nueva y contesta `version?`
     con ella. Si E1 da MAL en WebKit, mirar `documentos` y que E2 haya dado OK.
   · ⚠️ «Sin conexión» NO se puede medir en WebKit: `setOffline` corta la navegación en 3 ms ANTES de que llegue al worker, también
     con el worker de antes (`v591`, medido). E5 mide sólo el hosting caído; sin conexión se mide en Chrome.
   ⚠️ NO REEMPLAZA A LA SUITE: mide el recorrido de punta a punta; los contratos finos están en `pruebas/casos/`.
   ══════════════════════════════════════════════════════════════════════════════════════════════ */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { execFileSync } = require('child_process');

function opciones(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i++) if (argv[i].indexOf('--') === 0) { o[argv[i].slice(2)] = argv[i + 1]; i++; }
  return o;
}
const OPC = opciones(process.argv.slice(2));
const REPO = OPC.repo ? path.resolve(OPC.repo) : path.resolve(__dirname, '..');
const REF_VIEJA = OPC['app-vieja'] || '54b850a';
/* DISCRIMINADOR: `--app-nueva REF` toma también la «nueva» de git. Con el código de antes en los dos lugares, los escenarios de P322
   tienen que caer (E2 sin 304, E3 con recarga, E8 sin tapa): si no caen, el banco no mide lo que dice. */
const REF_NUEVA = OPC['app-nueva'] || null;
const PUERTO = +(OPC.puerto || 8951);
const URL_APP = 'http://127.0.0.1:' + PUERTO + '/';
const PLAYWRIGHT = OPC.playwright || process.env.PLAYWRIGHT || 'playwright';
const MOTOR = OPC.motor || 'chrome';
if (MOTOR !== 'chrome' && MOTOR !== 'webkit') throw new Error('--motor es chrome o webkit');
const os = require('os');
const PERFILES = [];
const dormir = ms => new Promise(r => setTimeout(r, ms));

/* ── Las tres versiones ─────────────────────────────────────────────────────────────────────── */
function deGit(rel, ref) { return execFileSync('git', ['-C', REPO, 'show', (ref || REF_VIEJA) + ':' + rel], { maxBuffer: 64 * 1024 * 1024 }); }
function deTrabajo(rel) { return fs.readFileSync(path.join(REPO, rel)); }
const verDe = b => (/const APP_VERSION = '([0-9.]+)'/.exec(String(b)) || [])[1];
const swDe = b => (/const VERSION = '(v[0-9]+)'/.exec(String(b)) || [])[1];
const V = { A: { index: deGit('index.html'), sw: deGit('sw.js'), fecha: 'Mon, 21 Dec 2026 12:00:00 GMT' },
            B: { index: REF_NUEVA ? deGit('index.html', REF_NUEVA) : deTrabajo('index.html'), sw: REF_NUEVA ? deGit('sw.js', REF_NUEVA) : deTrabajo('sw.js'),
                 fecha: 'Tue, 22 Dec 2026 12:00:00 GMT' } };
(function versionC() {
  const vb = verDe(V.B.index), sb = swDe(V.B.sw);
  const tramos = vb.split('.'); const vc = tramos[0] + '.' + (+tramos[1] + 1);
  const sc = 'v' + (+sb.slice(1) + 1);
  V.C = { index: Buffer.from(String(V.B.index).replace("const APP_VERSION = '" + vb + "'", "const APP_VERSION = '" + vc + "'")),
          sw: Buffer.from(String(V.B.sw).replace("const VERSION = '" + sb + "'", "const VERSION = '" + sc + "'")),
          fecha: 'Wed, 23 Dec 2026 12:00:00 GMT' };
})();
for (const k of Object.keys(V)) {
  V[k].app = verDe(V[k].index); V[k].worker = swDe(V[k].sw);
  if (!V[k].app || !V[k].worker) throw new Error('la versión ' + k + ' no trae APP_VERSION o VERSION con la forma esperada');
}
if (V.C.app === V.B.app || V.C.worker === V.B.worker) throw new Error('la 7.84 de mentira no subió la versión: ¿cambió la forma?');
/* ¿El «de antes» ya es código de P322 (el worker decide antes de pintar)? Entonces no hay transición que informar: E1 tiene que abrir
   la nueva de entrada y E9 no tiene que recargar. Con el de antes de P322 (por defecto, `54b850a`) lo decide su código viejo. */
const A_DE_P322 = /function appNavegar\(/.test(String(V.A.sw));
const etagDe = b => 'W/"' + crypto.createHash('sha1').update(b).digest('hex').slice(0, 16) + '"';
const ASSETS = { '/manifest.json': 'application/manifest+json', '/logo.png': 'image/png', '/escudo360.svg': 'image/svg+xml',
                 '/icon-192.png': 'image/png', '/icon-512.png': 'image/png' };

/* ── El hosting ─────────────────────────────────────────────────────────────────────────────── */
const H = { pub: 'A', replica: null, demoraCab: 0, demoraCuerpo: 0, caido: false, log: [] };
const t0Banco = Date.now();
const srv = http.createServer(async (req, res) => {
  const u = req.url.split('?')[0];
  if (H.caido) { req.socket.destroy(); return; }
  const e = { t: Date.now() - t0Banco, url: u, inm: req.headers['if-none-match'] || '', ims: req.headers['if-modified-since'] || '',
              cc: req.headers['cache-control'] || '' };
  H.log.push(e);
  let cuerpo = null, tipo = '', fecha = 'Mon, 21 Dec 2026 12:00:00 GMT', esApp = false;
  if (u === '/' || u === '/index.html') { const v = V[H.replica || H.pub]; cuerpo = v.index; tipo = 'text/html; charset=utf-8'; fecha = v.fecha; esApp = true; e.sirve = v.app; }
  else if (u === '/sw.js') { const v = V[H.pub]; cuerpo = v.sw; tipo = 'application/javascript'; fecha = v.fecha; e.sirve = v.worker; }
  else if (ASSETS[u]) { cuerpo = deTrabajo(u.slice(1)); tipo = ASSETS[u]; }
  if (!cuerpo) { e.st = 404; res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('no está'); return; }
  const etag = etagDe(cuerpo);
  const cab = { 'Content-Type': tipo, 'ETag': etag, 'Last-Modified': fecha, 'Cache-Control': 'max-age=600' };
  if (esApp && H.demoraCab) await dormir(H.demoraCab);
  const coincide = e.inm ? e.inm.split(/\s*,\s*/).indexOf(etag) >= 0
                         : (e.ims && Date.parse(e.ims) >= Date.parse(fecha));
  if (coincide) { e.st = 304; res.writeHead(304, cab); res.end(); return; }
  e.st = 200;
  res.writeHead(200, cab);
  if (esApp && H.demoraCuerpo) { res.flushHeaders(); await dormir(H.demoraCuerpo); }
  res.end(cuerpo);
});

/* ── El proxy que no deja salir nada (sólo WebKit) ─────────────────────────────────────────────── */
const PROXY = { rechazados: [] };
const prox = http.createServer((req, res) => { PROXY.rechazados.push(req.method + ' ' + req.url.split('?')[0]); res.writeHead(403); res.end(); });
prox.on('connect', (req, sock) => { PROXY.rechazados.push('CONNECT ' + req.url); try { sock.end('HTTP/1.1 403 Forbidden\r\n\r\n'); } catch (e) {} });
let OPTS_WEBKIT = null;

/* ── El navegador ───────────────────────────────────────────────────────────────────────────── */
let browser;
/* Un teléfono con su perfil ya hecho, como el de cualquier persona registrada: sin eso, el arranque abre la letra, el consentimiento
   y el alta, y con esas ventanas abiertas la app está «ocupada» y la de antes no se recarga nunca (lo que mide E1 sería otra cosa).
   Se siembra sólo si no hay nada: las aperturas siguientes del mismo teléfono conservan lo suyo. Datos de mentira. */
const SEMILLA = { silva_fatiga_texto_v1: '1', silva_fatiga_idioma_v1: 'es', silva_fatiga_consent_v1: '1',
  silva_fatiga_profile_v1: JSON.stringify({ nombre: 'Banco P322', cedula: 'V-32200', empresa: 'Banco de pruebas', departamento: 'Operaciones',
    cargo: 'Técnico', sexo: 'M', edad: '40', telefono: '+58 000 0000000', email: 'banco@ejemplo.invalid', esPiloto: false }) };
async function contexto() {
  let ctx;
  if (MOTOR === 'webkit') {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'banco-p322-'));
    PERFILES.push(dir);
    ctx = await require(PLAYWRIGHT).webkit.launchPersistentContext(dir, OPTS_WEBKIT);
  } else ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(s => { try { if (!localStorage.getItem('silva_fatiga_profile_v1')) Object.keys(s).forEach(k => localStorage.setItem(k, s[k])); } catch (e) {} }, SEMILLA);
  /* ⚠️ LAS RECARGAS SE CUENTAN POR DOCUMENTO, no por `framenavigated`: Playwright dispara ése también con cada `pushState` de la app
     (`navPush`), y la primera corrida contó una «recarga» de más en cada escenario. Cada documento que se carga anota acá, al
     terminar de leerse, la `APP_VERSION` que trajo; `sessionStorage` sobrevive a la recarga y es de esta pestaña sola. */
  await ctx.addInitScript(() => { try { document.addEventListener('DOMContentLoaded', () => { try {
    const l = JSON.parse(sessionStorage.getItem('__banco_docs') || '[]');
    l.push(typeof APP_VERSION !== 'undefined' ? APP_VERSION : null);
    sessionStorage.setItem('__banco_docs', JSON.stringify(l)); } catch (e) {} }); } catch (e) {} });
  return ctx;
}
/* El worker no vuelve a la red si revisó hace menos de REVISION_FRESCA_MS (15 s): entre dos aperturas que tienen que preguntar, se
   espera más que eso. (Una persona que cierra y vuelve a abrir en menos de 15 s recibe lo mismo que acaba de ver: es a propósito.) */
const FRESCA_MS = 16000;
async function abrir(ctx) {
  const page = await ctx.newPage();
  const s = { page: page, cargas: [], errores: [] };
  Object.defineProperty(s, 'navs', { get: () => s.cargas.length });   // documentos cargados en esta pestaña
  page.on('load', () => { s.cargas.push(Date.now()); });
  page.on('pageerror', err => { s.errores.push(String(err && err.message || err).slice(0, 160)); });
  s.t0 = Date.now();
  await page.goto(URL_APP, { waitUntil: 'load', timeout: 45000 });
  s.msAbrir = Date.now() - s.t0;
  return s;
}
/* Espera a que no haya navegaciones nuevas en `quieto` ms (una recarga que viene en camino). */
async function estable(s, quieto) {
  quieto = quieto || 4000;
  for (let i = 0; i < 60; i++) {
    const n = s.navs; await dormir(quieto);
    if (s.navs === n) { try { await s.page.waitForLoadState('load', { timeout: 15000 }); } catch (e) {} return; }
  }
}
const version = s => s.page.evaluate(() => (typeof APP_VERSION !== 'undefined' ? APP_VERSION : null)).catch(() => null);
/* Las versiones de cada documento que se cargó en la pestaña, en orden: ['7.82', '7.83'] es «abrió la 7.82 y se recargó a la 7.83». */
const documentos = s => s.page.evaluate(() => JSON.parse(sessionStorage.getItem('__banco_docs') || '[]')).catch(() => null);
const cachesDe = s => s.page.evaluate(() => caches.keys()).catch(() => []);
async function esperarWorker(s, worker, ms) {
  const fin = Date.now() + (ms || 30000);
  while (Date.now() < fin) {
    const k = await cachesDe(s);
    const ctrl = await s.page.evaluate(() => !!navigator.serviceWorker.controller).catch(() => false);
    if (ctrl && k.indexOf('silva-fatiga-' + worker) >= 0 && k.length === 1) return true;
    await dormir(250);
  }
  return false;
}
/* Lo que sirvió el worker en la navigación: cuánto tardó en tener el documento, desde que la página lo pidió. */
const tiempoDoc = s => s.page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0];
  return n ? { respuesta: Math.round(n.responseStart - n.startTime), carga: Math.round(n.loadEventEnd - n.startTime), worker: n.workerStart > 0 } : null; }).catch(() => null);
const pedidosApp = (desde) => H.log.filter(e => e.t >= desde && (e.url === '/' || e.url === '/index.html'));
const marca = () => Date.now() - t0Banco;

/* Cierra lo que deja abierto el arranque sin perfil (la bienvenida, el consentimiento, la letra): con eso abierto la app está
   «ocupada», y lo que se mide acá es el worker. `appOcupada` y su relación con cada ventana están en la suite. */
async function despejar(s) {
  return s.page.evaluate(() => {
    document.querySelectorAll('.overlay.show, .ios-modal.show').forEach(o => o.classList.remove('show'));
    try { syncScrollLock(); } catch (e) {}
    return { ocupada: appOcupada(), envios: !!enviosEnVuelo() };   // `enviosEnVuelo` devuelve cuántos (0 es «ninguno»)
  });
}
/* Volver del fondo, por el oyente real: `document.hidden` reemplazado y el `visibilitychange` despachado, con la marca de cuándo
   se fue corrida `minutos` hacia atrás. Deja anotado cuándo se puso y se sacó la tapa. */
async function volverDelFondo(s, minutos) {
  return s.page.evaluate((min) => {
    window.__tapa = { puesta: null, sacada: null, t0: performance.now() };
    new MutationObserver(() => {
      const t = document.body.classList.contains('abriendo');
      if (t && window.__tapa.puesta === null) window.__tapa.puesta = Math.round(performance.now() - window.__tapa.t0);
      if (!t && window.__tapa.puesta !== null && window.__tapa.sacada === null) window.__tapa.sacada = Math.round(performance.now() - window.__tapa.t0);
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    let oculto = true;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => oculto });
    document.dispatchEvent(new Event('visibilitychange'));
    _versionOcultaDesde = Date.now() - min * 60000;
    oculto = false;
    window.__tapa.t0 = performance.now();
    document.dispatchEvent(new Event('visibilitychange'));
    return { tapadaEnElActo: document.body.classList.contains('abriendo') };
  }, minutos);
}

/* ── Los escenarios ─────────────────────────────────────────────────────────────────────────── */
const R = [];
function anotar(id, que, esperado, obtenido, extra) {
  const ok = JSON.stringify(esperado) === JSON.stringify(obtenido);
  R.push({ id: id, que: que, ok: ok, esperado: esperado, obtenido: obtenido, extra: extra || null });
  console.log((ok ? 'OK  ' : 'MAL ') + id + ' · ' + que + (ok ? '' : '\n      esperaba ' + JSON.stringify(esperado) + '\n      obtuvo   ' + JSON.stringify(obtenido)) +
    (extra ? '\n      ' + JSON.stringify(extra) : ''));
}
/* Instala la versión `v` en un contexto nuevo y deja la página cerrada: «el teléfono ya la tenía». */
async function telefonoCon(v) {
  H.pub = v; H.replica = null; H.demoraCab = 0; H.demoraCuerpo = 0; H.caido = false;
  const ctx = await contexto();
  const s = await abrir(ctx);
  const ok = await esperarWorker(s, V[v].worker);
  await estable(s, 1500);
  if (!ok) throw new Error('el worker ' + V[v].worker + ' no quedó controlando');
  await s.page.close();
  return ctx;
}

async function correr() {
  if (MOTOR === 'webkit') {
    await new Promise(r => prox.listen(PUERTO + 1, '127.0.0.1', r));
    const pw = require(PLAYWRIGHT);
    OPTS_WEBKIT = Object.assign({ headless: true, proxy: { server: 'http://127.0.0.1:' + (PUERTO + 1), bypass: '127.0.0.1' } }, pw.devices['iPhone 17']);
    let vpw = '?'; try { vpw = require(PLAYWRIGHT + '/package.json').version; } catch (e) {}
    console.log('Motor · WebKit (Playwright ' + vpw + ') emulando un iPhone 17, perfil persistente; la red sale sólo a 127.0.0.1');
  } else {
    const { chromium } = require(PLAYWRIGHT);
    browser = await chromium.launch({ channel: 'chrome', headless: true,
      args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'] });
    console.log('Motor · Chrome ' + browser.version());
  }
  console.log('Versiones · A ' + V.A.app + '/' + V.A.worker + ' (git ' + REF_VIEJA + ') · B ' + V.B.app + '/' + V.B.worker +
    (REF_NUEVA ? ' (git ' + REF_NUEVA + ')' : ' (copia de trabajo)') + ' · C ' + V.C.app + '/' + V.C.worker + ' (de mentira)\n');

  /* E1 · LA TRANSICIÓN. El teléfono tiene la de antes; se publica la nueva y la persona abre la app. Decide el worker VIEJO. */
  {
    const ctx = await telefonoCon('A');
    H.pub = 'B';
    const m = marca();
    const s = await abrir(ctx);
    await esperarWorker(s, V.B.worker, 30000);
    await estable(s, 4000);
    const docs1 = await documentos(s);
    anotar('E1', A_DE_P322 ? 'publicar y abrir: el worker de antes (' + V.A.worker + ') ya decide antes de pintar, así que abre la ' + V.B.app + ' de entrada'
                           : 'transición: abrir la de antes después de publicar · lo decide el worker de antes (' + V.A.worker + ')',
      A_DE_P322 ? { primera: V.B.app, final: V.B.app } : { primera: V.A.app, final: V.B.app }, { primera: docs1 && docs1[0], final: await version(s) },
      { documentos: docs1, recargas: docs1 ? docs1.length - 1 : null, pedidosApp: pedidosApp(m).map(e => e.url + ' ' + e.st + (e.inm ? ' cond' : ' ' + (e.cc || '-'))), errores: s.errores });
    /* E2 · ya con el worker nuevo: abrir sin nada nuevo. */
    await s.page.close();
    await dormir(FRESCA_MS);
    const m2 = marca();
    const s2 = await abrir(ctx);
    await estable(s2, 2500);
    const p2 = pedidosApp(m2);
    anotar('E2', 'abrir sin nada nuevo: el worker pregunta con el ETag, el hosting da 304, se abre lo guardado sin recargar',
      { version: V.B.app, navs: 1, pedidos: ['304 cond'] }, { version: await version(s2), navs: s2.navs, pedidos: p2.map(e => e.st + (e.inm ? ' cond' : '')) },
      { tiempo: await tiempoDoc(s2), msAbrir: s2.msAbrir });
    /* E3 · se publica la 7.84 y se abre: la página que se abre ya es ésa. */
    await s2.page.close();
    await dormir(FRESCA_MS);
    H.pub = 'C';
    const m3 = marca();
    const s3 = await abrir(ctx);
    const v3 = await version(s3);
    await esperarWorker(s3, V.C.worker, 30000);
    await estable(s3, 4000);
    const p3 = pedidosApp(m3);
    anotar('E3', 'abrir con una versión nueva que llega a tiempo: se abre ESA, sin recarga, y el worker nuevo toma el control sin recargar; la app se baja dos veces (la revisión y la instalación), no tres',
      { primera: V.C.app, final: V.C.app, navs: 1, descargasCompletas: 2 }, { primera: v3, final: await version(s3), navs: s3.navs, descargasCompletas: p3.filter(e => e.st === 200).length },
      { tiempo: await tiempoDoc(s3), pedidosApp: p3.map(e => e.url + ' ' + e.st + (e.inm ? ' cond' : ' ' + (e.cc || '-'))), errores: s3.errores });
    await ctx.close();
  }

  /* E4 · la nueva tarda (el cuerpo llega a los 8 s): se abre la guardada al tope, y la apertura siguiente abre la nueva. */
  {
    const ctx = await telefonoCon('B');
    H.pub = 'C'; H.demoraCuerpo = 8000;
    const s = await abrir(ctx);
    const v1 = await version(s), ms1 = s.msAbrir;
    await dormir(9000);                 // que termine de bajar en segundo plano (y la instalación del worker nuevo)
    H.demoraCuerpo = 0;
    await esperarWorker(s, V.C.worker, 30000);
    await estable(s, 2500);
    const navs1 = s.navs;
    await s.page.close();
    const s2 = await abrir(ctx);
    anotar('E4', 'la nueva tarda más que el tope: se abre la guardada al tope, sin recargar después; la apertura siguiente abre la nueva',
      { primera: V.B.app, navsPrimera: 1, siguiente: V.C.app }, { primera: v1, navsPrimera: navs1, siguiente: await version(s2) },
      { msPrimera: ms1, msSiguiente: s2.msAbrir });
    await ctx.close();
  }

  /* E5 · el hosting se cae, y después sin conexión. */
  {
    const ctx = await telefonoCon('B');
    H.caido = true;
    const s = await abrir(ctx);
    const r1 = { version: await version(s), ms: s.msAbrir };
    await s.page.close();
    H.caido = false;
    if (MOTOR === 'webkit') {
      anotar('E5', 'sin señal: con el hosting caído se abre lo guardado, sin esperar (sin conexión no se puede medir en WebKit: ver la cabecera)',
        { caido: V.B.app }, { caido: r1.version }, { msCaido: r1.ms });
    } else {
    await ctx.setOffline(true);
    const m = marca();
    const s2 = await abrir(ctx);
    const r2 = { version: await version(s2), ms: s2.msAbrir, pedidos: pedidosApp(m).length };
    anotar('E5', 'sin señal: con el hosting caído y sin conexión se abre lo guardado, sin esperar',
      { caido: V.B.app, sinConexion: V.B.app, pedidosSinConexion: 0 }, { caido: r1.version, sinConexion: r2.version, pedidosSinConexion: r2.pedidos },
      { msCaido: r1.ms, msSinConexion: r2.ms });
    }
    await ctx.close();
  }

  /* E6 · una réplica atrasada del CDN contesta la de antes. */
  {
    const ctx = await telefonoCon('B');
    H.replica = 'A';
    const s = await abrir(ctx);
    await estable(s, 2500);
    const guardada = await s.page.evaluate(n => caches.open(n).then(c => c.match('./index.html')).then(r => r.text())
      .then(t => (/const APP_VERSION = '([0-9.]+)'/.exec(t) || [])[1]), 'silva-fatiga-' + V.B.worker).catch(e => 'ERR ' + e.message);
    anotar('E6', 'una réplica vieja (' + V.A.app + ') no vuelve atrás: se abre y se queda la ' + V.B.app,
      { abre: V.B.app, guardada: V.B.app, navs: 1 }, { abre: await version(s), guardada: guardada, navs: s.navs });
    H.replica = null;
    await ctx.close();
  }

  /* E7 · se publica en medio de la sesión: el worker nuevo se instala y toma el control, y la página abierta NO se recarga. */
  let ctx8, s8;
  {
    ctx8 = await telefonoCon('B');
    s8 = await abrir(ctx8);
    await estable(s8, 2000);
    const ventanas = await s8.page.evaluate(() => [...document.querySelectorAll('.overlay.show, .ios-modal.show')].map(o => o.id || o.className));
    H.pub = 'C';
    await s8.page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r && r.update())).catch(() => {});
    const tomo = await esperarWorker(s8, V.C.worker, 30000);
    await estable(s8, 4000);
    anotar('E7', 'publicar con la app abierta: el worker ' + V.C.worker + ' toma el control y la ' + V.B.app + ' sigue, sin recargar ni mostrar nada',
      { tomo: true, version: V.B.app, navs: 1, barra: false }, { tomo: tomo, version: await version(s8), navs: (await documentos(s8) || []).length,
        barra: await s8.page.evaluate(() => !!document.querySelector('.ver-nueva, #verNuevaBar')) }, { ventanasAlArrancar: ventanas });
  }

  /* E8 · volver del fondo. (a) con la 7.84 guardada: tapa y recarga debajo; (b) con un test abierto: nada; (c) sin nada nuevo: tapa
     mientras revisa y destapa. */
  {
    const d = await despejar(s8);
    const navs0 = s8.navs, m = marca();
    const tVuelta = Date.now();
    const v = await volverDelFondo(s8, 11);
    await estable(s8, 3000);
    const cargo = s8.cargas.length ? s8.cargas[s8.cargas.length - 1] - tVuelta : null;
    anotar('E8a', 'volver del fondo a los 11 min con la ' + V.C.app + ' guardada: tapa en el acto y recarga debajo',
      { libre: { ocupada: false, envios: false }, tapadaEnElActo: true, recargas: 1, version: V.C.app },
      { libre: d, tapadaEnElActo: v.tapadaEnElActo, recargas: s8.navs - navs0, version: await version(s8) },
      { msHastaCargarLaNueva: cargo, pedidosApp: pedidosApp(m).map(e => e.st + (e.inm ? ' cond' : '')) });

    await despejar(s8);
    await s8.page.evaluate(() => document.getElementById('testOverlay').classList.add('show'));
    const navs1 = s8.navs;
    const vb = await volverDelFondo(s8, 11);
    await dormir(2500);
    anotar('E8b', 'volver del fondo con un test abierto: ni tapa ni recarga', { tapada: false, recargas: 0 },
      { tapada: vb.tapadaEnElActo, recargas: s8.navs - navs1 });
    await s8.page.evaluate(() => document.getElementById('testOverlay').classList.remove('show'));

    await despejar(s8);
    const navs2 = s8.navs, m2 = marca();
    const vc = await volverDelFondo(s8, 11);
    await dormir(2500);
    const tapa = await s8.page.evaluate(() => window.__tapa);
    anotar('E8c', 'volver del fondo sin nada nuevo: tapa mientras el worker pregunta (304) y destapa, sin recargar',
      { tapadaEnElActo: true, recargas: 0, destapada: true }, { tapadaEnElActo: vc.tapadaEnElActo, recargas: s8.navs - navs2, destapada: tapa && tapa.sacada !== null },
      { msTapada: tapa && tapa.sacada, pedidosApp: pedidosApp(m2).map(e => e.st + (e.inm ? ' cond' : '')) });
    await ctx8.close();
  }

  /* E9 · LA TRANSICIÓN CON LA APP ABIERTA: la de antes está en uso cuando se publica. Su código (no el nuevo) decide qué hace
     cuando el worker nuevo toma el control. Es lo que P322 no puede cambiar: pasa una vez, con la versión que ya tienen. */
  {
    const ctx = await telefonoCon('A');
    const s = await abrir(ctx);
    await estable(s, 2000);
    const libre = await despejar(s);
    H.pub = 'B';
    await s.page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r && r.update())).catch(() => {});
    await esperarWorker(s, V.B.worker, 30000);
    await estable(s, 5000);
    anotar('E9', A_DE_P322 ? 'publicar con la ' + V.A.app + ' abierta: no se recarga en la sesión'
                           : 'transición con la ' + V.A.app + ' abierta al publicar: lo decide su código viejo',
      A_DE_P322 ? { final: V.A.app } : { final: V.B.app }, { final: await version(s) }, { documentos: await documentos(s), libreAlPublicar: libre });
    await ctx.close();
  }
  if (browser) await browser.close();
}

srv.listen(PUERTO, '127.0.0.1', async () => {
  let fallo = null;
  try { await correr(); } catch (e) { fallo = e; console.error('💥', e && e.stack || e); }
  const malos = R.filter(r => !r.ok).length;
  console.log('\n' + (R.length - malos) + ' de ' + R.length + ' escenarios como se esperaba' + (fallo ? ' · el banco se cortó' : ''));
  if (MOTOR === 'webkit') {
    const hosts = {}; PROXY.rechazados.forEach(x => { hosts[x] = (hosts[x] || 0) + 1; });
    console.log('Proxy · ' + PROXY.rechazados.length + ' pedidos rechazados (no salieron de la máquina): ' + JSON.stringify(hosts));
    try { prox.close(); } catch (e) {}
    PERFILES.forEach(d => { try { fs.rmSync(d, { recursive: true, force: true }); } catch (e) {} });
  }
  if (OPC.salida) fs.writeFileSync(OPC.salida, JSON.stringify({ fecha: new Date().toISOString(), motor: MOTOR, versiones: { A: V.A.app + '/' + V.A.worker,
    B: V.B.app + '/' + V.B.worker, C: V.C.app + '/' + V.C.worker }, escenarios: R, hosting: H.log,
    proxyRechazados: MOTOR === 'webkit' ? PROXY.rechazados.length : null }, null, 1));
  try { if (browser) await browser.close(); } catch (e) {}
  srv.close();
  process.exit(fallo || malos ? 1 : 0);
});
