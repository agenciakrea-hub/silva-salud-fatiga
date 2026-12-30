PRUEBAS.grupo('K07 · P438 · «Cerrar sesión» no borra nada, y cambiar de persona');

/* ══════════════════════════════════════════════════════════════════════════════════════════════
   K07 · P438 (diseño de P441, §8.2 y §8.3; fuera del repo)

   «Cerrar sesión» abre una hoja con dos salidas: «Salir a la entrada», que no borra ni cierra nada, y «Borrar este teléfono», que es
   la salida de siempre. Y cuando entra OTRA cédula por cualquiera de las tres puertas (el alta por código, el login y «Entrar como…»
   del administrador), `cambiarDePersona` se lleva la capa de la persona anterior y deja la del teléfono.

   R19 · lo que concede cada cosa que se afirma:
   · que una clave sobreviva a un cambio de persona: que esté en `sesionClavesTelefono` y no en `sesionClavesPersona`;
   · que quien entra no abra el panel de la anterior: `portalTieneSesionDeEmpresa`, que lee las tres credenciales de panel, y que esas
     tres estén en `sesionClavesPersona` (N1);
   · que un envío guardado salga con la identidad de quien lo escribió: `empEncolar` guarda el cuerpo armado (`reporteEnviar` le pone el
     nombre) y `empFlush` lo manda tal cual;
   · lo que abre el arranque: la decisión del nivel superior (`personaLlegada`, `enLaEntrada`, `_complete`).
   R17 · cada caso entra por el camino real: el botón de Más y los de la hoja, el formulario del login contra el `.gs` real, el atajo
   del panel que armó `onDashData` con la respuesta del `.gs` real, la nómina contra el `.gs` real, y el ARRANQUE en un iframe con el
   HTML de verdad (el arnés de p100 y p423). La recarga (`personaRecargar`) se reemplaza: es lo único que no se puede correr acá.
   Cada afirmación tiene su DISCRIMINADOR: el código de antes, o el sabotaje que nombra el diseño.
   ⚠️ EL REPO ES PÚBLICO: nombres, cédulas y tokens inventados.
   ══════════════════════════════════════════════════════════════════════════════════════════════ */

const K07_ROSA = { nombre:'Rosa Prueba Cerosiete', cedula:'V-70707070', empresa:'Helitec', departamento:'Operaciones', cargo:'Piloto',
                   sexo:'Femenino', edad:'47', telefono:'04147070707', email:'rosa.k07@ejemplo.co', esPiloto:true, id_piloto:'K07-R' };
const K07_TOK = { sup:'tok07-sup', med:'tok07-med', hseq:'tok07-hseq', adm:'tok07-adm', persona:'tok07-per' };
/* Los datos del mundo de p432 (`p432Mundo`, `p432MundoAdmin`). Copiados, no leídos: las `const` de otro archivo de casos no se ven desde
   éste (`pruebas/LEEME.md`); sus funciones, sí. */
const K07_INES = ['Inés Prueba Cuatrotreintaidos', '43243201'];
const K07_CLAVE = 'ClaveLarga2026';
const K07_ADMIN = 'admin-p185#';
const K07_PEDRO = { empresa: 'Aeroambulancias Silva', nombre: 'Pedro Gómez', cedula: 'V-33333' };

/* El teléfono de Rosa: su perfil completo, sus tres paneles, su sesión propia, la del administrador y un envío en cada cola de la
   persona (uno de los tests y uno del empleado). */
function k07Sembrar(sinAdm){
  CTX.resetear(K07_ROSA);
  localStorage.setItem(K_DASH_CREDS, JSON.stringify({ usuario:'helitec', token:K07_TOK.sup }));
  localStorage.setItem(K_DASH_CREDS_MED, JSON.stringify({ usuario:'helitec', token:K07_TOK.med }));
  localStorage.setItem(K_DASH_CREDS_HSEQ, JSON.stringify({ usuario:'helitec', token:K07_TOK.hseq }));
  if (!sinAdm) localStorage.setItem(K_DASH_CREDS_ADM, JSON.stringify({ usuario:'*', token:K07_TOK.adm }));
  localStorage.setItem(K_SES_PERSONA, JSON.stringify({ cedula:K07_ROSA.cedula, token:K07_TOK.persona }));
  localStorage.setItem(K_PENDING, JSON.stringify([{ url:'https://ejemplo.invalid/k07?persona=Rosa', ts:Date.now(), id:'k07-pend' }]));
  localStorage.setItem(K_EMP_COLA, JSON.stringify({ 'k07-emp': { accion:'reporte_guardar', payload:{ id:'k07-emp', persona:K07_ROSA.nombre }, creada:Date.now() } }));
}
function k07Foto(){
  const o = {};
  for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); o[k] = localStorage.getItem(k); }
  return o;
}
/* Espía: los cierres (`fetch` con `keepalive`), los pedidos de `fetchConReloj`, las confirmaciones y la recarga. `ruta(q)`, si está,
   contesta cada pedido (el mundo del `.gs` real); si no, todo responde `ok`. */
function k07Espiar(opc){
  opc = opc || {};
  const o = { fetch: window.fetch, fcr: window.fetchConReloj, confirm: window.confirm, recargar: window.personaRecargar, toast: window.showToast };
  const est = { pedidos: [], resp: [], cerrados: [], confirmados: [], recargas: 0, toasts: [], responder: opc.confirmar === undefined ? true : opc.confirmar };
  const atender = (url, op) => {
    let q = {};
    try { q = (op && op.body) ? JSON.parse(op.body) : Object.fromEntries(new URL(String(url), location.href).searchParams); } catch (e) {}
    est.pedidos.push(q);
    if (q.action === 'sesion_cerrar') est.cerrados.push(q.token);
    if (opc.fallar && opc.fallar(q)) return Promise.reject(new Error('sin red (k07)'));
    if (opc.colgar && opc.colgar(q)) return new Promise(() => {});
    const r = opc.ruta ? opc.ruta(q, !(op && op.body)) : { ok: true };
    est.resp.push({ action: q.action, ok: !!(r && r.ok), motivo: (r && (r.motivo || r.error)) || '' });
    return Promise.resolve({ ok: true, json: () => Promise.resolve(r) });
  };
  window.fetch = atender; window.fetchConReloj = atender;
  window.confirm = m => { est.confirmados.push({ msg: String(m), pedidos: est.pedidos.length, acciones: est.pedidos.map(q => q.action || '') }); return typeof est.responder === 'function' ? est.responder(m) : est.responder; };
  window.personaRecargar = () => { est.recargas++; };
  window.showToast = function (m) { est.toasts.push(String(m)); };
  est.restaurar = () => { window.fetch = o.fetch; window.fetchConReloj = o.fcr; window.confirm = o.confirm; window.personaRecargar = o.recargar; window.showToast = o.toast; };
  return est;
}
const k07Cuales = arr => Object.keys(K07_TOK).filter(k => arr.indexOf(K07_TOK[k]) >= 0);
const k07Llegada = () => { try { return JSON.parse(sessionStorage.getItem(K_LLEGADA) || 'null'); } catch (e) { return 'ilegible'; } };
function k07Limpiar(){
  try { sessionStorage.removeItem(K_LLEGADA); } catch (e) {}
  /* «Salir a la entrada» deja su botón girando hasta la recarga (`btnSpin`), y acá la recarga no ocurre: sin esto, el caso siguiente
     tocaba un botón deshabilitado */
  try { btnSpin(document.getElementById('salidaEntrada'), false); } catch (e) {}
  try { window._personaLlegada = undefined; } catch (e) {}
  ['salidaOv', 'loginOv', 'nominaOv', 'setup', 'consent', 'claveOv', 'rolOv', 'admAtajosOv', 'splashOv'].forEach(id => {
    const e = document.getElementById(id); if (e) e.classList.remove('show'); });
  try { ALTA_EN_CURSO = false; _altaPerfilPrevio = undefined; } catch (e) {}
  try { _misSincronizando = false; _misSincEnVuelo = null; } catch (e) {}
  try { if (typeof TAREAS === 'object' && TAREAS) { TAREAS.cargando = false; TAREAS._enVuelo = null; } } catch (e) {}
  try { Object.keys(_empEnVuelo).forEach(k => { delete _empEnVuelo[k]; }); } catch (e) {}
  try { mostrarVista('inicio'); } catch (e) {}
  try { syncScrollLock(); } catch (e) {}
}
/* Una función de la app con un pedazo cambiado (como `p432Sabotear`). Devuelve con qué reponerla. */
function k07Sabotear(nombre, pares){
  const orig = window[nombre];
  let src = orig.toString();
  pares.forEach(par => {
    const n = src.split(par[0]).length - 1;
    if (n !== 1) throw new Error('k07: el sabotaje de ' + nombre + ' no aplica: «' + par[0].slice(0, 70) + '» aparece ' + n + ' veces');
    src = src.replace(par[0], () => par[1]);
  });
  (0, eval)(src);
  if (window[nombre] === orig) throw new Error('k07: el sabotaje de ' + nombre + ' no reemplazó la función');
  return () => { window[nombre] = orig; };
}
const k07Tic = ms => new Promise(r => setTimeout(r, ms || 60));
const k07Esp = (fn, ms) => PRUEBAS.esperarA(fn, ms || 4000);

/* ═══ 1 · LAS CAPAS ═══════════════════════════════════════════════════════════════════════════════════════════════════════ */

PRUEBAS.caso('🔒 K07 · las dos capas: las credenciales de panel son de la persona (N1); la del administrador, las colas del panel y lo que no es de nadie, no', () => {
  const per = sesionClavesPersona(), tel = sesionClavesTelefono(), todo = sesionClavesBorrar();
  PRUEBAS.igual(per.filter(k => tel.indexOf(k) >= 0), [], 'ninguna clave está en las dos capas');
  PRUEBAS.igual(todo.length, per.length + tel.length, '«Borrar este teléfono» borra la unión de las dos');
  PRUEBAS.cierto([K_PROFILE, K_CONSENT, K_SES_PERSONA, K_DASH_CREDS, K_DASH_CREDS_MED, K_DASH_CREDS_HSEQ, K_MEDICO_NOMBRE, K_SUPERVISOR_NOMBRE,
                  K_EN_ENTRADA, K_CICLO_MIO, K_CICLO_PLAN_PROPIO, K_CICLO_PLAN, relojKCache(), relojKPend()].every(k => per.indexOf(k) >= 0),
    '🔒 de la persona: el perfil, el consentimiento (N2), la sesión propia, las tres credenciales de panel (N1), el reloj, el ciclo propio y el plan de su empresa (V1)');
  PRUEBAS.cierto([K_DASH_CREDS_ADM, K_ADM_VISOR, K_GEST_EMPRESA, K_GESTIONES, K_BITACORA, K_CASOS_ODOO, K_REPORTES_VISTOS,
                  K_LISTAS_CACHE, K_PENDING, K_EMP_COLA].every(k => tel.indexOf(k) >= 0),
    'del teléfono: la sesión de administrador, la vista del visor, las colas (que llevan adentro la identidad de quien escribió)');
  PRUEBAS.igual([K_DISPOSITIVO_ID, K_LANG, K_TEMA, K_TEXTO, K_TIENE_CLAVE, K_CLV_FALTA, K_REINGRESO, K_REINGRESO_CED].filter(k => todo.indexOf(k) >= 0), [],
    'y lo de siempre no está en ninguna: el id del dispositivo, el idioma, el tema, la letra y las marcas de contraseña y de reingreso');
});

/* ═══ 2 · «CERRAR SESIÓN» ═════════════════════════════════════════════════════════════════════════════════════════════════ */

PRUEBAS.caso('🔴 K07 · Más → «Cerrar sesión» abre la hoja con las dos salidas, sin confirmar ni borrar nada', () => {
  const prev = p423Guardar(), e = k07Espiar();
  try {
    k07Sembrar();
    mostrarVista('mas');
    const antes = k07Foto();
    const fila = document.querySelector('#viewMas .mas-item--salir[onclick="salidaAbrir()"]');
    PRUEBAS.cierto(!!fila, 'guarda · la fila de «Cerrar sesión» abre la hoja');
    fila.click();
    const ov = document.getElementById('salidaOv');
    PRUEBAS.cierto(ov.classList.contains('show'), 'la hoja se abre');
    PRUEBAS.igual(e.confirmados.length + e.pedidos.length, 0, 'sin una confirmación ni un pedido (criterio F151)');
    PRUEBAS.igual(k07Foto(), antes, 'y sin tocar nada guardado');
    PRUEBAS.igual([...ov.querySelectorAll('.adm-atajo')].map(b => b.id), ['salidaEntrada', 'salidaBorrar'], 'primero la que no borra (D8)');
    PRUEBAS.igual([ov.querySelector('#salidaEntrada small').textContent, ov.querySelector('#salidaBorrar small').textContent],
      [t('salir_entrada_d'), t('borrar_telefono_d')], 'cada una dice qué queda');
    const adm = document.getElementById('salidaBorrarAdm');
    PRUEBAS.cierto(getComputedStyle(adm).display !== 'none', 'H12 · con la sesión de administrador, «Borrar» dice que también se cierra');
    PRUEBAS.cierto(silvaAtras() === true && !ov.classList.contains('show'), 'el «atrás» del teléfono la cierra');
    localStorage.removeItem(K_DASH_CREDS_ADM);
    salidaAbrir();
    PRUEBAS.cierto(getComputedStyle(adm).display === 'none', 'sin sesión de administrador, no lo dice (control)');
    salidaCerrarUI();
  } finally { e.restaurar(); k07Limpiar(); p423Restaurar(prev); }
});

