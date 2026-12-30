PRUEBAS.grupo('K08 · P438 · sin callejones ni contraseñas de más');

/* ══════════════════════════════════════════════════════════════════════════════════════════════
   K08 · P438 (diseño de P441, §8.4 a §8.6 y D9; fuera del repo)

   · «Todavía no tengo contraseña» en el login con el perfil completo: crearla sin código (ADR 023) con el nombre y la cédula que se
     escriben en la hoja, nunca los del perfil; y no se ofrece con la sesión de administrador en el teléfono.
   · «Entrar como…» la misma persona del teléfono pide una sesión nueva (`admin_entrar_como`) si la guardada no es propia (K06-2V1).
   · Lo del reloj que trajo la sesión del atajo se va del teléfono cuando esa sesión deja de valer (`relojAtajoCortado`,
     `relojAtajoVigente`), también con `baja`.
   · El freno (D7) dice lo suyo en las cinco puertas de entrar (`tErrorEntrar`), también al abrir con lo guardado (V4).
   · Crear y cambiar la contraseña van en un formulario con su usuario (H10).

   R19 · lo que concede cada cosa que se afirma, nombrado en cada caso.
   R17 · cada caso entra por el camino real: el login y la hoja por sus botones y su formulario, el atajo por el panel que armó
   `onDashData` con la respuesta del `.gs` real, el reloj por `relojCargar`, y todo pedido de la app va al router real del mundo
   (`manejar`) de P425/P426. Lo que se apaga (`avanzarAlta`, `openSetup`, `misSincronizar`…) es lo que el caso no mide y que, sin
   apagar, saldría a la red o abriría pantallas encima; se repone en el `finally` (R18).
   Cada afirmación tiene su DISCRIMINADOR: el código de antes de K08, o el sabotaje que nombra el diseño.
   AYUDANTES DE OTROS ARCHIVOS (por eso va después de p391, p394a, p425, p426, p427-relojes-servidor y p427-relojes-app en `casos.json`):
   `p425Mundo`, `p427aMundoConDatos`, `p427EntraComo`, `p427Admin`, `p391Token` (funciones: las `const` de otro archivo no se ven desde
   éste, así que las personas van repetidas acá).
   ⚠️ EL REPO ES PÚBLICO: nombres, cédulas y contraseñas inventados.
   ══════════════════════════════════════════════════════════════════════════════════════════════ */

const K08_ROSA = ['Rosa Mena', '12345678'];       // = P425.rosa
const K08_LUIS = ['Luis Conclave', '23456789'];   // = P425.luis
const K08_CLAVE = 'ClaveLarga2026';               // = P425_CLAVE_PERSONA: la que crea `m.entrar` para Rosa
const K08_NUEVA = 'OtraClaveK08x2026';            // la que se escribe en «Todavía no tengo contraseña»
const K08_ADMIN_NUEVA = 'OtraClaveAdminK08x2027'; // la que pone la tarea `accesos_admin_set`
const K08_HOY = '2026-12-25';                     // = P427A_HOY: el «hoy» de Caracas del reloj de P426
const K08_TOPE = 'Demasiados intentos seguidos. Espera unos minutos.';   // el texto de `accTope_` (D7), = K06_TOPE
/* El perfil completo de Rosa (`perfilCompleto`): con él, el login ofrece crear la contraseña y «Entrar como…» la reconoce. */
const K08_PERFIL_ROSA = { nombre: K08_ROSA[0], cedula: K08_ROSA[1], empresa: 'Helitec', departamento: 'Operaciones', cargo: 'Piloto',
  sexo: 'Femenino', edad: '47', telefono: '04140000808', email: 'rosa.k08@ejemplo.co', esPiloto: false };

/* ── Ayudantes ───────────────────────────────────────────────────────────────────────────────── */

const k08Tic = ms => new Promise(r => setTimeout(r, ms || 40));
const k08Esp = (fn, ms) => PRUEBAS.esperarA(fn, ms || 4000);
const k08Dig = x => String(x || '').replace(/\D/g, '');
const k08Abierta = id => { const e = document.getElementById(id); return !!(e && e.classList.contains('show')); };
function k08Foto(){
  const o = {};
  for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); o[k] = localStorage.getItem(k); }
  return o;
}
function k08Reponer(foto){ localStorage.clear(); Object.keys(foto).forEach(k => localStorage.setItem(k, foto[k])); }
/* Apaga funciones de la app que el caso no mide; devuelve con qué reponerlas. */
function k08Apagar(nombres){
  const prev = {};
  nombres.forEach(n => { prev[n] = window[n]; window[n] = function(){}; });
  return () => { Object.keys(prev).forEach(n => { window[n] = prev[n]; }); };
}
/* Una función de la app con un pedazo cambiado (como `k07Sabotear`). Devuelve con qué reponerla. */
function k08Sabotear(nombre, pares){
  const orig = window[nombre];
  let src = orig.toString();
  pares.forEach(par => {
    const n = src.split(par[0]).length - 1;
    if (n !== 1) throw new Error('k08: el sabotaje de ' + nombre + ' no aplica: «' + par[0].slice(0, 70) + '» aparece ' + n + ' veces');
    src = src.replace(par[0], () => par[1]);
  });
  (0, eval)(src);
  if (window[nombre] === orig) throw new Error('k08: el sabotaje de ' + nombre + ' no reemplazó la función');
  return () => { window[nombre] = orig; };
}
/* La red de la app contra el router real del mundo (`manejar`): los pedidos con su respuesta, las confirmaciones (con qué pedidos
   habían salido antes), los avisos y la recarga del cambio de persona (`personaRecargar`, que acá no puede correr). */
function k08Red(m, opc){
  opc = opc || {};
  const o = { fetch: window.fetch, fcr: window.fetchConReloj, confirm: window.confirm, recargar: window.personaRecargar, toast: window.showToast };
  const est = { pedidos: [], confirmados: [], recargas: 0, toasts: [], cortadas: 0 };
  const atender = (url, op) => {
    let q = {};
    const post = !!(op && op.body);
    try { q = post ? JSON.parse(op.body) : Object.fromEntries(new URL(String(url), location.href).searchParams); } catch (e) {}
    let r;
    try { r = JSON.parse(m.a.manejar(Object.assign({}, q, post ? { _post: true } : {})).getContent()); }
    catch (e) { r = { ok: false, error: 'k08: el router tiró: ' + String(e && e.message || e).slice(0, 80) }; }
    est.pedidos.push({ action: String(q.action || ''), cedula: String(q.cedula || ''), usuario: String(q.usuario || ''), r });
    /* K08 · verificación · `cortar`: las primeras `n` respuestas de esa acción se pierden en la red DESPUÉS de que el servidor la atendió
       (el caso de P173). */
    if (opc.cortar && opc.cortar.accion === String(q.action || '') && est.cortadas < (opc.cortar.n || 1)) { est.cortadas++; return Promise.reject(new TypeError('Failed to fetch')); }
    return Promise.resolve({ ok: true, json: () => Promise.resolve(r) });
  };
  window.fetch = atender; window.fetchConReloj = atender;
  window.confirm = msg => { est.confirmados.push({ msg: String(msg), antes: est.pedidos.map(x => x.action) }); return opc.confirmar === undefined ? true : !!opc.confirmar; };
  window.personaRecargar = () => { est.recargas++; };
  window.showToast = msg => { est.toasts.push(String(msg)); };
  est.acciones = () => est.pedidos.map(x => x.action);
  est.de = accion => est.pedidos.filter(x => x.action === accion).map(x => x.r && x.r.ok ? 'ok' : String((x.r && (x.r.motivo || x.r.error)) || '?'));
  est.restaurar = () => { window.fetch = o.fetch; window.fetchConReloj = o.fcr; window.confirm = o.confirm; window.personaRecargar = o.recargar; window.showToast = o.toast; };
  return est;
}
function k08Escribir(id, v){ const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }
/* Cierra lo que el caso abrió, con los cierres de la persona (descartan su entrada del historial), y lo que queda a mitad. */
function k08Limpiar(){
  try { if (k08Abierta('claveOv')) clvPosponer(); } catch (e) {}
  try { CLV_QUIEN = ''; } catch (e) {}
  try { if (k08Abierta('loginOv')) lgnCerrarUI(true); } catch (e) {}
  try { if (k08Abierta('relojOv')) relojCerrarUI(); } catch (e) {}
  try { if (k08Abierta('admAtajosOv')) admAtajosCerrarUI(); } catch (e) {}
  ['salidaOv', 'loginOv', 'nominaOv', 'setup', 'consent', 'claveOv', 'rolOv', 'admAtajosOv', 'relojOv', 'splashOv'].forEach(id => {
    const e = document.getElementById(id); if (e) e.classList.remove('show'); });
  try { sessionStorage.removeItem(K_LLEGADA); } catch (e) {}
  try { window._personaLlegada = undefined; } catch (e) {}
  try { ALTA_EN_CURSO = false; _altaPerfilPrevio = undefined; } catch (e) {}
  try { _misSincronizando = false; _misSincEnVuelo = null; } catch (e) {}
  try { if (typeof TAREAS === 'object' && TAREAS) { TAREAS.cargando = false; TAREAS._enVuelo = null; } } catch (e) {}
  try { Object.keys(_empEnVuelo).forEach(k => { delete _empEnVuelo[k]; }); } catch (e) {}
  try { mostrarVista('inicio'); } catch (e) {}
  try { syncScrollLock(); } catch (e) {}
}
/* El teléfono del administrador, con el perfil completo de Rosa (lo que deja «Entrar como…» cuando ella completó sus datos), el
   reloj de P426 en su «hoy», y lo que hay que reponer. */
function k08Telefono(tel){
  CTX.resetear(K08_PERFIL_ROSA);
  localStorage.setItem(K_DISPOSITIVO_ID, tel);
  const prevHoy = window.todayStr;
  window.todayStr = () => K08_HOY;
  RELOJ = undefined;
  relojSt().arrancado = true;
  return () => {
    window.todayStr = prevHoy;
    try { relojCerrar(); } catch (e) {}
    RELOJ = undefined;
    const sec = document.getElementById('relojIni'); if (sec){ sec.innerHTML = ''; sec.hidden = true; }
  };
}
/* Lo del reloj guardado en el teléfono, crudo: sin el filtro de dueño de `relojCacheLeer`. */
function k08Guardado(){ try { return JSON.parse(localStorage.getItem(relojKCache())); } catch (e) { return 'ilegible'; } }
/* Aplica una respuesta real del servidor con el escritor real de la sesión (`lgnAplicarEntrada`). Lo que hace después (seguir el alta,
   sincronizar, el aviso) no es de estos casos: va apagado mientras corre. */
function k08Aplicar(d, desdeAdmin){
  const volver = k08Apagar(['avanzarAlta', 'openSetup', 'misSincronizar', 'tareasCargar']);
  const prevT = window.showToast; window.showToast = function(){};
  try { lgnAplicarEntrada(d, K08_ROSA[1], 'Helitec', !!desdeAdmin); }
  finally { window.showToast = prevT; volver(); }
}
/* El panel del administrador, del `.gs` real (`supervisor` con «*»), pintado por `onDashData` como en p432 y K07. Devuelve dónde está el
   atajo de Rosa y con qué reponer el portal. */
function k08PanelAdmin(m, pass){
  const params = { action: 'supervisor', usuario: '*', empresa: '*', pass: pass };
  const pay = JSON.parse(m.a.manejar(Object.assign({ _post: true, dispositivoId: dispositivoId() }, params)).getContent());
  const ov = document.getElementById('portalOverlay'), dash = document.getElementById('portalDash');
  const antes = { dAntes: dash.style.display, dash: DASH };
  ov.classList.add('show'); dash.style.display = '';
  if (pay && pay.ok) onDashData(pay, 'Todas las empresas', params, pay.vista);
  return {
    ok: !!(pay && pay.ok), i: ((DASH && DASH.atajosAdmin) || []).findIndex(a => k08Dig(a.cedula) === k08Dig(K08_ROSA[1])),
    reponer: () => {
      try { admAtajosCerrarUI(); } catch (e) {}
      if (ov.classList.contains('show') || DASH) { try { closePortalUI(); } catch (e) {} }
      try { DASH = antes.dash; } catch (e) {}
      dash.style.display = antes.dAntes; ov.classList.remove('show');
    }
  };
}

/* ═══ 1 · «TODAVÍA NO TENGO CONTRASEÑA» (§8.5) ═══════════════════════════════════════════════════════════════════════════════ */

/* El teléfono con el perfil completo de Rosa; el login, y quien lo usa toca «Todavía no tengo contraseña», escribe su nombre y su cédula
   y la contraseña dos veces, y envía el formulario de la hoja. Todo contra el `.gs` real (el mundo de P425: Rosa y Luis en la nómina de
   Helitec, sin contraseña ninguno de los dos). */
