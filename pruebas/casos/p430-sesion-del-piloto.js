PRUEBAS.grupo('P430 · servidor · si Google falla al leer la puerta del piloto, no es un «no»');

/* ══════════════════════════════════════════════════════════════════════════════════════════════
   P430 · `F133` · QUE AL PILOTO NO SE LE BORRE LA SESIÓN CUANDO GOOGLE FALLA

   Es el tropiezo que P423 cerró para el administrador (`validarAcceso`), del lado del piloto. Con sesión guardada, el teléfono manda el
   token en `empleado` («Mis estadísticas») y en `tareas_mias` (las tareas y la determinación). En las dos puertas, una excepción al LEER
   se tomaba como un «no» (medido con este mismo mundo contra la GS 2026-12-23.1, `docs/specs/P430/plan.md`):
   · `Sesiones` → `necesita_clave`: la app borra la sesión y abre el login (`index.html`, `misSincronizar` y `portalAutoLoginEmpleado`);
   · `Credenciales` → «no tiene»: con la fecha vigente, `crear_clave` a quien ya la tiene; con la fecha por delante, ENTREGABA;
   · la configuración (`claveExigidaDesde_`) → «sin fecha»: a quien no creó la suya, ENTREGABA.
   Desde la GS 2026-12-23.2 las tres suben como `sesErrorLectura_` y el router contesta `sesion_no_leida` (`respuestaDeError_`).

   CÓMO SE PRUEBA: el `.gs` DE VERDAD en el emulador, entrando por `doGet` y `doPost`, que es lo que contesta al teléfono (R17). Cada
   rotura tira desde `getDataRange` de esa hoja, como tira Sheets en un mal momento. Cada caso trae su CONTROL (la hoja sana) y su
   DISCRIMINADOR (el mismo pedido con el `catch` de antes, en una copia de la fuente).
   R19 · lo que se afirma lo deciden `accionEmpleado` y `tareasMotivoClave_` (las puertas) y `respuestaDeError_` (lo que se contesta). Que
   la app conserve la sesión con eso lo dice `p430-app-sesion-del-piloto.js`, con estas mismas respuestas.
   AYUDANTES DE OTROS ARCHIVOS (por eso va después de `p391` y `p394a` en `casos.json` y en `soloConGs`): `p391Hojas`, `p391Parchar`,
   `p394aReg`, `p394aNomina`.
   ⚠️ EL REPO ES PÚBLICO: nombres, cédulas y contraseñas inventados.
   ══════════════════════════════════════════════════════════════════════════════════════════════ */

const P430_REG_CAB = ['Fecha de registro', 'Última actualización', 'Nombre', 'Email', 'Cédula', 'ID Piloto', '¿Piloto?', '¿Supervisor?',
  'Empresa', 'Departamento', 'Cargo', 'Sexo', 'Edad', 'Teléfono', 'Dispositivo', 'Modelo', 'Sistema', 'Navegador', 'App instalada',
  'Idioma', 'Zona horaria', 'Pantalla', 'User-Agent', '¿Servicio médico?'];
/* Rosa creó su contraseña y entró desde su teléfono; Luis está en la nómina y no la creó; Marta no está en ninguna nómina (su empresa,
   «Otra SA», no tiene), sólo en `Registrados`. */
const P430 = { rosa: ['Rosa Mena', '12345678'], luis: ['Luis Conclave', '23456789'], marta: ['Marta Sinomina', '34567890'] };
const P430_CLAVE = 'ClaveLarga2026';
const P430_RELOJ = '2026-12-23T15:00:00Z';
const P430_FECHA_VIGENTE = '2026-12-10', P430_FECHA_FUTURA = '2027-01-15';
/* Un id con la forma de los de Drive (44 caracteres): con uno corto, `sinIds_` no lo taparía y el aserto del texto crudo no mediría. */
const P430_ID = '1p430IdFalsoDeLaPlanillaConLaFormaDeDrive000';
const P430_FALLA = 'Service Spreadsheets failed while accessing document with id ' + P430_ID + '.';

/* El mundo. `fuente`: una copia del `.gs` (para el discriminador). `sistemas`: lo que dice la columna «Sistema» de cada uno. `mas`:
   `nomina` (en lugar de Rosa y Luis), `dispositivos` (la columna «Dispositivo» de Rosa y Luis), `registrados` (filas de más:
   `[quien, sistema, empresa, dispositivo]`) y `tareas` (`[empresa, id, quien, titulo]`). */