PRUEBAS.caso('🔴 K07 · «Salir a la entrada» no manda ningún `sesion_cerrar` ni borra nada: sólo deja la marca y recarga', async () => {
  const correr = async () => {
    const e = k07Espiar();
    try {
      k07Sembrar();
      const antes = k07Foto();
      salidaAbrir();
      document.getElementById('salidaEntrada').click();
      await k07Tic(40);
      const despues = k07Foto();
      const cambiadas = Object.keys(Object.assign({}, antes, despues)).filter(k => antes[k] !== despues[k]);
      return { cerrados: k07Cuales(e.cerrados), pedidos: e.pedidos.length, cambiadas: cambiadas, marca: despues[K_EN_ENTRADA] || null,
               recargas: e.recargas, confirmados: e.confirmados.length };
    } finally { e.restaurar(); k07Limpiar(); }
  };
  const prev = p423Guardar();
  let hoy, sab;
  try {
    hoy = await correr();
    /* ⚠️ discriminador · la misma medición sobre una salida que sí cierra: si el espía no viera los cierres, daría vacío igual */
    const volver = k07Sabotear('salirALaEntrada', [['personaRecargar(() => {', 'sesionAvisarCierre(); personaRecargar(() => {']]);
    try { sab = await correr(); } finally { volver(); }
  } finally { p423Restaurar(prev); }
  PRUEBAS.igual(hoy.cerrados, [], '🔒 ningún cierre en el servidor (P422 al revés: lo que no se borra no se cierra)');
  PRUEBAS.igual(hoy.pedidos, 0, 'ni ningún otro pedido');
  PRUEBAS.igual(hoy.cambiadas, [K_EN_ENTRADA], 'lo único que cambia es la marca de la entrada');
  PRUEBAS.igual([hoy.marca, hoy.recargas, hoy.confirmados], ['1', 1, 0], 'la marca puesta, una recarga y ninguna confirmación');
  PRUEBAS.igual(sab.cerrados, Object.keys(K07_TOK), '⚠️ discriminador · con un cierre agregado, el espía ve los cinco');
});

PRUEBAS.caso('K07 · «Borrar este teléfono» es la salida de siempre, y dice que también se va el administrador (H12)', () => {
  const prev = p423Guardar();
  const msgs = conAdm => {
    const e = k07Espiar({ confirmar: false });
    try {
      k07Sembrar(!conAdm);
      localStorage.removeItem(K_PENDING); localStorage.removeItem(K_EMP_COLA);   // sin pendientes: una sola confirmación
      const antes = k07Foto();
      salidaAbrir();
      document.getElementById('salidaBorrar').click();
      return { ultimo: (e.confirmados.slice(-1)[0] || {}).msg || '', intacto: JSON.stringify(k07Foto()) === JSON.stringify(antes), cerrados: e.cerrados.length };
    } finally { e.restaurar(); k07Limpiar(); }
  };
  try {
    const con = msgs(true), sin = msgs(false);
    PRUEBAS.cierto(con.ultimo.indexOf(t('borrar_telefono_adm')) >= 0, '🔒 con la sesión de administrador, el aviso lo nombra');
    PRUEBAS.falso(sin.ultimo.indexOf(t('borrar_telefono_adm')) >= 0, 'sin ella, no (control)');
    PRUEBAS.cierto(con.ultimo.indexOf(t('salir_confirmar_q')) >= 0, 'es la confirmación de siempre (`cerrarSesionPedir`)');
    PRUEBAS.igual([con.intacto, con.cerrados], [true, 0], 'con «Cancelar», nada borrado ni cerrado (R8)');
  } finally { p423Restaurar(prev); }
});

/* ═══ 3 · EL ARRANQUE ═════════════════════════════════════════════════════════════════════════════════════════════════════ */

/* Arranca la app de nuevo en un iframe, con el HTML de verdad (el arnés de p423): el endpoint apunta a una ruta muerta, el worker no
   se registra y un `fetch` de mentira, antes del script de la app, anota cada pedido y no contesta ninguno. `htmlCambio` transforma la
   fuente (para el discriminador). Devuelve lo que se ve. `alVolver`: además, la app vuelve al frente pasada la hora de relectura
   (el manejador de `visibilitychange`, con `document.hidden` en falso sólo en ese iframe), y se anota qué pide. `dentro(w)`: lo que el
   caso hace adentro del marco ya arrancado; lo que devuelve va en `dentro`. */
async function k07Arrancar(ls, ss, htmlCambio, alVolver, dentro){
  const fuente = await (await fetch('/index.html?k07=' + Date.now())).text();
  const ESPIA = '<script>window.__k07 = []; history.pushState = function(){}; history.back = function(){};' +
    ' window.fetch = function(u, o){ var a = ""; try { a = JSON.parse((o && o.body) || "{}").action || ""; } catch(e){}' +
    ' if (!a) { var m = /[?&]action=([^&]+)/.exec(String(u)); a = m ? m[1] : ""; } window.__k07.push(a);' +
    ' var r = null; try { r = window.parent.__k07Resp ? window.parent.__k07Resp(a, o) : null; } catch(e){} return r || new Promise(function(){}); };<\/script>';
  let html = fuente
    .replace(/const SHEETS_DASHBOARD_URL = '[^']*'/, "const SHEETS_DASHBOARD_URL = '/pruebas/_k07-endpoint-inexistente'")
    .replace("if ('serviceWorker' in navigator){", 'if (false){')
    .replace('<head>', '<head>' + ESPIA);
  if (html.indexOf('_k07-endpoint-inexistente') < 0 || html.indexOf('if (false){') < 0) throw new Error('k07: el HTML del arranque no se pudo preparar');
  if (htmlCambio) html = htmlCambio(html);
  const marco = document.createElement('iframe');
  marco.style.cssText = 'position:absolute;left:-99999px;top:0;width:390px;height:844px;border:0';
  document.body.appendChild(marco);
  localStorage.clear();
  Object.keys(ls).forEach(k => localStorage.setItem(k, ls[k]));
  try { sessionStorage.removeItem(K_LLEGADA); if (ss) sessionStorage.setItem(K_LLEGADA, JSON.stringify(ss)); } catch (e) {}
  const listo = new Promise(res => marco.addEventListener('load', res, { once: true }));
  const d = marco.contentDocument;
  d.open(); d.write(html); d.close();
  await listo;
  await k07Tic(500);
  try {
    const w = marco.contentWindow, doc = w.document;
    const ve = id => { const el = doc.getElementById(id); return !!el && w.getComputedStyle(el).display !== 'none'; };
    let pedidosAlVolver = null;
    if (alVolver){
      const n0 = w.__k07.length;
      try { w.eval('TAREAS.pedidoEn = 0'); } catch (e) {}
      Object.defineProperty(doc, 'hidden', { configurable: true, get: () => false });
      doc.dispatchEvent(new w.Event('visibilitychange'));
      await k07Tic(150);
      pedidosAlVolver = w.__k07.slice(n0);
    }
    const enDentro = dentro ? await dentro(w) : null;
    return {
      dentro: enDentro,
      pedidosAlVolver: pedidosAlVolver,
      splash: doc.getElementById('splashOv').classList.contains('show'),
      app: ve('app'),
      portal: doc.getElementById('portalOverlay').classList.contains('show'),
      setup: doc.getElementById('setup').classList.contains('show'),
      como: ve('splashEntrarComo') ? doc.getElementById('splashEntrarComo').textContent : null,
      ingresar: ve('splashIngresarBtn'), otra: ve('splashOtraPersona'),
      complete: w.eval('_complete'),
      alta: w.eval('ALTA_EN_CURSO'),
      previo: w.eval('_altaPerfilPrevio === null ? "null" : typeof _altaPerfilPrevio'),
      pedidos: w.__k07.slice(),
      llegadaQueda: sessionStorage.getItem(K_LLEGADA)
    };
  } finally { marco.remove(); try { sessionStorage.removeItem(K_LLEGADA); } catch (e) {} }
}
function k07LsArranque(conMarca){
  const cons = { items: {} };
  CONSENTIMIENTOS.forEach(c => { cons.items[c.k] = c.v; });
  const ls = {};
  ls[K_CONSENT] = JSON.stringify(cons);
  ls[K_TEXTO] = '1';
  ls[K_PROFILE] = JSON.stringify(K07_ROSA);
  const ofr = {}; ofr[dashNorm(K07_ROSA.cedula)] = true;   // el mapa de `clvMarcarOfrecida`: que el arranque no le ofrezca crear la contraseña
  ls[K_CLV_OFRECIDA] = JSON.stringify(ofr);
  ls[K_DASH_CREDS_ADM] = JSON.stringify({ usuario:'*', token:K07_TOK.adm });   // el teléfono del administrador: el arranque abre su panel (ADR 025)
  if (conMarca) ls[K_EN_ENTRADA] = '1';
  return ls;
}

PRUEBAS.caso('🔴 K07 · con la marca, el arranque muestra la entrada con «Entrar como {nombre}» y no pide nada de la persona', async () => {
  const prev = p423Guardar();
  let A, B, C, D, E;
  try {
    A = await k07Arrancar(k07LsArranque(true), null, null, true);
    B = await k07Arrancar(k07LsArranque(false));   // control: sin la marca
    const sinPerfil = k07LsArranque(true); delete sinPerfil[K_PROFILE];
    delete sinPerfil[K_DASH_CREDS_ADM];             // sin el administrador, que sin perfil abre su panel (ADR 025)
    C = await k07Arrancar(sinPerfil);              // la marca sola, sin nadie guardado: la entrada de siempre
    /* ⚠️ discriminador · el arranque sin la rama de la entrada */
    D = await k07Arrancar(k07LsArranque(true), null, h => {
      const a = '} else if (enLaEntrada()){\n  splashMostrar();\n} else if (_complete){';
      if (h.split(a).length !== 2) throw new Error('k07: la rama de la entrada no está una vez');
      return h.replace(a, '} else if (_complete){');
    });
    /* ⚠️ discriminador · al volver al frente, sin la guarda de la entrada */
    E = await k07Arrancar(k07LsArranque(true), null, h => {
      const a = 'if (!enLaEntrada() && (_cambio || (Date.now() - (TAREAS.pedidoEn || 0)) > TAREAS_RELECTURA_MS)) tareasCargar();';
      if (h.split(a).length !== 2) throw new Error('k07: la guarda de la vuelta al frente no está una vez');
      return h.replace(a, 'if (_cambio || (Date.now() - (TAREAS.pedidoEn || 0)) > TAREAS_RELECTURA_MS) tareasCargar();');
    }, true);
  } finally { p423Restaurar(prev); }
  PRUEBAS.cierto(A.splash && !A.app && !A.portal, '🔴 la entrada, con la app escondida y SIN el panel del administrador · ' + JSON.stringify(A));
  PRUEBAS.igual([A.como, A.ingresar, A.otra], [t('entrar_como_n', { nombre: K07_ROSA.nombre }), false, true],
    '«Entrar como {nombre}» en el lugar de «Ingresar», y «Ingresar con otra persona» abajo');
  PRUEBAS.igual(A.pedidos.filter(a => /tareas_mias|empleado|wearable|supervisor/.test(a)), [],
    '🔒 ni sus tareas, ni sus datos, ni su reloj, ni el panel: se piden al entrar · pedidos: ' + A.pedidos.join(','));
  PRUEBAS.cierto(B.app && !B.splash && (B.portal || B.pedidos.indexOf('supervisor') >= 0),
    'sin la marca, el arranque de siempre: la app, y encima el panel del administrador (ADR 025) · ' + JSON.stringify({ app: B.app, portal: B.portal, pedidos: B.pedidos }));
  PRUEBAS.cierto(B.pedidos.some(a => a === 'tareas_mias'), 'guarda del discriminador de pedidos · sin la marca sí salen las tareas · ' + B.pedidos.join(','));
  PRUEBAS.igual([C.splash, C.como, C.ingresar], [true, null, true], 'la marca sin perfil completo no cambia nada: «Ingresar»');
  PRUEBAS.cierto(D.app || D.portal, '⚠️ discriminador · sin la rama, el arranque entraba igual · ' + JSON.stringify({ app: D.app, portal: D.portal }));
  PRUEBAS.igual(A.pedidosAlVolver.filter(a => /tareas_mias|empleado|wearable/.test(a)), [],
    '🔒 y al volver al frente pasada la hora, tampoco: sus tareas y su reloj se piden al entrar · ' + A.pedidosAlVolver.join(','));
  PRUEBAS.cierto(E.pedidosAlVolver.indexOf('tareas_mias') >= 0,
    '⚠️ discriminador · sin la guarda, al volver al frente pedía sus tareas en la entrada · ' + E.pedidosAlVolver.join(','));
});

PRUEBAS.caso('🔴 K07 · después de un cambio de persona o de «Entrar como…», el arranque sigue donde dice la llegada, sin el panel del administrador', async () => {
  const prev = p423Guardar();
  let A, B, C;
  try {
    A = await k07Arrancar(k07LsArranque(false), { destino:'app', aviso:'lgn_listo', nueva:true, alta:false });
    B = await k07Arrancar(k07LsArranque(false), { destino:'datos', aviso:'', nueva:true, alta:true });
    /* ⚠️ discriminador · el arranque sin la llegada */
    C = await k07Arrancar(k07LsArranque(false), { destino:'app', aviso:'', nueva:true, alta:false }, h => {
      const a = 'if (personaLlegada()){\n  personaLlegadaAplicar();\n} else if (enLaEntrada()){';
      if (h.split(a).length !== 2) throw new Error('k07: la rama de la llegada no está una vez');
      return h.replace(a, 'if (enLaEntrada()){');
    });
  } finally { p423Restaurar(prev); }
  PRUEBAS.cierto(A.app && !A.portal && !A.splash && A.pedidos.indexOf('supervisor') < 0, '🔴 «app»: su app, no el panel del administrador · ' + JSON.stringify(A));
  PRUEBAS.igual([A.complete, A.llegadaQueda], [false, null], 'otra persona arranca como un alta (`_complete` falso), y la llegada se lee una vez');
  PRUEBAS.igual([B.setup, B.app, B.alta, B.previo], [true, false, true, 'null'],
    '«datos» del alta: el formulario sobre la app escondida, como alta, sin perfil anterior que reponer');
  PRUEBAS.cierto(C.portal || C.pedidos.indexOf('supervisor') >= 0, '⚠️ discriminador · sin la llegada, abría el panel del administrador encima');
});

/* ═══ 4 · LAS TRES PUERTAS ════════════════════════════════════════════════════════════════════════════════════════════════ */

/* El mundo del `.gs` real de p432 (Inés, de Helitec, en la Nómina). Cada pedido de la app va a su router; los cierres también. */
function k07Ruta(w){ return (q, esGet) => (q && q.action === 'sesion_cerrar') ? { ok: true } : (esGet ? w.get(q) : w.post(q)); }

