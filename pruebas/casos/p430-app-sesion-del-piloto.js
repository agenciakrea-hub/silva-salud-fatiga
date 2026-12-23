PRUEBAS.grupo('P430 · la app · si Google falla al leer la sesión del piloto, el teléfono la conserva');

/* ══════════════════════════════════════════════════════════════════════════════════════════════
   P430 · `F133` · LA APP. Los casos del servidor están en `p430-sesion-del-piloto.js`.

   La app no cambia en P430: desde la 7.82 ya traduce `sesion_no_leida` (`ERR_MOTIVO`) y sólo borra la sesión con `necesita_clave`
   (`misSincronizar` y `portalAutoLoginEmpleado`). Lo que se prueba es el CONTRATO: con la respuesta real del router, que ahora dice
   `sesion_no_leida`, el teléfono conserva la sesión, no abre el login, «Mis estadísticas» dice que no es su contraseña con «Reintentar»,
   y las tareas guardadas quedan.

   R17 · DE PUNTA A PUNTA: cada pedido de la app va al `.gs` REAL en el emulador por `doGet`/`doPost` (`p430Mundo`, del archivo del
   servidor), con los parámetros como los arma la app. El token es el que emite `login` para el dispositivo de ESTA app, y se guarda con
   la forma con que lo guarda `lgnAplicarEntrada` (`{ cedula, token }`). Ninguna respuesta está escrita a mano.
   R18 · se restaura DESPUÉS de esperar la promesa; cada caso empieza con `CTX.resetear` y deja `TAREAS` limpio.
   ⚠️ EL REPO ES PÚBLICO: nombres, cédulas y contraseñas inventados (los del archivo del servidor).
   ══════════════════════════════════════════════════════════════════════════════════════════════ */

const P430A_GUARDADA = { id: 't-guardada', titulo: 'Tarea guardada en el teléfono', detalle: '', origen: 'supervisor', estado: 'sin_leer',
                         vence: '', creada: '2026-12-01T10:00:00Z' };