function p430Mundo(fecha, fuente, sistemas, mas) {
  if (typeof p391Hojas !== 'function' || typeof p394aNomina !== 'function' || typeof p394aReg !== 'function') return null;
  const tarea = (emp, id, [persona, ced], titulo) => [emp, id, ced, persona, 'supervisor', titulo, 'Texto libre sobre esta persona', '',
    'sin_leer', '2026-12-01T10:00:00Z', '', 'supervisor'];
  const reg = (quien, sistema, emp, disp) => { const f = p394aReg(quien[0], quien[1], emp || 'Helitec'); f[16] = sistema || ''; f[14] = disp || ''; return f; };
  const config = [['Empresa', 'Clave', 'Valor']];
  if (fecha) config.push(['', 'claveExigidaDesde', fecha]);
  const s = sistemas || {}, m = mas || {}, dis = m.dispositivos || {};
  const nomina = m.nomina || [p394aNomina('Helitec', ...P430.rosa), p394aNomina('Helitec', ...P430.luis)];
  const hojas = Object.assign(p391Hojas({ nomina }), {
    'Registrados Fatiga': [P430_REG_CAB, reg(P430.rosa, s.rosa, '', dis.rosa), reg(P430.luis, s.luis, '', dis.luis)]
      .concat((m.registrados || []).map(x => reg(x[0], x[1], x[2], x[3]))),
    'Config Empresa': config,
    'Credenciales': [['Empresa', 'Cedula', 'Usuario', 'Hash', 'Sal', 'Iteraciones', 'Algoritmo', 'Rol', 'Estado', 'Creada', 'UltimoAcceso']],
    'Tareas': [['Empresa', 'ID', 'Cedula', 'Persona', 'Origen', 'Titulo', 'Detalle', 'Vence', 'Estado', 'Creada', 'Actualizada', 'CreadaPor'],
               tarea('Helitec', 't-rosa', P430.rosa, 'Tarea de Rosa'), tarea('Helitec', 't-luis', P430.luis, 'Tarea de Luis')]
      .concat((m.tareas || []).map(x => tarea(x[0], x[1], x[2], x[3])))
  });
  const env = GS.crearEntorno(hojas);
  env.Date = GS.relojFijo(P430_RELOJ);
  const a = GS.cargarGs(fuente || CTX.gs, env, ['doGet', 'doPost', 'accionCredencialCrear', 'accionLogin', 'accionMantenimiento']);
  const c = r => JSON.parse(r.getContent());
  return {
    get: q => c(a.doGet({ parameter: Object.assign({}, q) })),
    post: q => c(a.doPost({ postData: { contents: JSON.stringify(q) }, parameter: {} })),
    mant: q => c(a.accionMantenimiento(q)),
    /* Crea la contraseña y entra desde ese teléfono, por las acciones reales: devuelve el token de la sesión. */
    entrar: ([persona, cedula], tel) => {
      const cc = c(a.accionCredencialCrear({ empresa: 'Helitec', cedula, usuario: persona, pass: P430_CLAVE, dispositivoId: tel }));
      if (!cc.ok) return { error: 'credencial_crear: ' + (cc.motivo || cc.error) };
      const lg = c(a.accionLogin({ empresa: 'Helitec', cedula, pass: P430_CLAVE, _post: true, dispositivoId: tel, recordar: '1' }));
      return lg.sesion ? { token: lg.sesion } : { error: 'login: ' + (lg.motivo || lg.error) };
    },
    /* La lectura de esa hoja tira, como tira Sheets. Devuelve con qué volver. */
    romper: (hoja) => {
      const h = env.__libro.getSheetByName(hoja);
      const orig = h.getDataRange;
      h.getDataRange = function () { throw new Error(P430_FALLA); };
      return () => { h.getDataRange = orig; };
    }
  };
}
/* Lo que la app pide, con los parámetros como los arma (`misSincronizar`, `portalAutoLoginEmpleado`, `tareasCargar`). */
const p430Pedido = ([persona, cedula], tel, token, accion) =>
  ({ action: accion, empresa: 'Helitec', persona, cedula, pass: token || '', dispositivoId: tel, appVersion: '7.83' });