/* La MISMA persona, en la entrada, entra por el login con su cédula (no por «Entrar como…»): no hay recarga, y el arranque de esa página
   salteó sus tareas y su reloj. `avanzarAlta` los corre (`_entradaSalteo`). El login, contra el `.gs` real (el mundo de p432). */
async function k07EntradaMisma(htmlCambio){
  const w = p432Mundo();
  const tel = dispositivoId();
  w.crear(tel);
  const ls = k07LsArranque(true);
  ls[K_PROFILE] = JSON.stringify(Object.assign({}, K07_ROSA, { nombre: K07_INES[0], cedula: K07_INES[1] }));
  const ofr = {}; ofr[dashNorm(K07_INES[1])] = true; ls[K_CLV_OFRECIDA] = JSON.stringify(ofr);
  delete ls[K_DASH_CREDS_ADM];
  ls[K_DISPOSITIVO_ID] = tel;
  window.__k07Resp = (a, o) => a !== 'login' ? null : Promise.resolve(new Response(JSON.stringify(w.post(JSON.parse((o && o.body) || '{}'))),
    { headers: { 'Content-Type': 'application/json' } }));
  try {
    return await k07Arrancar(ls, null, htmlCambio, false, async ww => {
      const r = { splash: ww.document.getElementById('splashOv').classList.contains('show'), salteo: ww.eval('_entradaSalteo') };
      const n0 = ww.__k07.length;
      ww.lgnAbrir(null, 'Helitec', K07_INES[1]);
      await k07Tic(60);
      ww.document.getElementById('lgnCed').value = K07_INES[1];
      ww.document.getElementById('lgnPass').value = K07_CLAVE;
      ww.document.getElementById('lgnForm').requestSubmit();
      await k07Esp(() => ww.__k07.slice(n0).indexOf('tareas_mias') >= 0, 2500);
      await k07Tic(100);
      r.pedidos = ww.__k07.slice(n0);
      r.marca = ww.localStorage.getItem(K_EN_ENTRADA);
      r.app = ww.getComputedStyle(ww.document.getElementById('app')).display !== 'none';
      r.ses = (JSON.parse(ww.localStorage.getItem(K_SES_PERSONA) || 'null') || {}).cedula || null;
      return r;
    });
  } finally { delete window.__k07Resp; }
}

PRUEBAS.caso('🔴 K07 · en la entrada, la misma persona que entra por el login (sin «Entrar como…») recibe sus tareas al entrar', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  const prev = p423Guardar();
  let r, sin;
  try {
    r = (await k07EntradaMisma()).dentro;
    /* ⚠️ discriminador · sin la línea de `avanzarAlta` */
    sin = (await k07EntradaMisma(h => {
      const a = "if (_entradaSalteo){ _entradaSalteo = false; try { tareasArranque(); } catch(e){} try { relojArranque(); } catch(e){} }";
      if (h.split(a).length !== 2) throw new Error('k07: la línea de `avanzarAlta` no está una vez');
      return h.replace(a, '');
    })).dentro;
  } finally { p423Restaurar(prev); }
  PRUEBAS.igual([r.splash, r.salteo], [true, true], 'precondición · arrancó en la entrada, sin pedir lo suyo');
  PRUEBAS.cierto(r.pedidos.indexOf('login') >= 0 && r.ses === K07_INES[1], 'guarda · el login salió y el `.gs` real le dio su sesión · ' + r.pedidos.join(','));
  PRUEBAS.igual([r.marca, r.app], [null, true], 'ya entró: sin la marca, y con su app a la vista');
  PRUEBAS.cierto(r.pedidos.indexOf('tareas_mias') >= 0, '🔴 y sus tareas se piden al entrar · ' + r.pedidos.join(','));
  PRUEBAS.falso(sin.pedidos.indexOf('tareas_mias') >= 0, '⚠️ discriminador · sin esa línea, entraba sin pedir sus tareas · ' + sin.pedidos.join(','));
});

/* La puerta del login: el formulario, contra el `.gs` real. `fuente` cambia el teléfono (por defecto, el de Rosa). */
async function k07Login(opc){
  opc = opc || {};
  const w = p432Mundo();
  k07Sembrar();
  if (opc.comoInes){   // control: el teléfono es de la misma persona que entra
    setProfile(Object.assign({}, K07_ROSA, { nombre: K07_INES[0], cedula: K07_INES[1] }));
    localStorage.setItem(K_SES_PERSONA, JSON.stringify({ cedula: K07_INES[1], token: K07_TOK.persona }));
  }
  w.crear(dispositivoId());
  const e = k07Espiar({ ruta: k07Ruta(w), confirmar: opc.confirmar });
  const volver = opc.sabotaje ? opc.sabotaje() : null;
  try {
    lgnAbrir(null, 'Helitec', K07_INES[1]);
    await k07Tic(60);
    document.getElementById('lgnCed').value = K07_INES[1];
    document.getElementById('lgnPass').value = K07_CLAVE;
    document.getElementById('lgnForm').requestSubmit();
    await k07Esp(() => e.recargas > 0 || e.toasts.indexOf(t('lgn_listo')) >= 0 || (opc.confirmar === false && e.confirmados.length > 0), 4000);
    await k07Tic(120);
    await k07Esp(() => { try { return !_misSincronizando; } catch (x) { return true; } }, 3000);   // R18 · que no escriba después
    const p = getProfile() || {};
    return {
      e, perfil: p, cerrados: k07Cuales(e.cerrados), llegada: k07Llegada(),
      claves: { sup: !!localStorage.getItem(K_DASH_CREDS), med: !!localStorage.getItem(K_DASH_CREDS_MED), hseq: !!localStorage.getItem(K_DASH_CREDS_HSEQ),
                adm: !!localStorage.getItem(K_DASH_CREDS_ADM), pend: !!localStorage.getItem(K_PENDING), cola: !!localStorage.getItem(K_EMP_COLA) },
      ses: (JSON.parse(localStorage.getItem(K_SES_PERSONA) || 'null') || {}).cedula || null,
      panel: portalTieneSesionDeEmpresa(), consent: localStorage.getItem(K_CONSENT),
      login: e.pedidos.filter(q => q.action === 'login').length
    };
  } finally {
    if (volver) volver();
    e.restaurar();
    try { lgnCerrarUI(true); } catch (x) {}
    k07Limpiar();
  }
}

PRUEBAS.caso('🔴 K07 · el login con OTRA cédula: confirma antes del pedido, se lleva a la anterior y no le hereda nada (H1, H3, N1, N2)', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  const prev = p423Guardar();
  let r, cancel, viejo, n1;
  try {
    r = await k07Login();
    cancel = await k07Login({ confirmar: false });
    /* ⚠️ discriminador · el login de antes: sin `cambiarDePersona`, el perfil nuevo se mezclaba sobre el de la anterior */
    viejo = await k07Login({ sabotaje: () => k07Sabotear('cambiarDePersona', [['if (!ant || !nue || ant === nue) return false;', 'return false;']]) });
    /* ⚠️ discriminador del diseño (N1) · las tres credenciales de panel en la capa del teléfono */
    n1 = await k07Login({ sabotaje: () => {
      const a = k07Sabotear('sesionClavesPersona', [['K_DASH_CREDS, K_DASH_CREDS_MED, K_DASH_CREDS_HSEQ, K_MEDICO_NOMBRE', 'K_MEDICO_NOMBRE']]);
      const b = k07Sabotear('sesionClavesTelefono', [['K_DASH_CREDS_ADM,', 'K_DASH_CREDS_ADM, K_DASH_CREDS, K_DASH_CREDS_MED, K_DASH_CREDS_HSEQ,']]);
      return () => { b(); a(); };
    } });
  } finally { p423Restaurar(prev); }
  const c = r.e.confirmados[0] || {};
  PRUEBAS.igual(r.e.confirmados.length, 1, 'una confirmación (R8)');
  PRUEBAS.igual(c.msg, t('cambio_persona_conf_ced', { anterior: K07_ROSA.nombre }) + '\n\n' + t('cambio_persona_adm'),
    'dice qué se borra de quién, y que la sesión de administrador sigue');
  PRUEBAS.igual(c.acciones.filter(a => a === 'login'), [], '🔴 H1 · ANTES del pedido: con «Cancelar» no se crea una sesión que quede abierta');
  PRUEBAS.igual([cancel.login, cancel.perfil.nombre, cancel.claves.sup], [0, K07_ROSA.nombre, true], 'con «Cancelar», ni el pedido ni ningún cambio');
  PRUEBAS.igual(r.e.resp.filter(x => x.action === 'login').map(x => x.ok ? 'ok' : x.motivo), ['ok'], 'guarda · el login salió y el `.gs` real dijo que sí');
  PRUEBAS.igual(r.cerrados.sort(), ['hseq', 'med', 'persona', 'sup'], '🔒 se cierra en el servidor lo que se borra: la sesión propia y sus tres paneles; la del administrador, no');
  PRUEBAS.igual(r.claves, { sup:false, med:false, hseq:false, adm:true, pend:true, cola:true },
    '🔒 N1 · sus credenciales de panel se van; la del administrador y las colas (con su identidad adentro) quedan');
  PRUEBAS.falso(r.panel, '🔒 N1 · quien entra no abre el panel de la persona anterior');
  PRUEBAS.igual(r.ses, K07_INES[1], 'la sesión propia guardada es la de quien entró');
  PRUEBAS.igual(r.perfil.nombre, K07_INES[0], 'el perfil es el de quien entró');
  PRUEBAS.igual(['telefono', 'edad', 'sexo', 'email', 'id_piloto'].filter(k => r.perfil[k] && r.perfil[k] === K07_ROSA[k]), [],
    '🔴 H3 · sin el teléfono, la edad, el sexo, el correo ni el número de piloto de la anterior');
  PRUEBAS.cierto(r.consent === null || JSON.parse(r.consent).ok !== 1, '🔒 N2 · no hereda el consentimiento de la anterior');
  PRUEBAS.igual([r.e.recargas, r.llegada && r.llegada.destino, r.llegada && r.llegada.nueva, r.llegada && r.llegada.aviso],
    [1, perfilCompleto(r.perfil) ? 'app' : 'datos', true, 'lgn_listo'], 'y se recarga: el arranque sigue con la persona nueva');
  PRUEBAS.cierto(viejo.perfil.telefono === K07_ROSA.telefono && viejo.claves.sup && viejo.panel,
    '⚠️ discriminador · sin `cambiarDePersona`, se quedaba con el teléfono y el panel de la anterior · ' + JSON.stringify({ tel: viejo.perfil.telefono, sup: viejo.claves.sup, panel: viejo.panel }));
  PRUEBAS.cierto(n1.panel, '⚠️ discriminador (N1) · con las credenciales en la capa del teléfono, quien entra abre el panel de la anterior');
});

PRUEBAS.caso('K07 · el login con la MISMA cédula no borra nada ni recarga (control)', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  const prev = p423Guardar();
  let r;
  try { r = await k07Login({ comoInes: true }); } finally { p423Restaurar(prev); }
  PRUEBAS.igual([r.e.confirmados.length, r.e.recargas, r.cerrados], [0, 0, []], 'ni confirmación, ni recarga, ni cierres');
  PRUEBAS.igual([r.claves.sup, r.claves.med, r.claves.hseq, r.claves.adm], [true, true, true, true], 'sus paneles siguen');
  PRUEBAS.cierto(r.e.toasts.indexOf(t('lgn_listo')) >= 0, 'y entra como siempre («Listo»)');
});

/* «Entrar como…» desde el panel del administrador: el panel sale del `.gs` real (`supervisor`), por `onDashData` (como p432). */
async function k07Atajo(opc){
  opc = opc || {};
  const w = p432MundoAdmin();
  k07Sembrar();
  const params = { action:'supervisor', usuario:'*', empresa:'*', pass:K07_ADMIN };
  const pay = w.post(Object.assign({ dispositivoId: dispositivoId() }, params));
  const e = k07Espiar({ ruta: k07Ruta(w), confirmar: opc.confirmar });
  const ov = document.getElementById('portalOverlay'), dash = document.getElementById('portalDash'), dAntes = dash.style.display, dashAntes = DASH;
  const volver = opc.sabotaje ? opc.sabotaje() : null;
  try {
    ov.classList.add('show'); dash.style.display = '';
    onDashData(pay, 'Todas las empresas', params, pay.vista);
    const i = ((DASH && DASH.atajosAdmin) || []).findIndex(a => a.cedula === K07_PEDRO.cedula);
    admAtajosAbrir(); admAtajoIr(i);
    await k07Esp(() => e.recargas > 0 || e.confirmados.length > 0 && opc.confirmar === false || e.pedidos.some(q => q.action === 'admin_entrar_como') && opc.sabotaje, 4000);
    await k07Tic(150);
    return { e, i, perfil: getProfile() || {}, cerrados: k07Cuales(e.cerrados), llegada: k07Llegada(),
             hoja: document.getElementById('admAtajosOv').classList.contains('show'),
             como: e.pedidos.filter(q => q.action === 'admin_entrar_como').length,
             adm: !!localStorage.getItem(K_DASH_CREDS_ADM), sup: !!localStorage.getItem(K_DASH_CREDS) };
  } finally {
    if (volver) volver();
    e.restaurar();
    try { admAtajosCerrarUI(); } catch (x) {}
    if (ov.classList.contains('show') || DASH) { try { closePortalUI(); } catch (x) {} }
    try { DASH = dashAntes; } catch (x) {}
    dash.style.display = dAntes; ov.classList.remove('show');
    k07Limpiar();
  }
}