/* El mundo con Rosa dentro: creó su contraseña y entró desde ESTE teléfono. `fuente`: una copia del `.gs` (el discriminador). */
function p430aArmar(fuente) {
  if (typeof p430Mundo !== 'function') return { error: 'falta `p430Mundo` (p430-sesion-del-piloto.js va antes en casos.json)' };
  const w = p430Mundo('2026-12-10', fuente);
  if (!w) return { error: 'faltan los ayudantes de p391/p394a' };
  const rosa = p430Gente().rosa;
  CTX.resetear({ nombre: rosa[0], cedula: rosa[1], empresa: 'Helitec' });
  document.querySelectorAll('.ios-modal.show').forEach(o => o.classList.remove('show'));
  try { _misSincronizando = false; _misSincEnVuelo = null; } catch (e) {}
  Object.assign(TAREAS, { lista: [], pendientes: 0, determinacion: null, error: false, motivoClave: '', claveDesde: '', cargando: false, _enVuelo: null });
  const s = w.entrar(rosa, dispositivoId());
  if (!s.token) return { error: 'no entró: ' + s.error };
  localStorage.setItem(K_SES_PERSONA, JSON.stringify({ cedula: rosa[1], token: s.token }));
  return { w, token: s.token };
}
/* Todo pedido de la app va al router real del mundo: los POST con su cuerpo, los GET con los parámetros de la URL. */
function p430aEnrutar(w) {
  const prev = window.fetchConReloj, pedidos = [];
  window.fetchConReloj = (url, opc) => {
    let r;
    if (opc && opc.body) { const q = JSON.parse(opc.body); pedidos.push(q); r = w.post(q); }
    else { const q = Object.fromEntries(new URL(String(url)).searchParams); pedidos.push(q); r = w.get(q); }
    return Promise.resolve({ ok: true, json: () => Promise.resolve(r) });
  };
  return { pedidos, restaurar: () => { window.fetchConReloj = prev; try { _misSincronizando = false; _misSincEnVuelo = null; } catch (e) {}
                                       TAREAS.cargando = false; TAREAS._enVuelo = null; } };
}
const p430aSesion = () => (sesPersonaGuardada() || {}).token || '';
const p430aLogin = () => document.getElementById('loginOv').classList.contains('show');
function p430aCerrar() {
  try { if (p430aLogin()) lgnCerrarUI(); } catch (e) {}
  try { document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show')); syncScrollLock(); } catch (e) {}
  Object.assign(TAREAS, { lista: [], pendientes: 0, determinacion: null, error: false, motivoClave: '', claveDesde: '', cargando: false, _enVuelo: null });
}
const p430aEsperar = async (cond, ms) => { const fin = Date.now() + (ms || 3000); while (!cond() && Date.now() < fin) await new Promise(r => setTimeout(r, 20)); return cond(); };
/* La copia del `.gs` con el `catch` de antes (del archivo del servidor). */
const p430aViejo = () => { const g = p391Parchar(CTX.gs, p430ParcheSesionVieja()); return g.faltan.length ? null : g.gs; };

PRUEBAS.caso('🔴 P430 · `F133` · al abrir, con `Sesiones` sin poder leerse, `misSincronizar` deja la sesión en el teléfono y no abre el login', async () => {
  /* R19 · lo que la borra: la rama `d.motivo === 'necesita_clave'` de `misSincronizar` (`localStorage.removeItem(K_SES_PERSONA)` y
     `lgnAbrir`). Con `sesion_no_leida` no entra ahí: cae en el `return false` de un fallo, que no toca nada. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const a = p430aArmar();
  PRUEBAS.cierto(!a.error, 'precondición · Rosa entró con su contraseña desde este teléfono (' + (a.error || 'ok') + ')');
  if (a.error) return;
  let r = p430aEnrutar(a.w);
  try {
    PRUEBAS.cierto(await misSincronizar(), 'CONTROL · con la hoja sana, la sincronización sale bien con su sesión');
  } finally { r.restaurar(); }
  const volver = a.w.romper('Sesiones');
  r = p430aEnrutar(a.w);
  let dio;
  try { dio = await misSincronizar(); } finally { r.restaurar(); volver(); }
  const q = r.pedidos.filter(x => x.action === 'empleado')[0] || {};
  PRUEBAS.igual([q.pass, q.dispositivoId], [a.token, dispositivoId()], 'guarda · la app mandó su sesión y su dispositivo');
  PRUEBAS.falso(dio, 'esa sincronización no trajo nada (no se pudo comprobar la sesión)');
  PRUEBAS.igual(_misUltimoMotivo, 'sesion_no_leida', 'y quedó dicho por qué');
  PRUEBAS.igual(p430aSesion(), a.token, '🔴 la sesión sigue en el teléfono');
  PRUEBAS.falso(p430aLogin(), '🔴 y no se le abrió el login');
  r = p430aEnrutar(a.w);
  try { PRUEBAS.cierto(await misSincronizar(), 'con la hoja de vuelta, la apertura siguiente sincroniza con la misma sesión'); }
  finally { r.restaurar(); p430aCerrar(); }

  /* DISCRIMINADOR · con el `.gs` de antes, la misma apertura le borraba la sesión y le abría el login */
  const viejo = p430aViejo();
  PRUEBAS.cierto(!!viejo, 'guarda del discriminador: el parche del `.gs` entró');
  if (!viejo) return;
  const b = p430aArmar(viejo);
  if (b.error) { PRUEBAS.cierto(false, 'discriminador · ' + b.error); return; }
  const volver2 = b.w.romper('Sesiones');
  const r2 = p430aEnrutar(b.w);
  try { await misSincronizar(); } finally { r2.restaurar(); volver2(); }
  PRUEBAS.igual([p430aSesion(), p430aLogin()], ['', true],
    'DISCRIMINADOR · con el `catch` de antes, la falla de Google le borraba la sesión y le pedía la contraseña');
  p430aCerrar();
});

PRUEBAS.caso('🔴 P430 · «Mis estadísticas» con `Sesiones` sin poder leerse: «no es tu contraseña» con «Reintentar», la sesión queda, y al reintentar entra', async () => {
  /* R19 · lo que la borra: la rama `necesita_clave` de `portalAutoLoginEmpleado`. Lo que muestra el error con su botón: `dashMostrarError`
     con `tError(d)` (en español, el texto del servidor; en inglés, `err_d_fallo` por `ERR_MOTIVO`). */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const a = p430aArmar();
  PRUEBAS.cierto(!a.error, 'precondición · Rosa entró desde este teléfono (' + (a.error || 'ok') + ')');
  if (a.error) return;
  const ov = document.getElementById('portalOverlay');
  const err = () => document.querySelector('#dashBody .derr');
  const volver = a.w.romper('Sesiones');
  let r = p430aEnrutar(a.w);
  try {
    ov.classList.add('show');
    portalAutoLoginEmpleado();
    await p430aEsperar(() => !!err());
    PRUEBAS.cierto(!!err(), 'la pantalla muestra que no se pudo cargar');
    const txt = err() ? err().textContent : '';
    PRUEBAS.cierto(/no es tu contrase/i.test(txt), '🔴 y dice que no es su contraseña (' + txt.slice(0, 80) + ')');
    PRUEBAS.cierto(!!(err() && err().querySelector('.derr-btn')), 'con «Reintentar»');
    PRUEBAS.igual([p430aSesion(), p430aLogin()], [a.token, false], '🔴 la sesión sigue en el teléfono y no se abrió el login');
  } finally { r.restaurar(); volver(); }
  r = p430aEnrutar(a.w);
  try {
    DASH = null;
    dashReintentar();
    /* `dashReintentar` pone el esqueleto (sin `.derr`) antes de pedir: se espera la respuesta, no que se vaya el error. */
    await p430aEsperar(() => (!!DASH && DASH.rol === 'empleado') || (r.pedidos.length > 0 && !!err()), 4000);
    PRUEBAS.igual([!!err(), DASH && DASH.rol], [false, 'empleado'], 'con la hoja de vuelta, «Reintentar» carga sus estadísticas');
    PRUEBAS.igual((r.pedidos[0] || {}).pass, a.token, 'y manda la misma sesión');
  } finally { r.restaurar(); ov.classList.remove('show'); p430aCerrar(); }
});

PRUEBAS.caso('🔴 P430 · las tareas con `Sesiones` sin poder leerse: lo guardado queda y no dice «Entra con tu contraseña»', async () => {
  /* R19 · lo que la cambiaría: `TAREAS.motivoClave` (la rama P419 de `tareasCargar`), que pinta «Entra con tu contraseña». Con
     `ok:false` la rama de fallo marca `TAREAS.error` y no toca lo guardado. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const correr = async (fuente) => {
    const a = p430aArmar(fuente);
    if (a.error) return { error: a.error };
    Object.assign(TAREAS, { lista: [P430A_GUARDADA], pendientes: 1 });
    const volver = a.w.romper('Sesiones');
    const r = p430aEnrutar(a.w);
    try { await tareasCargar(); } finally { r.restaurar(); volver(); }
    const q = r.pedidos.filter(x => x.action === 'tareas_mias')[0] || {};
    const res = { pass: q.pass === a.token, motivo: TAREAS.motivoClave, noSeActualizo: TAREAS.error, lista: TAREAS.lista.map(x => x.id), sesion: p430aSesion() === a.token };
    p430aCerrar();
    return res;
  };
  const n = await correr();
  PRUEBAS.cierto(!n.error, 'precondición · Rosa entró desde este teléfono (' + (n.error || 'ok') + ')');
  if (n.error) return;
  PRUEBAS.cierto(n.pass, 'guarda · la app mandó su sesión');
  PRUEBAS.igual([n.motivo, n.noSeActualizo, n.lista, n.sesion], ['', true, ['t-guardada'], true],
    '🔴 queda lo guardado, marcado como que no se pudo actualizar, sin «Entra con tu contraseña», y con su sesión');
  const viejo = p430aViejo();
  if (!viejo) { PRUEBAS.cierto(false, 'guarda del discriminador: el parche del `.gs` no entró'); return; }
  const v = await correr(viejo);
  PRUEBAS.igual(v.motivo, 'necesita_clave', 'DISCRIMINADOR · con el `catch` de antes, la hoja de tareas le decía que entrara con su contraseña');
});