async function k08Crear(opc){
  opc = opc || {};
  const m = p425Mundo();
  if (m.faltan) return { faltan: m.faltan };
  const foto = k08Foto();
  const apagar = k08Apagar(['avanzarAlta', 'openSetup', 'misSincronizar', 'tareasCargar', 'relojIniPintar']);
  const r = {};
  let red = null, volver = null;
  try {
    CTX.resetear(K08_PERFIL_ROSA);
    localStorage.setItem(K_DISPOSITIVO_ID, 'tel-k08');
    red = k08Red(m, { confirmar: opc.confirmar, cortar: opc.cortar });
    volver = opc.sabotaje ? opc.sabotaje() : null;
    lgnAbrir(null, 'Helitec', '');
    const link = document.getElementById('lgnSinClave');
    r.link = [link.style.display, link.textContent];
    link.click();   // su `onclick` real: `lgnSinClave()`
    r.hoja = { abierta: k08Abierta('claveOv'), login: k08Abierta('loginOv'),
               campos: [!document.getElementById('clvNombreCampo').hidden, !document.getElementById('clvCedCampo').hidden],
               ced: document.getElementById('clvCed').value, nombre: document.getElementById('clvNombre').value,
               salir: document.getElementById('clvLuego').textContent };
    k08Escribir('clvNombre', opc.quien[0]); k08Escribir('clvCed', opc.quien[1]);
    k08Escribir('clvPass', K08_NUEVA); k08Escribir('clvPass2', K08_NUEVA);
    document.getElementById('clvForm').requestSubmit();
    await k08Esp(() => red.recargas > 0 || (red.acciones().indexOf('login') >= 0 && !k08Abierta('claveOv'))
                    || (opc.confirmar === false && red.confirmados.length > 0), 5000);
    await k08Tic(120);
    r.crear = red.pedidos.filter(x => x.action === 'credencial_crear').map(x => [k08Dig(x.cedula), x.usuario, x.r && x.r.ok ? 'ok' : String((x.r && x.r.motivo) || '?')]);
    r.login = red.de('login');
    r.confirmados = red.confirmados.map(c => [c.msg, c.antes.indexOf('credencial_crear') >= 0]);
    r.recargas = red.recargas;
    r.toasts = red.toasts.slice();
    r.creds = m.hoja('Credenciales').map(f => k08Dig(f[1])).sort();   // de quién hay contraseña en el servidor
    r.ses = k08Dig((sesPersonaGuardada() || {}).cedula) || null;
    r.perfil = k08Dig((getProfile() || {}).cedula) || null;
    r.hojaDespues = k08Abierta('claveOv');
  } finally {
    if (volver) volver();
    if (red) red.restaurar();
    apagar();
    k08Limpiar();
    k08Reponer(foto);
  }
  return r;
}

PRUEBAS.caso('🔴 K08 · «Todavía no tengo contraseña» con el perfil de OTRA persona en el teléfono: crea la de quien se escribe, no la del dueño del perfil', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  /* Concede: `lgnSinClaveModo` (el enlace, con el perfil completo y sin sesión de administrador), `clvAbrirParaCrear` y
     `clvQuienEscrito` (la persona es la que se escribe en la hoja), y `accionCredencialCrear` del `.gs`, que crea la contraseña de la
     cédula que llega si el nombre es el de esa cédula en esa empresa (`credNombreDeLaPersona_`). El cambio de persona lo hace
     `lgnAplicarEntrada` → `cambiarDePersona` con el sí del servidor, y la confirmación va antes del pedido (R8, como en el login). */
  const r = await k08Crear({ quien: K08_LUIS });
  if (r.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + r.faltan.join(' · ')); return; }
  PRUEBAS.igual(r.link, ['', t('lgn_sin_clave_crear')], '🔴 con el perfil completo, el login ya no esconde la salida: «' + t('lgn_sin_clave_crear') + '»');
  PRUEBAS.igual([r.hoja.abierta, r.hoja.login, r.hoja.campos], [true, false, [true, true]], '🔴 abre la hoja de crearla, con el nombre y la cédula a la vista');
  PRUEBAS.igual([r.hoja.ced, r.hoja.nombre, r.hoja.salir], [K08_ROSA[1], '', t('cancelar')],
    'la cédula viene del login (se puede corregir), el nombre no lo pone la app, y el botón de abajo es «Cancelar»');
  PRUEBAS.igual(r.confirmados, [[k08CambioTexto(K08_ROSA[0], K08_LUIS[0]), false]],
    '🔴 una confirmación, que nombra a los dos, y ANTES del pedido: con «Cancelar» no se crea nada');
  PRUEBAS.igual(r.crear, [[K08_LUIS[1], K08_LUIS[0], 'ok']], '🔴 el pedido lleva la cédula y el nombre que se escribieron, y el `.gs` real dice que sí');
  PRUEBAS.igual(r.creds, [K08_LUIS[1]], '🔒 el servidor tiene la contraseña de Luis, y NO la de Rosa (la dueña del perfil)');
  PRUEBAS.igual(r.login, ['ok'], 'entra con la que acaba de crear (`clvEntrarConClaveRecien`)');
  PRUEBAS.igual([r.ses, r.perfil, r.recargas], [K08_LUIS[1], K08_LUIS[1], 1], '🔴 y es un cambio de persona: su sesión, su perfil y la recarga (K07)');
});

PRUEBAS.caso('K08 · «Todavía no tengo contraseña» · con «Cancelar» en la confirmación no sale el pedido; la dueña del perfil la crea sin confirmar ni recargar (controles)', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  /* Concede: la confirmación de `clvGuardar`, antes del pedido, sólo con otra cédula que la del perfil (`personaAnteriorCedula`). */
  const no = await k08Crear({ quien: K08_LUIS, confirmar: false });
  if (no.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + no.faltan.join(' · ')); return; }
  PRUEBAS.igual([no.confirmados.length, no.crear, no.creds, no.recargas, no.perfil], [1, [], [], 0, K08_ROSA[1]],
    'con «Cancelar», ni el pedido, ni la contraseña, ni el cambio de persona');
  PRUEBAS.cierto(no.hojaDespues, 'y la hoja sigue abierta, con lo escrito');
  const ella = await k08Crear({ quien: K08_ROSA });
  PRUEBAS.igual([ella.confirmados.length, ella.crear, ella.creds], [0, [[K08_ROSA[1], K08_ROSA[0], 'ok']], [K08_ROSA[1]]],
    'CONTROL · la dueña del perfil la crea sin confirmar nada: es ella');
  PRUEBAS.igual([ella.login, ella.ses, ella.recargas], [['ok'], K08_ROSA[1], 0], 'CONTROL · y entra con ella, sin cambio de persona');
  PRUEBAS.cierto(ella.toasts.indexOf(t('clv_listo')) >= 0, 'CONTROL · con el «Listo» de siempre');
});

PRUEBAS.caso('🔴 K08 · DISCRIMINADOR · con la cédula y el nombre del perfil (el `clvGuardar` de antes), se le creaba a Rosa con lo que tipeó Luis', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  /* El diseño lo nombra (§8.5): «Hoy `clvGuardar` manda la cédula del perfil». Se vuelve a eso sólo en el cuerpo del pedido. */
  const d = await k08Crear({ quien: K08_LUIS, sabotaje: () => k08Sabotear('clvGuardar', [[
    "{ action:'credencial_crear', empresa: quien.empresa, cedula: quien.cedula, usuario: quien.nombre,",
    "{ action:'credencial_crear', empresa: quien.empresa, cedula: p.cedula||'', usuario: p.nombre||'',"]]) });
  if (d.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + d.faltan.join(' · ')); return; }
  PRUEBAS.igual(d.crear, [[K08_ROSA[1], K08_ROSA[0], 'ok']], 'DISCRIMINADOR · el pedido salía con los datos de Rosa, y el servidor lo aceptaba');
  PRUEBAS.igual(d.creds, [K08_ROSA[1]], 'DISCRIMINADOR · y Rosa quedaba con la contraseña que tipeó Luis');
});

/* Lo que dice la confirmación del cambio de persona sin administrador en el teléfono (`cambioPersonaTexto`), armado aparte: si la app
   nombrara a otro, no coincide. */
function k08CambioTexto(anterior, nuevo){ return t('cambio_persona_conf', { nuevo: nuevo, anterior: anterior }); }

PRUEBAS.caso('🔒 K08 · con la sesión de administrador en el teléfono el login NO ofrece crear la contraseña; sin ella, sí; en la entrada o sin perfil completo, el código', () => {
  /* Concede (y niega): `lgnSinClaveModo`, que pinta `lgnAbrir` y vuelve a mirar `lgnSinClave` antes de hacer nada. Con la sesión de
     administrador (`dashGetCredsAdm`), crearla en ese teléfono le daría al administrador la contraseña de la persona (P427 H2). En la
     entrada (`enLaEntrada`, K07 · V3) o sin perfil completo, la salida es el código de la empresa, como desde P166. */
  const foto = k08Foto();
  const medir = (o) => {
    CTX.resetear(o.perfil || K08_PERFIL_ROSA);
    if (o.adm) localStorage.setItem(K_DASH_CREDS_ADM, JSON.stringify({ usuario: '*', token: 'tok-k08-adm' }));
    if (o.entrada) localStorage.setItem(K_EN_ENTRADA, '1');
    lgnAbrir(null, 'Helitec', '');
    const l = document.getElementById('lgnSinClave');
    const r = { ve: l.style.display !== 'none', texto: l.textContent, i18n: l.getAttribute('data-i18n') };
    if (o.tocar){ lgnSinClave(); r.abre = ['claveOv', 'loginOv', 'nominaOv'].filter(k08Abierta); }
    k08Limpiar();
    return r;
  };
  try {
    const sin = medir({ tocar: true }), con = medir({ adm: true, tocar: true });
    PRUEBAS.igual([sin.ve, sin.texto, sin.i18n, sin.abre], [true, t('lgn_sin_clave_crear'), 'lgn_sin_clave_crear', ['claveOv']],
      'CONTROL · sin sesión de administrador, se ofrece crearla y tocarlo abre la hoja');
    PRUEBAS.igual([con.ve, con.abre], [false, ['loginOv']], '🔒 con la sesión de administrador, no se ofrece; y llamado igual, no abre nada');
    const entrada = medir({ entrada: true });
    PRUEBAS.igual([entrada.ve, entrada.texto], [true, t('lgn_sin_clave')], 'en la entrada, la de siempre: el código de la empresa (K07 · V3)');
    const incompleto = medir({ perfil: { nombre: K08_ROSA[0], cedula: K08_ROSA[1], empresa: 'Helitec' } });
    PRUEBAS.igual([incompleto.ve, incompleto.texto], [true, t('lgn_sin_clave')], 'sin perfil completo, también el código (P166)');
    /* DISCRIMINADOR · sin la guarda del administrador. */
    const volver = k08Sabotear('lgnSinClaveModo', [["return dashGetCredsAdm() ? '' : 'crear';", "return 'crear';"]]);
    let d; try { d = medir({ adm: true, tocar: true }); } finally { volver(); }
    PRUEBAS.igual([d.ve, d.abre], [true, ['claveOv']], 'DISCRIMINADOR · sin la guarda, el teléfono del administrador ofrecía crearla y abría la hoja');
  } finally { k08Reponer(foto); }
});

/* ═══ 2 · «ENTRAR COMO…» LA MISMA PERSONA, CON LA SESIÓN DEL ATAJO CERRADA (K06-2V1) ══════════════════════════════════════════ */

/* El teléfono del administrador con el perfil completo de Rosa y su reloj (el mundo de P426 con Rosa en los atajos). Pasos:
   1 · «Entrar como…» Rosa: la respuesta real de `admin_entrar_como`, por el escritor real (`lgnAplicarEntrada` con `desdeAdmin`), o su
       sesión PROPIA (`opc.propia`, el control);
   2 · el reloj contesta lo suyo;
   3 · la tarea cambia la clave del administrador (`accesos_admin_set`): cierra la sesión del atajo (salvo `opc.propia`);
   4 · el reloj contesta `necesita_clave`;
   5 · el administrador vuelve a su panel con la clave nueva y toca «Entrar como…» Rosa, con el mismo perfil en el teléfono;
   6 · el reloj. */
async function k08AtajoOtraVez(opc){
  opc = opc || {};
  const m = p427aMundoConDatos(null, true);
  if (m.faltan) return { faltan: m.faltan };
  const foto = k08Foto();
  const reponerTel = k08Telefono('tel-adm-k08');
  const red = k08Red(m);
  const apagar = k08Apagar(['avanzarAlta', 'openSetup', 'misSincronizar', 'tareasCargar']);
  let volver = null, panel = null;
  const r = {};
  try {
    if (opc.propia){
      const lg = JSON.parse(m.a.accionLogin({ empresa: 'Helitec', cedula: K08_ROSA[1], pass: K08_CLAVE, _post: true, dispositivoId: 'tel-adm-k08',
        recordar: '1' }).getContent());
      r.paso1 = !!(lg.ok && lg.sesion);
      k08Aplicar(lg, false);
    } else {
      const como = p427EntraComo(m, 'tel-adm-k08');
      r.paso1 = !!(como.ok && como.sesion);
      k08Aplicar(como, true);
    }
    const tok0 = (sesPersonaGuardada() || {}).token || '';
    r.atajo0 = sesPersonaEsAtajo(relojPerfil());
    red.pedidos.length = 0;
    relojRecargar(); await k08Esp(() => !relojSt().enVuelo);
    r.reloj1 = red.de('wearable_mis_datos');
    let clave = p427Admin(m);
    if (!opc.propia){
      const tarea = m.tarea('accesos_admin_set', { nueva: K08_ADMIN_NUEVA });
      r.tarea = [!!tarea.ok, m.hoja('Sesiones').filter(f => String(f[3]) === 'tel-adm-k08' && String(f[14]) === 'atajo').map(f => String(f[11]))];
      clave = K08_ADMIN_NUEVA;
      red.pedidos.length = 0;
      relojRecargar(); await k08Esp(() => !relojSt().enVuelo);
      r.reloj2 = red.de('wearable_mis_datos');
    }
    panel = k08PanelAdmin(m, clave);
    r.panel = [panel.ok, panel.i >= 0];
    volver = opc.sabotaje ? opc.sabotaje() : null;
    const prevOff = window.offHayConexion;
    if (opc.sinRed) window.offHayConexion = () => false;
    red.pedidos.length = 0;
    try { admAtajosAbrir(); admAtajoIr(panel.i); }
    finally { window.offHayConexion = prevOff; }
    await k08Esp(() => !k08Abierta('portalOverlay') && (red.acciones().indexOf('admin_entrar_como') < 0 || !!sesPersonaGuardada()), 3000);
    await k08Tic(120);
    r.como = red.de('admin_entrar_como');
    const g = sesPersonaGuardada() || {};
    r.ses = { atajo: g.origen === 'atajo', otra: !!g.token && g.token !== tok0, deRosa: k08Dig(g.cedula) === K08_ROSA[1] };
    r.portal = k08Abierta('portalOverlay');
    red.pedidos.length = 0;
    relojRecargar(); await k08Esp(() => !relojSt().enVuelo);
    r.reloj3 = red.de('wearable_mis_datos');
    r.datos3 = !!relojSt().datos;
  } finally {
    if (volver) volver();
    if (panel) panel.reponer();
    red.restaurar();
    apagar();
    reponerTel();
    k08Limpiar();
    k08Reponer(foto);
  }
  return r;
}
const K08_ATAJO_ANTES = [["if (perfilCompleto(p) && dig(p.cedula) === dig(a.cedula) && (propia || !offHayConexion())){",
                          "if (perfilCompleto(p) && dig(p.cedula) === dig(a.cedula)){"]];