/* Los tres pedidos de una apertura, con la hoja rota. */
function p430Tres(w, quien, tel, token, hoja) {
  const volver = w.romper(hoja);
  try {
    return { empPost: w.post(p430Pedido(quien, tel, token, 'empleado')), empGet: w.get(p430Pedido(quien, tel, token, 'empleado')),
             tareas: w.get(p430Pedido(quien, tel, token, 'tareas_mias')) };
  } finally { volver(); }
}
/* El texto que ve la persona: el propio, en español neutro, sin lo crudo de Google ni el id de la planilla. */
function p430TextoPropio(d, donde) {
  const s = String((d && d.error) || '');
  PRUEBAS.cierto(/no se pudo comprobar la sesi/i.test(s) && /no es tu contrase/i.test(s), donde + ': el texto dice que no es su contraseña (' + s.slice(0, 60) + ')');
  PRUEBAS.falso(s.indexOf(P430_ID) >= 0 || /Service Spreadsheets/i.test(s), '🔒 ' + donde + ': ni el texto crudo de Google ni el id de la planilla');
}
/* Copia del `.gs` con los `catch` de antes. Cada par tiene que aparecer UNA vez (`p391Parchar` lo dice si no). */
const P430_VIEJO_SESION = [
  ['        try { ses = sesResolver(secreto, p.dispositivoId); } catch (e) { throw sesErrorLectura_(e); }',
   '        try { ses = sesResolver(secreto, p.dispositivoId); } catch (e) { ses = null; }'],
  ['      try { ses = sesResolver(token, p.dispositivoId); } catch (eS) { throw sesErrorLectura_(eS); }   // P430 · `F133`',
   '      try { ses = sesResolver(token, p.dispositivoId); } catch (eS) { ses = null; }']];
const P430_VIEJO_CREDENCIALES = [
  ['    try { credFila = credBuscar(empCred, cedPedida); } catch (e) { throw sesErrorLectura_(e); }',
   '    try { credFila = credBuscar(empCred, cedPedida); } catch (e) { credFila = null; }'],
  ['  try { cred = credBuscar(empCanon, ced); } catch (e) { throw sesErrorLectura_(e); }',
   '  try { cred = credBuscar(empCanon, ced); } catch (e) { cred = null; }']];
const P430_VIEJO_FECHA = [
  ['  try { v = String((leerConfigEmpresa("") || {}).claveExigidaDesde || "").trim(); } catch (e) { throw sesErrorLectura_(e); }',
   '  try { v = String((leerConfigEmpresa("") || {}).claveExigidaDesde || "").trim(); } catch (e) { v = ""; }']];
/* La fecha leída antes de mirar la nómina, como en la primera versión de P430 (verificador, hallazgo 2). */
const P430_FECHA_PRIMERO = [
  ['      var desdeClave = (activaPedida || nomCed.empresa || bajaPedida || nomCed.baja) ? claveExigidaDesde_() : "";',
   '      var desdeClave = claveExigidaDesde_();'],
  ['    var desde = podriaCrearla ? claveExigidaDesde_() : "";',
   '    var desde = claveExigidaDesde_();']];
/* `versiones` como estaba antes de cada arreglo de la segunda vuelta (verificador de P430, hallazgos 3 a 7). */
const P430_VER_SIN_TIRAR = [['        if (shRV) regLeerFilasTira_(shRV).forEach(function (f) {', '        if (shRV) regLeerFilas_(shRV).forEach(function (f) {']];
const P430_VER_ULTIMA_FILA = [['          if (!cF || sisPorCedV[cF]) return;', '          if (!cF) return;']];
const P430_VER_SIN_DISPOSITIVO = [['        if (/ios|iphone|ipad/i.test(s) || /iphone|ipad/i.test(d)) return "iOS";', '        if (/ios|iphone|ipad/i.test(s)) return "iOS";']];
const P430_VER_ZONA_DEL_SCRIPT = [['        if (mDV) desdeMsV = instanteDePared_(Date.UTC(+mDV[1], +mDV[2] - 1, +mDV[3], +(mDV[4] || 0), +(mDV[5] || 0), +(mDV[6] || 0)), ZONA_FECHAS_GS);',
                                    '        if (mDV) desdeMsV = Date.parse(desdeTxtV);']];
const P430_VER_CEDULA_DOBLE = [['        if (cedV) { if (vistasV[cedV]) continue; vistasV[cedV] = true; }\n', '']];

/* Para `p430-app-sesion-del-piloto.js`: en el panel, los `const` de un archivo de casos no se ven desde otro; las funciones, sí. */
function p430Gente() { return P430; }
function p430ParcheSesionVieja() { return P430_VIEJO_SESION; }
function p430Viejo(cambios) {
  const g = p391Parchar(CTX.gs, cambios);
  PRUEBAS.igual(g.faltan, [], 'guarda del discriminador: cada línea nueva está una sola vez en el .gs');
  return g.faltan.length ? null : g.gs;
}