PRUEBAS.caso('🔴 K07 · «Entrar como…» con otra persona en el teléfono: confirma antes, cambia de persona y el administrador sigue siéndolo (H1)', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  const prev = p423Guardar();
  let r, cancel, viejo;
  try {
    r = await k07Atajo();
    cancel = await k07Atajo({ confirmar: false });
    /* ⚠️ discriminador · el atajo de antes: con otra persona adentro, mandaba a «Cerrar sesión» (que borraba el teléfono entero) */
    viejo = await k07Atajo({ confirmar: false, sabotaje: () => k07Sabotear('admAtajoIr', [[
      "  const _ant = dig(personaAnteriorCedula());\n  if (_ant && _ant !== dig(a.cedula)){\n    if (!confirm(cambioPersonaTexto(a.nombre))) return;\n    try { haptic(16); } catch(e){}\n  }\n",
      "  if (perfilCompleto(p) && dig(p.cedula) !== dig(a.cedula)){ try { cerrarSesionPedir(); } catch(e){} return; }\n"]]) });
  } finally { p423Restaurar(prev); }
  PRUEBAS.alMenos(r.i, 0, 'guarda · el panel del `.gs` real trae el atajo de Pedro');
  const c = r.e.confirmados[0] || {};
  PRUEBAS.igual(c.msg, t('cambio_persona_conf', { nuevo: K07_PEDRO.nombre, anterior: K07_ROSA.nombre }) + '\n\n' + t('cambio_persona_adm'),
    'la confirmación nombra a los dos, y dice que el administrador sigue');
  PRUEBAS.igual(c.acciones.filter(a => a === 'admin_entrar_como'), [], '🔴 H1 · antes del pedido · ' + c.acciones.join(','));
  PRUEBAS.igual([cancel.como, cancel.perfil.nombre, cancel.hoja], [0, K07_ROSA.nombre, true], 'con «Cancelar», ni el pedido ni ningún cambio, y la hoja sigue abierta');
  PRUEBAS.igual(r.como, 1, 'con «Aceptar», sale `admin_entrar_como`');
  PRUEBAS.igual(r.cerrados.sort(), ['hseq', 'med', 'persona', 'sup'], '🔒 se cierran la sesión propia y los paneles de la anterior, no la del administrador');
  PRUEBAS.igual([r.adm, r.sup], [true, false], '🔒 la sesión de administrador sigue en el teléfono; la credencial de panel de Rosa, no');
  PRUEBAS.igual(r.perfil.nombre, K07_PEDRO.nombre, 'el perfil es el de la persona del atajo');
  PRUEBAS.igual([r.e.recargas, r.llegada && r.llegada.nueva], [1, true], 'y se recarga hacia su app');
  PRUEBAS.cierto(viejo.como === 0 && viejo.e.confirmados.length > 0 && viejo.e.confirmados[0].msg.indexOf(K07_PEDRO.nombre) < 0,
    '⚠️ discriminador · el atajo de antes pedía «Cerrar sesión» (sin nombrar a quién entraba) y no entraba');
});

/* La puerta del alta: la nómina contra el `.gs` real, con la cédula de Inés en el teléfono de Rosa. */
async function k07Alta(opc){
  opc = opc || {};
  const w = p432Mundo();
  k07Sembrar();
  const e = k07Espiar({ ruta: k07Ruta(w) });
  const volver = opc.sabotaje ? opc.sabotaje() : null;
  try {
    nominaAbrir();
    NOM.empresa = 'Helitec'; NOM.persona = K07_INES[0]; NOM.codigo = '';
    nominaEl('nomCedula').value = K07_INES[1];
    nominaConfirmar();
    await k07Esp(() => e.recargas > 0 || document.getElementById('setup').classList.contains('show'), 6000);
    await k07Tic(80);
    const r = { e, perfil: getProfile() || {}, cerrados: k07Cuales(e.cerrados), llegada: k07Llegada(),
                resp: (e.pedidos.find(q => q.action === 'nomina_confirmar') ? 'salió' : 'no salió') };
    /* lo que hace el arranque con esa llegada (sin recargar): el formulario */
    if (e.recargas){ window._personaLlegada = undefined; personaLlegadaAplicar(); }
    r.form = ['inTelefono', 'inEdad', 'inEmail', 'inPiloto'].map(id => (document.getElementById(id) || {}).value || '');
    r.alta = [ALTA_EN_CURSO, _altaPerfilPrevio === null ? 'null' : typeof _altaPerfilPrevio];
    return r;
  } finally {
    if (volver) volver();
    e.restaurar();
    try { closeSetup(); } catch (x) {}
    try { nominaCerrar(); } catch (x) {}
    k07Limpiar();
  }
}

PRUEBAS.caso('🔴 K07 · el alta por código con otra cédula: la anterior se va antes de escribir nada, y el formulario no muestra sus datos (H3)', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  const prev = p423Guardar();
  let r, viejo;
  try {
    r = await k07Alta();
    /* ⚠️ discriminador · el alta de antes: el formulario abría con el perfil de la anterior mezclado */
    viejo = await k07Alta({ sabotaje: () => k07Sabotear('cambiarDePersona', [['if (!ant || !nue || ant === nue) return false;', 'return false;']]) });
  } finally { p423Restaurar(prev); }
  PRUEBAS.igual(r.e.resp.filter(x => x.action === 'nomina_confirmar').map(x => x.ok ? 'ok' : x.motivo), ['ok'], 'guarda · la nómina preguntó al `.gs` real y dijo que sí');
  PRUEBAS.igual(r.e.confirmados.length, 0, 'sin confirmación: quien llega acá eligió «Ingresar con otra persona» y escribió su cédula');
  PRUEBAS.igual(r.cerrados.sort(), ['hseq', 'med', 'persona', 'sup'], '🔒 se cierra lo de la anterior');
  PRUEBAS.igual(r.perfil.cedula && r.perfil.cedula.replace(/\D/g, ''), K07_INES[1].replace(/\D/g, ''), 'el perfil es el de quien entró');
  PRUEBAS.igual([r.llegada && r.llegada.destino, r.llegada && r.llegada.alta, r.llegada && r.llegada.nueva], ['datos', true, true], 'y sigue en el formulario, como alta, después de recargar');
  PRUEBAS.igual(r.form.filter(v => [K07_ROSA.telefono, K07_ROSA.edad, K07_ROSA.email, K07_ROSA.id_piloto].indexOf(v) >= 0), [],
    '🔴 H3 · el formulario no trae el teléfono, la edad, el correo ni el número de piloto de la anterior · ' + JSON.stringify(r.form));
  PRUEBAS.igual(r.alta, [true, 'null'], 'es un alta: «atrás» no repone a nadie');
  PRUEBAS.cierto(viejo.form.some(v => [K07_ROSA.telefono, K07_ROSA.edad, K07_ROSA.email, K07_ROSA.id_piloto].indexOf(v) >= 0),
    '⚠️ discriminador · sin `cambiarDePersona`, el formulario mostraba datos de la anterior · ' + JSON.stringify(viejo.form));
});

/* La otra puerta del alta, la de hoy: código, la cédula SOLA (`nominaCedulaBuscar`, que pregunta a la nómina y deja `NOM.perfilPersona`)
   y «Sí, soy yo» (`nominaSoyYo`). Contra el `.gs` real, como la de arriba. */
async function k07AltaSoyYo(opc){
  opc = opc || {};
  const w = p432Mundo();
  k07Sembrar();
  const e = k07Espiar({ ruta: k07Ruta(w) });
  const volver = opc.sabotaje ? opc.sabotaje() : null;
  try {
    nominaAbrir();
    NOM.empresa = 'Helitec'; NOM.codigo = ''; NOM.perfilPersona = null;
    nominaEl('nomCedulaSola').value = K07_INES[1];
    nominaCedulaBuscar();
    await k07Esp(() => !!NOM.perfilPersona || !!nominaEl('nomCedErr').textContent, 6000);
    const encontro = !!(NOM.perfilPersona && NOM.perfilPersona.nombre);
    if (encontro) nominaSoyYo();
    await k07Esp(() => e.recargas > 0 || document.getElementById('setup').classList.contains('show'), 4000);
    await k07Tic(80);
    const r = { e, encontro, perfil: getProfile() || {}, cerrados: k07Cuales(e.cerrados), llegada: k07Llegada() };
    if (e.recargas){ window._personaLlegada = undefined; personaLlegadaAplicar(); }
    r.form = ['inTelefono', 'inEdad', 'inEmail', 'inPiloto'].map(id => (document.getElementById(id) || {}).value || '');
    return r;
  } finally {
    if (volver) volver();
    e.restaurar();
    try { closeSetup(); } catch (x) {}
    try { nominaCerrar(); } catch (x) {}
    k07Limpiar();
  }
}

PRUEBAS.caso('🔴 K07 · el alta por código y cédula sola («Sí, soy yo») con otra cédula: la anterior se va y el formulario no trae sus datos (H3)', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  const prev = p423Guardar();
  let r, viejo;
  try {
    r = await k07AltaSoyYo();
    /* ⚠️ discriminador · sin `cambiarDePersona` */
    viejo = await k07AltaSoyYo({ sabotaje: () => k07Sabotear('cambiarDePersona', [['if (!ant || !nue || ant === nue) return false;', 'return false;']]) });
  } finally { p423Restaurar(prev); }
  PRUEBAS.cierto(r.encontro, 'guarda · la nómina del `.gs` real la encontró por la cédula · ' + JSON.stringify(r.e.resp.filter(x => x.action === 'nomina_confirmar')));
  PRUEBAS.igual(r.e.confirmados.length, 0, 'sin confirmación (diseño, §8.3)');
  PRUEBAS.igual(r.cerrados.sort(), ['hseq', 'med', 'persona', 'sup'], '🔒 se cierra lo de la anterior');
  PRUEBAS.igual((r.perfil.cedula || '').replace(/\D/g, ''), K07_INES[1], 'el perfil es el de quien entró');
  PRUEBAS.igual([r.llegada && r.llegada.destino, r.llegada && r.llegada.alta, r.llegada && r.llegada.nueva], ['datos', true, true], 'y sigue en el formulario, como alta');
  PRUEBAS.igual(r.form.filter(v => [K07_ROSA.telefono, K07_ROSA.edad, K07_ROSA.email, K07_ROSA.id_piloto].indexOf(v) >= 0), [],
    '🔴 H3 · sin el teléfono, la edad, el correo ni el número de piloto de la anterior · ' + JSON.stringify(r.form));
  PRUEBAS.cierto(viejo.form.some(v => [K07_ROSA.telefono, K07_ROSA.edad, K07_ROSA.email, K07_ROSA.id_piloto].indexOf(v) >= 0),
    '⚠️ discriminador · sin `cambiarDePersona`, el formulario mostraba datos de la anterior · ' + JSON.stringify(viejo.form));
});

/* ═══ 5 · LAS COLAS ═══════════════════════════════════════════════════════════════════════════════════════════════════════ */

PRUEBAS.caso('🔴 K07 · lo que la anterior dejó sin enviar sale UNA vez y con su nombre, aunque haya entrado otra persona', async () => {
  /* R19 · `reporteEnviar` arma el cuerpo con el nombre de quien lo escribió y `empEncolar` lo guarda así; `empFlush` lo manda tal cual.
     `cambiarDePersona` no manda las colas de la persona: el arranque las manda después de recargar. Mandarlas antes con `keepalive`
     las mandaba dos veces cuando la recarga llegaba antes de la respuesta (el discriminador). */
  const prev = p423Guardar();
  const correr = async (sabotaje) => {
    const volver = sabotaje ? sabotaje() : null;
    let fase = 0;
    const e = k07Espiar({ fallar: q => q.action === 'reporte_guardar' && fase === 0, colgar: q => q.action === 'reporte_guardar' && fase === 1 });
    try {
      k07Sembrar();
      localStorage.removeItem(K_EMP_COLA);
      reporteEnviar('malestar', 'k07');                       // sin red: queda en la cola
      await k07Tic(60);
      const enCola = Object.values(JSON.parse(localStorage.getItem(K_EMP_COLA) || '{}'));
      fase = 1;
      const n0 = e.pedidos.filter(q => q.action === 'reporte_guardar').length;
      const cambio = cambiarDePersona('99887766');            // entra otra persona
      await k07Tic(40);
      const enCambio = e.pedidos.filter(q => q.action === 'reporte_guardar').length - n0;
      /* la recarga: la memoria de «en vuelo» se pierde, y el arranque manda la cola */
      Object.keys(_empEnVuelo).forEach(k => { delete _empEnVuelo[k]; });
      fase = 2;
      empFlush();
      await k07Tic(80);
      const enviados = e.pedidos.filter(q => q.action === 'reporte_guardar').slice(n0);
      return { enCola: enCola.map(x => x.payload && x.payload.persona), cambio, enCambio,
               enviados: enviados.map(q => q.persona), queda: Object.keys(JSON.parse(localStorage.getItem(K_EMP_COLA) || '{}')).length };
    } finally { if (volver) volver(); e.restaurar(); k07Limpiar(); }
  };
  let hoy, sab;
  try {
    hoy = await correr();
    sab = await correr(() => k07Sabotear('cambiarDePersona', [['  try { gestPush(true); } catch(e){}', '  try { empFlush(true); } catch(e){}\n  try { gestPush(true); } catch(e){}']]));
  } finally { p423Restaurar(prev); }
  PRUEBAS.igual(hoy.enCola, [K07_ROSA.nombre], 'guarda · el reporte quedó en la cola, con el nombre de Rosa');
  PRUEBAS.igual([hoy.cambio, hoy.enCambio], [true, 0], 'el cambio de persona no lo manda');
  PRUEBAS.igual(hoy.enviados, [K07_ROSA.nombre], '🔴 sale una vez, con el nombre de quien lo escribió');
  PRUEBAS.igual(hoy.queda, 0, 'y la cola queda vacía');
  PRUEBAS.igual(sab.enviados, [K07_ROSA.nombre, K07_ROSA.nombre], '⚠️ discriminador · mandándolo en el cambio, salía dos veces');
});

/* ═══ 6 · LA PORTADA EN LA ENTRADA ═══════════════════════════════════════════════════════════════════════════════════════ */