PRUEBAS.caso('🔴 K08 · K06-2V1 · la tarea cierra el atajo; «Entrar como…» con el mismo perfil en el teléfono pide una sesión nueva, y el reloj contesta', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  /* Concede: `admAtajoIr`, que con el perfil de esa cédula pide `admin_entrar_como` si la sesión guardada no es propia
     (`sesPersonaEsAtajo`), y `accionAdminEntrarComo` del `.gs`, que emite la sesión del atajo con la clave del administrador. Niega:
     `sesCerrarDeAdmin_` (la tarea `accesos_admin_set` cierra las sesiones del atajo) y `relojesPersona_`, que a una sesión cerrada le
     contesta `necesita_clave`. Sin el pedido nuevo, el reloj del atajo quedaba en un login que el administrador no puede pasar. */
  const r = await k08AtajoOtraVez();
  if (r.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + r.faltan.join(' · ')); return; }
  PRUEBAS.igual([r.paso1, r.atajo0, r.reloj1], [true, true, ['ok']], 'guarda · «Entrar como…» Rosa: la sesión del atajo ve su reloj');
  PRUEBAS.igual(r.tarea, [true, ['cerrada']], 'guarda · la tarea real cierra la sesión del atajo de ese teléfono');
  PRUEBAS.igual(r.reloj2, ['necesita_clave'], 'guarda · y el reloj contesta `necesita_clave`');
  PRUEBAS.igual(r.panel, [true, true], 'guarda · el panel del administrador, con la clave nueva, trae el atajo de Rosa');
  PRUEBAS.igual(r.como, ['ok'], '🔴 «Entrar como…» con el mismo perfil pide `admin_entrar_como`, y el `.gs` real dice que sí');
  PRUEBAS.igual(r.ses, { atajo: true, otra: true, deRosa: true }, '🔴 la sesión guardada es la nueva del atajo (`lgnAplicarEntrada` con `desdeAdmin`)');
  PRUEBAS.igual([r.portal, r.reloj3, r.datos3], [false, ['ok'], true], '🔴 el panel se cierra, y el reloj de Rosa contesta otra vez');
});

PRUEBAS.caso('🔴 K08 · K06-2V1 · DISCRIMINADOR · con el atajo de antes (el mismo perfil iba directo al inicio), el reloj seguía en `necesita_clave`', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  const d = await k08AtajoOtraVez({ sabotaje: () => k08Sabotear('admAtajoIr', K08_ATAJO_ANTES) });
  if (d.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + d.faltan.join(' · ')); return; }
  PRUEBAS.igual([d.reloj2, d.panel], [['necesita_clave'], [true, true]], 'guarda · el mismo punto de partida');
  PRUEBAS.igual([d.como, d.ses.otra, d.reloj3], [[], false, ['necesita_clave']],
    'DISCRIMINADOR · sin el pedido nuevo, la sesión muerta seguía guardada y el reloj no contestaba');
});

PRUEBAS.caso('K08 · K06-2V1 · CONTROLES · con la sesión PROPIA de la persona, o sin señal, «Entrar como…» no pide nada y va a su inicio', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  /* Concede: la rama local de `admAtajoIr` (`propia || !offHayConexion()`). Con la sesión propia (con contraseña) no se la cambia por
     una del atajo: «Mi contraseña» quedaría bloqueada en el teléfono de la persona (H6). Sin señal, R7: se sigue con lo que hay. */
  const p = await k08AtajoOtraVez({ propia: true });
  if (p.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + p.faltan.join(' · ')); return; }
  PRUEBAS.igual([p.paso1, p.atajo0, p.reloj1], [true, false, ['ok']], 'guarda · la sesión propia de Rosa en ese teléfono ve su reloj');
  PRUEBAS.igual([p.como, p.ses.atajo, p.ses.otra, p.portal], [[], false, false, false], 'CONTROL · con la propia: ni pedido ni sesión nueva, y al inicio');
  const o = await k08AtajoOtraVez({ sinRed: true });
  PRUEBAS.igual([o.como, o.ses.otra, o.portal], [[], false, false], 'CONTROL · sin señal (R7): ni pedido ni sesión nueva, y al inicio');
});

/* ═══ 3 · LO DEL RELOJ TRAÍDO POR EL ATAJO SE VA CON SU SESIÓN (§8.4, agregado de K06) ═══════════════════════════════════════ */

/* Rosa por «Entrar como…» en el teléfono del administrador, con lo de su reloj ya traído y guardado (con la marca del atajo). */
async function k08ConRelojDelAtajo(m, red){
  const como = p427EntraComo(m, 'tel-adm-k08');
  k08Aplicar(como, true);
  red.pedidos.length = 0;
  relojRecargar(); await k08Esp(() => !relojSt().enVuelo);
  const g = k08Guardado();
  return { como: !!(como.ok && como.sesion), reloj: red.de('wearable_mis_datos'), marca: !!(g && g.datos && g.atajo) };
}
const k08Inicio = () => (document.getElementById('relojIni') || {}).textContent || '';

PRUEBAS.caso('🔒 K08 · cuando `misSincronizar` borra la sesión del atajo (`necesita_clave`), lo del reloj de la persona se va del teléfono y del inicio', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  /* Concede (niega): `relojAtajoVigente` (lo llama `relojDatosDe`, que llaman `relojIniPintar`, `relojPintar` y `relojCargar`): lo que
     vino con el atajo se olvida en cuanto la sesión guardada deja de ser la del atajo. Y `misSincronizar`, que con `necesita_clave` borra
     la sesión y ahora repinta el inicio. La sesión muere por la tarea real (`accesos_admin_set`); `misSincronizar` es el real, contra el
     `.gs` real (`empleado`). Sabotajes: sin `relojAtajoVigente`, y sin el repintado de `misSincronizar`. */
  const correr = async (sab) => {
    const m = p427aMundoConDatos(null, true);
    if (m.faltan) return { faltan: m.faltan };
    const foto = k08Foto(), reponerTel = k08Telefono('tel-adm-k08'), red = k08Red(m);
    const apagar = k08Apagar(['avanzarAlta', 'openSetup', 'tareasCargar']);
    const prev = window.relojAtajoVigente;
    let volver = null;
    const r = {};
    try {
      r.antes = await k08ConRelojDelAtajo(m, red);
      relojIniPintar();
      r.iniAntes = /7 h/.test(k08Inicio());
      r.tarea = !!m.tarea('accesos_admin_set', { nueva: K08_ADMIN_NUEVA }).ok;
      if (sab === 'vigente') window.relojAtajoVigente = function(){};
      if (sab === 'repintar') volver = k08Sabotear('misSincronizar', [["        try { relojIniPintar(); } catch(e){}   // K08 · lo del reloj traído con «Entrar como…» se va con su sesión (`relojAtajoVigente`), también del inicio\n", '']]);
      if (sab === 'oculto') volver = k08Sabotear('relojIniPintar', K08V_INICIO_ANTES);   // K08 · verificación (V4)
      red.pedidos.length = 0;
      await Promise.race([misSincronizar(), k08Tic(3000)]);
      await k08Tic(80);
      r.emp = red.de('empleado');
      r.ses = !!localStorage.getItem(K_SES_PERSONA);
      r.guardado = k08Guardado();
      r.memoria = !!relojSt().datos;
      r.ini = /7 h/.test(k08Inicio());
      r.inicio = k08vInicio();   // K08 · verificación (V4): sin sesión, en el teléfono que entró como ella, no invita a conectar
    } finally {
      if (volver) volver();
      window.relojAtajoVigente = prev;
      red.restaurar(); apagar(); reponerTel(); k08Limpiar(); k08Reponer(foto);
    }
    return r;
  };
  const r = await correr();
  if (r.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + r.faltan.join(' · ')); return; }
  PRUEBAS.igual([r.antes.como, r.antes.reloj, r.antes.marca, r.iniAntes], [true, ['ok'], true, true], 'guarda · lo del reloj de Rosa llegó por el atajo, guardado con su marca y en el inicio');
  PRUEBAS.igual([r.tarea, r.emp, r.ses], [true, ['necesita_clave'], false], 'guarda · la tarea cierra el atajo, y `misSincronizar` real borra la sesión');
  PRUEBAS.igual([r.guardado, r.memoria, r.ini], [null, false, false], '🔒 lo de Rosa se va del teléfono, de la memoria y del inicio');
  /* K08 · verificación (V4) · concede: la condición nueva de `relojIniPintar` (`clvCrearAcaNo` sin sesión). */
  PRUEBAS.igual(r.inicio, { oculto: true, conecta: false }, '🔒 y el inicio no invita a «' + t('rlj_ini_sin_tt') + '» ni a «' + t('rlj_ini_conectar') + '»');
  const o = await correr('oculto');
  PRUEBAS.igual([o.ini, o.inicio], [false, { oculto: false, conecta: true }], 'DISCRIMINADOR · con la condición de antes, el inicio invitaba a conectar un reloj');
  const v = await correr('vigente');
  PRUEBAS.cierto(!!(v.guardado && v.guardado.datos) && v.ini, 'DISCRIMINADOR · sin `relojAtajoVigente`, quedaba guardado y en el inicio');
  const p = await correr('repintar');
  PRUEBAS.cierto(p.ini, 'DISCRIMINADOR · sin el repintado de `misSincronizar`, el inicio seguía mostrando su reloj');
});

PRUEBAS.caso('K08 · si la persona entra con su contraseña en ese teléfono, lo del atajo se cambia por lo suyo en el acto, sin esperar el minuto del freno', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  /* Concede: `relojAtajoVigente`, que al ver la sesión propia olvida lo del atajo y suelta `intentoEn`, y `relojCargarSiHaceFalta` (lo
     llama `relojIniPintar`, que llama `paintProfile` dentro de `lgnAplicarEntrada`), que entonces pide enseguida. La sesión propia es la
     respuesta real de `login` desde ese teléfono, por el escritor real. Sabotaje: `relojAtajoVigente` sin soltar `intentoEn`. */
  const correr = async (sab) => {
    const m = p427aMundoConDatos(null, true);
    if (m.faltan) return { faltan: m.faltan };
    const foto = k08Foto(), reponerTel = k08Telefono('tel-adm-k08'), red = k08Red(m);
    let volver = null;
    const r = {};
    try {
      r.antes = await k08ConRelojDelAtajo(m, red);
      if (sab) volver = k08Sabotear('relojAtajoVigente', [['  st.intentoEn = 0;\n', '']]);
      const lg = JSON.parse(m.a.accionLogin({ empresa: 'Helitec', cedula: K08_ROSA[1], pass: K08_CLAVE, _post: true, dispositivoId: 'tel-adm-k08',
        recordar: '1' }).getContent());
      red.pedidos.length = 0;
      k08Aplicar(lg, false);
      await k08Esp(() => red.acciones().indexOf('wearable_mis_datos') >= 0 && !relojSt().enVuelo, 1500);
      await k08Tic(60);
      r.pidio = red.de('wearable_mis_datos');
      const g = k08Guardado();
      r.guardado = g ? [!!g.datos, !!g.atajo] : null;
    } finally { if (volver) volver(); red.restaurar(); reponerTel(); k08Limpiar(); k08Reponer(foto); }
    return r;
  };
  const r = await correr();
  if (r.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + r.faltan.join(' · ')); return; }
  PRUEBAS.igual([r.antes.reloj, r.antes.marca], [['ok'], true], 'guarda · lo del reloj llegó por el atajo, con su marca');
  PRUEBAS.igual(r.pidio, ['ok'], '🔴 al entrar con su contraseña, el reloj se pide en el acto con la sesión propia');
  PRUEBAS.igual(r.guardado, [true, false], '🔴 y lo guardado ya es suyo, sin la marca del atajo');
  const d = await correr(true);
  PRUEBAS.igual([d.pidio, d.guardado], [[], null], 'DISCRIMINADOR · sin soltar el freno del minuto, no se pedía y el inicio quedaba vacío');
});