PRUEBAS.caso('🔴 P430 · `F133` · con `Sesiones` sin poder leerse, `empleado` y `tareas_mias` dicen `sesion_no_leida`, no `necesita_clave`', () => {
  /* R19 · lo que lo decide: el `catch` de `sesResolver` en `accionEmpleado` y en `tareasMotivoClave_` (sube como `sesErrorLectura_`),
     y `respuestaDeError_` en `doGet`/`doPost`. `necesita_clave` es lo que hace que la app borre la sesión (`misSincronizar`). */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  const w = p430Mundo(P430_FECHA_VIGENTE);
  if (!w) { PRUEBAS.cierto(false, 'SIN MEDIR · faltan `p391Hojas`/`p394aReg`: este archivo va después de p391 y p394a'); return; }
  const s = w.entrar(P430.rosa, 'tel-rosa');
  PRUEBAS.cierto(!!s.token, 'precondición · Rosa creó su contraseña y entró desde su teléfono (' + (s.error || 'ok') + ')');
  const sano = { emp: w.post(p430Pedido(P430.rosa, 'tel-rosa', s.token, 'empleado')), tar: w.get(p430Pedido(P430.rosa, 'tel-rosa', s.token, 'tareas_mias')) };
  PRUEBAS.igual([sano.emp.ok, sano.emp.motivo], [true, undefined], 'CONTROL · con la hoja sana, su sesión abre «Mis estadísticas»');
  PRUEBAS.igual([sano.tar.ok, sano.tar.motivoClave, (sano.tar.tareas || []).map(t => t.titulo)], [true, undefined, ['Tarea de Rosa']],
    'CONTROL · y sus tareas');

  const x = p430Tres(w, P430.rosa, 'tel-rosa', s.token, 'Sesiones');
  [['empleado POST', x.empPost], ['empleado GET', x.empGet], ['tareas_mias', x.tareas]].forEach(([donde, d]) => {
    PRUEBAS.igual([d.ok, d.motivo], [false, 'sesion_no_leida'], '🔴 ' + donde + ': `sesion_no_leida`, no `necesita_clave` (con ése la app borra la sesión)');
    PRUEBAS.falso(d.motivoClave === 'necesita_clave', '🔴 ' + donde + ': ni «Entra con tu contraseña» para lo privado');
    p430TextoPropio(d, donde);
    PRUEBAS.falso(Array.isArray(d.tareas) && d.tareas.length > 0, '🔒 ' + donde + ': y no entrega nada');
  });

  PRUEBAS.igual(w.post(p430Pedido(P430.rosa, 'tel-rosa', s.token, 'empleado')).ok, true, 'con la hoja de vuelta, el mismo token entra: no se cerró nada');
  const ajeno = w.post(p430Pedido(P430.rosa, 'tel-rosa', 'sst_p430noexiste.abc', 'empleado'));
  PRUEBAS.igual([ajeno.ok, ajeno.motivo], [false, 'necesita_clave'],
    'CONTROL · un token que de verdad no resuelve sigue pidiendo la contraseña, como siempre');
  const otroTel = w.post(p430Pedido(P430.rosa, 'tel-ajeno', s.token, 'empleado'));
  PRUEBAS.igual([otroTel.ok, otroTel.motivo], [false, 'necesita_clave'], 'CONTROL · y su token desde otro teléfono, también (la sesión está atada al suyo)');

  /* DISCRIMINADOR · con los `catch` de antes, el mismo tropiezo era `necesita_clave` en los dos pedidos */
  const viejo = p430Viejo(P430_VIEJO_SESION);
  if (!viejo) return;
  const v = p430Mundo(P430_FECHA_VIGENTE, viejo);
  const sv = v.entrar(P430.rosa, 'tel-rosa');
  const y = p430Tres(v, P430.rosa, 'tel-rosa', sv.token, 'Sesiones');
  PRUEBAS.igual([y.empPost.motivo, y.empGet.motivo, y.tareas.ok, y.tareas.motivoClave], ['necesita_clave', 'necesita_clave', true, 'necesita_clave'],
    'DISCRIMINADOR · con el `catch` de antes, la falla de Google era «ya tiene contraseña propia»: la app le borraba la sesión');
});