PRUEBAS.caso('🔴 K07 · en la entrada: «Entrar como» vuelve sin contraseña; «Ingresar con otra persona» va a la nómina y deja la marca', async () => {
  const prev = p423Guardar(), lang = localStorage.getItem(K_LANG);
  const e = k07Espiar();
  try {
    k07Sembrar();
    localStorage.setItem(K_EN_ENTRADA, '1');
    splashMostrar();
    const como = document.getElementById('splashEntrarComo');
    PRUEBAS.igual(como.textContent, t('entrar_como_n', { nombre: K07_ROSA.nombre }), 'el botón dice a quién');
    splashCambiarIdioma();
    PRUEBAS.igual(como.textContent, t('entrar_como_n', { nombre: K07_ROSA.nombre }), 'y cambia con el idioma (R14)');
    PRUEBAS.cierto(/Sign in as/.test(como.textContent), '   en inglés · ' + como.textContent);
    splashCambiarIdioma();
    /* DISCRIMINADOR · el nombre armado lo repinta `splashEntradaPintar`, que llama `splashCambiarIdioma`: sin esa línea, no cambia */
    const volverIdioma = k07Sabotear('splashCambiarIdioma', [['try { splashEntradaPintar(); } catch(e){}', '']]);
    try { splashCambiarIdioma(); } finally { volverIdioma(); }
    PRUEBAS.falso(/Sign in as/.test(como.textContent), 'DISCRIMINADOR · sin `splashEntradaPintar` en `splashCambiarIdioma`, el botón no cambia de idioma');
    splashCambiarIdioma();   // y vuelve al español con la de verdad
    /* «Ingresar con otra persona»: la nómina, no el carrusel (que con el perfil completo la dejaría adentro como Rosa) */
    document.getElementById('splashOtraPersona').click();
    PRUEBAS.cierto(document.getElementById('nominaOv').classList.contains('show'), '«Ingresar con otra persona» abre la nómina');
    PRUEBAS.falso(document.getElementById('carruselOv') && document.getElementById('carruselOv').classList.contains('show'), 'y no el carrusel');
    PRUEBAS.igual(localStorage.getItem(K_EN_ENTRADA), '1', 'la marca sigue: si vuelve atrás, sigue en la entrada');
    nominaCerrar();
    /* DISCRIMINADOR · lo da la rama de la entrada de `splashIngresar`: sin ella, con el perfil completo de Rosa, la nómina no se abre */
    splashMostrar();
    const volverIngresar = k07Sabotear('splashIngresar', [['if (enLaEntrada()){ splashCerrarUI(); nominaAbrir(); return; }', '']]);
    try { document.getElementById('splashOtraPersona').click(); } finally { volverIngresar(); }
    PRUEBAS.falso(document.getElementById('nominaOv').classList.contains('show'), 'DISCRIMINADOR · sin la rama de la entrada de `splashIngresar`, no abre la nómina');
    try { nominaCerrar(); } catch (x) {}
    /* «Entrar como {nombre}» */
    splashMostrar();
    const n0 = [e.pedidos.length, e.confirmados.length, e.recargas];
    como.click();
    PRUEBAS.igual([localStorage.getItem(K_EN_ENTRADA), e.recargas - n0[2], e.pedidos.length - n0[0], e.confirmados.length - n0[1]], [null, 1, 0, 0],
      '«Entrar como» quita la marca y recarga, sin pedir nada ni confirmar · pedidos: ' + e.pedidos.slice(n0[0]).map(q => q.action).join(','));
    PRUEBAS.igual(k07Llegada(), { destino:'app', aviso:'', nueva:false, alta:false }, 'a su app, como la misma persona');
    PRUEBAS.igual([!!localStorage.getItem(K_SES_PERSONA), !!localStorage.getItem(K_DASH_CREDS)], [true, true], 'con sus sesiones intactas');
    /* DISCRIMINADOR · la marca la quita `splashEntrarComo`: sin esa línea, queda puesta y el arranque siguiente volvería a la entrada */
    localStorage.setItem(K_EN_ENTRADA, '1');
    try { sessionStorage.removeItem(K_LLEGADA); } catch (x) {}
    splashMostrar();
    const volverComo = k07Sabotear('splashEntrarComo', [['try { localStorage.removeItem(K_EN_ENTRADA); } catch(e){}', '']]);
    try { como.click(); } finally { volverComo(); }
    PRUEBAS.igual(localStorage.getItem(K_EN_ENTRADA), '1', 'DISCRIMINADOR · sin esa línea de `splashEntrarComo`, la marca queda');
  } finally {
    e.restaurar(); k07Limpiar();
    try { document.getElementById('splashOv').classList.remove('show'); splashAnimFrenar(); } catch (x) {}
    p423Restaurar(prev);
    if (lang == null) localStorage.removeItem(K_LANG); else localStorage.setItem(K_LANG, lang);
    try { aplicarIdioma(); } catch (x) {}
  }
});

PRUEBAS.caso('K07 · Más: «Cerrar sesión de administrador» es una fila de «Sesión», con la misma forma, y sólo con el administrador (V13)', () => {
  const prev = p423Guardar();
  try {
    k07Sembrar(true);
    try { sessionStorage.removeItem(K_ADM_OK); } catch (e) {}
    mostrarVista('mas');
    const fila = document.getElementById('masAdmSalir'), salir = document.querySelector('#viewMas .mas-item--salir[onclick="salidaAbrir()"]');
    PRUEBAS.igual(getComputedStyle(fila).display, 'none', 'sin administrador, no está');
    localStorage.setItem(K_DASH_CREDS_ADM, JSON.stringify({ usuario:'*', token:K07_TOK.adm }));
    mostrarVista('inicio'); mostrarVista('mas');
    PRUEBAS.cierto(getComputedStyle(fila).display !== 'none', 'con la sesión de administrador, está');
    const a = fila.getBoundingClientRect(), b = salir.getBoundingClientRect();
    PRUEBAS.igual([Math.round(a.left), Math.round(a.width)], [Math.round(b.left), Math.round(b.width)], 'alineada con «Cerrar sesión»: misma izquierda y mismo ancho');
    PRUEBAS.igual(fila.querySelector('.tt').textContent, t('adm_salir'), 'y dice lo mismo que la salida del visor (`#visorSalir`)');
    PRUEBAS.falso(!!document.querySelector('#admPanel .cancel-btn[onclick="admSalir()"]'), 'el botón de la tarjeta de administración ya no está');
    /* R25 · y se va cuando el administrador sale desde el VISOR o el portal (`admRetirar` / `portalOlvidarDispositivo` → `admOlvidarAca`),
       con Más detrás: hasta acá quedaba a la vista hasta volver a pintar Más. Lo da `masSalidasPintar` dentro de `admOlvidarAca`. */
    const oF = window.fetch; window.fetch = () => new Promise(() => {});   // el `sesion_cerrar` del administrador no sale
    try {
      const volver = k07Sabotear('admOlvidarAca', [['try { masSalidasPintar(); } catch(e){}', '']]);
      try { admRetirar(); } finally { volver(); }
      PRUEBAS.cierto(getComputedStyle(fila).display !== 'none', 'DISCRIMINADOR · sin esa línea de `admOlvidarAca`, la fila queda a la vista');
      localStorage.setItem(K_DASH_CREDS_ADM, JSON.stringify({ usuario:'*', token:K07_TOK.adm }));
      admRetirar();
      PRUEBAS.igual(getComputedStyle(fila).display, 'none', 'al salir el administrador desde el visor, la fila se va sin volver a pintar Más');
    } finally { window.fetch = oF; }
  } finally { k07Limpiar(); p423Restaurar(prev); }
});

/* ═══ 7 · LO QUE ENCONTRÓ EL VERIFICADOR (V1 = H3, V2, V3, H1) ════════════════════════════════════════════════════════════
   Cada caso reproduce el hallazgo por el camino real y lleva su discriminador: el código de antes, puesto en una copia de la función. */

/* ── V1 = H3 · el plan del ciclo de la empresa anterior ── el mundo del verificador: Inés (Helitec, con plan de 480) y Luis (Otra Empresa,
   sin plan: su forma dice 720), con el `.gs` real en el emulador. */
const K07V_LUIS = ['Luis Prueba Otraempresa', '51515151'];
const K07V_PLAN_H = { traslado: 60, jornada: 480, regreso: 60, descanso: 600 };
const K07V_REG_CAB = ['Fecha de registro', 'Última actualización', 'Nombre', 'Email', 'Cédula', 'ID Piloto', '¿Piloto?', '¿Supervisor?',
  'Empresa', 'Departamento', 'Cargo', 'Sexo', 'Edad', 'Teléfono', 'Dispositivo', 'Modelo', 'Sistema', 'Navegador', 'App instalada',
  'Idioma', 'Zona horaria', 'Pantalla', 'User-Agent', '¿Servicio médico?'];
function k07vReg(nombre, ced, emp){ const f = new Array(K07V_REG_CAB.length).fill(''); f[0] = '01/10/2026 10:00'; f[1] = f[0]; f[2] = nombre; f[3] = 'x@ejemplo.com'; f[4] = ced; f[8] = emp; return f; }
function k07vMundoDosEmpresas(){
  const nomI = ['Helitec', K07_INES[0], K07_INES[1], 'Operaciones', 'Piloto', 'Femenino', '41', '04141111111', 'ines@ejemplo.com', 'No', '', 'empleado', '3'];
  const nomL = ['Otra Empresa', K07V_LUIS[0], K07V_LUIS[1], 'Operaciones', 'Piloto', 'Masculino', '44', '04142222222', 'luis@ejemplo.com', 'No', '', 'empleado', '3'];
  const hojas = Object.assign(p391Hojas({ nomina: [nomI, nomL] }), {
    'Registrados Fatiga': [K07V_REG_CAB, k07vReg(K07_INES[0], K07_INES[1], 'Helitec'), k07vReg(K07V_LUIS[0], K07V_LUIS[1], 'Otra Empresa')],
    'Config Empresa': [['Empresa', 'Clave', 'Valor'], ['Helitec', 'cicloPlan', JSON.stringify(K07V_PLAN_H)]],
    'Credenciales': [['Empresa', 'Cedula', 'Usuario', 'Hash', 'Sal', 'Iteraciones', 'Algoritmo', 'Rol', 'Estado', 'Creada', 'UltimoAcceso']],
    'Tareas': [['Empresa', 'ID', 'Cedula', 'Persona', 'Origen', 'Titulo', 'Detalle', 'Vence', 'Estado', 'Creada', 'Actualizada', 'CreadaPor']]
  });
  const env = GS.crearEntorno(hojas);
  const a = GS.cargarGs(CTX.gs, env, ['doGet', 'doPost', 'accionCredencialCrear']);
  const c = r => JSON.parse(r.getContent());
  return { get: q => c(a.doGet({ parameter: Object.assign({}, q) })), post: q => c(a.doPost({ postData: { contents: JSON.stringify(q) }, parameter: {} })),
    crearLuis: tel => c(a.accionCredencialCrear({ empresa: 'Otra Empresa', cedula: K07V_LUIS[1], usuario: K07V_LUIS[0], pass: K07_CLAVE, dispositivoId: tel })),
    op: () => env.__libro.getSheetByName('Operacional').getDataRange().getValues() };
}
async function k07vPlanTrasLogin(modo){
  const w = k07vMundoDosEmpresas();
  CTX.resetear({ nombre: K07_INES[0], cedula: K07_INES[1], empresa: 'Helitec', departamento: 'Operaciones', cargo: 'Piloto', sexo: 'Femenino',
                 edad: '41', telefono: '04141111111', email: 'ines@ejemplo.com', esPiloto: false });
  const cred = w.crearLuis(dispositivoId());
  const e = k07Espiar({ ruta: k07Ruta(w) });
  /* discriminador: la clave vuelve a la capa del teléfono, como estaba */
  const volver = modo === 'antes' ? k07Sabotear('sesionClavesPersona', [['    K_CICLO_PLAN,\n', '']]) : null;
  const r = { modo, cred: !!(cred && cred.ok) };
  try {
    TAREAS.cargando = false; TAREAS._enVuelo = null;
    await tareasCargar();                                     // el arranque de Inés: su `tareas_mias` trae el plan de Helitec
    r.planInes = JSON.parse(localStorage.getItem(K_CICLO_PLAN) || 'null');
    if (modo === 'borrar') sesionClavesBorrar().forEach(k => localStorage.removeItem(k));   // control: «Borrar este teléfono» antes
    lgnAbrir(null, 'Otra Empresa', K07V_LUIS[1]);
    await k07Tic(60);
    document.getElementById('lgnCed').value = K07V_LUIS[1];
    document.getElementById('lgnPass').value = K07_CLAVE;
    document.getElementById('lgnForm').requestSubmit();
    await k07Esp(() => e.recargas > 0 || e.toasts.indexOf(t('lgn_listo')) >= 0, 4000);
    await k07Tic(150);
    r.login = e.resp.filter(x => x.action === 'login').map(x => x.ok ? 'ok' : x.motivo);
    r.recargas = e.recargas;
    r.perfil = [(getProfile() || {}).nombre, (getProfile() || {}).empresa];
    /* lo que hace el arranque de la página nueva: pedir sus tareas, y después marca la salida de su casa */
    try { window._personaLlegada = undefined; sessionStorage.removeItem(K_LLEGADA); } catch (x) {}
    TAREAS.cargando = false; TAREAS._enVuelo = null;
    await tareasCargar();
    r.respLuis = (e.resp.filter(x => x.action === 'tareas_mias').slice(-1)[0] || {}).ok;
    const f0 = w.op().length;
    enviarOperacional('salida_casa');
    await k07Esp(() => w.op().length > f0, 3000);
    const filas = w.op(), cab = filas[0], ult = filas.length > f0 ? filas[filas.length - 1] : null;
    r.fila = ult ? { persona: ult[cab.indexOf('Persona')], empresa: ult[cab.indexOf('Empresa')], jornada: JSON.parse(ult[cab.indexOf('Plan')] || '{}').jornada } : null;
  } finally { if (volver) volver(); e.restaurar(); try { lgnCerrarUI(true); } catch (x) {} k07Limpiar(); }
  return r;
}
PRUEBAS.caso('🔴 K07 · V1 · tras el login de otra cédula de OTRA empresa, su fila de Operacional lleva el plan de su forma, no el de la empresa anterior', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(false, 'sin .gs'); return; }
  const prev = p423Guardar();
  let hoy, borrar, antes;
  try { hoy = await k07vPlanTrasLogin('hoy'); borrar = await k07vPlanTrasLogin('borrar'); antes = await k07vPlanTrasLogin('antes'); }
  finally { p423Restaurar(prev); }
  PRUEBAS.igual([hoy.cred, hoy.planInes], [true, K07V_PLAN_H], 'guarda · Inés (Helitec) recibió el plan de su empresa por `tareas_mias`, contra el `.gs` real');
  PRUEBAS.igual([hoy.login, hoy.recargas, hoy.perfil, hoy.respLuis], [['ok'], 1, [K07V_LUIS[0], 'Otra Empresa'], true],
    'guarda · Luis entró por el login (cambio de persona, una recarga) y sus tareas contestaron');
  PRUEBAS.igual(hoy.fila, { persona: K07V_LUIS[0], empresa: 'Otra Empresa', jornada: 720 }, '🔒 la fila de Luis congela la jornada de su forma (720), no los 480 de Helitec');
  PRUEBAS.igual(borrar.fila && borrar.fila.jornada, 720, 'control · con «Borrar este teléfono» antes del login, la misma jornada');
  PRUEBAS.igual(antes.fila && antes.fila.jornada, 480, '⚠️ discriminador · con `K_CICLO_PLAN` fuera de la capa de la persona (como antes), sale el plan de Helitec');
});

