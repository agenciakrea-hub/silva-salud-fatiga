PRUEBAS.grupo('P193 (2026-09-18) · la actualización de versión espera los envíos en vuelo (no aborta un test que está viajando)');

/* Auditoría de uso real #33: `versionAplicar` recargaba sin mirar la red. Un primer envío abortado por la recarga no
   corre su `.catch` (no queda ni en el CH ni en el teléfono); un reintento `no-cors` abortado que sí llegó se reenvía
   (fila duplicada en la hoja clínica). Camino real: `enviarConCola` con la red controlable y `versionRecargar` espiada.
   P322 · desde acá la app sólo recarga al VOLVER A ABRIRLA (`versionAlVolver`), y esa puerta mira los mismos envíos: los
   casos de la barra y de su botón («Actualizar») se fueron con ella; los que quedan miden `versionAlVolver` con un worker de
   mentira que contesta `revisar` como el real (el contrato con el `sw.js` real lo mide `p322-se-actualiza-al-abrir.js`). */

function p193Tick(){ return (async () => { for (let i = 0; i < 12; i++) await null; })(); }
/* R18 · en la suite, los envíos que el candado de red cortó quedan «en vuelo» para siempre (sus marcas nunca se
   sueltan): se limpian los tres candados antes de medir, y se dejan limpios al salir */
function p193Limpiar(){
  try { versionTapar(false); } catch(e){}
  [_colaEnVuelo, _empEnVuelo, _gestEnVuelo].forEach(m => { Object.keys(m).forEach(k => { delete m[k]; }); });
}
/* P322 · un worker de mentira como controlador, que contesta `revisar` como el real: el acuse en el acto y el resultado cuando
   la prueba lo pide (`contestar('nueva')`), o en el acto si se le pasa `estado`. Tapa el getter del prototipo con una propiedad
   propia y la saca al terminar (como `p191ConControlador`). */
function p193ConWorker(estado, paso){
  const sw = navigator.serviceWorker;
  let contestar = null, preguntas = 0;
  const falso = { postMessage: (m, ports) => {
    if (!m || m.tipo !== 'revisar') return;
    preguntas++;
    ports[0].postMessage({ tipo: 'revisando' });
    contestar = e => ports[0].postMessage({ tipo: 'revisado', estado: e });
    if (estado) contestar(estado);
  } };
  Object.defineProperty(sw, 'controller', { value: falso, configurable: true });
  return Promise.resolve().then(() => paso(e => { if (contestar) contestar(e); }, () => preguntas)).finally(() => { delete sw.controller; });
}
const P193_APERTURA = 11 * 60000;   // más que CLV_APERTURA_MIN: volver del fondo cuenta como abrir la app

PRUEBAS.caso('🔴 P193 · un envío en vuelo cuenta (también el PRIMERO, no sólo los reintentos): enviosEnVuelo lo ve mientras viaja y deja de verlo al confirmarse', async () => {
  const oReloj = window.fetchConReloj; let responder = null;
  window.fetchConReloj = () => new Promise(res => { responder = res; });
  const prevLS = Object.assign({}, localStorage);
  try {
    p193Limpiar();
    PRUEBAS.igual(enviosEnVuelo(), 0, 'guarda: nada en vuelo');
    const url = 'https://script.google.com/macros/s/p193-prueba/exec?test=kss&p=1';
    const p = enviarConCola(url);   // un test que sale por primera vez (no está en la cola)
    PRUEBAS.igual(enviosEnVuelo(), 1, '🔴 el primer envío cuenta como «en vuelo» (antes: sólo los reintentos de flushPending)');
    PRUEBAS.igual(getPending().length, 0, 'guarda: y no está en la cola (es el primero)');
    responder({ ok: true, type: 'opaque', text: () => Promise.resolve('') }); await p; await p193Tick();
    PRUEBAS.igual(enviosEnVuelo(), 0, 'confirmado: ya no está en vuelo');
  } finally { window.fetchConReloj = oReloj; p193Limpiar(); try { localStorage.clear(); Object.keys(prevLS).forEach(k => localStorage.setItem(k, prevLS[k])); } catch(e){} }
});