PRUEBAS.caso('🔒 P430 · con `Credenciales` sin poder leerse, no le pide crear la contraseña a quien la tiene, ni entrega sin ella', () => {
  /* R19 · lo que lo decide: el `catch` de `credBuscar` en `accionEmpleado` y en `tareasMotivoClave_`. Tomado por «no tiene», la puerta
     seguía como para quien no la creó: con la fecha vigente, `crear_clave`; antes de la fecha, entregaba. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  const corre = (fecha, fuente) => {
    const w = p430Mundo(fecha, fuente);
    if (!w) return null;
    const s = w.entrar(P430.rosa, 'tel-rosa');
    return { s, x: p430Tres(w, P430.rosa, 'tel-rosa', s.token, 'Credenciales') };
  };
  [P430_FECHA_VIGENTE, P430_FECHA_FUTURA].forEach(fecha => {
    const r = corre(fecha);
    if (!r) { PRUEBAS.cierto(false, 'SIN MEDIR · faltan los ayudantes de p391/p394a'); return; }
    PRUEBAS.cierto(!!r.s.token, 'precondición · Rosa tiene contraseña y sesión (fecha ' + fecha + ')');
    [['empleado POST', r.x.empPost], ['empleado GET', r.x.empGet], ['tareas_mias', r.x.tareas]].forEach(([donde, d]) => {
      PRUEBAS.igual([d.ok, d.motivo], [false, 'sesion_no_leida'], '🔒 fecha ' + fecha + ' · ' + donde + ': `sesion_no_leida`');
      PRUEBAS.falso(Array.isArray(d.tareas) && d.tareas.length > 0, '🔒 fecha ' + fecha + ' · ' + donde + ': no entrega su tarea');
    });
    p430TextoPropio(r.x.empPost, 'fecha ' + fecha);
  });
  /* DISCRIMINADOR · con el `catch` de antes */
  const viejo = p430Viejo(P430_VIEJO_CREDENCIALES);
  if (!viejo) return;
  const vig = corre(P430_FECHA_VIGENTE, viejo), fut = corre(P430_FECHA_FUTURA, viejo);
  PRUEBAS.igual([vig.x.empPost.motivo, vig.x.tareas.motivoClave], ['crear_clave', 'crear_clave'],
    'DISCRIMINADOR · antes, con la fecha vigente, le pedía crear la contraseña que ya tenía');
  PRUEBAS.igual([fut.x.empPost.ok, (fut.x.tareas.tareas || []).map(t => t.titulo)], [true, ['Tarea de Rosa']],
    'DISCRIMINADOR · y con la fecha por delante, entregaba sus datos y su tarea sin la contraseña');
});

PRUEBAS.caso('🔒 P430 · con la configuración sin poder leerse, a quien no creó la suya no le entrega; a quien entró con la suya, sí', () => {
  /* R19 · lo que lo decide: el `catch` de la lectura en `claveExigidaDesde_`, que sólo llaman las dos puertas, y sólo para quien no
     tiene fila en `Credenciales`. Tomada por «sin fecha», la puerta quedaba como antes de la fecha: entregaba. A quien tiene contraseña
     la fecha no se le mira, así que una falla de la configuración no lo frena (y la de `exigir_cedula`, que se lee antes, ya cerraba). */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  const w = p430Mundo(P430_FECHA_VIGENTE);
  if (!w) { PRUEBAS.cierto(false, 'SIN MEDIR · faltan los ayudantes de p391/p394a'); return; }
  const s = w.entrar(P430.rosa, 'tel-rosa');
  const sanoL = w.get(p430Pedido(P430.luis, 'tel-luis', '', 'empleado'));
  PRUEBAS.igual([sanoL.ok, sanoL.motivo], [false, 'crear_clave'], 'CONTROL · con la hoja sana, a Luis se le pide crearla (pasó la fecha)');
  const xl = p430Tres(w, P430.luis, 'tel-luis', '', 'Config Empresa');
  [['empleado POST', xl.empPost], ['empleado GET', xl.empGet], ['tareas_mias', xl.tareas]].forEach(([donde, d]) => {
    PRUEBAS.igual([d.ok, d.motivo], [false, 'sesion_no_leida'], '🔒 Luis · ' + donde + ': `sesion_no_leida`');
    PRUEBAS.falso(Array.isArray(d.tareas) && d.tareas.length > 0, '🔒 Luis · ' + donde + ': no entrega su tarea');
  });
  const xr = p430Tres(w, P430.rosa, 'tel-rosa', s.token, 'Config Empresa');
  PRUEBAS.igual([xr.empPost.ok, xr.empGet.ok, (xr.tareas.tareas || []).map(t => t.titulo)], [true, true, ['Tarea de Rosa']],
    'CONTROL · Rosa, con su sesión, entra igual: la falla de la configuración no frena a quien ya entró');
  /* DISCRIMINADOR · con el `catch` de antes */
  const viejo = p430Viejo(P430_VIEJO_FECHA);
  if (!viejo) return;
  const v = p430Mundo(P430_FECHA_VIGENTE, viejo);
  const y = p430Tres(v, P430.luis, 'tel-luis', '', 'Config Empresa');
  PRUEBAS.igual([y.empPost.ok, (y.tareas.tareas || []).map(t => t.titulo)], [true, ['Tarea de Luis']],
    'DISCRIMINADOR · antes, una configuración que no se pudo leer era «sin fecha»: le entregaba a Luis sus datos y su tarea');
});