/* ── V2 · la espera de la recarga ── `personaRecargar` de VERDAD (la fuente servida), con `location.reload()` cambiado por un contador;
   la fuente se lee ANTES de poner el espía. Un envío de la cola (`enviarOperacional`) queda colgado hasta `soltar()`. */
async function k07vRecargaReal(){
  const src = await (await fetch('/index.html?k07v=' + Date.now())).text();
  const i = src.indexOf('function personaRecargar(alCancelar){'), j = src.indexOf('\n}\n', i);
  if (i < 0 || j < 0) throw new Error('k07v: `personaRecargar` no está en la fuente servida');
  const fn = src.slice(i, j + 2);
  if (fn.split('location.reload();').length !== 2) throw new Error('k07v: `location.reload()` no está una vez');
  const antes = window.personaRecargar;
  window.__k07vRecargas = 0;
  (0, eval)(fn.replace('location.reload();', 'window.__k07vRecargas++;'));
  if (window.personaRecargar === antes) throw new Error('k07v: no se puso la recarga real');
  return () => { window.personaRecargar = antes; try { _personaRecarga = null; } catch (e) {} };
}
function k07vColgarCola(){
  const o = { fetch: window.fetch, fcr: window.fetchConReloj };
  const est = { colgados: [] };
  const ok = () => new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json' } });
  const atender = (url) => {
    if (/[?&]action=operacional_guardar/.test(String(url))) return new Promise(res => est.colgados.push(() => res(ok())));
    return Promise.resolve(ok());
  };
  window.fetch = atender; window.fetchConReloj = atender;
  est.soltar = () => { const xs = est.colgados.splice(0); xs.forEach(f => f()); return xs.length; };
  est.restaurar = () => { est.soltar(); window.fetch = o.fetch; window.fetchConReloj = o.fcr; };
  return est;
}
function k07vSoltarTodo(){
  try { _personaRecarga = null; } catch (e) {}
  try { versionTapar(false); } catch (e) {}
  try { document.body.classList.remove('abriendo'); } catch (e) {}
  window.__k07vRecargas = 0;
}
PRUEBAS.caso('🔴 K07 · V2 · «Salir a la entrada» con un envío en vuelo: «Cancelar», ✕ y «atrás» sueltan la recarga y la persona sigue en la app', async () => {
  const prev = p423Guardar();
  const volverR = await k07vRecargaReal();
  const correr = async (cancelar, sabotaje) => {
    const c = k07vColgarCola();
    const volverS = sabotaje ? sabotaje() : null;
    try {
      k07Sembrar();
      localStorage.removeItem(K_PENDING); localStorage.removeItem(K_EMP_COLA);
      enviarOperacional('salida_casa');                      // lo que hace «Salir de casa»: queda en vuelo
      await k07Tic(60);
      const r = { vuelo: enviosEnVuelo() };
      salidaAbrir();
      const btn = document.getElementById('salidaEntrada');
      btn.click();
      await k07Tic(700);
      Object.assign(r, { esperando: window.__k07vRecargas, marcaAlSalir: localStorage.getItem(K_EN_ENTRADA), girando: btn.disabled });
      if (cancelar) cancelar();
      await k07Tic(60);
      Object.assign(r, { hoja: document.getElementById('salidaOv').classList.contains('show'), marcaAlCancelar: localStorage.getItem(K_EN_ENTRADA),
                         girandoAlCancelar: btn.disabled });
      c.soltar();
      await k07Esp(() => enviosEnVuelo() === 0, 3000);
      await k07Tic(700);
      Object.assign(r, { recargas: window.__k07vRecargas, marca: localStorage.getItem(K_EN_ENTRADA), tapa: document.body.classList.contains('abriendo') });
      return r;
    } finally { if (volverS) volverS(); c.restaurar(); k07vSoltarTodo(); k07Limpiar(); }
  };
  let can, x, atras, sin, sab;
  try {
    can = await correr(() => document.querySelector('#salidaOv .cancel-btn').click());
    x = await correr(() => document.querySelector('#salidaOv .portal-x').click());
    atras = await correr(() => silvaAtras());
    sin = await correr(null);   // control: sin cancelar
    sab = await correr(() => document.querySelector('#salidaOv .cancel-btn').click(),
      () => k07Sabotear('salidaCerrar', [['try { personaRecargaCancelar(); } catch(e){} ', '']]));
  } finally { volverR(); p423Restaurar(prev); }
  PRUEBAS.igual([can.vuelo > 0, can.esperando, can.marcaAlSalir, can.girando], [true, 0, '1', true],
    'guarda · con el envío colgado, la recarga espera: la marca puesta y el botón girando');
  [['«Cancelar»', can], ['✕', x], ['«atrás»', atras]].forEach(par => PRUEBAS.igual(
    [par[1].hoja, par[1].marcaAlCancelar, par[1].girandoAlCancelar, par[1].recargas, par[1].marca, par[1].tapa], [false, null, false, 0, null, false],
    '🔒 ' + par[0] + ' suelta la recarga: la hoja se cierra, la marca se va, el botón queda libre y, al terminar el envío, no recarga'));
  PRUEBAS.igual([sin.recargas, sin.marca, sin.tapa], [1, '1', false], 'control · sin cancelar, recarga una vez al terminar el envío, con la marca y sin tapa');
  PRUEBAS.igual([sab.recargas, sab.marca], [1, '1'], '⚠️ discriminador · sin soltarla en `salidaCerrar` (como antes), «Cancelar» cierra la hoja y la recarga llega igual');
});
PRUEBAS.caso('🔴 K07 · V2 · «Entrar como…» con un envío en vuelo: la tapa de la apertura toma los toques hasta la recarga, y nada la suelta', async () => {
  const prev = p423Guardar();
  const volverR = await k07vRecargaReal();
  const correr = async (sabotaje) => {
    const c = k07vColgarCola();
    const volverS = sabotaje ? sabotaje() : null;
    try {
      k07Sembrar();
      localStorage.removeItem(K_PENDING); localStorage.removeItem(K_EMP_COLA);
      localStorage.setItem(K_EN_ENTRADA, '1');
      enviarOperacional('salida_casa');
      await k07Tic(60);
      splashMostrar();
      await k07Tic(60);
      const otra = document.getElementById('splashOtraPersona'), rc = otra.getBoundingClientRect();
      const px = rc.left + rc.width / 2, py = rc.top + rc.height / 2;
      const donde = () => { const el = document.elementFromPoint(px, py); return !el ? null : (el.closest('#preCarga') ? 'tapa' : (el.closest('#splashOtraPersona') ? 'otra' : (el.id || el.tagName))); };
      const r = { vuelo: enviosEnVuelo(), antes: donde() };
      document.getElementById('splashEntrarComo').click();
      await k07Tic(400);
      Object.assign(r, { durante: donde(), esperando: window.__k07vRecargas, cancelada: personaRecargaCancelar() });
      versionTapar(false);                                    // lo que hace volver a la app (`versionAlVolver`) o el seguro de 9 s
      await k07Tic(400);
      r.trasDestapar = donde();
      c.soltar();
      await k07Esp(() => enviosEnVuelo() === 0, 3000);
      await k07Tic(700);
      Object.assign(r, { recargas: window.__k07vRecargas, llegada: (k07Llegada() || {}).destino || null });
      return r;
    } finally { if (volverS) volverS(); c.restaurar(); k07vSoltarTodo(); try { splashCerrarUI(); } catch (e) {} k07Limpiar(); }
  };
  let hoy, sab;
  try {
    hoy = await correr(null);
    sab = await correr(() => k07Sabotear('personaRecargar', [["if (!yo.alCancelar){ try { document.body.classList.add('abriendo'); } catch(e){} }", '']]));
  } finally { volverR(); p423Restaurar(prev); }
  PRUEBAS.igual([hoy.vuelo > 0, hoy.antes], [true, 'otra'], 'guarda · con el envío colgado, en la entrada, el toque cae en «Ingresar con otra persona»');
  PRUEBAS.igual([hoy.durante, hoy.esperando, hoy.cancelada, hoy.trasDestapar], ['tapa', 0, false, 'tapa'],
    '🔒 tras «Entrar como…», el mismo toque cae en la tapa mientras espera, no se puede soltar, y vuelve si otro la saca');
  PRUEBAS.igual([hoy.recargas, hoy.llegada], [1, 'app'], 'y al terminar el envío recarga una vez, hacia la app');
  PRUEBAS.igual([sab.durante, sab.recargas], ['otra', 1], '⚠️ discriminador · sin la tapa (como antes), durante la espera se toca «Ingresar con otra persona» y la recarga llega igual');
});

/* ── V3 · el login que se abre desde la entrada ── */
PRUEBAS.caso('🔴 K07 · V3 · desde la entrada, «Ya me había registrado» abre el login sin la cédula de la persona guardada, con «Otra empresa» y «No tengo contraseña»', () => {
  const prev = p423Guardar();
  const vis = id => { const el = document.getElementById(id); return !!el && getComputedStyle(el).display !== 'none'; };
  const medir = (enEntrada) => {
    try {
      k07Sembrar();
      if (enEntrada) { localStorage.setItem(K_EN_ENTRADA, '1'); splashIngresar(); document.getElementById('nomYaReg').click(); }   // «Ingresar con otra persona» → la nómina → «Ya me había registrado»
      else lgnAbrir();                                        // la persona en su app, con la sesión vencida (`misSincronizar`)
      const r = { login: document.getElementById('loginOv').classList.contains('show'), empresa: document.getElementById('lgnEmpresa').textContent,
                  ced: document.getElementById('lgnCed').value, otra: vis('lgnOtraEmpresa'), sinClave: vis('lgnSinClave') };
      if (enEntrada) { lgnOtraEmpresa(); r.trasOtra = [document.getElementById('loginOv').classList.contains('show'), document.getElementById('nominaOv').classList.contains('show')]; }
      return r;
    } finally { try { lgnCerrarUI(true); } catch (e) {} try { splashCerrarUI(); } catch (e) {} k07Limpiar(); }
  };
  let hoy, app, antes;
  try {
    hoy = medir(true);
    app = medir(false);
    const v = [k07Sabotear('lgnAbrirDesdeAlta', [['(p && !enLaEntrada() && p.cedula)', '(p && p.cedula)']]),
               k07Sabotear('lgnAbrir', [['(p && !enLaEntrada() && p.cedula)', '(p && p.cedula)']]),
               /* K08 · la condición del enlace se mudó a `lgnSinClaveModo` (§8.5): sin la entrada, con el administrador en el teléfono
                  (`k07Sembrar`) el enlace no se ofrece, como antes de K07 con el perfil completo */
               k07Sabotear('lgnSinClaveModo', [[' || enLaEntrada()', '']]),
               k07Sabotear('lgnOtraEmpresaSePuede', [[' || enLaEntrada()', '']])];
    try { antes = medir(true); } finally { v.reverse().forEach(f => f()); }
  } finally { p423Restaurar(prev); }
  PRUEBAS.igual([hoy.login, hoy.empresa], [true, 'Helitec'], 'guarda · se abre el login, con la empresa de la persona guardada para empezar');
  PRUEBAS.igual([hoy.ced, hoy.otra, hoy.sinClave], ['', true, true], '🔒 sin su cédula, y con «Otra empresa» y «No tengo contraseña» a la vista');
  PRUEBAS.igual(hoy.trasOtra, [false, true], '«Otra empresa» cierra el login y abre la nómina (el paso del código)');
  PRUEBAS.igual([app.ced, app.otra, app.sinClave], [K07_ROSA.cedula, false, false], 'control · en su app (no en la entrada), el login sigue siendo el suyo (P142, P166)');
  PRUEBAS.igual([antes.ced, antes.otra, antes.sinClave], [K07_ROSA.cedula, false, false], '⚠️ discriminador · con el código de antes, en la entrada se abría con la cédula de Rosa y sin salida');
});

/* ── H1 · lo que llega para la anterior después del cambio ── los dos pedidos del arranque de Rosa (`tareas_mias`, `empleado`) quedan
   RETENIDOS hasta `soltar()`; lo demás va al `.gs` real (`k07Ruta`). Datos inventados. */
const K07V_ROSA_TAREAS = { ok: true, tareas: [{ id: 'k07v-t1', titulo: 'Cita de Rosa con el servicio médico', estado: 'pendiente', origen: 'medico' }], pendientes: 1,
  determinacion: { nivel: 'alto', medico: 'Dra. Prueba Kv', vigenciaHasta: '2099-01-01T00:00:00Z' }, cicloPlan: null, cicloPlanPropio: null, zonaOp: '',
  rolNomina: 'supervisor', rolesNomina: ['supervisor'] };