PRUEBAS.caso('🔴 P193 → P322 · con un envío en vuelo, volver a abrir la app NO recarga ni la tapa; terminado el envío, la apertura siguiente sí', async () => {
  const oReloj = window.fetchConReloj, oRec = window.versionRecargar; let responder = null, recargas = 0;
  window.fetchConReloj = () => new Promise(res => { responder = res; }); window.versionRecargar = () => { recargas++; };
  const test = document.getElementById('testOverlay');
  try {
    p193Limpiar(); test.classList.remove('show');
    PRUEBAS.cierto(!appOcupada(), 'guarda: la app no está ocupada por una pantalla (si lo estuviera, esperaría por eso y no por la red)');
    await p193ConWorker('nueva', async (contestar, preguntas) => {
      const p = enviarConCola('https://script.google.com/macros/s/p193-prueba/exec?test=estres&p=1');
      const r = await versionAlVolver(P193_APERTURA);
      PRUEBAS.igual(r, 'ocupada', '🔴 con el envío en vuelo, la apertura no recarga (antes: location.reload() en el acto → envío abortado)');
      PRUEBAS.igual([recargas, preguntas()], [0, 0], 'y ni le pregunta al worker');
      PRUEBAS.falso(document.body.classList.contains('abriendo'), 'ni tapa la pantalla');
      responder({ ok: true, type: 'opaque', text: () => Promise.resolve('') }); await p; await p193Tick();
      const r2 = await versionAlVolver(P193_APERTURA);
      PRUEBAS.igual([r2, recargas], ['recarga', 1], 'DISCRIMINADOR · terminado el envío, la apertura siguiente sí recarga');
    });
  } finally { window.fetchConReloj = oReloj; window.versionRecargar = oRec; p193Limpiar(); }
});

PRUEBAS.caso('P193 → P322 · sin nada en vuelo ni ocupado, la apertura recarga; con un test abierto, no (como antes)', async () => {
  const oRec = window.versionRecargar; let recargas = 0; window.versionRecargar = () => { recargas++; };
  const test = document.getElementById('testOverlay');
  try {
    p193Limpiar(); test.classList.remove('show');
    await p193ConWorker('nueva', async () => {
      PRUEBAS.igual(await versionAlVolver(P193_APERTURA), 'recarga', 'DISCRIMINADOR · libre: recarga');
      PRUEBAS.igual(recargas, 1, 'una vez');
      test.classList.add('show');
      PRUEBAS.igual(await versionAlVolver(P193_APERTURA), 'ocupada', 'con un test abierto no recarga');
      PRUEBAS.igual(recargas, 1, 'y la cuenta no se movió');
    });
  } finally { window.versionRecargar = oRec; test.classList.remove('show'); p193Limpiar(); try { syncScrollLock(); } catch(e){} }
});

PRUEBAS.caso('🟡 P193 → P322 · un envío que ARRANCA mientras el worker revisa frena la recarga: se vuelve a mirar al decidir, y se destapa', async () => {
  /* Era el caso del botón «Actualizar» que esperaba y volvía a preguntar antes de recargar (verificador de P193). La tapa toma
     los toques, así que la persona no puede abrir nada mientras el worker revisa; lo que sí puede arrancar solo en ese tiempo
     es un envío de la cola (`online`, el reintento). */
  const oReloj = window.fetchConReloj, oRec = window.versionRecargar; let responder = null, recargas = 0;
  window.fetchConReloj = () => new Promise(res => { responder = res; }); window.versionRecargar = () => { recargas++; };
  try {
    p193Limpiar();
    await p193ConWorker(null, async contestar => {
      const pr = versionAlVolver(P193_APERTURA);
      PRUEBAS.cierto(document.body.classList.contains('abriendo'), 'guarda: mientras el worker revisa, la pantalla está tapada');
      const p = enviarConCola('https://script.google.com/macros/s/p193-prueba/exec?test=kss&p=2');
      contestar('nueva');
      PRUEBAS.igual(await pr, 'ocupada-al-decidir', '🟡 había una versión nueva, pero arrancó un envío: no recarga');
      PRUEBAS.igual(recargas, 0, 'y no recargó');
      PRUEBAS.falso(document.body.classList.contains('abriendo'), 'y destapa: la persona sigue con la versión que tenía');
      responder({ ok: true, type: 'opaque', text: () => Promise.resolve('') }); await p; await p193Tick();
    });
    /* DISCRIMINADOR · el mismo recorrido sin el envío del medio recarga */
    await p193ConWorker(null, async contestar => {
      const pr = versionAlVolver(P193_APERTURA);
      contestar('nueva');
      PRUEBAS.igual([await pr, recargas], ['recarga', 1], 'DISCRIMINADOR · sin el envío, la misma respuesta recarga');
    });
  } finally { window.fetchConReloj = oReloj; window.versionRecargar = oRec; p193Limpiar(); }
});