PRUEBAS.caso('P430 · P322 · `versiones` cuenta por sistema quién abrió desde la publicación y con qué versión, sólo conteos', () => {
  /* Es la prueba de que la app se actualiza al abrir en teléfonos reales (`docs/specs/P322/plan.md`, «En teléfonos reales»). Lo que se
     cuenta lo anota `verAnotar` en cada `tareas_mias` (el `ts` es el del reloj del mundo); el sistema, la columna «Sistema» de
     `Registrados Fatiga`. R19 · no concede nada a nadie: es una tarea de mantenimiento, con token. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  const tok = (/var MANT_TOKEN = "([^"]+)"/.exec(CTX.gs || '') || [])[1] || '';
  PRUEBAS.cierto(tok.length > 10, 'guarda: se pudo leer el token de mantenimiento del .gs');
  const w = p430Mundo(P430_FECHA_VIGENTE, null, { rosa: 'iOS 18.2', luis: 'Android 15' });
  if (!w || !tok) return;
  const s = w.entrar(P430.rosa, 'tel-rosa');
  w.get(Object.assign(p430Pedido(P430.rosa, 'tel-rosa', s.token, 'tareas_mias'), { appVersion: '7.84' }));
  w.get(Object.assign(p430Pedido(P430.luis, 'tel-luis', '', 'tareas_mias'), { appVersion: '7.83' }));
  const leer = desde => w.mant({ token: tok, tarea: 'versiones', empresa: 'Helitec', minima: '7.84', desde: desde });
  const r = leer('2026-12-23T14:00:00Z');
  PRUEBAS.cierto(r.ok && r.versiones && r.versiones.porSistema, 'guarda: la tarea responde con `porSistema` (' + JSON.stringify(r).slice(0, 80) + ')');
  if (!r.ok || !r.versiones || !r.versiones.porSistema) return;
  const ps = r.versiones.porSistema;
  PRUEBAS.igual(ps.iOS, { enNomina: 1, conVersion: 1, conLaMinima: 1, abrieronDesde: 1, abrieronDesdeConLaMinima: 1 },
    'iOS: Rosa abrió desde la publicación y ya con la mínima');
  PRUEBAS.igual(ps.Android, { enNomina: 1, conVersion: 1, conLaMinima: 0, abrieronDesde: 1, abrieronDesdeConLaMinima: 0 },
    'Android: Luis abrió desde la publicación con la anterior (la que se mira después de unas horas)');
  PRUEBAS.igual(r.versiones.desdePedido, '2026-12-23T14:00:00.000Z', 'y dice desde cuándo contó');
  const tarde = leer('2026-12-23T16:00:00Z');
  PRUEBAS.igual([tarde.versiones.porSistema.iOS.abrieronDesde, tarde.versiones.porSistema.Android.abrieronDesde], [0, 0],
    'DISCRIMINADOR · con `desde` después de las dos aperturas, no cuenta ninguna: el conteo mira la hora de verdad');
  const sin = leer('');
  PRUEBAS.igual([sin.versiones.desdePedido, sin.versiones.porSistema.iOS.abrieronDesde, sin.versiones.porSistema.iOS.conLaMinima], [null, 0, 1],
    'sin `desde` no cuenta aperturas, y el resto sigue como siempre');
  const txt = JSON.stringify(r);
  PRUEBAS.falso([P430.rosa[0], P430.luis[0], P430.rosa[1], P430.luis[1]].some(x => txt.indexOf(x) >= 0),
    '🔒 ni un nombre ni una cédula entera en la respuesta: sólo conteos y las máscaras de siempre');
});

PRUEBAS.caso('🔒 P430 · a quien no está en ninguna nómina, una configuración que no se pudo leer no le niega lo suyo: la fecha no le toca', () => {
  /* R19 · lo que lo decide: en las dos puertas la fecha se lee sólo si importa, con una nómina o con una baja (`accionEmpleado` y
     `tareasMotivoClave_`). ADR 023: «sin nómina, como siempre (no podría crearla)». La primera versión de P430 la leía antes de mirar la
     nómina, y a Marta le contestaba `sesion_no_leida` por una fecha que no le cambia nada (verificador de P430, hallazgo 2). */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  const mas = { registrados: [[P430.marta, 'iOS 17.1', 'Otra SA']], tareas: [['Otra SA', 't-marta', P430.marta, 'Tarea de Marta']] };
  const w = p430Mundo(P430_FECHA_VIGENTE, null, null, mas);
  if (!w) { PRUEBAS.cierto(false, 'SIN MEDIR · faltan los ayudantes de p391/p394a'); return; }
  const ped = accion => Object.assign(p430Pedido(P430.marta, 'tel-marta', '', accion), { empresa: 'Otra SA' });
  const conConfigRota = (mundo, pedidos) => { const volver = mundo.romper('Config Empresa'); try { return pedidos.map(q => mundo.get(q)); } finally { volver(); } };
  const sanoE = w.get(ped('empleado')), sanoT = w.get(ped('tareas_mias'));
  PRUEBAS.igual([sanoE.ok, sanoT.ok, (sanoT.tareas || []).map(x => x.titulo)], [true, true, ['Tarea de Marta']],
    'CONTROL · con la hoja sana, recibe lo suyo como siempre (no podría crear la contraseña)');
  const [e, t2] = conConfigRota(w, [ped('empleado'), ped('tareas_mias')]);
  PRUEBAS.igual([e.ok, e.motivo], [true, undefined], '🔒 con la configuración sin poder leerse, «Mis estadísticas» le llega igual');
  PRUEBAS.igual([t2.ok, (t2.tareas || []).map(x => x.titulo), 'zonaOp' in t2], [true, ['Tarea de Marta'], true],
    'y sus tareas, con el resto de la respuesta (el plan, la zona)');
  const [l] = conConfigRota(w, [p430Pedido(P430.luis, 'tel-luis', '', 'empleado')]);
  PRUEBAS.igual([l.ok, l.motivo], [false, 'sesion_no_leida'], 'CONTROL · a Luis, en la nómina y sin contraseña, la fecha sí le cambia algo: no le entrega');
  /* DISCRIMINADOR · con la fecha leída antes de mirar la nómina */
  const viejo = p430Viejo(P430_FECHA_PRIMERO);
  if (!viejo) return;
  const [ve, vt] = conConfigRota(p430Mundo(P430_FECHA_VIGENTE, viejo, null, mas), [ped('empleado'), ped('tareas_mias')]);
  PRUEBAS.igual([ve.motivo, vt.motivo], ['sesion_no_leida', 'sesion_no_leida'], 'DISCRIMINADOR · con la fecha leída primero, le negaba todo');
});