PRUEBAS.caso('🔒 K08 · «Entrar como…» hacia alguien de BAJA: el servidor contesta `baja`, lo del reloj se olvida y la hoja dice por qué, sin ofrecer conectar', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  /* Concede (niega): `relojesPersona_` del `.gs`, que con la sesión del atajo mira la baja (`nominaPersonaDeBaja_`) y no le pasa
     `aunDeBaja` (K06 · V2: ver lo suyo de baja es sólo de la persona); en la app, `relojRecibir` → `relojAtajoCortado`, que olvida, y la
     rama `baja` de `relojPintar`. La baja se escribe a mano en la `Nómina` (`m.nomina`), que es el caso que la sincronización no ve.
     CONTROL: la sesión propia de baja sigue viendo lo suyo. Sabotaje: sin `relojAtajoCortado`. */
  const correr = async (opc) => {
    opc = opc || {};
    const m = p427aMundoConDatos(null, true);
    if (m.faltan) return { faltan: m.faltan };
    const foto = k08Foto(), reponerTel = k08Telefono(opc.propia ? 'tel-rosa' : 'tel-adm-k08'), red = k08Red(m);
    const prev = window.relojAtajoCortado;
    const r = {};
    let volverIni = null;
    try {
      if (opc.propia){
        localStorage.setItem(K_SES_PERSONA, JSON.stringify({ cedula: K08_ROSA[1], token: m.c.token }));   // la que le dio su login (`p426Conecta`)
        relojRecargar(); await k08Esp(() => !relojSt().enVuelo);
        r.antes = { reloj: red.de('wearable_mis_datos') };
      } else r.antes = await k08ConRelojDelAtajo(m, red);
      m.nomina(K08_ROSA[1], 'Baja');
      if (opc.sabotaje) window.relojAtajoCortado = () => false;
      volverIni = opc.inicioAntes ? k08Sabotear('relojIniPintar', K08V_INICIO_ANTES) : null;   // K08 · verificación (V4)
      red.pedidos.length = 0;
      relojRecargar(); await k08Esp(() => !relojSt().enVuelo);
      window.relojAtajoCortado = prev;
      r.reloj = red.de('wearable_mis_datos');
      const g = k08Guardado();
      r.guardado = !!(g && g.datos);
      relojIniPintar();
      r.inicio = k08vInicio();
      if (volverIni) { volverIni(); volverIni = null; }
      relojAbrir(true);
      r.hoja = (document.getElementById('relojCuerpo') || {}).textContent || '';
      r.botones = [...document.querySelectorAll('#relojCuerpo button')].map(b => b.getAttribute('onclick') || '').filter(x => /relojElegir|relojEntrar/.test(x)).length;
    } finally { if (volverIni) volverIni(); window.relojAtajoCortado = prev; red.restaurar(); reponerTel(); k08Limpiar(); k08Reponer(foto); }
    return r;
  };
  const r = await correr();
  if (r.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + r.faltan.join(' · ')); return; }
  PRUEBAS.igual(r.antes.marca, true, 'guarda · lo del reloj llegó por el atajo, con su marca');
  PRUEBAS.igual(r.reloj, ['baja'], 'guarda · de baja, el `.gs` real le contesta `baja` al atajo');
  PRUEBAS.falso(r.guardado, '🔒 lo de Rosa se borró del teléfono');
  PRUEBAS.cierto(r.hoja.indexOf('Tu empresa te dio de baja en la nómina.') >= 0 && !/Tus relojes|7 h/.test(r.hoja),
    '🔴 la hoja dice por qué (el texto del servidor) y no muestra nada de ella · ' + r.hoja.slice(0, 160));
  PRUEBAS.igual(r.botones, 0, 'y no ofrece conectar ni entrar: conectar también contestaría `baja`');
  /* K08 · verificación (V4) · concede: `relojIniPintar`, que con `baja` esconde el bloque: lo que la hoja dice que no se puede, el inicio
     no lo ofrece. */
  PRUEBAS.igual(r.inicio, { oculto: true, conecta: false }, '🔒 y el inicio no invita a conectar un reloj');
  const c = await correr({ propia: true });
  PRUEBAS.igual([c.antes.reloj, c.reloj, c.guardado], [['ok'], ['ok'], true], 'CONTROL · con su sesión propia, de baja, Rosa sigue viendo lo suyo');
  PRUEBAS.igual(c.inicio.oculto, false, 'CONTROL · y su inicio la sigue mostrando');
  const i = await correr({ inicioAntes: true });
  PRUEBAS.igual(i.inicio, { oculto: false, conecta: true }, 'DISCRIMINADOR · con la condición de antes, el inicio invitaba a conectar a alguien de baja');
  const d = await correr({ sabotaje: true });
  PRUEBAS.cierto(d.guardado, 'DISCRIMINADOR · sin `relojAtajoCortado`, lo de Rosa quedaba guardado en el teléfono del administrador');
});

/* ═══ 4 · EL FRENO EN LAS PUERTAS DE ENTRAR (§8.6, D7, y V4) ═════════════════════════════════════════════════════════════════ */

/* El mundo de P425 con Rosa con contraseña, y seis intentos malos desde `tel-freno-k08` contra cada puerta: la persona, el panel de
   Helitec y el administrador (`ACC_MAX_DISPOSITIVO`). Desde ese teléfono las tres quedan frenadas, también con la buena. */
function k08MundoFrenado(){
  const m = p425Mundo();
  if (m.faltan) return m;
  const s = m.entrar(K08_ROSA, 'tel-rosa');
  if (s.error) return { faltan: ['Rosa no entró: ' + s.error] };
  const claves = {};
  ['helitec', '*'].forEach(u => { claves[u] = String((m.hoja('Accesos').filter(f => String(f[0]) === u)[0] || [])[1] || ''); });
  if (!claves.helitec || !claves['*']) return { faltan: ['sin las contraseñas de Accesos'] };
  m.claveDe = u => claves[u];
  const ir = q => JSON.parse(m.a.manejar(Object.assign({ _post: true, dispositivoId: 'tel-freno-k08' }, q)).getContent());
  for (let i = 0; i < 6; i++){
    ir({ action: 'login', empresa: 'Helitec', cedula: K08_ROSA[1], pass: 'mala-' + i, recordar: '1' });
    ir({ action: 'supervisor', usuario: 'helitec', empresa: 'helitec', pass: 'mala-' + i });
    ir({ action: 'supervisor', usuario: '*', empresa: '*', pass: 'mala-' + i });
  }
  return m;
}
/* Las cuatro puertas con contraseña, por su formulario, con la contraseña BUENA desde el teléfono frenado. Devuelve el texto de error
   de cada una. */
async function k08Puertas(m){
  const foto = k08Foto(), red = k08Red(m);
  const apagar = k08Apagar(['avanzarAlta', 'openSetup', 'misSincronizar', 'tareasCargar']);
  const r = {};
  const dashAntes = DASH;
  try {
    CTX.resetear(K08_PERFIL_ROSA);
    localStorage.setItem(K_DISPOSITIVO_ID, 'tel-freno-k08');
    lgnAbrir(null, 'Helitec', K08_ROSA[1]);
    document.getElementById('lgnPass').value = K08_CLAVE;
    document.getElementById('lgnForm').requestSubmit();
    await k08Esp(() => !!document.getElementById('lgnErr').textContent, 3000);
    r.login = document.getElementById('lgnErr').textContent;
    lgnCerrarUI(true);
    document.getElementById('pEmpresa').value = 'helitec';
    document.getElementById('pPass').value = m.claveDe('helitec');
    document.getElementById('portalCreds').requestSubmit();
    await k08Esp(() => !!document.getElementById('portalErr').textContent, 4500);
    r.panel = document.getElementById('portalErr').textContent;
    document.getElementById('pAdminPass').value = m.claveDe('*');
    document.getElementById('adminForm').requestSubmit();
    await k08Esp(() => !!document.getElementById('adminErr').textContent, 3000);
    r.portada = document.getElementById('adminErr').textContent;
    document.getElementById('admPass').value = m.claveDe('*');
    document.getElementById('admForm').requestSubmit();
    await k08Esp(() => !!document.getElementById('admErr').textContent, 3000);
    r.ajustes = document.getElementById('admErr').textContent;
    r.motivos = red.pedidos.map(x => x.action + ':' + (x.r && x.r.ok ? 'ok' : String((x.r && x.r.motivo) || '?')));
  } finally {
    ['pEmpresa', 'pPass', 'pAdminPass', 'admPass', 'lgnPass'].forEach(id => { const e = document.getElementById(id); if (e) e.value = ''; });
    ['portalErr', 'adminErr', 'admErr', 'lgnErr'].forEach(id => { const e = document.getElementById(id); if (e) e.textContent = ''; });
    try { cargaCancelar(); } catch (e) {}
    try { DASH = dashAntes; } catch (e) {}
    red.restaurar(); apagar(); k08Limpiar(); k08Reponer(foto);
  }
  return r;
}

PRUEBAS.caso('🔴 K08 · D7 · frenado, con la contraseña buena: las cuatro puertas con contraseña dicen el freno largo, no «incorrecta» ni el corto', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  /* Concede: `tErrorEntrar`, que usan `lgnEntrar`, `portalLoginSupervisor`, `portalLoginAdmin` y `admEntrar` (y
     `portalAutoLoginSupervisor`, en el caso de abajo); en el `.gs`, `accTope_` (`motivo:"frenado"`) por `accFrenado` del teléfono. En
     español `tError` muestra el texto del servidor (el corto); el largo dice además que en otro teléfono con la sesión abierta se puede
     seguir, que es cierto porque el freno es por teléfono (`ACC_MAX_DISPOSITIVO`). Sabotaje: `tErrorEntrar` = `tError`. */
  const m = k08MundoFrenado();
  if (m.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + m.faltan.join(' · ')); return; }
  const r = await k08Puertas(m);
  PRUEBAS.igual(r.motivos, ['login:frenado', 'supervisor:frenado', 'supervisor:frenado', 'supervisor:frenado'], 'guarda · las cuatro, frenadas por el `.gs` real con la buena');
  const largo = t('err_m_frenado_entrar');
  PRUEBAS.igual([r.login, r.panel, r.portada, r.ajustes], [largo, largo, largo, largo], '🔴 el login, el panel, la portada del administrador y Ajustes: «' + largo + '»');
});

PRUEBAS.caso('🔴 K08 · D7 · DISCRIMINADOR · con `tError` en vez de `tErrorEntrar`, las cuatro puertas decían el texto corto del servidor', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  const m = k08MundoFrenado();
  if (m.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + m.faltan.join(' · ')); return; }
  const prev = window.tErrorEntrar;
  window.tErrorEntrar = tError;
  let d; try { d = await k08Puertas(m); } finally { window.tErrorEntrar = prev; }
  PRUEBAS.igual(d.motivos, ['login:frenado', 'supervisor:frenado', 'supervisor:frenado', 'supervisor:frenado'], 'guarda · las mismas cuatro, frenadas');
  PRUEBAS.igual([d.login, d.panel, d.portada, d.ajustes], [K08_TOPE, K08_TOPE, K08_TOPE, K08_TOPE], 'DISCRIMINADOR · con `tError`, el corto del servidor');
});

PRUEBAS.caso('🔒 K08 · V4 · el panel que abre con lo guardado y recibe el freno lo dice, con «Reintentar», y no borra lo guardado', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  /* Concede: la rama `frenado` de `portalAutoLoginSupervisor`. El token no se frena (K06 · D7): le llega a un teléfono que todavía
     guarda la contraseña (`c.pass`, de antes de S4; la función lo contempla). Antes caía en `err_d_fallo` («No es tu contraseña…»).
     Sabotaje: sin esa línea. */
  const correr = async (sab) => {
    const m = k08MundoFrenado();
    if (m.faltan) return { faltan: m.faltan };
    const foto = k08Foto(), red = k08Red(m), dashAntes = DASH;
    const ov = document.getElementById('portalOverlay'), gate = document.getElementById('portalGate'), dash = document.getElementById('portalDash');
    const antes = [gate.style.display, dash.style.display];
    let volver = null;
    const r = {};
    try {
      CTX.resetear(K08_PERFIL_ROSA);
      localStorage.setItem(K_DISPOSITIVO_ID, 'tel-freno-k08');
      const c = { usuario: 'helitec', pass: m.claveDe('helitec') };
      localStorage.setItem(K_DASH_CREDS, JSON.stringify(c));
      if (sab) volver = k08Sabotear('portalAutoLoginSupervisor', [[
        "    if (d && !d.ok && d.motivo === 'frenado'){ dashMostrarError(tErrorEntrar(d), function(){ portalAutoLoginSupervisor(c, credKey, opc); }); return; }\n", '']]);
      ov.classList.add('show');
      portalAutoLoginSupervisor(c, K_DASH_CREDS);
      await k08Esp(() => !!document.querySelector('#dashBody .derr'), 3000);
      r.motivo = red.de('supervisor');
      r.texto = ((document.querySelector('#dashBody .derr-d') || {}).textContent || '').trim();
      r.reintentar = !!document.querySelector('#dashBody .derr-btn');
      r.guardado = !!localStorage.getItem(K_DASH_CREDS);
    } finally {
      if (volver) volver();
      red.restaurar();
      k08Reponer(foto);
      try { closePortalUI(); } catch (e) {}
      try { portalReponerLoDeEmpresa(); } catch (e) {}
      try { DASH = dashAntes; } catch (e) {}
      gate.style.display = antes[0]; dash.style.display = antes[1]; ov.classList.remove('show');
      k08Limpiar();
    }
    return r;
  };
  const r = await correr();
  if (r.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + r.faltan.join(' · ')); return; }
  PRUEBAS.igual(r.motivo, ['frenado'], 'guarda · con la contraseña guardada, el teléfono frenado recibe `frenado`');
  PRUEBAS.igual([r.texto, r.reintentar, r.guardado], [t('err_m_frenado_entrar'), true, true], '🔒 dice el freno, con «Reintentar», y lo guardado queda');
  const d = await correr(true);
  PRUEBAS.igual(d.texto, t('err_d_fallo'), 'DISCRIMINADOR · sin la rama, decía que el servidor no pudo responder');
});