PRUEBAS.caso('P193 · la marca se suelta también cuando el envío FALLA (queda en la cola para reintentar, pero ya no está «en vuelo»)', async () => {
  const oReloj = window.fetchConReloj; let rechazar = null;
  window.fetchConReloj = () => new Promise((res, rej) => { rechazar = rej; });
  const prevLS = Object.assign({}, localStorage);
  try {
    p193Limpiar();
    const url = 'https://script.google.com/macros/s/p193-prueba/exec?test=kss&p=3';
    const p = enviarConCola(url);
    PRUEBAS.igual(enviosEnVuelo(), 1, 'guarda: en vuelo');
    rechazar(new TypeError('Failed to fetch')); await p; await p193Tick();
    PRUEBAS.igual(enviosEnVuelo(), 0, 'falló: ya no está en vuelo');
    PRUEBAS.cierto(getPending().some(x => x && x.url === url), 'y quedó en la cola para reintentar (R7)');
  } finally { window.fetchConReloj = oReloj; p193Limpiar(); try { localStorage.clear(); Object.keys(prevLS).forEach(k => localStorage.setItem(k, prevLS[k])); } catch(e){} }
});

PRUEBAS.caso('🟢 P193 · dos envíos con la MISMA url (el operacional no lleva hora: «salida de casa» de ayer en la cola y la de hoy) no se pisan la marca: el primero en terminar no libera al segundo', async () => {
  const oReloj = window.fetchConReloj; const resolvers = [];
  window.fetchConReloj = () => new Promise(res => { resolvers.push(res); });
  const prevLS = Object.assign({}, localStorage);
  try {
    p193Limpiar();
    const url = 'https://script.google.com/macros/s/p193-prueba/exec?campo=salida_casa&p=1';
    const p1 = enviarConCola(url); const p2 = enviarConCola(url);
    PRUEBAS.igual(enviosEnVuelo(), 2, 'dos en vuelo con la misma url');
    resolvers[0]({ ok: true, type: 'opaque', text: () => Promise.resolve('') }); await p1; await p193Tick();
    PRUEBAS.igual(enviosEnVuelo(), 1, '🟢 terminado el primero, el segundo SIGUE en vuelo (antes: booleano → 0)');
    resolvers[1]({ ok: true, type: 'opaque', text: () => Promise.resolve('') }); await p2; await p193Tick();
    PRUEBAS.igual(enviosEnVuelo(), 0, 'y al terminar el segundo, cero');
    /* un candado colgado (más viejo que el reloj de la red) no cuenta */
    colaMarcarVuelo(url); _colaEnVuelo[url].desde = Date.now() - ENVIO_VUELO_MAX_MS - 1000;
    PRUEBAS.igual(enviosEnVuelo(), 0, 'una marca más vieja que el reloj de la red no es un envío: no frena la actualización');
    PRUEBAS.cierto(ENVIO_VUELO_MAX_MS > 90000, 'guarda: el tope de la marca supera el reloj de fetchConReloj (90 s)');
  } finally { window.fetchConReloj = oReloj; p193Limpiar(); try { localStorage.clear(); Object.keys(prevLS).forEach(k => localStorage.setItem(k, prevLS[k])); } catch(e){} }
});

/* P322 · acá vivía «el botón Actualizar que quedó esperando vuelve a preguntar si hay algo escrito»: el botón se fue con la barra.
   Lo que medía (volver a mirar al decidir) lo mide ahora «un envío que ARRANCA mientras el worker revisa», más arriba. */