function k07vRosaEmpleado(){
  return { ok: true, registros: [{ fecha: todayStr(), kss: 8, estres: 9, ansiedad: 7, fatiga: 8, confiable: true, k07vDe: 'rosa' }], pvt: [], referencia: null,
           metricas: [], operacional: [{ iso: new Date().toISOString(), evento: 'salida_casa', persona: K07_ROSA.nombre, k07vDe: 'rosa' }] };
}
function k07vRetener(w, opc){
  opc = opc || {};
  const dig = x => String(x || '').replace(/\D/g, '');
  const o = { fetch: window.fetch, fcr: window.fetchConReloj, confirm: window.confirm, toast: window.showToast, recargar: window.personaRecargar };
  const est = { retenidos: [], recargas: 0, cerrados: [] };
  const ruta = k07Ruta(w);
  const atender = (url, op) => {
    let q = {};
    try { q = (op && op.body) ? JSON.parse(op.body) : Object.fromEntries(new URL(String(url), location.href).searchParams); } catch (e) {}
    const resp = r => ({ ok: true, json: () => Promise.resolve(r) });
    if (q.action === 'sesion_cerrar') { est.cerrados.push(q.token); return Promise.resolve(resp({ ok: true })); }
    if ((q.action === 'tareas_mias' || q.action === 'empleado') && dig(q.cedula) === dig(K07_ROSA.cedula))
      return new Promise(res => est.retenidos.push(() => res(resp(q.action === 'tareas_mias' ? K07V_ROSA_TAREAS : (opc.rosaEmpleado || k07vRosaEmpleado())))));
    let r = { ok: true };
    try { r = ruta(q, !(op && op.body)); } catch (e) { r = { ok: false, error: String(e) }; }
    return Promise.resolve(resp(r));
  };
  window.fetch = atender; window.fetchConReloj = atender;
  window.confirm = () => true; window.showToast = () => {};
  window.personaRecargar = () => { est.recargas++; };
  est.soltar = () => { const xs = est.retenidos.splice(0); xs.forEach(f => f()); return xs.length; };
  est.restaurar = () => { window.fetch = o.fetch; window.fetchConReloj = o.fcr; window.confirm = o.confirm; window.showToast = o.toast; window.personaRecargar = o.recargar; };
  return est;
}
function k07vArranqueDeRosa(){
  TAREAS.lista = []; TAREAS.cargando = false; TAREAS._enVuelo = null; TAREAS.determinacion = null; TAREAS.pendientes = 0;
  try { _misSincronizando = false; _misSincEnVuelo = null; } catch (e) {}
  tareasCargar(); misSincronizar();                           // lo que hace `tareasArranque` al abrir la app con el perfil de Rosa
}
function k07vLeer(){
  const c = JSON.parse(localStorage.getItem(K_TAREAS_CACHE) || 'null');
  return { cache: c ? c.persona : null, leer: !!tareasCacheLeer(), det: (c && c.determinacion) ? c.determinacion.nivel : null,
           rol: JSON.stringify([(getProfile() || {}).rol || null, (getProfile() || {}).rolesNomina || null]), misRosa: misDatos().registros.filter(x => x.k07vDe === 'rosa').length,
           ciclo: (localStorage.getItem(K_CICLO_SRV) || '').indexOf('"k07vDe":"rosa"') >= 0,
           ses: String((JSON.parse(localStorage.getItem(K_SES_PERSONA) || 'null') || {}).cedula || '').replace(/\D/g, '') || null,
           login: document.getElementById('loginOv').classList.contains('show') };
}
/* La puerta del login (`lgnAplicarEntrada`), con las respuestas de Rosa soltadas DESPUÉS del cambio (`tarde`) o ANTES (control). */
async function k07vLoginTarde(tarde, opc){
  const w = p432Mundo();
  k07Sembrar();
  w.crear(dispositivoId());
  const e = k07vRetener(w, opc);
  try {
    k07vArranqueDeRosa();
    await k07Tic(40);
    const salieron = e.retenidos.length;
    if (!tarde) { e.soltar(); await k07Tic(250); try { lgnCerrarUI(true); } catch (x) {} }
    lgnAbrir(null, 'Helitec', K07_INES[1]);
    await k07Tic(60);
    document.getElementById('lgnCed').value = K07_INES[1];
    document.getElementById('lgnPass').value = K07_CLAVE;
    document.getElementById('lgnForm').requestSubmit();
    await k07Esp(() => e.recargas > 0, 6000);
    if (tarde) { e.soltar(); await k07Tic(300); }
    return Object.assign(k07vLeer(), { salieron, recargas: e.recargas, perfil: (getProfile() || {}).nombre });
  } finally { e.restaurar(); try { lgnCerrarUI(true); } catch (x) {} k07Limpiar(); }
}
/* La puerta del administrador («Entrar como…» a Pedro, `admAtajoIr`), la del teléfono que abre como administrador (ADR 025). */
async function k07vAtajoTarde(){
  const w = p432MundoAdmin();
  k07Sembrar();
  const params = { action: 'supervisor', usuario: '*', empresa: '*', pass: K07_ADMIN };
  const pay = w.post(Object.assign({ dispositivoId: dispositivoId() }, params));
  const e = k07vRetener(w);
  const ov = document.getElementById('portalOverlay'), dash = document.getElementById('portalDash'), dAntes = dash.style.display, dashAntes = DASH;
  try {
    k07vArranqueDeRosa();
    await k07Tic(40);
    ov.classList.add('show'); dash.style.display = '';
    onDashData(pay, 'Todas las empresas', params, pay.vista);
    const i = ((DASH && DASH.atajosAdmin) || []).findIndex(a => a.cedula === K07_PEDRO.cedula);
    admAtajosAbrir(); admAtajoIr(i);
    await k07Esp(() => e.recargas > 0, 5000);
    e.soltar(); await k07Tic(300);
    return Object.assign(k07vLeer(), { i, recargas: e.recargas, perfil: (getProfile() || {}).nombre });
  } finally {
    e.restaurar();
    try { admAtajosCerrarUI(); } catch (x) {}
    if (ov.classList.contains('show') || DASH) { try { closePortalUI(); } catch (x) {} }
    try { DASH = dashAntes; } catch (x) {}
    dash.style.display = dAntes; ov.classList.remove('show');
    k07Limpiar();
  }
}
PRUEBAS.caso('🔴 K07 · H1 · lo que el servidor contesta a la anterior después del cambio no queda como de quien entró (login y «Entrar como…»)', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(false, 'sin .gs'); return; }
  const prev = p423Guardar();
  const nec = { rosaEmpleado: { ok: false, motivo: 'necesita_clave', error: 'Entra con tu contraseña' } };
  let tarde, antes, clave, atajo, sab, sabClave;
  try {
    tarde = await k07vLoginTarde(true);
    antes = await k07vLoginTarde(false);                      // control: las respuestas de Rosa llegan ANTES del cambio
    clave = await k07vLoginTarde(true, nec);
    atajo = await k07vAtajoTarde();
    const sabotear = () => k07Sabotear('personaSigue', [['return dig((getProfile() || {}).cedula) === dig(ced);', 'return true;']]);
    let v = sabotear(); try { sab = await k07vLoginTarde(true); } finally { v(); }
    v = sabotear(); try { sabClave = await k07vLoginTarde(true, nec); } finally { v(); }
  } finally { p423Restaurar(prev); }
  const limpio = { cache: null, leer: false, det: null, misRosa: 0, ciclo: false };
  const de = r => ({ cache: r.cache, leer: r.leer, det: r.det, misRosa: r.misRosa, ciclo: r.ciclo });
  PRUEBAS.igual([tarde.salieron, tarde.recargas, tarde.perfil, tarde.ses], [2, 1, K07_INES[0], K07_INES[1]],
    'guarda · los dos pedidos de Rosa salieron, y entró Inés por el login real (una recarga, su sesión guardada)');
  PRUEBAS.igual(de(tarde), limpio, '🔒 llegando después del cambio, ni la caché de tareas, ni la determinación, ni los registros de Rosa quedan como de Inés');
  PRUEBAS.igual(tarde.rol, antes.rol, '🔒 y el rol de Inés es el que tiene sin la respuesta de Rosa (que dice «supervisor»)');
  PRUEBAS.igual(de(antes), limpio, 'control · llegando antes, el cambio lo borra (`cambiarDePersona`)');
  PRUEBAS.igual([clave.ses, clave.login], [K07_INES[1], false], '🔒 un `necesita_clave` de Rosa que llega tarde no le borra a Inés la sesión recién emitida ni le abre el login');
  PRUEBAS.igual([atajo.i >= 0, atajo.recargas, atajo.perfil], [true, 1, K07_PEDRO.nombre], 'guarda · «Entrar como…» real, como Pedro');
  PRUEBAS.igual(de(atajo), limpio, '🔒 por «Entrar como…», lo mismo: nada de Rosa queda como de Pedro');
  PRUEBAS.igual([sab.cache, sab.leer, sab.det, sab.misRosa > 0], [K07_INES[0], true, 'alto', true],
    '⚠️ discriminador · sin `personaSigue` (como antes), la caché de Rosa queda firmada con el nombre de Inés, con su determinación y sus registros');
  PRUEBAS.igual([sabClave.ses, sabClave.login], [null, true], '⚠️ discriminador · y el `necesita_clave` de Rosa le borra a Inés la sesión y le abre el login');
});

/* «Ver todo el historial» de la anterior (`cicloMiHistorialTodo`, el botón del historial del ciclo), con su respuesta soltada después
   del login real de otra persona (`cambio`) o sin cambio (control). La respuesta es la misma en los dos: un fallo sin motivo, que para
   la misma persona es lo que arranca el reintento de P187. El reintento se cuenta, no se deja correr: cada `setTimeout` de 1,2 s que
   vuelve a llamar a `cicloMiHistorialTodo` se anota y no se programa (los demás pasan). Lo encontró la corrida de A0 de esta vuelta: el
   `false` del descarte de H1 arrancaba ese reintento, que seguía 30 s en los casos de otros archivos (P174b y P209 en rojo, por turnos). */
async function k07vHistorialTarde(cambio){
  const w = p432Mundo();
  k07Sembrar();
  w.crear(dispositivoId());
  const e = k07vRetener(w, { rosaEmpleado: { ok: false, error: 'k07 · sin datos' } });
  const oST = window.setTimeout, toasts = [];
  let reintentos = 0;
  window.setTimeout = function (fn, ms){
    if (ms === 1200 && /cicloMiHistorialTodo/.test(String(fn))) { reintentos++; return 0; }
    return oST.apply(window, arguments);
  };
  const btn = document.createElement('button'); btn.type = 'button'; btn.textContent = 'k07'; document.body.appendChild(btn);
  try {
    try { _misSincronizando = false; _misSincEnVuelo = null; } catch (x) {}
    cicloMiHistorialTodo(btn);
    await k07Tic(40);
    const salio = e.retenidos.length, girandoAntes = btn.classList.contains('btn-loading');
    if (cambio){
      lgnAbrir(null, 'Helitec', K07_INES[1]);
      await k07Tic(60);
      document.getElementById('lgnCed').value = K07_INES[1];
      document.getElementById('lgnPass').value = K07_CLAVE;
      document.getElementById('lgnForm').requestSubmit();
      await k07Esp(() => e.recargas > 0, 6000);
    }
    /* sólo los avisos que puede dar el historial (sus tres salidas), y sólo de lo que llega después */
    const delHistorial = ['sin_conexion', 'sin_conexion_reintenta', 'err_generico', 'err_m_crear_clave', 'err_m_baja'].map(k => t(k));
    window.showToast = m => { if (delHistorial.indexOf(String(m)) >= 0) toasts.push(String(m)); };
    e.soltar(); await k07Tic(300);
    return { salio, girandoAntes, recargas: e.recargas, perfil: (getProfile() || {}).nombre, reintentos,
             girando: btn.classList.contains('btn-loading'), dias: _cicloHistDias, avisos: toasts.length };
  } finally {
    window.setTimeout = oST; e.restaurar(); btn.remove();
    try { lgnCerrarUI(true); } catch (x) {}
    try { _cicloHistDias = 0; } catch (x) {}
    k07Limpiar();
  }
}
PRUEBAS.caso('🔴 K07 · H1 · «Ver todo el historial» de la anterior, con la respuesta después del cambio: no arranca el reintento para quien entró y el botón se suelta', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(false, 'sin .gs'); return; }
  const prev = p423Guardar();
  let tarde, igual, sab;
  try {
    tarde = await k07vHistorialTarde(true);
    igual = await k07vHistorialTarde(false);                   // control: la misma persona, el mismo fallo
    const v = k07Sabotear('cicloMiHistorialTodo', [['if (ced && !personaSigue(ced)){ btnSpin(btn, false); _cicloHistDias = 0; return; }', '']]);
    try { sab = await k07vHistorialTarde(true); } finally { v(); }
  } finally { p423Restaurar(prev); }
  PRUEBAS.igual([tarde.salio, tarde.girandoAntes, tarde.recargas, tarde.perfil], [1, true, 1, K07_INES[0]],
    'guarda · el pedido de 400 días salió con Rosa y el botón giraba; entró Inés por el login real (una recarga)');
  PRUEBAS.igual([tarde.reintentos, tarde.girando, tarde.dias, tarde.avisos], [0, false, 0, 0],
    '🔒 la respuesta de Rosa, descartada, no arranca el reintento: el botón se suelta, sin aviso y sin pedir nada para Inés');
  PRUEBAS.igual([igual.salio, igual.reintentos, igual.girando, igual.dias, igual.avisos], [1, 1, true, 400, 0],
    'control · la misma persona con el mismo fallo sí reintenta (P187): el botón sigue girando y no avisa nada todavía');
  PRUEBAS.igual([sab.reintentos, sab.girando, sab.dias], [1, true, 400],
    '⚠️ discriminador · sin la línea nueva, el descarte arranca el reintento para Inés y el botón sigue girando');
});

/* ═══ T3 (P441) · H1 · DOS LECTORES MÁS DE LA FAMILIA (K07 §9.6): `sectorRefrescar` y `sincronizarRegistro` ═══════════════════════════
   El arranque de la persona anterior pide su empresa (`empresa_perfil`) o manda su registro (`registro`); ese pedido queda RETENIDO hasta
   `soltar()`, y su respuesta sale del `.gs` real AL SOLTAR. Entra Luis, de otra empresa, por el login real. Helitec tiene sector «planta»
   en `Config Empresa`; «Otra Empresa», «campo» (o ninguno). Datos inventados. El tercer lector de §9.6, `empresaPerfilCargar`, no se toca
   (lo usa la pantalla de recuperar con la empresa de quien todavía no tiene perfil): lo que deja abierto está en T3-integracion.md. */