/* ═══ 5 · LOS FORMULARIOS (H10) Y LOS TEXTOS ═════════════════════════════════════════════════════════════════════════════════ */

PRUEBAS.caso('K08 · H10 · crear y cambiar la contraseña van en un formulario con su usuario (la cédula); el rol, con la cuenta de la empresa; los de empresa y demo, en `off`', () => {
  /* Concede: la estructura del HTML de `claveOv` y `rolOv`, y quién pone el usuario: `clvPintarModo` (la cédula del perfil, salvo desde
     «Todavía no tengo contraseña») y `rolOfrecerPintar` (la cuenta de la empresa). Lo que mira un gestor de contraseñas es eso: un
     formulario que se envía con un usuario y una contraseña nueva. Que el teléfono ofrezca guardarla: sin probar (necesita un teléfono). */
  const foto = k08Foto();
  const prevG = window.clvGuardar;
  try {
    const pw = document.getElementById('clvPass'), f = pw.form;
    PRUEBAS.igual(f ? f.id : null, 'clvForm', 'la contraseña nueva está en un formulario');
    PRUEBAS.cierto(!!f && f.contains(document.getElementById('clvPass2')) && f.contains(document.getElementById('clvActual')), 'con la repetida y la actual');
    const us = f ? [...f.querySelectorAll('input[autocomplete="username"]')].map(e => e.id) : [];
    PRUEBAS.igual(us, ['clvCed'], 'con un usuario: la cédula');
    PRUEBAS.igual(['clvPass', 'clvPass2', 'clvActual'].map(id => document.getElementById(id).getAttribute('autocomplete')), ['new-password', 'new-password', 'current-password'],
      'las nuevas, `new-password`; la actual, `current-password`');
    const bots = f ? [...f.querySelectorAll('button')].filter(b => b.type !== 'button').map(b => b.id) : [];
    PRUEBAS.igual(bots, ['clvBtn'], 'el único botón que envía es «Crear mi contraseña» (los ojos son `type=button`)');
    PRUEBAS.falso(!!f && f.contains(document.getElementById('clvLuego')), '«Más tarde» / «Cancelar» queda fuera: no envía');
    CTX.resetear(K08_PERFIL_ROSA);
    const llamadas = [];
    window.clvGuardar = b => { llamadas.push(b && b.id); };
    clvAbrir();
    PRUEBAS.igual([document.getElementById('clvCed').value, document.getElementById('clvCedCampo').hidden], [K08_ROSA[1], true], 'al crear, el usuario oculto lleva la cédula del perfil');
    f.requestSubmit();
    PRUEBAS.igual(llamadas, ['clvBtn'], 'enviar el formulario (el botón, Intro) llama a `clvGuardar` UNA vez, con su botón');
    clvCerrarUI();
    clvCambiarAbrir();
    PRUEBAS.igual([CLV_MODO, document.getElementById('clvCed').value], ['cambiar', K08_ROSA[1]], 'al cambiar, también');
    clvCerrarUI();
    const rp = document.getElementById('rolPass'), ru = document.getElementById('rolUsuario');
    PRUEBAS.igual([rp.form && rp.form.id, ru && ru.form && ru.form.id, ru && ru.getAttribute('autocomplete')], ['rolForm', 'rolForm', 'username'],
      'el rol: la contraseña de la empresa con su usuario, en el mismo formulario');
    const prevRol = ROL_OF_ACTUAL;
    ROL_OF_ACTUAL = 'supervisor';
    try { rolOfrecerPintar(); } finally { ROL_OF_ACTUAL = prevRol; }
    PRUEBAS.igual([ru.value, getComputedStyle(ru).display], ['Helitec', 'none'], 'el usuario del rol es la cuenta de la empresa, oculto');
    PRUEBAS.igual(['inSupPass', 'inMedPass', 'pDemoPass', 'dcPass'].map(id => { const e = document.getElementById(id); return e ? e.getAttribute('autocomplete') : 'no existe'; }),
      ['off', 'off', 'off', 'off'], 'los de empresa y de la demo siguen en `off`');
  } finally {
    window.clvGuardar = prevG;
    k08Limpiar();
    k08Reponer(foto);
  }
});

PRUEBAS.caso('K08 · los textos nuevos están en los dos idiomas, sin voseo (R1), y los que se fueron no quedan', () => {
  const nuevos = ['mi_clave_atajo', 'lgn_sin_clave_crear', 'err_m_frenado_entrar', 'pg_olvidar_confirmar_emp', 'pg_olvidar_sigue_adm',
                  'clv_reiniciada_atajo', 'rlj_clave_atajo_t'];   // los dos últimos, de la verificación
  ['es', 'en'].forEach(l => nuevos.forEach(k => {
    const v = _i18nBuscar(l, sectorActual(), k);
    PRUEBAS.cierto(typeof v === 'string' && v.length > 5, l + ' · `' + k + '` existe');
    PRUEBAS.falso(/\b(vos|tenés|podés|querés|esperá|probá|escribí)\b/i.test(String(v || '')), l + ' · `' + k + '` sin voseo');
  }));
  PRUEBAS.igual(t('lgn_sin_clave_crear'), 'Todavía no tengo contraseña', 'el del login, con las palabras del diseño');
  PRUEBAS.igual(t('mi_clave_atajo'), 'Entraste desde el administrador. La contraseña propia la crea cada persona desde su teléfono.', 'el de «Mi contraseña» en el atajo (H6)');
  PRUEBAS.igual(t('err_m_frenado_entrar'), 'Demasiados intentos seguidos. Por seguridad, espera unos minutos y vuelve a probar. Si tienes la sesión abierta en otro teléfono, ahí puedes seguir.',
    'el freno largo (§8.6)');
  PRUEBAS.cierto(t('pg_olvidar_confirmar_emp', { empresas: 'Helitec' }).indexOf('Helitec') >= 0, 'el aviso de la portada nombra la empresa');
  PRUEBAS.igual(['pg_olvidar_confirmar_adm', 'err_m_reloj_atajo'].map(k => _i18nBuscar('es', sectorActual(), k) == null), [true, true], 'los que se fueron (D9 y K06) no quedan');
});

/* ═══ 6 · VERIFICACIÓN DE K08 (K08-V1 a V5, K08-PRIV-1 y PRIV-2) ═══════════════════════════════════════════════════════════════ */

/* Lo que se mide, en todos: que en el teléfono que entró como la persona por «Entrar como…» no se abra «Elige tu contraseña» de ella,
   ni con la sesión del atajo viva (V1, PRIV-1) ni después de que se va (V2, PRIV-2). Lo concede `clvCrearAcaNo`: la sesión del atajo
   (`sesPersonaEsAtajo`) o la marca que deja `lgnAplicarEntrada` con `desdeAdmin` y que sobrevive a la sesión (`atajoPersonaAnotada`).
   Cada caso tiene su CONTROL en el teléfono de la persona (sin administrador ni atajo), donde la misma puerta sí abre, y su
   DISCRIMINADOR: `clvCrearAcaNo` que contesta siempre que no, o la línea que se agregó. */

/* El mundo de P426 con Rosa en los atajos del administrador y sin contraseña; con `exigida`, la contraseña se exige desde el 2026-12-01
   (`claveExigidaDesde`): el del verificador. */
function k08vMundo(opc){
  opc = opc || {};
  return p426Mundo({ exportar: ['accionAdminEntrarComo'], antesDeCargar: env => {
    const sh = env.__libro.getSheetByName('Config Empresa');
    sh.appendRow(['', 'atajos_admin', JSON.stringify([{ empresa: 'Helitec', nombre: K08_ROSA[0], cedula: K08_ROSA[1] }])]);
    if (opc.exigida) sh.appendRow(['', 'claveExigidaDesde', '2026-12-01']);
  } });
}
/* La sesión de administrador del teléfono: la real (`supervisor` con «*» y `recordar`), guardada como la guarda la app. */
function k08vAdmin(m, tel){
  const adm = JSON.parse(m.a.manejar({ action: 'supervisor', usuario: '*', empresa: '*', pass: p427Admin(m), _post: true, dispositivoId: tel,
    recordar: '1' }).getContent());
  if (adm && adm.ok && adm.sesion) localStorage.setItem(K_DASH_CREDS_ADM, JSON.stringify({ usuario: '*', token: adm.sesion }));
  return !!(adm && adm.ok && adm.sesion);
}
/* El bloque del reloj del inicio: si está a la vista y si invita a conectar uno (`relojIniHtml` sin datos). */
function k08vInicio(){
  const sec = document.getElementById('relojIni');
  const tt = (((sec && sec.querySelector('.rlj-ini-tt')) || {}).textContent || '').trim();
  const bot = sec ? [...sec.querySelectorAll('button')].some(b => b.textContent.trim() === t('rlj_ini_conectar')) : false;
  return { oculto: !sec || !!sec.hidden, conecta: !!sec && !sec.hidden && (tt === t('rlj_ini_sin_tt') || bot) };
}
/* El panel de «Mis estadísticas» a la vista, como lo deja `portalAutoLoginEmpleado`; devuelve con qué reponerlo (como VERIF-H). */
function k08vPortal(){
  const ov = document.getElementById('portalOverlay'), dash = document.getElementById('portalDash'), gate = document.getElementById('portalGate');
  const antes = { ov: ov.classList.contains('show'), dD: dash.style.display, gD: gate.style.display, dash: DASH };
  ov.classList.add('show');
  return () => {
    if (ov.classList.contains('show') || DASH) { try { closePortalUI(); } catch (e) {} }
    try { DASH = antes.dash; } catch (e) {}
    ov.classList.toggle('show', antes.ov); dash.style.display = antes.dD; gate.style.display = antes.gD;
  };
}
/* El error del panel (`dashMostrarError`): su texto y si ofrece «Reintentar». */
function k08vPanelError(){
  const derr = document.querySelector('#dashBody .derr');
  return { texto: (((derr && derr.querySelector('.derr-d')) || {}).textContent || '').trim(), reintentar: !!(derr && derr.querySelector('.derr-btn')) };
}
/* Las marcas de la hoja de crearla que pueden quedar puestas entre puertas (`_clvPedidaApertura`, el modo del aviso, el intervalo que espera
   a que se cierre una ventana): R18, ninguna sale del caso. */
function k08vSueltaHoja(){
  try { if (k08Abierta('claveOv')) clvPosponer(); } catch (e) {}
  try { _clvPedidaApertura = false; CLV_MODO_PEDIR = ''; _clvPedirDespues = null; } catch (e) {}
  try { if (_clvPedirEspera) { clearInterval(_clvPedirEspera); _clvPedirEspera = 0; } } catch (e) {}
}
const K08V_SIN_GUARDA = () => k08Sabotear('clvCrearAcaNo', [['  return !!(sesPersonaEsAtajo(p) || atajoPersonaAnotada(p.cedula));', '  return false;']]);
const K08V_INICIO_ANTES = [["                 || (datos && datos.disponible === false)\n                 || st.motivo === 'baja' || (!datos && clvCrearAcaNo(p) && (st.motivo === 'necesita_clave' || !sesPersonaToken(p)));",
                            "                 || (datos && datos.disponible === false);"]];

/* ── V1 y PRIV-1 · con la sesión del atajo VIVA, pasada la fecha, ninguna puerta abre «Elige tu contraseña» de la persona ── */

/* El teléfono del administrador (su sesión real de administrador, y «Entrar como…» Rosa por el escritor real), en el mundo con la
   contraseña exigida: Rosa no tiene. Las cuatro puertas que abren la hoja de crearla para el perfil, por sus funciones reales y contra el
   `.gs` real: «Ver mis estadísticas» (`portalLoginEmpleado`), la entrada directa (`portalAutoLoginEmpleado`), el aviso de las tareas
   (`tareasCargar`, `tareasAvisoClave` y su botón, `tareasClaveResolver`) y la sincronización (`misSincronizar`). `propio`: el CONTROL, el
   teléfono de Rosa sin sesión. */