PRUEBAS.caso('P430 · `versiones` no miente: la hoja que no se pudo leer, la fila vigente, el iPad, la hora sin zona y la cédula repetida', () => {
  /* La segunda vuelta del verificador de P430 (hallazgos 3 a 7): cada uno daba un conteo falso en la prueba de P322 en teléfonos reales.
     R21 · la fila vigente es la que actualiza el escritor (`accionRegistro`: la primera por cédula, sin mirar la empresa), y el iPad, lo
     que escribe `capturarDispositivo` («iPhone/iPad» en el dispositivo, «macOS» en el sistema si pide la web de escritorio). */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  const tok = (/var MANT_TOKEN = "([^"]+)"/.exec(CTX.gs || '') || [])[1] || '';
  PRUEBAS.cierto(tok.length > 10, 'guarda: se pudo leer el token de mantenimiento del .gs');
  /* Rosa abre con un iPad que pide la web de escritorio; abajo queda una fila vieja suya, repetida, de un Android. Luis abre con una Mac
     de verdad. Y la nómina tiene a Rosa dos veces. */
  const mas = { nomina: [p394aNomina('Helitec', ...P430.rosa), p394aNomina('Helitec', ...P430.rosa), p394aNomina('Helitec', ...P430.luis)],
                dispositivos: { rosa: 'iPhone/iPad', luis: 'Escritorio/Otro' }, registrados: [[P430.rosa, 'Android 12', 'Helitec', 'Android']] };
  const armar = fuente => {
    const w = p430Mundo(P430_FECHA_VIGENTE, fuente, { rosa: 'macOS', luis: 'macOS' }, mas);
    if (!w) return null;
    w.get(Object.assign(p430Pedido(P430.rosa, 'tel-rosa', '', 'tareas_mias'), { appVersion: '7.84' }));   // las dos a las 15:00 UTC
    w.get(Object.assign(p430Pedido(P430.luis, 'tel-luis', '', 'tareas_mias'), { appVersion: '7.83' }));
    return w;
  };
  const leer = (w, desde) => (w.mant({ token: tok, tarea: 'versiones', empresa: 'Helitec', minima: '7.84', desde: desde }) || {}).versiones || {};
  const w = armar();
  if (!w || !tok) { PRUEBAS.cierto(!!w, 'SIN MEDIR · faltan los ayudantes de p391/p394a'); return; }
  const r = leer(w, '2026-12-23T14:00:00Z');
  PRUEBAS.igual([r.enNomina, r.porVersion], [2, { '7.84': 1, '7.83': 1 }], 'la cédula repetida en la nómina es una persona, y se cuenta una vez (hallazgo 7)');
  PRUEBAS.igual(r.porSistema, { iOS: { enNomina: 1, conVersion: 1, conLaMinima: 1, abrieronDesde: 1, abrieronDesdeConLaMinima: 1 },
                                otro: { enNomina: 1, conVersion: 1, conLaMinima: 0, abrieronDesde: 1, abrieronDesdeConLaMinima: 0 } },
    'el iPad es iOS y la Mac «otro» (hallazgo 5); la fila vieja de Rosa no pisa a la viva (hallazgo 4)');
  const volver = w.romper('Registrados Fatiga');
  let roto; try { roto = leer(w, '2026-12-23T14:00:00Z'); } finally { volver(); }
  PRUEBAS.igual(Object.keys(roto.porSistema || {}), ['no se pudo leer'], 'con «Registrados Fatiga» sin poder leerse, «no se pudo leer», no «sin dato» (hallazgo 3)');
  const a = leer(w, '2026-12-23T10:30'), b = leer(w, '2026-12-23T11:30'), c = leer(w, '2026-12-23');
  PRUEBAS.igual([a.desdePedido, (a.porSistema.iOS || {}).abrieronDesde], ['2026-12-23T14:30:00.000Z', 1], 'sin zona, la hora es la de Caracas: las 10:30 son las 14:30 UTC (hallazgo 6)');
  PRUEBAS.igual([b.desdePedido, (b.porSistema.iOS || {}).abrieronDesde], ['2026-12-23T15:30:00.000Z', 0], 'y las 11:30, las 15:30: la apertura de las 15:00 queda antes');
  PRUEBAS.igual(c.desdePedido, '2026-12-23T04:00:00.000Z', 'una fecha sola es la medianoche de Caracas');
  PRUEBAS.igual(leer(w, '2026-12-23T11:30:00 04:00').desdePedido, null, 'lo que no se entiende (un «+» sin codificar llega como espacio) queda sin `desde`, y se dice');
  PRUEBAS.igual(leer(w, '2026-12-23T15:30:00+04:00').desdePedido, '2026-12-23T11:30:00.000Z', 'con zona, la que dice');
  /* DISCRIMINADORES · cada arreglo deshecho por separado */
  const con = (parche, mirar) => { const g = p430Viejo(parche); if (!g) return undefined; const x = armar(g); return x ? mirar(x) : undefined; };
  PRUEBAS.igual(con(P430_VER_SIN_TIRAR, x => { const v = x.romper('Registrados Fatiga'); try { return Object.keys(leer(x, '2026-12-23T14:00:00Z').porSistema || {}); } finally { v(); } }),
    ['sin dato'], 'DISCRIMINADOR · con `regLeerFilas_`, la hoja ilegible parecía vacía');
  PRUEBAS.cierto(!!(con(P430_VER_ULTIMA_FILA, x => leer(x, '2026-12-23T14:00:00Z').porSistema) || {}).Android, 'DISCRIMINADOR · con la última fila, la vieja de Android pisaba a la viva');
  PRUEBAS.igual(con(P430_VER_SIN_DISPOSITIVO, x => Object.keys(leer(x, '2026-12-23T14:00:00Z').porSistema).sort()), ['otro'], 'DISCRIMINADOR · sin el dispositivo, el iPad contaba como «otro»');
  PRUEBAS.igual(con(P430_VER_CEDULA_DOBLE, x => leer(x, '2026-12-23T14:00:00Z').enNomina), 3, 'DISCRIMINADOR · sin mirar las repetidas, Rosa contaba dos veces');
  if (new Date('2026-12-23T11:30').getTimezoneOffset() === 240) PRUEBAS.cierto(true, 'el discriminador de la zona no mide en una máquina con la hora de Caracas: se saltea');
  else PRUEBAS.igual(con(P430_VER_ZONA_DEL_SCRIPT, x => (leer(x, '2026-12-23T11:30').porSistema.iOS || {}).abrieronDesde), 1,
    'DISCRIMINADOR · con la zona de la máquina, las 11:30 eran otra hora y la apertura de las 15:00 contaba como posterior');
});