const K07T_ROSA_NOM = ['Helitec', K07_ROSA.nombre, K07_ROSA.cedula, 'Operaciones', 'Piloto', 'Femenino', '47', K07_ROSA.telefono, K07_ROSA.email, 'Sí', 'K07-R', 'empleado', '3'];
function k07tMundo(opc){
  opc = opc || {};
  const nomI = ['Helitec', K07_INES[0], K07_INES[1], 'Operaciones', 'Piloto', 'Femenino', '41', '04141111111', 'ines@ejemplo.com', 'No', '', 'empleado', '3'];
  const nomL = ['Otra Empresa', K07V_LUIS[0], K07V_LUIS[1], 'Operaciones', 'Piloto', 'Masculino', '44', '04142222222', 'luis@ejemplo.com', 'No', '', 'empleado', '3'];
  const base = p391Hojas({ nomina: opc.rosa ? [nomI, nomL, K07T_ROSA_NOM] : [nomI, nomL] });
  /* el sector de cada empresa va en `Config Empresa`, que lee `perfilPublicoEmpresa`; lo de p391 (la clave de la demo) se queda */
  const cfg = base['Config Empresa'].concat([['Helitec', 'sector', 'planta']], opc.sectorOtra ? [['Otra Empresa', 'sector', opc.sectorOtra]] : []);
  const hojas = Object.assign(base, {
    'Registrados Fatiga': [K07V_REG_CAB, k07vReg(K07_INES[0], K07_INES[1], 'Helitec'), k07vReg(K07V_LUIS[0], K07V_LUIS[1], 'Otra Empresa')],
    'Config Empresa': cfg,
    'Credenciales': [['Empresa', 'Cedula', 'Usuario', 'Hash', 'Sal', 'Iteraciones', 'Algoritmo', 'Rol', 'Estado', 'Creada', 'UltimoAcceso']],
    'Tareas': [['Empresa', 'ID', 'Cedula', 'Persona', 'Origen', 'Titulo', 'Detalle', 'Vence', 'Estado', 'Creada', 'Actualizada', 'CreadaPor']]
  });
  const env = GS.crearEntorno(hojas);
  const a = GS.cargarGs(CTX.gs, env, ['doGet', 'doPost', 'accionCredencialCrear']);
  const c = r => JSON.parse(r.getContent());
  return { get: q => c(a.doGet({ parameter: Object.assign({}, q) })), post: q => c(a.doPost({ postData: { contents: JSON.stringify(q) }, parameter: {} })),
    crearLuis: tel => c(a.accionCredencialCrear({ empresa: 'Otra Empresa', cedula: K07V_LUIS[1], usuario: K07V_LUIS[0], pass: K07_CLAVE, dispositivoId: tel })) };
}
/* Como `k07vRetener`, para el pedido que diga `cuales(q)`; lo demás contesta al momento. Todo contra el `.gs` real, también lo retenido. */
function k07tRetener(w, cuales){
  const dig = x => String(x || '').replace(/\D/g, '');
  const o = { fetch: window.fetch, fcr: window.fetchConReloj, confirm: window.confirm, toast: window.showToast, recargar: window.personaRecargar };
  const est = { retenidos: [], recargas: 0, toasts: [], resp: [] };
  const responder = (q, esGet) => {
    let r;
    try { r = (q.action === 'sesion_cerrar') ? { ok: true } : (esGet ? w.get(q) : w.post(q)); } catch (e) { r = { ok: false, error: 'k07t: ' + String(e).slice(0, 80) }; }
    est.resp.push({ action: q.action, ced: dig(q.cedula), ok: !!(r && r.ok), motivo: (r && r.motivo) || '' });
    return r;
  };
  const atender = (url, op) => {
    let q = {};
    try { q = (op && op.body) ? JSON.parse(op.body) : Object.fromEntries(new URL(String(url), location.href).searchParams); } catch (e) {}
    const esGet = !(op && op.body), resp = r => ({ ok: true, json: () => Promise.resolve(r) });
    if (cuales(q)) return new Promise(res => est.retenidos.push(() => res(resp(responder(q, esGet)))));
    return Promise.resolve(resp(responder(q, esGet)));
  };
  window.fetch = atender; window.fetchConReloj = atender;
  window.confirm = () => true; window.showToast = m => { est.toasts.push(String(m)); };
  window.personaRecargar = () => { est.recargas++; };
  est.soltar = () => { const xs = est.retenidos.splice(0); xs.forEach(f => f()); return xs.length; };
  est.restaurar = () => { window.fetch = o.fetch; window.fetchConReloj = o.fcr; window.confirm = o.confirm; window.showToast = o.toast; window.personaRecargar = o.recargar; };
  return est;
}
async function k07tLoginLuis(e){
  lgnAbrir(null, 'Otra Empresa', K07V_LUIS[1]);
  await k07Tic(60);
  document.getElementById('lgnCed').value = K07V_LUIS[1];
  document.getElementById('lgnPass').value = K07_CLAVE;
  document.getElementById('lgnForm').requestSubmit();
  await k07Esp(() => e.recargas > 0, 6000);
}
const k07tSector = () => ({ quien: (getProfile() || {}).nombre || '', perfil: (getProfile() || {}).sector || '', actual: sectorActual(), termino: t('op_lleg_sitio') });
/* `sectorRefrescar` del arranque de Inés (Helitec). `cambio`: entra Luis antes de que llegue la respuesta; si no, es la misma persona y su
   empresa cambió de sector en el CH (su perfil decía «aviacion»), que es para lo que existe `sectorRefrescar`. */
async function k07tSectorTarde(opc){
  opc = opc || {};
  const w = k07tMundo({ sectorOtra: opc.sectorOtra });
  CTX.resetear({ nombre: K07_INES[0], cedula: K07_INES[1], empresa: 'Helitec', departamento: 'Operaciones', cargo: 'Piloto', sexo: 'Femenino',
                 edad: '41', telefono: '04141111111', email: 'ines@ejemplo.com', esPiloto: false, sector: opc.cambio ? 'planta' : 'aviacion' });
  const cred = w.crearLuis(dispositivoId());
  const e = k07tRetener(w, q => q.action === 'empresa_perfil' && q.empresa === 'Helitec');
  const volver = opc.sabotaje ? opc.sabotaje() : null;
  const r = { cred: !!(cred && cred.ok) };
  try {
    sectorRefrescar();
    await k07Tic(40);
    r.salio = e.retenidos.length;
    if (opc.cambio) { await k07tLoginLuis(e); r.recargas = e.recargas; r.antes = k07tSector(); }
    e.soltar(); await k07Tic(300);
    r.despues = k07tSector();
    r.resp = e.resp.filter(x => x.action === 'empresa_perfil').map(x => x.ok ? 'ok' : x.motivo);
  } finally { if (volver) volver(); e.restaurar(); try { lgnCerrarUI(true); } catch (x) {} k07Limpiar(); }
  return r;
}
PRUEBAS.caso('🔴 T3 · H1 · `sectorRefrescar` · el sector de la empresa anterior, que llega después del login de otra empresa, no queda en el perfil de quien entró', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(false, 'sin .gs'); return; }
  /* Concede: `sectorRefrescar` (el arranque) escribe el sector que manda `empresa_perfil` (`accionEmpresaPerfil` → `perfilPublicoEmpresa`)
     en el perfil de la persona que lo pidió. Niega: `personaSigue`, que compara la cédula del perfil de ahora con la del pedido. */
  const prev = p423Guardar();
  let con, sin, misma, sab, sabSin;
  try {
    con = await k07tSectorTarde({ cambio: true, sectorOtra: 'campo' });
    sin = await k07tSectorTarde({ cambio: true });
    misma = await k07tSectorTarde({});                         // control: la misma persona, su empresa cambió de sector en el CH
    const sabotear = () => k07Sabotear('sectorRefrescar', [['    if (ced && !personaSigue(ced)) return;\n', '']]);
    sab = await k07tSectorTarde({ cambio: true, sectorOtra: 'campo', sabotaje: sabotear });
    sabSin = await k07tSectorTarde({ cambio: true, sabotaje: sabotear });
  } finally { p423Restaurar(prev); }
  PRUEBAS.igual([con.cred, con.salio, con.recargas, con.antes.quien, con.antes.perfil], [true, 1, 1, K07V_LUIS[0], 'campo'],
    'guarda · el pedido de Inés salió y quedó retenido; Luis entró por el login real (una recarga) con el sector de su empresa');
  PRUEBAS.igual(con.resp, ['ok'], 'guarda · el `.gs` real contestó el perfil de Helitec');
  PRUEBAS.igual([con.despues.perfil, con.despues.actual], ['campo', 'campo'], '🔒 llegando después del cambio, Luis sigue con el sector de su empresa · ' + con.despues.termino);
  PRUEBAS.igual(sin.despues.perfil, '', '🔒 y si su empresa no tiene sector, su perfil no queda con el de Helitec');
  PRUEBAS.igual([misma.salio, misma.despues.quien, misma.despues.perfil, misma.despues.actual], [1, K07_INES[0], 'planta', 'planta'],
    'control · para la misma persona, el sector nuevo de su empresa le llega como siempre');
  PRUEBAS.igual([sab.despues.perfil, sab.despues.actual, sabSin.despues.perfil], ['planta', 'planta', 'planta'],
    '⚠️ discriminador · sin la guarda (como antes), el perfil de Luis quedaba con «planta» de Helitec, con o sin sector propio');
});

/* `sincronizarRegistro` del arranque de Rosa (`if (_complete) sincronizarRegistro(_prof)`), que no está en la nómina: el `.gs` real le
   contesta `no_en_nomina`. `cambio`: entra Luis antes de que llegue; si no, es la misma persona (el aviso de P165/P187 tiene que salir). */
async function k07tRegistroTarde(opc){
  opc = opc || {};
  const w = k07tMundo({ rosa: opc.rosa });
  k07Sembrar();
  localStorage.removeItem(K_REG_SIG);
  const rosa = getProfile();
  const cred = w.crearLuis(dispositivoId());
  const dig = x => String(x || '').replace(/\D/g, '');
  const e = k07tRetener(w, q => q.action === 'registro' && dig(q.cedula) === dig(rosa.cedula));
  const volver = opc.sabotaje ? opc.sabotaje() : null;
  const deQuien = id => { const n = String(id).replace(/\D/g, ''); return n === dig(rosa.cedula) ? 'rosa' : (n === K07V_LUIS[1] ? 'luis' : 'otra'); };
  const r = { cred: !!(cred && cred.ok) };
  try {
    sincronizarRegistro(rosa);
    await k07Esp(() => e.retenidos.length > 0, 3000);
    r.salio = e.retenidos.length;
    if (opc.cambio) { await k07tLoginLuis(e); r.recargas = e.recargas; }
    r.quien = (getProfile() || {}).nombre;
    const t0 = e.toasts.length;
    e.soltar(); await k07Tic(300);
    r.resp = e.resp.filter(x => x.action === 'registro').map(x => x.ok ? 'ok' : x.motivo);
    r.toast = e.toasts.slice(t0).filter(m => m === t('reg_no_en_nomina')).length;
    r.avisos = notifLocalLeer().filter(x => x.tipo === 'no_en_nomina').map(x => deQuien(x.id));
    const sig = localStorage.getItem(K_REG_SIG) || '';
    r.firma = !sig ? null : (sig.indexOf(rosa.cedula) >= 0 ? 'rosa' : 'otra');
  } finally { if (volver) volver(); e.restaurar(); try { lgnCerrarUI(true); } catch (x) {} k07Limpiar(); }
  return r;
}
PRUEBAS.caso('🔴 T3 · H1 · `sincronizarRegistro` · el «no estás en la nómina» de la anterior, que llega después del cambio, no le queda a quien entró', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(false, 'sin .gs'); return; }
  /* Concede: la rama `no_en_nomina` de `sincronizarRegistro` (P165, P187): avisa y deja el aviso en «Tus tareas» a la persona del
     registro. El `.gs` real contesta `no_en_nomina` a una fila nueva cuya cédula no está en la nómina (`registroEnNomina_`). Niega:
     `personaSigue`. */
  const prev = p423Guardar();
  let tarde, misma, ok, sab, sabOk;
  try {
    tarde = await k07tRegistroTarde({ cambio: true });
    misma = await k07tRegistroTarde({});                       // control: Rosa sigue en el teléfono
    ok = await k07tRegistroTarde({ cambio: true, rosa: true });   // Rosa sí está en la nómina: el `.gs` contesta `ok`
    const sabotear = () => k07Sabotear('sincronizarRegistro', [['        if (!personaSigue(perfil.cedula)) return;\n', '']]);
    sab = await k07tRegistroTarde({ cambio: true, sabotaje: sabotear });
    sabOk = await k07tRegistroTarde({ cambio: true, rosa: true, sabotaje: sabotear });
  } finally { p423Restaurar(prev); }
  PRUEBAS.igual([tarde.cred, tarde.salio, tarde.recargas, tarde.quien, tarde.resp], [true, 1, 1, K07V_LUIS[0], ['no_en_nomina']],
    'guarda · el registro de Rosa salió y el `.gs` real contestó `no_en_nomina` después de que Luis entró por el login real');
  PRUEBAS.igual([tarde.toast, tarde.avisos, tarde.firma], [0, [], null], '🔒 a Luis no le sale el aviso de Rosa, ni le queda en «Tus tareas», ni su firma');
  PRUEBAS.igual([misma.resp, misma.toast, misma.avisos], [['no_en_nomina'], 1, ['rosa']], 'control · con Rosa en el teléfono, el aviso sale y queda (P165, P187)');
  PRUEBAS.igual([ok.resp, ok.firma], [['ok'], null], '🔒 un `ok` de Rosa tampoco deja su firma en la clave de Luis');
  PRUEBAS.igual([sab.toast, sab.avisos], [1, ['rosa']], '⚠️ discriminador · sin la guarda (como antes), a Luis le salía el aviso y le quedaba el de la cédula de Rosa');
  PRUEBAS.igual(sabOk.firma, 'rosa', '⚠️ discriminador · y el `ok` de Rosa guardaba su firma en la clave de Luis');
});