async function k08vPuertasCrear(opc){
  opc = opc || {};
  const m = k08vMundo({ exigida: true });
  if (m.faltan) return { faltan: m.faltan };
  const foto = k08Foto();
  const tel = opc.propio ? 'tel-rosa-k08v' : 'tel-adm-k08v';
  const reponerTel = k08Telefono(tel);
  const apagar = k08Apagar(['avanzarAlta', 'openSetup', 'relojIniPintar']);
  const prevT = { m: TAREAS.motivoClave, d: TAREAS.claveDesde };
  let red = null, volver = null, btn = null, portal = null;
  const r = { p: {} };
  try {
    if (!opc.propio){
      r.adm = k08vAdmin(m, tel);
      const como = p427EntraComo(m, tel);
      r.como = !!(como.ok && como.sesion);
      k08Aplicar(como, true);
    }
    r.atajo = sesPersonaEsAtajo();
    red = k08Red(m);
    volver = opc.sabotaje ? opc.sabotaje() : null;
    const anotar = async (nombre, extra) => {
      await k08Tic(120);
      r.p[nombre] = Object.assign({ hoja: k08Abierta('claveOv'), toasts: red.toasts.slice() }, extra || {});
      k08vSueltaHoja();
      red.toasts.length = 0; red.pedidos.length = 0;
    };
    btn = document.createElement('button'); btn.type = 'button'; document.body.appendChild(btn);
    red.toasts.length = 0; red.pedidos.length = 0;
    portalLoginEmpleado(btn);
    await k08Esp(() => red.de('empleado').length > 0, 4000);
    await anotar('selector', { emp: red.de('empleado') });
    portal = k08vPortal();
    portalAutoLoginEmpleado();
    await k08Esp(() => red.de('empleado').length > 0, 4000);
    await k08Tic(60);
    await anotar('directa', Object.assign({ emp: red.de('empleado') }, k08vPanelError()));
    portal(); portal = null;
    try { TAREAS.cargando = false; TAREAS._enVuelo = null; } catch (e) {}
    await Promise.race([tareasCargar(), k08Tic(3000)]);
    const caja = document.createElement('div'); caja.innerHTML = tareasAvisoClave(); document.body.appendChild(caja);
    const aviso = { motivo: TAREAS.motivoClave, texto: ((caja.querySelector('.tar-clave-d') || {}).textContent || '').trim(), boton: !!caja.querySelector('.tar-clave button') };
    caja.remove();
    tareasClaveResolver();
    await anotar('tareas', aviso);
    await Promise.race([misSincronizar(), k08Tic(3000)]);
    await anotar('sinc', {});
    miClavePintar();
    r.fila = (document.getElementById('miClaveDs') || {}).textContent || '';
    r.creds = m.hoja('Credenciales').filter(f => String(f[3] || '').trim()).map(f => k08Dig(f[1]));
  } finally {
    if (volver) volver();
    if (portal) portal();
    if (btn) btn.remove();
    if (red) red.restaurar();
    k08vSueltaHoja();
    apagar(); reponerTel(); k08Limpiar(); k08Reponer(foto);
    TAREAS.motivoClave = prevT.m; TAREAS.claveDesde = prevT.d;
  }
  return r;
}

PRUEBAS.caso('🔴 K08 · verificación · V1 y PRIV-1 · con la sesión del atajo, pasada la fecha, ninguna puerta abre «Elige tu contraseña» de la persona en el teléfono del administrador', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  /* Niega: `clvCrearAcaNo` (la sesión del atajo, `sesPersonaEsAtajo`), que miran `clvPedirAbrir` —por donde abren «Mis estadísticas» y
     la sincronización—, `tareasAvisoClave` y `tareasClaveResolver`. El servidor contesta `crear_clave` también al token del atajo
     (`accionEmpleado`, `tareas_mias` con `motivoClave`): lo que el administrador tipeara quedaba como la contraseña de Rosa (P427 H2). */
  const r = await k08vPuertasCrear();
  if (r.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + r.faltan.join(' · ')); return; }
  PRUEBAS.igual([r.adm, r.como, r.atajo], [true, true, true], 'guarda · sesión de administrador y «Entrar como…» Rosa, vivas');
  PRUEBAS.igual([r.p.selector.emp, r.p.directa.emp, r.p.tareas.motivo], [['crear_clave'], ['crear_clave'], 'crear_clave'],
    'guarda · el `.gs` real le contesta `crear_clave` al atajo, en «Mis estadísticas» y en las tareas');
  PRUEBAS.igual([r.p.selector.hoja, r.p.directa.hoja, r.p.tareas.hoja, r.p.sinc.hoja], [false, false, false, false],
    '🔴 ninguna de las cuatro puertas abre la hoja · ' + JSON.stringify(r.p));
  PRUEBAS.cierto(r.p.selector.toasts.indexOf(t('mi_clave_atajo')) >= 0, '«Ver mis estadísticas» dice por qué: «' + t('mi_clave_atajo') + '»');
  PRUEBAS.igual([r.p.directa.texto, r.p.directa.reintentar], [t('mi_clave_atajo'), false], 'la entrada directa lo dice en el panel, sin un «Reintentar» que repetiría lo mismo');
  PRUEBAS.igual([r.p.tareas.texto, r.p.tareas.boton], [t('mi_clave_atajo'), false], 'el aviso de las tareas lo dice, sin el botón de crearla');
  PRUEBAS.cierto(r.p.tareas.toasts.indexOf(t('mi_clave_atajo')) >= 0, 'y su resolución (si se llega) también, en vez de «' + t('err_generico') + '»');
  PRUEBAS.igual(r.fila, t('mi_clave_atajo'), '«Mi contraseña» dice lo mismo (H6)');
  PRUEBAS.igual(r.creds, [], '🔴 y Rosa sigue sin contraseña: nadie se la puso desde el teléfono del administrador');
  /* CONTROL · el teléfono de Rosa, sin administrador ni atajo: las mismas puertas abren crearla (P394b, P419, P431). */
  const c = await k08vPuertasCrear({ propio: true });
  PRUEBAS.igual([c.atajo, c.p.selector.hoja, c.p.directa.hoja, c.p.directa.reintentar, c.p.tareas.boton, c.p.tareas.hoja, c.p.sinc.hoja],
    [false, true, true, true, true, true, true], 'CONTROL · en su teléfono, las cuatro abren la hoja de crearla, y el panel ofrece «Reintentar»');
  /* DISCRIMINADOR · sin la guarda: las tres puertas de K08-V1 vuelven a abrirse en el teléfono del administrador. La sincronización
     sigue cerrada por su guarda de antes (`clvPedirSiFalta`: con la sesión de esa persona no pregunta). */
  const d = await k08vPuertasCrear({ sabotaje: K08V_SIN_GUARDA });
  PRUEBAS.igual([d.p.selector.hoja, d.p.directa.hoja, d.p.tareas.boton, d.p.tareas.hoja], [true, true, true, true],
    'DISCRIMINADOR · con `clvCrearAcaNo` en no, el selector, la entrada directa y las tareas abrían la hoja de Rosa');
  /* DISCRIMINADOR · sólo sin la línea de `clvPedirAbrir`: se abren las dos puertas del portal (las tareas tienen la suya). */
  const e = await k08vPuertasCrear({ sabotaje: () => k08Sabotear('clvPedirAbrir', [['  if (clvCrearAcaNo()) return false;\n', '']]) });
  PRUEBAS.igual([e.p.selector.hoja, e.p.directa.hoja, e.p.tareas.hoja], [true, true, false],
    'DISCRIMINADOR · sin la línea de `clvPedirAbrir`, las dos puertas de «Mis estadísticas» abrían la hoja');
});

/* ── V2 (a) y PRIV-1 · a la persona le reinician la contraseña con la sesión del atajo en el teléfono ── */

/* Rosa con su contraseña y su reloj (el mundo de p427), y en el teléfono del administrador «Entrar como…» Rosa con lo del reloj ya
   traído; el supervisor de Helitec le reinicia la contraseña (`credencial_reiniciar`, que cierra sus sesiones). `puerta`: por dónde se
   entera el teléfono, `sinc` (la sincronización), `directa` («Mis estadísticas») o `tareas`. `propio`: el CONTROL, el teléfono de Rosa
   con su sesión propia (la del login real). */
async function k08vReiniciada(opc){
  opc = opc || {};
  const m = p427aMundoConDatos(null, true);
  if (m.faltan) return { faltan: m.faltan };
  const foto = k08Foto();
  const tel = opc.propio ? 'tel-rosa' : 'tel-adm-k08';   // el de `k08ConRelojDelAtajo`
  const reponerTel = k08Telefono(tel), red = k08Red(m);
  const apagar = k08Apagar(['avanzarAlta', 'openSetup']);
  const prevT = { m: TAREAS.motivoClave, d: TAREAS.claveDesde };
  let volver = null, portal = null;
  const r = {};
  try {
    if (opc.propio){
      const lg = JSON.parse(m.a.accionLogin({ empresa: 'Helitec', cedula: K08_ROSA[1], pass: K08_CLAVE, _post: true, dispositivoId: tel,
        recordar: '1' }).getContent());
      r.entro = !!(lg.ok && lg.sesion);
      k08Aplicar(lg, false);
      red.pedidos.length = 0;
      relojRecargar(); await k08Esp(() => !relojSt().enVuelo);
    } else {
      r.adm = k08vAdmin(m, tel);
      r.entro = (await k08ConRelojDelAtajo(m, red)).como;
    }
    relojIniPintar();
    r.iniAntes = /7 h/.test(k08Inicio());
    const rs = JSON.parse(m.a.manejar({ action: 'credencial_reiniciar', _post: true, usuario: 'helitec', empresa: 'Helitec', pass: 'sup-h391',
      cedula: K08_ROSA[1], dispositivoId: 'p425-panel' }).getContent());
    r.reset = !!(rs.ok && rs.reiniciada);
    volver = opc.sabotaje ? opc.sabotaje() : null;
    red.pedidos.length = 0; red.toasts.length = 0;
    if (opc.puerta === 'directa'){
      portal = k08vPortal();
      portalAutoLoginEmpleado();
      await k08Esp(() => red.de('empleado').length > 0, 4000); await k08Tic(150);
      r.panel = k08vPanelError();
      r.motivo = red.de('empleado');
    } else if (opc.puerta === 'tareas'){
      try { TAREAS.cargando = false; TAREAS._enVuelo = null; } catch (e) {}
      await Promise.race([tareasCargar(), k08Tic(3000)]);
      const caja = document.createElement('div'); caja.innerHTML = tareasAvisoClave(); document.body.appendChild(caja);
      r.aviso = { texto: ((caja.querySelector('.tar-clave-d') || {}).textContent || '').trim(), boton: !!caja.querySelector('.tar-clave button') };
      caja.remove();
      r.motivo = [TAREAS.motivoClave];
      tareasClaveResolver();
      await k08Tic(150);
    } else {
      await Promise.race([misSincronizar(), k08Tic(3000)]); await k08Tic(150);
      r.motivo = red.de('empleado');
    }
    r.iniTras = /7 h/.test(k08Inicio());   // antes de repintar acá: lo que dejó la puerta
    r.hoja = k08Abierta('claveOv');
    r.toasts = red.toasts.slice();
    r.ses = !!localStorage.getItem(K_SES_PERSONA);
    k08vSueltaHoja();
    if (portal) { portal(); portal = null; }
    relojIniPintar();
    r.ini = k08vInicio();
    miClavePintar();
    r.fila = (document.getElementById('miClaveDs') || {}).textContent || '';
    red.toasts.length = 0;
    miClaveTocar();
    await k08Tic(40);
    r.tocar = { hoja: k08Abierta('claveOv'), toasts: red.toasts.slice() };
    r.crear = red.de('credencial_crear');
  } finally {
    if (volver) volver();
    if (portal) portal();
    red.restaurar();
    k08vSueltaHoja();
    apagar(); reponerTel(); k08Limpiar(); k08Reponer(foto);
    TAREAS.motivoClave = prevT.m; TAREAS.claveDesde = prevT.d;
  }
  return r;
}

PRUEBAS.caso('🔴 K08 · verificación · V2 (a) y PRIV-1 · con la contraseña reiniciada y la sesión del atajo, el teléfono del administrador no abre «Elige tu contraseña», por ninguna de las tres puertas', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  /* Niega: `clvReiniciadaAtender`, que mira `clvCrearAcaNo` ANTES de borrar la sesión (se lleva la marca del atajo) y entonces avisa
     (`clv_reiniciada_atajo`) sin abrir nada; la llaman `misSincronizar`, `portalEmpleadoPideClave` y `tareasClaveResolver`. Antes abría
     `clvAbrir()` y la contraseña que tipeaba el administrador quedaba como la de Rosa. Y borrar la sesión olvida lo del reloj traído con
     el atajo (`relojAtajoVigente`): la función repinta el inicio (R25). */
  const s = await k08vReiniciada();
  if (s.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + s.faltan.join(' · ')); return; }
  PRUEBAS.igual([s.adm, s.entro, s.iniAntes, s.reset, s.motivo], [true, true, true, true, ['clave_reiniciada']],
    'guarda · atajo con su reloj en el inicio, el reinicio real, y la sincronización recibe `clave_reiniciada`');
  PRUEBAS.igual([s.hoja, s.crear], [false, []], '🔴 la sincronización no abre la hoja, y no se crea nada');
  PRUEBAS.igual(s.toasts, [t('clv_reiniciada_atajo')], 'dice qué pasó y quién elige la nueva: «' + t('clv_reiniciada_atajo') + '»');
  PRUEBAS.igual([s.ses, s.iniTras], [false, false], '🔒 la sesión muerta se va, y con ella lo del reloj del inicio, en el acto');
  PRUEBAS.igual(s.ini, { oculto: true, conecta: false }, '🔒 y el inicio no invita a conectar un reloj (V4)');
  PRUEBAS.igual([s.fila, s.tocar.hoja, s.tocar.toasts], [t('mi_clave_atajo'), false, [t('mi_clave_atajo')]],
    '🔴 después, «Mi contraseña» tampoco la abre: lo dice (PRIV-2)');
  const p = await k08vReiniciada({ puerta: 'directa' });
  PRUEBAS.igual([p.motivo, p.hoja, p.panel.texto, p.panel.reintentar], [['clave_reiniciada'], false, t('clv_reiniciada_atajo'), false],
    '🔴 «Mis estadísticas» (la entrada directa): sin la hoja, y el panel lo dice en vez de quedar en «Cargando…»');
  const q = await k08vReiniciada({ puerta: 'tareas' });
  PRUEBAS.igual([q.motivo, q.aviso.boton, q.aviso.texto, q.hoja], [['clave_reiniciada'], false, t('mi_clave_atajo'), false],
    '🔴 las tareas: el aviso no ofrece elegir una nueva, y su resolución no abre la hoja');
  /* CONTROL · en el teléfono de Rosa, con su sesión propia, la sincronización abre «Elige tu contraseña» (P174). */
  const c = await k08vReiniciada({ propio: true });
  PRUEBAS.igual([c.entro, c.reset, c.motivo, c.hoja, c.toasts], [true, true, ['clave_reiniciada'], true, [t('clv_reiniciada')]],
    'CONTROL · en su teléfono, la misma respuesta abre la hoja de elegir una nueva');
  const d = await k08vReiniciada({ sabotaje: K08V_SIN_GUARDA });
  PRUEBAS.igual([d.motivo, d.hoja], [['clave_reiniciada'], true], 'DISCRIMINADOR · con `clvCrearAcaNo` en no, se abría en el teléfono del administrador');
  const e = await k08vReiniciada({ sabotaje: () => k08Sabotear('clvReiniciadaAtender', [['  try { relojIniPintar(); } catch(e){}\n', '']]) });
  PRUEBAS.igual([e.hoja, e.iniTras], [false, true], 'DISCRIMINADOR · sin el repintado, el inicio seguía mostrando el reloj de Rosa');
});

/* ── V2 (b), V4 y PRIV-2 · el atajo cortado y la sincronización primero: la hoja del reloj, el inicio y «Mi contraseña» ── */

/* En el teléfono del administrador (su sesión real), «Entrar como…» Rosa con lo del reloj ya traído; la tarea real cierra el atajo
   (`accesos_admin_set`) y `misSincronizar` lo ve primero (`necesita_clave`): borra la sesión. Después, lo que el teléfono le ofrece. Es lo
   que pidió el verificador sobre p427-relojes-app:558, después de un `misSincronizar` real. `propio`: el CONTROL, el teléfono de Rosa sin
   sesión ni marca. */
async function k08vCortado(opc){
  opc = opc || {};
  const m = p427aMundoConDatos(null, true);
  if (m.faltan) return { faltan: m.faltan };
  const foto = k08Foto(), tel = opc.propio ? 'tel-rosa-k08v' : 'tel-adm-k08';
  const reponerTel = k08Telefono(tel), red = k08Red(m);
  const apagar = k08Apagar(['avanzarAlta', 'openSetup', 'tareasCargar']);
  let volver = null;
  const r = {};
  try {
    if (!opc.propio){
      r.adm = k08vAdmin(m, tel);
      r.antes = await k08ConRelojDelAtajo(m, red);
      r.tarea = !!m.tarea('accesos_admin_set', { nueva: K08_ADMIN_NUEVA }).ok;
      volver = opc.sabotaje ? opc.sabotaje() : null;
      red.pedidos.length = 0;
      await Promise.race([misSincronizar(), k08Tic(3000)]);
      await k08Esp(() => k08Abierta('loginOv'), 1500);
      r.emp = red.de('empleado');
      r.ses = !!localStorage.getItem(K_SES_PERSONA);
      const link = document.getElementById('lgnSinClave');
      r.login = [k08Abierta('loginOv'), link.style.display === 'none' || link.textContent.trim() !== t('lgn_sin_clave_crear')];
      if (k08Abierta('loginOv')) lgnCerrarUI(true);   // «Ahora no»: el administrador no tiene la contraseña de Rosa
    } else volver = opc.sabotaje ? opc.sabotaje() : null;
    relojIniPintar();
    r.ini = k08vInicio();
    red.pedidos.length = 0;
    relojAbrir(); await k08Esp(() => !relojSt().enVuelo, 3000); await k08Tic(40);
    const c = document.getElementById('relojCuerpo');
    r.hoja = { motivo: relojSt().motivo, avisos: [...c.querySelectorAll('.rlj-aviso')].map(x => x.textContent.trim()),
               botones: [...c.querySelectorAll('button')].map(b => b.getAttribute('onclick') || '').filter(x => /relojEntrar|relojElegir|miClaveTocar|clvAbrir/.test(x)),
               desborda: [...c.querySelectorAll('.rlj-aviso')].some(x => x.scrollWidth > x.clientWidth + 1) };
    r.pedidosHoja = red.acciones();
    relojCerrarUI();
    miClavePintar();
    r.fila = (document.getElementById('miClaveDs') || {}).textContent || '';
    red.toasts.length = 0;
    miClaveTocar();
    await k08Tic(40);
    r.tocar = { hoja: k08Abierta('claveOv'), toasts: red.toasts.slice() };
  } finally {
    if (volver) volver();
    red.restaurar(); k08vSueltaHoja(); apagar(); reponerTel(); k08Limpiar(); k08Reponer(foto);
  }
  return r;
}

PRUEBAS.caso('🔴 K08 · verificación · V2 (b), V4 y PRIV-2 · cortado el atajo y borrada la sesión, ni la hoja del reloj ni «Mi contraseña» ofrecen crear la de la persona, y el inicio no invita a conectar', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  /* Niega: `clvCrearAcaNo`, que después de la sesión mira la marca que dejó «Entrar como…» (`atajoPersonaAnotada`): la hoja del reloj
     (`relojPintar`, rama `necesita_clave`), «Mi contraseña» (`miClavePintar`, `miClaveTocar`) y el inicio (`relojIniPintar`). Antes la hoja
     ofrecía «Crear mi contraseña», tocarla abría «Elige tu contraseña» de Rosa (que ya tiene una: `ya_tiene` y un login que no pasa), y el
     inicio decía «Conecta tu reloj». Con la sesión todavía guardada sigue «Entrar con mi contraseña» (p427-relojes-app). */
  const r = await k08vCortado();
  if (r.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + r.faltan.join(' · ')); return; }
  PRUEBAS.igual([r.adm, r.antes.como, r.antes.marca, r.tarea, r.emp, r.ses], [true, true, true, true, ['necesita_clave'], false],
    'guarda · el atajo con su reloj, la tarea lo corta, y `misSincronizar` real borra la sesión');
  PRUEBAS.igual(r.login, [true, true], 'guarda · y abre el login, sin «' + t('lgn_sin_clave_crear') + '» (la sesión de administrador, §8.5)');
  PRUEBAS.igual(r.ini, { oculto: true, conecta: false }, '🔴 el inicio no invita a conectar un reloj (V4)');
  PRUEBAS.igual([r.hoja.motivo, r.hoja.botones, r.pedidosHoja], ['necesita_clave', [], []], '🔴 la hoja del reloj no ofrece crearla, ni entrar, ni conectar, y no pide nada');
  PRUEBAS.cierto(r.hoja.avisos.indexOf(t('rlj_clave_atajo_t')) >= 0 && !r.hoja.desborda, '🔴 y dice cómo volver: «' + t('rlj_clave_atajo_t') + '» · ' + JSON.stringify(r.hoja.avisos));
  PRUEBAS.igual([r.fila, r.tocar.hoja, r.tocar.toasts], [t('mi_clave_atajo'), false, [t('mi_clave_atajo')]], '🔴 «Mi contraseña» lo dice y no abre la hoja');
  /* CONTROL · el teléfono de Rosa sin sesión ni marca: la hoja ofrece crearla, el inicio invita a conectar y «Mi contraseña» abre crearla. */
  const c = await k08vCortado({ propio: true });
  PRUEBAS.cierto(c.ini.conecta && c.hoja.botones.indexOf('relojEntrar()') >= 0 && c.hoja.avisos.some(a => a.indexOf(t('rlj_clave_crear_t')) === 0) && c.tocar.hoja,
    'CONTROL · en su teléfono: «Conecta tu reloj», «' + t('rlj_clave_crear') + '» en la hoja, y «Mi contraseña» abre crearla · ' + JSON.stringify([c.ini, c.hoja, c.tocar]));
  const d = await k08vCortado({ sabotaje: K08V_SIN_GUARDA });
  PRUEBAS.cierto(d.ini.conecta && d.hoja.botones.indexOf('relojEntrar()') >= 0 && d.tocar.hoja,
    'DISCRIMINADOR · con `clvCrearAcaNo` en no, volvían «Conecta tu reloj», «Crear mi contraseña» y la hoja de Rosa · ' + JSON.stringify([d.ini, d.hoja.botones, d.tocar.hoja]));
  const e = await k08vCortado({ sabotaje: () => k08Sabotear('relojIniPintar', K08V_INICIO_ANTES) });
  PRUEBAS.igual([e.ini, e.tocar.hoja], [{ oculto: false, conecta: true }, false], 'DISCRIMINADOR · sin la condición nueva del inicio, invitaba a conectar (y sólo eso)');
});

/* ── V3 · «Todavía no tengo contraseña» para quien ya la tiene, desde el login que abre un `necesita_clave` real ── */

/* Rosa creó la suya en otro teléfono; en el suyo, sin sesión, la sincronización real recibe `necesita_clave` y abre el login, que ofrece
   «Todavía no tengo contraseña» (sin sesión de administrador). Ella lo toca seis veces, con su nombre y una contraseña nueva; después
   escribe la suya en el login. */
async function k08vYaTiene(opc){
  opc = opc || {};
  const m = p425Mundo();
  if (m.faltan) return { faltan: m.faltan };
  const foto = k08Foto();
  const apagar = k08Apagar(['avanzarAlta', 'openSetup', 'tareasCargar', 'relojIniPintar']);
  const r = { vueltas: [] };
  let red = null, volver = null;
  try {
    r.tiene = !m.entrar(K08_ROSA, 'tel-otro').error;
    CTX.resetear(K08_PERFIL_ROSA);
    localStorage.setItem(K_DISPOSITIVO_ID, 'tel-rosa-k08v');
    red = k08Red(m);
    volver = opc.sabotaje ? opc.sabotaje() : null;
    await Promise.race([misSincronizar(), k08Tic(3000)]);
    await k08Esp(() => k08Abierta('loginOv'), 1500);
    r.emp = red.de('empleado');
    const link = document.getElementById('lgnSinClave');
    r.login = [k08Abierta('loginOv'), link.style.display, link.textContent.trim()];
    for (let i = 0; i < 6; i++){
      if (!k08Abierta('loginOv')) { r.vueltas.push('sin login'); break; }
      link.click();
      if (!k08Abierta('claveOv')) { r.vueltas.push('no abrió la hoja'); break; }
      k08Escribir('clvNombre', K08_ROSA[0]); k08Escribir('clvCed', K08_ROSA[1]);
      k08Escribir('clvPass', K08_NUEVA); k08Escribir('clvPass2', K08_NUEVA);
      red.pedidos.length = 0;
      document.getElementById('clvForm').requestSubmit();
      await k08Esp(() => red.acciones().indexOf('credencial_crear') >= 0 && !k08Abierta('claveOv') && k08Abierta('loginOv'), 5000);
      await k08Tic(60);
      const cr = red.pedidos.filter(x => x.action === 'credencial_crear')[0];
      r.vueltas.push({ pedidos: red.pedidos.map(x => x.action + ':' + (x.r && x.r.ok ? 'ok' : String((x.r && x.r.motivo) || '?'))),
                       err: document.getElementById('lgnErr').textContent, esperado: cr ? tError(cr.r) : '?',
                       ced: k08Dig(document.getElementById('lgnCed').value) });
    }
    if (k08Abierta('loginOv')){
      const pass = document.getElementById('lgnPass');
      pass.value = K08_CLAVE; pass.dispatchEvent(new Event('input', { bubbles: true }));
      red.pedidos.length = 0;
      document.getElementById('lgnBtn').click();
      await k08Esp(() => red.acciones().indexOf('login') >= 0 && (!k08Abierta('loginOv') || !!document.getElementById('lgnErr').textContent), 4000);
      await k08Tic(120);
      r.suya = red.de('login');
      await k08Esp(() => { try { return !_misSincronizando; } catch (x) { return true; } }, 3000);   // R18 · la que corre `lgnAplicarEntrada` detrás
    }
    r.ses = k08Dig((sesPersonaGuardada() || {}).cedula) || null;
  } finally {
    if (volver) volver();
    if (red) red.restaurar();
    apagar(); k08Limpiar(); k08Reponer(foto);
  }
  return r;
}
const K08V_P173_SIEMPRE = [["          if (!corteCed || corteCed !== quien.cedula.replace(/\\D/g, '')){", "          if (false){"]];

PRUEBAS.caso('🔴 K08 · verificación · V3 · «Todavía no tengo contraseña» para quien ya tiene: le dice que ya tiene y la suya sigue entrando, sin ir sumando al freno', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  /* Concede: la rama `ya_tiene` de `clvGuardar` desde el login (`quien`): sin un corte de red en el envío (`_clvCorteCed`), abre el login
     con su cédula y el aviso del servidor, sin intentar entrar. Antes entraba con la que acababa de tipear (P173): `credenciales` sin una
     palabra, un fallo más al freno en cada vuelta, y a la sexta «Demasiados intentos» con la buena. */
  const r = await k08vYaTiene();
  if (r.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + r.faltan.join(' · ')); return; }
  PRUEBAS.igual([r.tiene, r.emp, r.login[0], r.login[1], r.login[2]], [true, ['necesita_clave'], true, '', t('lgn_sin_clave_crear')],
    'guarda · Rosa tiene contraseña, la sincronización real recibe `necesita_clave` y el login ofrece «' + t('lgn_sin_clave_crear') + '»');
  PRUEBAS.cierto(r.vueltas.length === 6 && r.vueltas.every(v => v && v.pedidos && v.pedidos.join() === 'credencial_crear:ya_tiene'),
    '🔴 seis vueltas: cada una sólo pregunta por crearla y no intenta entrar · ' + JSON.stringify(r.vueltas.map(v => v.pedidos || v)));
  PRUEBAS.cierto(r.vueltas.every(v => v && v.err && v.err === v.esperado && v.ced === K08_ROSA[1]),
    '🔴 y el login le dice que ya tiene una, con su cédula puesta · «' + ((r.vueltas[0] || {}).err || '') + '»');
  PRUEBAS.igual([r.suya, r.ses], [['ok'], K08_ROSA[1]], '🔴 después, la suya entra: no quedó frenada');
  const d = await k08vYaTiene({ sabotaje: () => k08Sabotear('clvGuardar', K08V_P173_SIEMPRE) });
  PRUEBAS.cierto(d.vueltas.length > 0 && d.vueltas.every(v => v && v.pedidos && v.pedidos.join() === 'credencial_crear:ya_tiene,login:credenciales' && v.err === ''),
    'DISCRIMINADOR · con P173 siempre, cada vuelta probaba entrar con la nueva, sin una palabra · ' + JSON.stringify(d.vueltas.map(v => [v.pedidos, v.err])));
  PRUEBAS.cierto(!!d.suya && d.suya[0] !== 'ok', 'DISCRIMINADOR · y la suya quedaba frenada · ' + JSON.stringify(d.suya));
});

PRUEBAS.caso('K08 · verificación · V3 · CONTROL · si el envío se cortó en la red y la primera vuelta la creó, `ya_tiene` sigue entrando con la que tipeó (P173)', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  /* Concede: el reintento de `clvGuardar` (`enviar(1)`) y la marca del corte (`_clvCorteCed`), que deja a la rama `ya_tiene` entrar con la
     que acaba de tipear (`clvEntrarConClaveRecien`). La red real del mundo atiende la primera y pierde la respuesta (`cortar`). */
  const r = await k08Crear({ quien: K08_ROSA, cortar: { accion: 'credencial_crear', n: 1 } });
  if (r.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + r.faltan.join(' · ')); return; }
  PRUEBAS.igual(r.crear, [[K08_ROSA[1], K08_ROSA[0], 'ok'], [K08_ROSA[1], K08_ROSA[0], 'ya_tiene']], 'guarda · la primera la creó y se perdió; el reintento trae `ya_tiene`');
  PRUEBAS.igual([r.login, r.ses, r.hojaDespues], [['ok'], K08_ROSA[1], false], 'CONTROL · entra con la que tipeó, y queda su sesión');
  const d = await k08Crear({ quien: K08_ROSA, cortar: { accion: 'credencial_crear', n: 1 },
    sabotaje: () => k08Sabotear('clvGuardar', [['_clvCorteCed = cuerpo.cedula; ', '']]) });
  PRUEBAS.igual([d.login, d.ses], [[], null], 'DISCRIMINADOR · sin la marca del corte, se quedaba en el login con «ya tiene»: la del caso P173 no entraba');
});

/* El teléfono con el perfil de Rosa, sin sesión: «Todavía no tengo contraseña» con su nombre y su cédula, y el envío se corta en la red en las
   DOS vueltas (la primera la creó: el servidor la atendió). La hoja dice «sin conexión»; Rosa elige otra y vuelve a enviar, ya con red. */
async function k08vDosEnvios(opc){
  opc = opc || {};
  const m = p425Mundo();
  if (m.faltan) return { faltan: m.faltan };
  const foto = k08Foto();
  const apagar = k08Apagar(['avanzarAlta', 'openSetup', 'misSincronizar', 'tareasCargar', 'relojIniPintar']);
  const r = {};
  let red = null, volver = null;
  try {
    CTX.resetear(K08_PERFIL_ROSA);
    localStorage.setItem(K_DISPOSITIVO_ID, 'tel-k08v2');
    red = k08Red(m, { cortar: { accion: 'credencial_crear', n: 2 } });
    volver = opc.sabotaje ? opc.sabotaje() : null;
    lgnAbrir(null, 'Helitec', '');
    document.getElementById('lgnSinClave').click();
    r.hoja = k08Abierta('claveOv');
    k08Escribir('clvNombre', K08_ROSA[0]); k08Escribir('clvCed', K08_ROSA[1]);
    k08Escribir('clvPass', K08_NUEVA); k08Escribir('clvPass2', K08_NUEVA);
    document.getElementById('clvForm').requestSubmit();
    await k08Esp(() => red.cortadas >= 2 && !!document.getElementById('clvErr').textContent, 6000);
    await k08Tic(60);
    r.primero = { crear: red.de('credencial_crear'), hoja: k08Abierta('claveOv'), err: document.getElementById('clvErr').textContent };
    red.pedidos.length = 0;
    k08Escribir('clvPass', K08_NUEVA + 'b'); k08Escribir('clvPass2', K08_NUEVA + 'b');
    document.getElementById('clvForm').requestSubmit();
    await k08Esp(() => red.acciones().indexOf('credencial_crear') >= 0 && !k08Abierta('claveOv') && k08Abierta('loginOv')
                    && (red.acciones().indexOf('login') >= 0 || !!document.getElementById('lgnErr').textContent), 5000);
    await k08Tic(120);
    const cr = red.pedidos.filter(x => x.action === 'credencial_crear')[0];
    r.segundo = { pedidos: red.pedidos.map(x => x.action + ':' + (x.r && x.r.ok ? 'ok' : String((x.r && x.r.motivo) || '?'))),
                  err: document.getElementById('lgnErr').textContent, esperado: cr ? tError(cr.r) : '?' };
  } finally {
    if (volver) volver();
    if (red) red.restaurar();
    apagar(); k08Limpiar(); k08Reponer(foto);
  }
  return r;
}

PRUEBAS.caso('K08 · verificación · V3 · el corte de un envío ANTERIOR no hace entrar con lo que se tipea en el siguiente', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  /* Concede: la línea de `clvGuardar` que vacía `_clvCorteCed` al empezar cada envío (R25: quien LEE la marca es la rama `ya_tiene` del
     envío siguiente, no sólo la del mismo). Sin ella, la marca del envío que no llegó a nada seguía puesta, y `ya_tiene` entraba con la que se
     tipeó ahora, que ya no es la que se creó: un fallo más al freno, sin una palabra. */
  const r = await k08vDosEnvios();
  if (r.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + r.faltan.join(' · ')); return; }
  PRUEBAS.igual([r.hoja, r.primero.crear, r.primero.hoja, r.primero.err], [true, ['ok', 'ya_tiene'], true, t('sin_conexion_reintenta')],
    'guarda · las dos vueltas se cortaron después de que el servidor las atendió, y la hoja dice «sin conexión»');
  PRUEBAS.igual(r.segundo.pedidos, ['credencial_crear:ya_tiene'], '🔴 el segundo envío no prueba entrar con la nueva');
  PRUEBAS.igual(r.segundo.err, r.segundo.esperado, '🔴 y el login dice que ya tiene una · «' + r.segundo.err + '»');
  const d = await k08vDosEnvios({ sabotaje: () => k08Sabotear('clvGuardar', [["  _clvCorteCed = '';   // K08 · V3 · sólo cuentan los cortes de ESTE envío", "  //"]]) });
  PRUEBAS.igual([d.segundo.pedidos, d.segundo.err], [['credencial_crear:ya_tiene', 'login:credenciales'], ''],
    'DISCRIMINADOR · sin vaciarla al empezar, entraba con la nueva (`credenciales`) sin una palabra');
});

/* ── V5 · la sesión del atajo que guardó la app de antes (sin `origen`) ── */

/* En el teléfono del administrador, la sesión que dejaba «Entrar como…» en la 7.88 y la 7.89 (`{cedula, token}`), con lo del reloj traído
   con ella. El administrador vuelve a tocar «Entrar como…» Rosa; después la tarea corta el atajo y la sincronización lo ve ANTES que el
   reloj (`misSincronizar` borra la sesión). */
async function k08vSinOrigen(opc){
  opc = opc || {};
  const m = p427aMundoConDatos(null, true);
  if (m.faltan) return { faltan: m.faltan };
  const foto = k08Foto(), reponerTel = k08Telefono('tel-adm-k08'), red = k08Red(m);
  const apagar = k08Apagar(['avanzarAlta', 'openSetup', 'tareasCargar']);
  let panel = null, volver = null;
  const r = {};
  try {
    const como = p427EntraComo(m, 'tel-adm-k08');
    r.como = !!(como.ok && como.sesion);
    /* El escritor de esa sesión (`lgnAplicarEntrada` de la 7.88 y la 7.89) ya no existe: el estado se arma con su forma, que es lo que
       traen los teléfonos que se actualizan. Sin `origen` ni la marca de que tiene contraseña. */
    localStorage.setItem(K_SES_PERSONA, JSON.stringify({ cedula: K08_ROSA[1], token: como.sesion }));
    r.marca0 = [sesPersonaEsAtajo(), atajoPersonaAnotada(K08_ROSA[1]), sesPersonaPropia()];
    red.pedidos.length = 0;
    relojRecargar(); await k08Esp(() => !relojSt().enVuelo);
    const g1 = k08Guardado();
    r.reloj1 = [red.de('wearable_mis_datos'), !!(g1 && g1.datos), !!(g1 && g1.atajo)];
    panel = k08PanelAdmin(m, p427Admin(m));
    volver = opc.sabotaje ? opc.sabotaje() : null;
    red.pedidos.length = 0;
    admAtajosAbrir(); admAtajoIr(panel.i);
    await k08Esp(() => !k08Abierta('portalOverlay') && (red.acciones().indexOf('admin_entrar_como') < 0 || !!sesPersonaGuardada()), 3000);
    await k08Tic(120);
    await k08Esp(() => { try { return !_misSincronizando; } catch (x) { return true; } }, 3000);   // lo que corre `lgnAplicarEntrada` detrás
    r.pidio = red.de('admin_entrar_como');
    r.marca1 = [sesPersonaEsAtajo(), atajoPersonaAnotada(K08_ROSA[1])];
    panel.reponer(); panel = null;
    r.tarea = !!m.tarea('accesos_admin_set', { nueva: K08_ADMIN_NUEVA }).ok;
    red.pedidos.length = 0;
    await Promise.race([misSincronizar(), k08Tic(3000)]); await k08Tic(120);
    r.emp = red.de('empleado');
    r.ses = !!localStorage.getItem(K_SES_PERSONA);
    if (k08Abierta('loginOv')) lgnCerrarUI(true);
    r.guardado2 = !!((k08Guardado() || {}).datos);
    r.memoria = !!relojSt().datos;
    r.ini = /7 h/.test(k08Inicio());
  } finally {
    if (volver) volver();
    if (panel) panel.reponer();
    red.restaurar(); apagar(); reponerTel(); k08Limpiar(); k08Reponer(foto);
  }
  return r;
}

PRUEBAS.caso('🔴 K08 · verificación · V5 · la sesión del atajo sin `origen` (7.88 y 7.89): «Entrar como…» pide una nueva, y cortado el atajo no queda lo del reloj aunque la sincronización lo vea primero', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  /* Concede: `sesPersonaPropia` (en `admAtajoIr`), que sin la marca de que tiene contraseña no toma por propia una sesión sin `origen`, y
     `relojAtajoVigente`, que con la marca de «Entrar como…» (`atajoPersonaAnotada`) olvida también lo que se trajo sin la marca del atajo.
     El CONTROL de la sesión propia (con contraseña) está en «K06-2V1 · CONTROLES», arriba: la escribe el login real y no pide nada. */
  const r = await k08vSinOrigen();
  if (r.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + r.faltan.join(' · ')); return; }
  PRUEBAS.igual([r.como, r.marca0, r.reloj1], [true, [false, false, false], [['ok'], true, false]],
    'guarda · la sesión de antes no lleva marca, y lo del reloj se guardó sin la del atajo');
  PRUEBAS.igual([r.pidio, r.marca1], [['ok'], [true, true]], '🔴 «Entrar como…» pide una sesión nueva, que ya es la del atajo');
  PRUEBAS.igual([r.tarea, r.emp, r.ses], [true, ['necesita_clave'], false], 'guarda · la tarea corta el atajo, y la sincronización lo ve primero y borra la sesión');
  PRUEBAS.igual([r.guardado2, r.memoria, r.ini], [false, false, false], '🔴 lo del reloj de Rosa se va del teléfono, de la memoria y del inicio');
  const d = await k08vSinOrigen({ sabotaje: () => k08Sabotear('admAtajoIr', [['  const propia = sesPersonaPropia(p);', '  const propia = !!sesPersonaToken(p) && !sesPersonaEsAtajo(p);']]) });
  PRUEBAS.igual([d.pidio, d.guardado2], [[], true], 'DISCRIMINADOR · con la `propia` de antes, no pedía nada y lo del reloj quedaba');
  const e = await k08vSinOrigen({ sabotaje: () => k08Sabotear('relojAtajoVigente', [["  if (!del && atajoPersonaAnotada(p && p.cedula)){ try { const o = JSON.parse(localStorage.getItem(relojKCache())); del = !!(st.datos || (o && o.datos)); } catch(e){} }\n", '']]) });
  PRUEBAS.igual([e.pidio, e.guardado2], [['ok'], true], 'DISCRIMINADOR · sin la marca en `relojAtajoVigente`, pedía la nueva pero lo traído con la de antes quedaba');
});
