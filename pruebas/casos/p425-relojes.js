PRUEBAS.grupo('P425 · relojes: el servidor');

/* ══════════════════════════════════════════════════════════════════════════════════════════════
   P425 · RELOJES · J1: EL SERVIDOR (F129, ADR 027)

   La persona conecta su reloj por Junction: el `.gs` crea su usuario allá con un número opaco, le da el enlace de la marca, mira qué
   quedó conectado y lo desconecta. Cuatro acciones (`wearable_vincular`, `wearable_estado`, `wearable_desvincular`,
   `wearable_mis_datos`), la hoja `Relojes` del CH y dos tareas de mantenimiento.

   Junction está SIMULADO (`p425Junction`), con la forma de las respuestas reales medidas el 2026-12-24 y el 2026-12-25 contra el
   entorno de prueba: crear un usuario repetido da 400 con su `user_id`, desconectar dos veces da 200 las dos, una marca desconocida da
   422, una fecha mal en el alta da 422 (antes de mirar si el número ya existe), y un usuario que no existe en el equipo de la clave da 404
   «The user does not or no longer exists in this team» (`resolve` contesta «User not found»). Cada clave es un EQUIPO: con otra clave, los
   usuarios del anterior no existen. Los ids son inventados: ⚠️ EL REPO ES PÚBLICO.

   Cada caso entra por el `.gs` REAL (R17): por `manejar`, con una persona que crea su contraseña y entra por `login`. Dice qué
   función concede o niega (R19) y tiene su discriminador: el mismo pedido con el `.gs` parchado.
   AYUDANTES DE OTROS ARCHIVOS (por eso va después de `p394a` en `casos.json` y en `soloConGs`): `p391Hojas`, `p391Parchar`,
   `p394aReg`, `p394aNomina`.
   ══════════════════════════════════════════════════════════════════════════════════════════════ */

const P425_REG_CAB = ['Fecha de registro', 'Última actualización', 'Nombre', 'Email', 'Cédula', 'ID Piloto', '¿Piloto?', '¿Supervisor?',
  'Empresa', 'Departamento', 'Cargo', 'Sexo', 'Edad', 'Teléfono', 'Dispositivo', 'Modelo', 'Sistema', 'Navegador', 'App instalada',
  'Idioma', 'Zona horaria', 'Pantalla', 'User-Agent', '¿Servicio médico?'];
const P425 = { rosa: ['Rosa Mena', '12345678'], luis: ['Luis Conclave', '23456789'] };
const P425_CLAVE_PERSONA = 'ClaveLarga2026';
/* Una clave con la forma de las de prueba de Junction, inventada. */
const P425_CLAVE = 'sk_us_clave-de-prueba-que-no-es-real-0000';
const P425_RELOJ = '2026-12-25T15:00:00Z';   // las 11:00 de Caracas: «un mes antes» es el 2026-11-25
/* Las marcas que Junction acepta en `provider` (un recorte de la lista real: la que devolvió el 422). */
const P425_MARCAS_JUNCTION = ['oura', 'garmin', 'polar', 'withings', 'ultrahuman', 'google_health', 'apple_health_kit', 'whoop_v2', 'eight_sleep'];
const P425_ACCIONES = ['reloj_vinculo_pedido', 'reloj_conectado', 'reloj_desvinculado'];

/* El Junction de prueba. Anota cada pedido (método, ruta, cuerpo y la clave que llegó en el encabezado). Un EQUIPO por clave: `j.usuarios` y
   `j.conexiones` son los del equipo de `P425_CLAVE`. `j.alResponder`, si está puesto, corre UNA vez después de armar una respuesta y antes de
   devolverla: es la forma de meter un pedido de otra persona en el medio de éste, como pasa con dos ejecuciones paralelas en Apps Script. */
function p425Junction() {
  /* `j.extra` (P426): si está puesto, contesta antes que el resto —los resúmenes del sueño y la actividad, o unas conexiones a medida— y, si
     devuelve null, sigue lo de siempre. */
  const j = { equipos: {}, pedidos: [], caido: null, perdida: null, n: 0, alResponder: null, extra: null };
  j.equipo = clave => (j.equipos[clave] = j.equipos[clave] || { usuarios: {}, conexiones: {} });
  j.usuarios = j.equipo(P425_CLAVE).usuarios;
  j.conexiones = j.equipo(P425_CLAVE).conexiones;
  const r = (code, body) => ({ getResponseCode: () => code, getContentText: () => (body === undefined ? '' : JSON.stringify(body)) });
  const NO_EXISTE = { detail: 'The user does not or no longer exists in this team' };   // medido el 2026-12-25
  const calcular = (metodo, ruta, cuerpo, eq) => {
    if (j.caido && j.caido(ruta, metodo)) return r(503, { detail: 'Service Unavailable' });
    if (j.perdida && j.perdida(ruta, metodo)) return r(404, { detail: 'Not Found' });   // así contesta una ruta que no existe (medido el 2026-12-25)
    if (j.extra) { const x = j.extra(metodo, ruta, cuerpo, eq, r); if (x) return x; }
    let m;
    if (metodo === 'post' && ruta === '/v2/user') {
      if (cuerpo.ingestion_start !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(String(cuerpo.ingestion_start))) {
        return r(422, { detail: [{ type: 'date_from_datetime_parsing', loc: ['body', 'ingestion_start'], msg: 'Input should be a valid date' }] });
      }
      const ya = Object.keys(eq.usuarios).map(k => eq.usuarios[k]).filter(u => u.client_user_id === cuerpo.client_user_id)[0];
      if (ya) return r(400, { detail: { error_type: 'INVALID_REQUEST', error_message: 'Client user id already exists.',
                                        user_id: ya.user_id, created_on: ya.created_on } });
      const id = 'a0000000-0000-4000-8000-' + String(++j.n).padStart(12, '0');
      eq.usuarios[id] = { user_id: id, team_id: 'b0000000-0000-4000-8000-000000000001', client_user_id: cuerpo.client_user_id,
                          created_on: '2026-12-25T15:00:00+00:00', connected_sources: [], ingestion_start: cuerpo.ingestion_start,
                          fallback_time_zone: { id: cuerpo.fallback_time_zone, source_slug: 'manual', updated_at: '2026-12-25T15:00:00+00:00' } };
      return r(200, eq.usuarios[id]);
    }
    if (metodo === 'get' && (m = /^\/v2\/user\/resolve\/([^/]+)$/.exec(ruta))) {
      const cid = decodeURIComponent(m[1]);
      const u = Object.keys(eq.usuarios).map(k => eq.usuarios[k]).filter(x => x.client_user_id === cid)[0];
      return u ? r(200, u) : r(404, { detail: 'User not found' });
    }
    if (metodo === 'post' && ruta === '/v2/link/token') {
      if (!eq.usuarios[cuerpo.user_id]) return r(404, NO_EXISTE);
      if (P425_MARCAS_JUNCTION.indexOf(cuerpo.provider) < 0) {
        return r(422, { detail: [{ type: 'enum', loc: ['body', 'provider'], msg: 'Input should be one of the providers', input: cuerpo.provider }] });
      }
      ++j.n;
      return r(200, { link_token: 'tok-' + j.n, link_web_url: 'https://link.tryvital.io/?token=tok-' + j.n + '&env=sandbox&region=us' });
    }
    if (metodo === 'get' && (m = /^\/v2\/user\/providers\/([^/]+)$/.exec(ruta))) {
      const id = decodeURIComponent(m[1]);
      if (!eq.usuarios[id]) return r(404, NO_EXISTE);
      return r(200, { providers: (eq.conexiones[id] || []).map(slug => ({ name: slug, slug, logo: 'https://storage.googleapis.com/logo.png',
        created_on: '2026-12-25T15:05:00+00:00', status: 'connected', external_user_id: 'c0000000-0000-4000-8000-000000000001',
        resource_availability: { sleep: { status: 'available', scope_requirements: null } }, error_details: null })) });
    }
    if (metodo === 'delete' && (m = /^\/v2\/user\/([^/]+)\/([^/]+)$/.exec(ruta))) {
      const id = decodeURIComponent(m[1]), slug = decodeURIComponent(m[2]);
      if (!eq.usuarios[id]) return r(404, NO_EXISTE);
      eq.conexiones[id] = (eq.conexiones[id] || []).filter(s => s !== slug);
      return r(200, { success: true });   // medido: dos veces da 200 las dos
    }
    if (metodo === 'get' && ruta === '/v2/providers') {
      return r(200, P425_MARCAS_JUNCTION.map(slug => ({ name: slug, slug, auth_type: 'oauth', supported_resources: ['sleep'] })));
    }
    return r(404, { detail: 'Not Found' });
  };
  j.responder = function (url, params) {
    const metodo = String((params && params.method) || 'get').toLowerCase();
    const cuerpo = (params && params.payload) ? JSON.parse(params.payload) : null;
    const ruta = String(url).replace(/^https:\/\/[^/]+/, '');
    const clave = params && params.headers && params.headers['x-vital-api-key'];
    j.pedidos.push({ url: String(url), metodo, ruta, cuerpo, clave });
    const resp = calcular(metodo, ruta, cuerpo, j.equipo(clave));
    if (j.alResponder) { const h = j.alResponder; j.alResponder = null; h(metodo, ruta); }
    return resp;
  };
  /* Conecta la marca al usuario `id`, en el equipo que lo tenga. */
  j.conectar = (id, slug) => {
    const eq = Object.keys(j.equipos).map(k => j.equipos[k]).filter(e => e.usuarios[id])[0] || j.equipo(P425_CLAVE);
    eq.conexiones[id] = (eq.conexiones[id] || []).concat([slug]);
  };
  j.de = (metodo, ruta) => j.pedidos.filter(x => x.metodo === metodo && (ruta instanceof RegExp ? ruta.test(x.ruta) : x.ruta === ruta));
  return j;
}

/* El CH de prueba: Helitec con nómina (Rosa y Luis, dados de alta), sin credenciales todavía; los accesos del panel de `p391Hojas`
   (`sup-h391` supervisor, `med-h391` servicio médico, `dir-h391` y `hseq-h391` las dos vistas de HSEQ). */
function p425Mundo(opc) {
  opc = opc || {};
  const g = opc.cambios ? p391Parchar(CTX.gs, opc.cambios) : { gs: CTX.gs, faltan: [] };
  if (g.faltan.length) return { faltan: g.faltan };
  const hojas = Object.assign(p391Hojas({ nomina: [p394aNomina('Helitec', ...P425.rosa), p394aNomina('Helitec', ...P425.luis)] }), {
    'Registrados Fatiga': [P425_REG_CAB, p394aReg(...P425.rosa, 'Helitec'), p394aReg(...P425.luis, 'Helitec')],
    'Credenciales': [['Empresa', 'Cedula', 'Usuario', 'Hash', 'Sal', 'Iteraciones', 'Algoritmo', 'Rol', 'Estado', 'Creada', 'UltimoAcceso']]
  });
  const junction = p425Junction();
  const propiedades = opc.sinClave ? {} : Object.assign({ JUNCTION_API_KEY: P425_CLAVE, JUNCTION_ENV: 'sandbox', JUNCTION_REGION: 'us',
                                                          JUNCTION_SAL: 'sal-de-prueba' }, opc.propiedades || {});
  const env = GS.crearEntorno(hojas, { propiedades, responderFetch: junction.responder });
  env.Date = GS.relojFijo(P425_RELOJ);
  /* El candado del emulador se toma siempre: para probar el camino de «ocupado», un parche lo hace fallar cuando esto está en true. */
  env.P425_FALLA = { candado: false };
  if (opc.antesDeCargar) opc.antesDeCargar(env);
  const a = GS.cargarGs(g.gs, env, ['manejar', 'accionCredencialCrear', 'accionLogin', 'accionBitacora', 'accionActividad',
                                    'accionMantenimiento', 'accionBitacoraGuardar', 'mantRelojesConfigurar_', 'mantRelojesProbar_',
                                    'relojesIdCliente_', 'relojesConfig_', 'nominaSincronizarEmpresa_'].concat(opc.exportar || []));
  let n = 0;
  const respuestas = [];
  const pedir = (fn, x) => {
    const t = a[fn](Object.assign({ dispositivoId: 'p425-' + (++n) }, x)).getContent();
    respuestas.push(t);
    return JSON.parse(t);
  };
  const m = { faltan: undefined, junction, propiedades, respuestas, env, a };
  m.hoja = nombre => {
    const sh = env.__libro.getSheetByName(nombre);
    if (!sh || sh.getLastRow() < 2) return [];
    return sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues().slice(1);
  };
  /* Las líneas de la bitácora con una acción del reloj: [acción, sujeto, detalle]. */
  m.bitReloj = () => m.hoja('Bitácora').filter(f => /^reloj(es)?_/.test(String(f[2]))).map(f => [String(f[2]), String(f[3]), JSON.parse(f[12]).detalle]);
  /* Crea la contraseña y entra desde ese teléfono, por las acciones reales: devuelve el token de la sesión. */
  m.entrar = ([persona, cedula], tel) => {
    const c = pedir('accionCredencialCrear', { empresa: 'Helitec', cedula, usuario: persona, pass: P425_CLAVE_PERSONA });
    if (!c.ok) return { error: 'credencial_crear: ' + (c.motivo || c.error) };
    const lg = pedir('accionLogin', { empresa: 'Helitec', cedula, pass: P425_CLAVE_PERSONA, _post: true, dispositivoId: tel, recordar: '1' });
    return lg.sesion ? { token: lg.sesion } : { error: 'login: ' + (lg.motivo || lg.error) };
  };
  /* Una acción del reloj por el router, como la mandaría la app. */
  m.reloj = (accion, [persona, cedula], tel, token, x) => pedir('manejar', Object.assign({ action: accion, _post: true, empresa: 'Helitec',
    persona, cedula, dispositivoId: tel, pass: token }, x || {}));
  m.panel = (fn, clave, x) => pedir(fn, Object.assign({ usuario: 'helitec', pass: clave, empresa: 'Helitec', _post: true, dispositivoId: 'p425-panel', n: '50' }, x || {}));
  /* La salud que publica `mantenimiento`, también sin token (viaja en el rechazo). */
  m.salud = () => JSON.parse(a.accionMantenimiento({ token: 'malo', tarea: 'documentar_ch', _post: true }).getContent()).salud;
  return m;
}
/* Rosa entra y pide conectar su Garmin: lo que casi todos los casos necesitan de arranque. */
function p425RosaVincula(m) {
  const s = m.entrar(P425.rosa, 'tel-rosa');
  if (s.error) return { error: s.error };
  const r = m.reloj('wearable_vincular', P425.rosa, 'tel-rosa', s.token, { marca: 'garmin', consiento: true });
  return { token: s.token, r };
}
function p425Parche(cambios) {
  const m = p425Mundo({ cambios });
  if (m.faltan) PRUEBAS.cierto(false, 'el parche del discriminador no encontró su texto: ' + m.faltan.join(' · '));
  return m.faltan ? null : m;
}

PRUEBAS.caso('🔒 P425 · sin la sesión de la persona no se crea nada en Junction, ni con su contraseña escrita', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Concede: `relojesPersona_` (la sesión de `login`, atada al teléfono, y la credencial activa). */
  const m = p425Mundo();
  const s = m.entrar(P425.rosa, 'tel-rosa');
  PRUEBAS.cierto(!s.error, 'Rosa crea su contraseña y entra · ' + (s.error || ''));
  const sinNada = m.reloj('wearable_vincular', P425.rosa, 'tel-rosa', '', { marca: 'garmin', consiento: true });
  const conClave = m.reloj('wearable_vincular', P425.rosa, 'tel-rosa', P425_CLAVE_PERSONA, { marca: 'garmin', consiento: true });
  const otroTel = m.reloj('wearable_vincular', P425.rosa, 'tel-ajeno', s.token, { marca: 'garmin', consiento: true });
  PRUEBAS.igual([sinNada.motivo, conClave.motivo, otroTel.motivo], ['necesita_clave', 'necesita_clave', 'necesita_clave'],
    '🔴 sin token, con la contraseña escrita y con su token desde otro teléfono: necesita_clave');
  PRUEBAS.igual([m.junction.pedidos.length, m.hoja('Relojes').length, m.bitReloj().length], [0, 0, 0], '🔴 y nadie llamó a Junction ni escribió');
  /* GET no: las cuatro son sólo POST. */
  const get = m.reloj('wearable_mis_datos', P425.rosa, 'tel-rosa', s.token, { _post: undefined });
  PRUEBAS.igual(get.ok, false, 'por GET, no');
  /* Discriminador: sin la puerta, el mismo pedido sin token llega a Junction. */
  const d = p425Parche([['function relojesPersona_(p, aunDeBaja) {\n  if (!p._post)', 'function relojesPersona_(p, aunDeBaja) {\n  return { empresa: "Helitec", cedula: cedulaNorm(p.cedula), persona: String(p.persona || "") };\n  if (!p._post)']]);
  if (d) {
    d.entrar(P425.rosa, 'tel-rosa');
    const r = d.reloj('wearable_vincular', P425.rosa, 'tel-rosa', '', { marca: 'garmin', consiento: true });
    PRUEBAS.igual([r.ok, d.junction.pedidos.length > 0], [true, true], 'discriminador: sin `relojesPersona_`, entra sin la sesión');
  }
});

PRUEBAS.caso('🔒 P425 · con la sesión de OTRA persona tampoco: Luis no conecta un reloj a nombre de Rosa', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Niega: `relojesPersona_`, la sesión tiene que ser la de ESA empresa y ESA cédula (`sesClavePersona`, como `tareasMotivoClave_`). */
  const m = p425Mundo();
  /* Rosa tiene su contraseña: el rechazo tiene que salir de comparar la sesión, no de que a ella le falte la credencial. */
  const rosa = m.entrar(P425.rosa, 'tel-rosa');
  const luis = m.entrar(P425.luis, 'tel-luis');
  PRUEBAS.cierto(!rosa.error && !luis.error, 'Rosa y Luis entran · ' + (rosa.error || luis.error || ''));
  const r = m.reloj('wearable_vincular', P425.rosa, 'tel-luis', luis.token, { marca: 'garmin', consiento: true });
  PRUEBAS.igual([r.ok, r.motivo, m.junction.pedidos.length], [false, 'necesita_clave', 0], '🔴 la sesión de Luis con la cédula de Rosa: no');
  const leer = m.reloj('wearable_mis_datos', P425.rosa, 'tel-luis', luis.token);
  PRUEBAS.igual(leer.motivo, 'necesita_clave', '🔴 ni lee con quién está conectada');
  const d = p425Parche([['if (!sesR || norm(sesR.usuario) !== norm(sesClavePersona(empCanon, ced))) return NECESITA;', 'if (!sesR) return NECESITA;']]);
  if (d) {
    d.entrar(P425.rosa, 'tel-rosa');
    const l2 = d.entrar(P425.luis, 'tel-luis');
    const r2 = d.reloj('wearable_vincular', P425.rosa, 'tel-luis', l2.token, { marca: 'garmin', consiento: true });
    PRUEBAS.igual(r2.ok, true, 'discriminador: sin comparar de quién es la sesión, Luis la conecta');
  }
});

PRUEBAS.caso('P425 · con su sesión: un usuario en Junction con un número opaco y un mes de historia, y el enlace de su marca', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Concede: `accionRelojVincular` (después de `relojesPersona_`, con la configuración de `relojesConfig_`). */
  const m = p425Mundo();
  const v = p425RosaVincula(m);
  PRUEBAS.cierto(!v.error, 'Rosa entra · ' + (v.error || ''));
  PRUEBAS.igual([v.r.ok, v.r.marca, /^https:\/\/link\.tryvital\.io\//.test(v.r.enlace)], [true, 'garmin', true], '🔴 devuelve el enlace de Junction · ' + JSON.stringify(v.r));
  const alta = m.junction.de('post', '/v2/user'), enl = m.junction.de('post', '/v2/link/token');
  PRUEBAS.igual([alta.length, enl.length], [1, 1], 'un alta y un enlace');
  const c = alta[0].cuerpo;
  PRUEBAS.cierto(/^silva-[0-9a-f]{40}$/.test(c.client_user_id), '🔴 el número es opaco · ' + c.client_user_id);
  PRUEBAS.cierto(c.client_user_id.indexOf('12345678') < 0 && !/rosa|mena|helitec/i.test(c.client_user_id), '🔴 sin la cédula, el nombre ni la empresa');
  PRUEBAS.igual([c.ingestion_start, c.fallback_time_zone], ['2026-11-25', 'America/Caracas'], '🔴 un mes de historia (F142c), en hora de Caracas');
  PRUEBAS.igual([enl[0].cuerpo.provider, enl[0].cuerpo.user_id, enl[0].cuerpo.redirect_url],
    ['garmin', 'a0000000-0000-4000-8000-000000000001', 'https://silvasaludfatiga.aeroambulanciasilva.com/?relojes=volver'], 'el enlace va directo a la marca y vuelve a la app');
  PRUEBAS.igual(m.junction.pedidos.map(x => [x.url.replace(/\/v2\/.*$/, ''), x.clave]),
    [['https://api.sandbox.us.junction.com', P425_CLAVE], ['https://api.sandbox.us.junction.com', P425_CLAVE]], 'al entorno de prueba de EE. UU., con la clave de las propiedades');
  const f = m.hoja('Relojes');
  PRUEBAS.igual(f.map(x => [x[0], x[1], x[2], x[3], x[4], x[6], x[7], x[9], x[12]]),
    [['Helitec', '12345678', 'Rosa Mena', 'sandbox', 'a0000000-0000-4000-8000-000000000001', '', 'sin_conectar', '2026-11-25', '1']], '🔴 la fila de la hoja Relojes (versión 1)');
  PRUEBAS.igual(m.bitReloj(), [['reloj_vinculo_pedido', 'Rosa Mena', { cedula: '12345678', marca: 'garmin', entorno: 'sandbox' }]],
    'y su línea en la bitácora (R3), con la cédula en el detalle');
  /* Discriminadores: el número con la cédula adentro, y otra cantidad de historia. */
  const d1 = p425Parche([['  return "silva-" + hex;', '  return "silva-" + cedulaNorm(ced);']]);
  if (d1) { p425RosaVincula(d1); PRUEBAS.cierto(d1.junction.de('post', '/v2/user')[0].cuerpo.client_user_id.indexOf('12345678') >= 0, 'discriminador: con la cédula en el número, se ve'); }
  const d2 = p425Parche([['var RELOJES_DIAS_HISTORIA = 30;', 'var RELOJES_DIAS_HISTORIA = 90;']]);
  if (d2) { p425RosaVincula(d2); PRUEBAS.igual(d2.junction.de('post', '/v2/user')[0].cuerpo.ingestion_start, '2026-09-26', 'discriminador: con 90 días, otra fecha'); }
});

PRUEBAS.caso('P425 · el doble toque: un solo usuario en Junction y una sola fila; y si la fila se perdió, el mismo número recupera el mismo usuario', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* R15 · upsert por empresa + cédula + entorno (`relojesCambiar_`); el número sale del hecho (`relojesIdCliente_`), así que un reintento
     no crea otro usuario. Junction contesta 400 con el `user_id` del que ya existe (medido el 2026-12-25). */
  const m = p425Mundo();
  const v = p425RosaVincula(m);
  const otra = m.reloj('wearable_vincular', P425.rosa, 'tel-rosa', v.token, { marca: 'garmin', consiento: true });
  PRUEBAS.igual([otra.ok, m.junction.de('post', '/v2/user').length, m.junction.de('post', '/v2/link/token').length, m.hoja('Relojes').length],
    [true, 1, 2, 1], '🔴 dos pedidos: un alta, dos enlaces, una fila');
  /* La fila se pierde (alguien la borró a mano): el alta da 400 y se reusa ese usuario. */
  const sh = m.env.__libro.getSheetByName('Relojes');
  sh.deleteRow(2);
  const tras = m.reloj('wearable_vincular', P425.rosa, 'tel-rosa', v.token, { marca: 'oura', consiento: true });
  PRUEBAS.igual([tras.ok, m.junction.de('post', '/v2/user').length, Object.keys(m.junction.usuarios).length, m.hoja('Relojes').map(x => x[4])],
    [true, 2, 1, ['a0000000-0000-4000-8000-000000000001']], '🔴 el 400 trae el mismo usuario: sigue habiendo uno solo');
  const d = p425Parche([['         : (r.http === 400 && r.cuerpo && r.cuerpo.detail && r.cuerpo.detail.user_id) ? String(r.cuerpo.detail.user_id) : "";', '         : "";']]);
  if (d) {
    const dv = p425RosaVincula(d);
    d.env.__libro.getSheetByName('Relojes').deleteRow(2);
    const dt = d.reloj('wearable_vincular', P425.rosa, 'tel-rosa', dv.token, { marca: 'oura', consiento: true });
    PRUEBAS.igual(dt.motivo, 'relojes_no_responde', 'discriminador: sin leer el 400, la persona queda trabada');
  }
});

PRUEBAS.caso('P425 · una marca que no está en la lista, o sin aceptar: no llama a nadie', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Niega: `accionRelojVincular` (`RELOJES_MARCAS` y `consiento`, la aceptación de la pantalla: R4). */
  const m = p425Mundo();
  const s = m.entrar(P425.rosa, 'tel-rosa');
  const apple = m.reloj('wearable_vincular', P425.rosa, 'tel-rosa', s.token, { marca: 'apple_health_kit', consiento: true });
  const sinAceptar = m.reloj('wearable_vincular', P425.rosa, 'tel-rosa', s.token, { marca: 'garmin' });
  const noAcepta = m.reloj('wearable_vincular', P425.rosa, 'tel-rosa', s.token, { marca: 'garmin', consiento: false });
  PRUEBAS.igual([apple.motivo, sinAceptar.motivo, noAcepta.motivo], ['reloj_marca', 'reloj_sin_consentimiento', 'reloj_sin_consentimiento'], '🔴 los tres, rechazados');
  PRUEBAS.igual([m.junction.pedidos.length, m.hoja('Relojes').length], [0, 0], '🔴 sin red y sin fila');
  const d = p425Parche([['  if (!(p.consiento === true || String(p.consiento) === "1" || String(p.consiento) === "true")) {', '  if (false) {']]);
  if (d) { const ds = d.entrar(P425.rosa, 'tel-rosa'); PRUEBAS.igual(d.reloj('wearable_vincular', P425.rosa, 'tel-rosa', ds.token, { marca: 'garmin' }).ok, true, 'discriminador: sin pedir la aceptación, conecta'); }
});

PRUEBAS.caso('P425 · sin la clave cargada: las cuatro contestan que no está disponible, y no salen a la red', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Niega: `relojesConfig_` (sin `JUNCTION_API_KEY`, o con una clave que no tiene la forma de las de Junction). */
  const m = p425Mundo({ sinClave: true });
  const s = m.entrar(P425.rosa, 'tel-rosa');
  const rs = ['wearable_vincular', 'wearable_estado', 'wearable_desvincular'].map(a => m.reloj(a, P425.rosa, 'tel-rosa', s.token, { marca: 'garmin', consiento: true }).motivo);
  const mis = m.reloj('wearable_mis_datos', P425.rosa, 'tel-rosa', s.token);
  PRUEBAS.igual([rs, mis.ok, mis.disponible], [['relojes_apagados', 'relojes_apagados', 'relojes_apagados'], true, false], '🔴 «todavía no está disponible»');
  PRUEBAS.igual(m.junction.pedidos.length, 0, '🔴 sin red');
  const cruzada = p425Mundo({ propiedades: { JUNCTION_API_KEY: 'una-clave-cualquiera-sin-prefijo-000000' } });
  const cs = cruzada.entrar(P425.rosa, 'tel-rosa');
  PRUEBAS.igual(cruzada.reloj('wearable_vincular', P425.rosa, 'tel-rosa', cs.token, { marca: 'garmin', consiento: true }).motivo, 'relojes_apagados',
    'una clave sin la forma de Junction tampoco');
  const d = p425Parche([['  if (!m || !sal) return null;', '  if (!sal) return null; m = m || ["", "sk", "us"];']]);
  if (d) {
    const dm = p425Mundo({ cambios: [['  if (!m || !sal) return null;', '  if (!sal) return null; m = m || ["", "sk", "us"];']], propiedades: { JUNCTION_API_KEY: 'una-clave-cualquiera-sin-prefijo-000000' } });
    const ds = dm.entrar(P425.rosa, 'tel-rosa');
    dm.reloj('wearable_vincular', P425.rosa, 'tel-rosa', ds.token, { marca: 'garmin', consiento: true });
    PRUEBAS.cierto(dm.junction.pedidos.length > 0, 'discriminador: sin mirar la forma de la clave, sale a la red con cualquier cosa');
  }
});

PRUEBAS.caso('P425 · estado: lo conectado se guarda, y la conexión se anota una vez', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `accionRelojEstado` pregunta a Junction (`/v2/user/providers`) y escribe sólo si cambió. */
  const m = p425Mundo();
  const v = p425RosaVincula(m);
  const antes = m.reloj('wearable_estado', P425.rosa, 'tel-rosa', v.token);
  PRUEBAS.igual([antes.ok, antes.conectadas], [true, []], 'antes de terminar en Garmin: nada conectado');
  m.junction.conectar('a0000000-0000-4000-8000-000000000001', 'garmin');
  const e1 = m.reloj('wearable_estado', P425.rosa, 'tel-rosa', v.token);
  const e2 = m.reloj('wearable_estado', P425.rosa, 'tel-rosa', v.token);
  PRUEBAS.igual([e1.conectadas, e2.conectadas, e1.marcas[0].estado], [['garmin'], ['garmin'], 'connected'], '🔴 Garmin conectado');
  PRUEBAS.igual(m.hoja('Relojes').map(x => [x[6], x[7]]), [['garmin', 'conectado']], '🔴 y en la hoja');
  PRUEBAS.igual(m.bitReloj().map(x => x[0]), ['reloj_vinculo_pedido', 'reloj_conectado'], '🔴 una sola línea de «conectado», aunque se pregunte dos veces');
  PRUEBAS.cierto(m.respuestas.every(t => t.indexOf('error_details') < 0), 'el texto de error de Junction no viaja a la app');
  /* La persona la desconecta desde la página de Garmin (no desde la app): la próxima consulta lo ve y lo anota como del fabricante. */
  m.junction.conexiones['a0000000-0000-4000-8000-000000000001'] = [];
  const e3 = m.reloj('wearable_estado', P425.rosa, 'tel-rosa', v.token);
  PRUEBAS.igual([e3.conectadas, m.hoja('Relojes').map(x => [x[6], x[7]])], [[], [['', 'sin_conectar']]], '🔴 desconectada afuera: la hoja lo sigue');
  PRUEBAS.igual(m.bitReloj().slice(-1).map(x => [x[0], x[2].origen]), [['reloj_desvinculado', 'fabricante']], '🔴 y la bitácora dice que fue del lado del fabricante');
  /* La línea única la da la comparación contra lo guardado (`viejas`, la fila leída dentro del candado). */
  const d = p425Parche([['    var viejas = relojesListaMarcas_(actual.marcas).sort(), lineas = [];', '    var viejas = [], lineas = [];']]);
  if (d) {
    const dv = p425RosaVincula(d);
    d.junction.conectar('a0000000-0000-4000-8000-000000000001', 'garmin');
    d.reloj('wearable_estado', P425.rosa, 'tel-rosa', dv.token); d.reloj('wearable_estado', P425.rosa, 'tel-rosa', dv.token);
    PRUEBAS.igual(d.bitReloj().filter(x => x[0] === 'reloj_conectado').length, 2, 'discriminador: sin comparar con lo guardado, se anota dos veces');
  }
});

PRUEBAS.caso('P425 · desconectar: Junction deja de traer esa marca, la hoja dice desvinculado y queda en la bitácora', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `accionRelojDesvincular` → `DELETE /v2/user/{id}/{marca}`. Lo que ya trajo y el usuario de Junction quedan (no es P425). */
  const m = p425Mundo();
  const v = p425RosaVincula(m);
  m.junction.conectar('a0000000-0000-4000-8000-000000000001', 'garmin');
  m.reloj('wearable_estado', P425.rosa, 'tel-rosa', v.token);
  const r = m.reloj('wearable_desvincular', P425.rosa, 'tel-rosa', v.token, { marca: 'garmin' });
  PRUEBAS.igual([r.ok, r.desvinculado, r.conectadas], [true, true, []], '🔴 desconectado');
  PRUEBAS.igual(m.junction.de('delete', /^\/v2\/user\//).map(x => x.ruta), ['/v2/user/a0000000-0000-4000-8000-000000000001/garmin'], 'el DELETE de esa marca');
  PRUEBAS.igual(m.hoja('Relojes').map(x => [x[6], x[7]]), [['', 'desvinculado']], '🔴 la hoja');
  PRUEBAS.igual(m.bitReloj().map(x => [x[0], x[2].origen]), [['reloj_vinculo_pedido', undefined], ['reloj_conectado', undefined], ['reloj_desvinculado', 'persona']], 'la bitácora');
  const mis = m.reloj('wearable_mis_datos', P425.rosa, 'tel-rosa', v.token);
  PRUEBAS.igual([mis.disponible, mis.conectadas, mis.estado, mis.desde], [true, [], 'desvinculado', '2026-11-25'], 'mis_datos lo lee de la hoja');
  const antesDeMis = m.junction.pedidos.length;
  m.reloj('wearable_mis_datos', P425.rosa, 'tel-rosa', v.token);
  PRUEBAS.igual(m.junction.pedidos.length, antesDeMis, 'mis_datos no sale a la red');
});

PRUEBAS.caso('P425 · Junction caído: no se escribe nada a medias, y se dice', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const m = p425Mundo();
  m.junction.caido = (ruta) => ruta === '/v2/link/token';
  const v = p425RosaVincula(m);
  PRUEBAS.igual([v.r.ok, v.r.motivo], [false, 'relojes_no_responde'], '🔴 sin enlace, ok:false');
  PRUEBAS.igual([m.hoja('Relojes').length, m.bitReloj().length], [0, 0], '🔴 ni fila ni bitácora');
  m.junction.caido = null;
  const otra = m.reloj('wearable_vincular', P425.rosa, 'tel-rosa', v.token, { marca: 'garmin', consiento: true });
  PRUEBAS.igual([otra.ok, Object.keys(m.junction.usuarios).length], [true, 1], 'al volver la red, conecta, con el mismo usuario');
  const d = p425Parche([['  if (!/^https:\\/\\//.test(enlace)) return relojesNoResponde_("post", "/v2/link/token", rl ? rl.http : 0);\n', '']]);
  if (d) { d.junction.caido = (ruta) => ruta === '/v2/link/token'; p425RosaVincula(d); PRUEBAS.igual(d.hoja('Relojes').length, 1, 'discriminador: sin mirar el enlace, escribe la fila igual'); }
});

PRUEBAS.caso('🔒 P425 · lo del reloj en la bitácora: lo ve el servicio médico; el supervisor, HSEQ y Dirección no', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Concede: `relojesVeLoMedico_` (vista «medico» o administrador) en `accionBitacora` y en `accionActividad`. ADR 027, punto 6. */
  const m = p425Mundo();
  const v = p425RosaVincula(m);
  m.junction.conectar('a0000000-0000-4000-8000-000000000001', 'garmin');
  m.reloj('wearable_estado', P425.rosa, 'tel-rosa', v.token);
  const acciones = clave => (m.panel('accionBitacora', clave).eventos || []).map(e => e.accion).filter(a => P425_ACCIONES.indexOf(a) >= 0);
  const act = clave => (m.panel('accionActividad', clave).items || []).filter(i => P425_ACCIONES.indexOf(i.que) >= 0).length;
  PRUEBAS.igual(acciones('med-h391'), ['reloj_vinculo_pedido', 'reloj_conectado'], 'el servicio médico las ve');
  PRUEBAS.igual(['sup-h391', 'dir-h391', 'hseq-h391'].map(acciones), [[], [], []], '🔴 el supervisor, Dirección y HSEQ, en la bitácora, no');
  PRUEBAS.igual([act('med-h391') > 0, act('sup-h391'), act('dir-h391'), act('hseq-h391')], [true, 0, 0, 0], '🔴 ni en «últimos movimientos»');
  const d = p425Parche([['  if (!relojesVeLoMedico_(acc)) eventos = eventos.filter(', '  if (false) eventos = eventos.filter(']]);
  if (d) {
    const dv = p425RosaVincula(d);
    PRUEBAS.cierto(!dv.error && (d.panel('accionBitacora', 'sup-h391').eventos || []).some(e => e.accion === 'reloj_vinculo_pedido'), 'discriminador: sin el filtro, el supervisor la ve');
  }
  const d2 = p425Parche([['      if (!relojesVeLoMedico_(acc) && ACT_SOLO_MEDICO_GS[queAcc.trim().toLowerCase()]) continue;', '']]);
  if (d2) {
    p425RosaVincula(d2);
    PRUEBAS.cierto((d2.panel('accionActividad', 'sup-h391').items || []).some(i => i.que === 'reloj_vinculo_pedido'), 'discriminador: sin el de actividad, también');
  }
});

PRUEBAS.caso('🔒 P425 · la clave de Junction no sale nunca: ni en las respuestas, ni en la hoja, ni en la bitácora', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const m = p425Mundo();
  const v = p425RosaVincula(m);
  m.junction.conectar('a0000000-0000-4000-8000-000000000001', 'garmin');
  ['wearable_estado', 'wearable_mis_datos'].forEach(a => m.reloj(a, P425.rosa, 'tel-rosa', v.token));
  m.reloj('wearable_desvincular', P425.rosa, 'tel-rosa', v.token, { marca: 'garmin' });
  const celdas = ['Relojes', 'Bitácora'].map(h => JSON.stringify(m.hoja(h))).join('');
  PRUEBAS.igual([m.respuestas.length >= 6, m.respuestas.some(t => t.indexOf(P425_CLAVE) >= 0), celdas.indexOf(P425_CLAVE) >= 0, celdas.indexOf('sal-de-prueba') >= 0],
    [true, false, false, false], '🔴 ni la clave ni la sal');
  /* Discriminador: una respuesta que la deja pasar. */
  const d = p425Parche([['  return json({ ok:true, disponible:true, deBaja: !!q.deBaja, entorno: cfg.entorno,', '  return json({ ok:true, disponible:true, clave: cfg.clave, entorno: cfg.entorno,']]);
  if (d) { const dv = p425RosaVincula(d); d.reloj('wearable_mis_datos', P425.rosa, 'tel-rosa', dv.token); PRUEBAS.cierto(d.respuestas.some(t => t.indexOf(P425_CLAVE) >= 0), 'discriminador: se ve'); }
});

PRUEBAS.caso('P425 · la demostración no conecta relojes', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const m = p425Mundo();
  const r = m.reloj('wearable_vincular', P425.rosa, 'tel-rosa', 'ses_x.y', { empresa: 'Empresa Demo', marca: 'garmin', consiento: true });
  PRUEBAS.igual([r.motivo, m.junction.pedidos.length], ['reloj_demo', 0], 'Empresa Demo: no');
});

PRUEBAS.caso('🔒 P425 · relojes_configurar: el entorno sale del prefijo, la sal se crea una vez y la clave no vuelve; sin el token, nada', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `mantRelojesConfigurar_`, la que corre `accionMantenimiento` con `tarea=relojes_configurar` y el token (el token no está en este repo). */
  const m = p425Mundo({ sinClave: true });
  const sinToken = JSON.parse(m.a.accionMantenimiento({ token: 'mal', tarea: 'relojes_configurar', clave: P425_CLAVE, _post: true }).getContent());
  PRUEBAS.igual([sinToken.ok, m.propiedades.JUNCTION_API_KEY], [false, undefined], '🔴 con un token malo no se guarda nada');
  const porGet = m.a.mantRelojesConfigurar_({ clave: P425_CLAVE });
  PRUEBAS.igual([porGet.ok, m.propiedades.JUNCTION_API_KEY], [false, undefined], 'por GET, no');
  const r1 = m.a.mantRelojesConfigurar_({ clave: P425_CLAVE, _post: true });
  const sal1 = m.propiedades.JUNCTION_SAL;
  const r2 = m.a.mantRelojesConfigurar_({ clave: 'pk_eu_otra-clave-inventada-de-produccion-1', _post: true });
  PRUEBAS.igual([r1.ok, r1.entorno, r1.region, r1.salNueva, r2.entorno, r2.region, r2.salNueva], [true, 'sandbox', 'us', true, 'produccion', 'eu', false], '🔴 el entorno y la región, del prefijo');
  PRUEBAS.igual([!!sal1, m.propiedades.JUNCTION_SAL === sal1, JSON.stringify([r1, r2]).indexOf('clave-') < 0], [true, true, true], '🔴 la sal no cambia, y la clave no vuelve');
  const mala = m.a.mantRelojesConfigurar_({ clave: 'cualquier-cosa', _post: true });
  PRUEBAS.igual(mala.ok, false, 'una clave sin la forma de Junction, no');
  PRUEBAS.cierto(/if \(tarea === "relojes_configurar"\)/.test(CTX.gs), 'y `accionMantenimiento` la tiene en su lista cerrada');
  const d = p425Parche([['  if (!String(pr.getProperty("JUNCTION_SAL") || "").trim()) {', '  if (true) {']]);
  if (d) {
    const dm = p425Mundo({ sinClave: true, cambios: [['  if (!String(pr.getProperty("JUNCTION_SAL") || "").trim()) {', '  if (true) {']] });
    dm.a.mantRelojesConfigurar_({ clave: P425_CLAVE, _post: true }); const s1 = dm.propiedades.JUNCTION_SAL;
    dm.a.mantRelojesConfigurar_({ clave: P425_CLAVE, _post: true });
    PRUEBAS.cierto(dm.propiedades.JUNCTION_SAL !== s1, 'discriminador: si la sal se rehace, cambia el número de todos');
  }
});

PRUEBAS.caso('🔒 P425 · a quien la empresa dio de baja no se le conecta un reloj, aunque su sesión siga viva', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Niega: `relojesPersona_` → `nominaPersonaDeBaja_` (la columna Estado de `Nómina`, la 14). La sesión se emitió cuando estaba activa. */
  const conBaja = mm => {
    const s = mm.entrar(P425.rosa, 'tel-rosa');
    const sh = mm.env.__libro.getSheetByName('Nómina');
    const v = sh.getDataRange().getValues();
    for (let i = 1; i < v.length; i++) if (String(v[i][2]) === P425.rosa[1]) sh.getRange(i + 1, 14).setValue('Baja');
    return s;
  };
  const m = p425Mundo();
  const s = conBaja(m);
  PRUEBAS.cierto(!s.error, 'Rosa entró antes de la baja · ' + (s.error || ''));
  const r = m.reloj('wearable_vincular', P425.rosa, 'tel-rosa', s.token, { marca: 'garmin', consiento: true });
  PRUEBAS.igual([r.ok, r.motivo, m.junction.pedidos.length, m.hoja('Relojes').length], [false, 'baja', 0, 0], '🔴 de baja: no, y sin red ni fila');
  /* Hallazgo 1 del verificador: con otro nombre en el pedido («R. Mena»), la baja se miraba por el par nombre + cédula y no aparecía. */
  const otroNombre = ['wearable_vincular', 'wearable_estado'].map(a => m.reloj(a, ['R. Mena', P425.rosa[1]], 'tel-rosa', s.token, { marca: 'garmin', consiento: true }).motivo);
  PRUEBAS.igual([otroNombre, m.junction.pedidos.length], [['baja', 'baja'], 0], '🔴 con otro nombre en el pedido, tampoco');
  /* Desconectar y ver lo suyo, sí: sólo achican lo que se trae (`relojesPersona_(p, true)` al desconectar, `relojesPersona_(p, "persona")`
     al ver). K06 · verificador, V2: ver estando de baja es sólo de la persona, no de la sesión del atajo (lo mide p438-k06-servidor). */
  const mb = p425Mundo();
  const vb = p425RosaVincula(mb);
  mb.junction.conectar('a0000000-0000-4000-8000-000000000001', 'garmin');
  mb.reloj('wearable_estado', P425.rosa, 'tel-rosa', vb.token);
  const shb = mb.env.__libro.getSheetByName('Nómina'), vbv = shb.getDataRange().getValues();
  for (let i = 1; i < vbv.length; i++) if (String(vbv[i][2]) === P425.rosa[1]) shb.getRange(i + 1, 14).setValue('Baja');
  const misB = mb.reloj('wearable_mis_datos', P425.rosa, 'tel-rosa', vb.token);
  const desB = mb.reloj('wearable_desvincular', P425.rosa, 'tel-rosa', vb.token, { marca: 'garmin' });
  PRUEBAS.igual([misB.ok, misB.deBaja, misB.conectadas, desB.ok, desB.desvinculado, mb.junction.conexiones['a0000000-0000-4000-8000-000000000001']],
    [true, true, ['garmin'], true, true, []], '🔴 de baja: ve que tiene Garmin (y que está de baja) y lo puede desconectar');
  PRUEBAS.igual(mb.reloj('wearable_estado', P425.rosa, 'tel-rosa', vb.token).motivo, 'baja', 'estado (que escribe), no');
  const db = p425Parche([['  var q = relojesPersona_(p, true);   // también de baja: desconectar sólo achica lo que se trae', '  var q = relojesPersona_(p);']]);
  if (db) {
    const dvb = p425RosaVincula(db);
    const shd = db.env.__libro.getSheetByName('Nómina'), vd = shd.getDataRange().getValues();
    for (let i = 1; i < vd.length; i++) if (String(vd[i][2]) === P425.rosa[1]) shd.getRange(i + 1, 14).setValue('Baja');
    PRUEBAS.igual(db.reloj('wearable_desvincular', P425.rosa, 'tel-rosa', dvb.token, { marca: 'garmin' }).motivo, 'baja', 'discriminador: sin la excepción, de baja no puede desconectar');
  }
  const LINEA = '  if (deBaja && !aunDeBaja) return { error: json({ ok:false, motivo:"baja", error:"Tu empresa te dio de baja en la nómina." }) };\n';
  const d = p425Parche([[LINEA, '']]);
  if (d) {
    const ds = conBaja(d);
    PRUEBAS.igual(d.reloj('wearable_vincular', P425.rosa, 'tel-rosa', ds.token, { marca: 'garmin', consiento: true }).ok, true, 'discriminador: sin mirar la baja, conecta');
  }
  const d2 = p425Parche([['  var deBaja = nominaPersonaDeBaja_(empCanon, ced);', '  var deBaja = nominaPersonaDeBaja_(empCanon, ced, p.persona);']]);
  if (d2) {
    const ds = conBaja(d2);
    PRUEBAS.igual([d2.reloj('wearable_vincular', P425.rosa, 'tel-rosa', ds.token, { marca: 'garmin', consiento: true }).motivo,
                   d2.reloj('wearable_vincular', ['R. Mena', P425.rosa[1]], 'tel-rosa', ds.token, { marca: 'garmin', consiento: true }).ok],
      ['baja', true], 'discriminador: con el nombre del pedido, su nombre real se frena y otro pasa');
  }
});

PRUEBAS.caso('P425 · relojes_probar: prueba la clave contra Junction sin tocar a ninguna persona', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `mantRelojesProbar_`: la lista de marcas, un usuario de prueba fijo («silva-autoprueba») y un enlace de Garmin. */
  const m = p425Mundo();
  const r1 = m.a.mantRelojesProbar_();
  const r2 = m.a.mantRelojesProbar_();
  PRUEBAS.igual([r1.ok, r1.entorno, r1.region, r1.marcas.nuestras, r1.usuarioPrueba.ok, r1.enlace.http, r1.enlace.host],
    [true, 'sandbox', 'us', ['garmin', 'oura', 'polar', 'withings', 'ultrahuman', 'google_health'], true, 200, 'https://link.tryvital.io'],
    '🔴 las seis marcas existen en Junction, el usuario de prueba y el enlace');
  PRUEBAS.igual([r2.ok, Object.keys(m.junction.usuarios).length, m.junction.de('post', '/v2/user').map(x => x.cuerpo.client_user_id)],
    [true, 1, ['silva-autoprueba', 'silva-autoprueba']], 'dos veces: el mismo usuario de prueba (el 400 lo devuelve)');
  PRUEBAS.igual([m.hoja('Relojes').length, m.bitReloj().length, JSON.stringify([r1, r2]).indexOf(P425_CLAVE)], [0, 0, -1], 'sin fila, sin bitácora y sin la clave');
  /* Hallazgo 4 del verificador: el alta de prueba no mandaba `ingestion_start`, así que no probaba la forma que usa la app. */
  p425RosaVincula(m);
  const altas = m.junction.de('post', '/v2/user').map(x => x.cuerpo);
  PRUEBAS.igual([Object.keys(altas[0]).sort(), altas[0].ingestion_start, r1.usuarioPrueba.http],
    [Object.keys(altas[2]).sort(), '2026-11-25', 200], '🔴 el alta de prueba lleva las mismas claves que la de una persona, con la fecha');
  const dp = p425Parche([['  var a = relojesAlta_(cfg, "silva-autoprueba", diaFijoMas_(hoyFijo_(), -RELOJES_DIAS_HISTORIA));',
                          '  var a = relojesAlta_(cfg, "silva-autoprueba", "25/11/2026");']]);
  if (dp) { const rp = dp.a.mantRelojesProbar_(); PRUEBAS.igual([rp.ok, rp.usuarioPrueba.http], [false, 422], 'discriminador: con la fecha mal, Junction la rechaza y la prueba lo dice'); }
  const dp2 = p425Parche([['  var a = relojesAlta_(cfg, "silva-autoprueba", diaFijoMas_(hoyFijo_(), -RELOJES_DIAS_HISTORIA));',
                           '  var a = relojesAlta_(cfg, "silva-autoprueba", undefined);']]);
  if (dp2) {
    dp2.a.mantRelojesProbar_(); p425RosaVincula(dp2);
    const al = dp2.junction.de('post', '/v2/user').map(x => Object.keys(x.cuerpo).sort().join(','));
    PRUEBAS.cierto(al[0] !== al[1], 'discriminador: sin la fecha (como antes), las claves del alta de prueba ya no son las de una persona');
  }
  const sin = p425Mundo({ sinClave: true }).a.mantRelojesProbar_();
  PRUEBAS.igual(sin.ok, false, 'sin clave: no');
  PRUEBAS.cierto(/if \(tarea === "relojes_probar"\)/.test(CTX.gs), 'y `accionMantenimiento` la tiene');
  const d = p425Parche([['var RELOJES_MARCAS = ["garmin", "oura", "polar", "withings", "ultrahuman", "google_health"];',
                         'var RELOJES_MARCAS = ["garmin", "oura", "polar", "withings", "ultrahuman", "google_health", "fitbit"];']]);
  if (d) PRUEBAS.igual(d.a.mantRelojesProbar_().marcas.nuestras.length, 6, 'discriminador: una marca que Junction no tiene no aparece entre las nuestras');
});

PRUEBAS.caso('🔒 P425 · HSEQ: la línea oculta del reloj no gasta un seudónimo (sin huecos en P1, P2…)', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `accionBitacora`: el filtro de `ACT_SOLO_MEDICO_GS` corre ANTES de `bitacoraParaHseq_`. Al revés, la línea del reloj de Rosa
     (sujeto «Rosa Mena») tomaba un número que después no se mostraba, y la numeración salteada decía que había algo oculto. */
  const m = p425Mundo();
  p425RosaVincula(m);                         // las de su contraseña (sujeto: su cédula) y la del reloj (sujeto: su nombre)
  m.entrar(P425.luis, 'tel-luis');            // y las de Luis, después
  const sujetos = clave => [...new Set((m.panel('accionBitacora', clave).eventos || []).map(e => e.sujeto))].sort();
  PRUEBAS.igual(sujetos('hseq-h391'), ['P1', 'P2'], '🔴 HSEQ ve a dos personas, P1 y P2, sin hueco');
  PRUEBAS.igual(sujetos('dir-h391'), ['P1', 'P2'], '🔴 Dirección, igual');
  const d = p425Parche([[
    '  if (!relojesVeLoMedico_(acc)) eventos = eventos.filter(function (ev) { return !ACT_SOLO_MEDICO_GS[String((ev && ev.accion) || "").trim().toLowerCase()]; });\n  if (acc.vista === "hseq" && !esAdminMaestro_(acc)) eventos = bitacoraParaHseq_(eventos);\n',
    '  if (acc.vista === "hseq" && !esAdminMaestro_(acc)) eventos = bitacoraParaHseq_(eventos);\n  if (!relojesVeLoMedico_(acc)) eventos = eventos.filter(function (ev) { return !ACT_SOLO_MEDICO_GS[String((ev && ev.accion) || "").trim().toLowerCase()]; });\n']]);
  if (d) {
    p425RosaVincula(d); d.entrar(P425.luis, 'tel-luis');
    PRUEBAS.igual([...new Set((d.panel('accionBitacora', 'hseq-h391').eventos || []).map(e => e.sujeto))].sort(), ['P1', 'P3'],
      'discriminador: con el orden viejo, P2 se gasta en la línea oculta');
  }
});

/* ═══ Los arreglos de los hallazgos del verificador (2026-12-25) ═══════════════════════════════════════════════════════════════ */

PRUEBAS.caso('🔒 P425 · el nombre de la hoja y de la bitácora lo da el servidor, no el pedido (hallazgo 2)', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Concede: `relojesNombreDe_` (la fila activa de la nómina; si no está, el `Usuario` de su credencial; si tampoco, la cédula). El pedido
     trae `persona`, pero con su propia sesión Rosa no puede dejar escrito que lo hizo otro. */
  const m = p425Mundo();
  const s = m.entrar(P425.rosa, 'tel-rosa');
  const r = m.reloj('wearable_vincular', ['Luis Conclave', P425.rosa[1]], 'tel-rosa', s.token, { marca: 'garmin', consiento: true });
  PRUEBAS.igual([r.ok, m.hoja('Relojes').map(x => x[2]), m.bitReloj().map(x => [x[1], x[2].cedula])],
    [true, ['Rosa Mena'], [['Rosa Mena', '12345678']]], '🔴 con «Luis Conclave» en el pedido, la hoja y la bitácora dicen Rosa Mena, con su cédula');
  const quien = JSON.parse(m.hoja('Bitácora').filter(f => String(f[2]) === 'reloj_vinculo_pedido')[0][12]).actor;
  PRUEBAS.igual(quien, 'Rosa Mena', '🔴 y el actor también');
  /* El orden: la nómina manda; sin nómina, el nombre de su contraseña. Cada llamada es una ejecución nueva, así que la nómina se relee. */
  const nom = m.env.__libro.getSheetByName('Nómina');
  const filaDeRosa = () => { const v = nom.getDataRange().getValues(); for (let i = 1; i < v.length; i++) if (String(v[i][2]) === P425.rosa[1]) return i + 1; return 0; };
  nom.getRange(filaDeRosa(), 2).setValue('Rosa María Mena');
  m.reloj('wearable_vincular', P425.rosa, 'tel-rosa', s.token, { marca: 'garmin', consiento: true });
  PRUEBAS.igual(m.hoja('Relojes').map(x => x[2]), ['Rosa María Mena'], '🔴 la nómina cambió el nombre: la hoja sigue a la nómina');
  nom.deleteRow(filaDeRosa());
  m.reloj('wearable_vincular', P425.rosa, 'tel-rosa', s.token, { marca: 'garmin', consiento: true });
  PRUEBAS.igual(m.hoja('Relojes').map(x => x[2]), ['Rosa Mena'], '🔴 sin fila en la nómina: el nombre con el que creó su contraseña');
  /* K06 · la línea que devuelve `relojesPersona_` lleva también el `origen` de la sesión («atajo» o vacío), que usa `relojesQuien_`. */
  const d = p425Parche([['  return { empresa: empCanon, cedula: ced, persona: relojesNombreDe_(alias, empCanon, ced, credR), deBaja: deBaja, origen: delAtajo ? "atajo" : "" };',
                         '  return { empresa: empCanon, cedula: ced, persona: String(p.persona || "").trim(), deBaja: deBaja, origen: delAtajo ? "atajo" : "" };']]);
  if (d) {
    const ds = d.entrar(P425.rosa, 'tel-rosa');
    d.reloj('wearable_vincular', ['Luis Conclave', P425.rosa[1]], 'tel-rosa', ds.token, { marca: 'garmin', consiento: true });
    PRUEBAS.igual(d.hoja('Relojes').map(x => x[2]), ['Luis Conclave'], 'discriminador: con el nombre del pedido, queda escrito Luis');
  }
});

PRUEBAS.caso('P425 · si la clave pasa a otro equipo de Junction, la persona no queda trabada (hallazgo 3)', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `relojesNoExiste_` (el 404 de Junction) y `relojesResolver_` (el número de la persona, que es el mismo en cualquier equipo). La fila es por
     entorno: otra clave de prueba es el mismo entorno y otro equipo, y su id no existe ahí. */
  const OTRA = 'sk_us_otra-clave-de-otro-equipo-inventada-1';
  const conectada = mm => {
    const v = p425RosaVincula(mm);
    mm.junction.conectar('a0000000-0000-4000-8000-000000000001', 'garmin');
    mm.reloj('wearable_estado', P425.rosa, 'tel-rosa', v.token);
    mm.propiedades.JUNCTION_API_KEY = OTRA;
    return v;
  };
  const m = p425Mundo();
  const v = conectada(m);
  const e = m.reloj('wearable_estado', P425.rosa, 'tel-rosa', v.token);
  PRUEBAS.igual([e.ok, e.conectadas], [true, []], '🔴 estado con la clave nueva: ok, sin nada conectado (antes: «no responde» para siempre)');
  PRUEBAS.igual(m.hoja('Relojes').map(x => [x[4], x[6], x[7]]), [['', '', 'sin_conectar']], '🔴 la fila suelta el usuario del equipo anterior');
  PRUEBAS.igual(m.bitReloj().slice(-1).map(x => [x[0], x[2].marca, x[2].origen]), [['reloj_desvinculado', 'garmin', 'cuenta']],
    '🔴 y la bitácora dice que Garmin dejó de traer datos por el cambio de cuenta');
  const r = m.reloj('wearable_vincular', P425.rosa, 'tel-rosa', v.token, { marca: 'garmin', consiento: true });
  const nuevo = m.hoja('Relojes')[0][4];
  PRUEBAS.igual([r.ok, !!nuevo, nuevo !== 'a0000000-0000-4000-8000-000000000001', !!m.junction.equipo(OTRA).usuarios[nuevo]], [true, true, true, true],
    '🔴 conectar de nuevo crea su usuario en el equipo nuevo, con el mismo número');
  PRUEBAS.igual(m.junction.equipo(OTRA).usuarios[nuevo].client_user_id, m.junction.usuarios['a0000000-0000-4000-8000-000000000001'].client_user_id,
    'el número de la persona no cambia de un equipo a otro');
  /* Vincular directo con la clave nueva, sin pasar por estado: el enlace da 404, se crea en el equipo nuevo y lo viejo se anota. */
  const m2 = p425Mundo();
  const v2 = conectada(m2);
  const r2 = m2.reloj('wearable_vincular', P425.rosa, 'tel-rosa', v2.token, { marca: 'oura', consiento: true });
  PRUEBAS.igual([r2.ok, m2.hoja('Relojes').map(x => x[6]), m2.bitReloj().slice(-2).map(x => [x[0], x[2].origen])],
    [true, [''], [['reloj_vinculo_pedido', undefined], ['reloj_desvinculado', 'cuenta']]], '🔴 vincular directo también se repone');
  /* Desconectar con la clave nueva: el DELETE da 404, `estado` pone la fila al día primero (en el equipo nuevo no hay usuario) y ahí no hay nada
     que desconectar: la respuesta lo dice, y la única línea es la de la cuenta. */
  const m3 = p425Mundo();
  const v3 = conectada(m3);
  const r3 = m3.reloj('wearable_desvincular', P425.rosa, 'tel-rosa', v3.token, { marca: 'garmin' });
  PRUEBAS.igual([r3.ok, r3.desvinculado, m3.hoja('Relojes').map(x => [x[4], x[6], x[7]]), m3.bitReloj().slice(-1).map(x => [x[0], x[2].marca, x[2].origen])],
    [true, false, [['', '', 'sin_conectar']], [['reloj_desvinculado', 'garmin', 'cuenta']]], '🔴 desconectar también');
  /* Y si se vuelve al equipo anterior, la conexión que seguía viva allá se encuentra por el número. */
  m.propiedades.JUNCTION_API_KEY = P425_CLAVE;
  const atras = m.reloj('wearable_estado', P425.rosa, 'tel-rosa', v.token);
  PRUEBAS.igual([atras.conectadas, m.hoja('Relojes').map(x => [x[4], x[6]])], [['garmin'], [['a0000000-0000-4000-8000-000000000001', 'garmin']]],
    'de vuelta al equipo anterior: su Garmin seguía conectado allá, y se lo encuentra');
  const d = p425Parche([['  if (!idJ || relojesNoExiste_(r)) {', '  if (!idJ) {']]);
  if (d) {
    const dv = conectada(d);
    PRUEBAS.igual(d.reloj('wearable_estado', P425.rosa, 'tel-rosa', dv.token).motivo, 'relojes_no_responde', 'discriminador: sin mirar el 404, «no responde» para siempre');
  }
});

PRUEBAS.caso('🔒 P425 · cuando Junction falla, la salud dice qué llamada y con qué código, sin ids ni datos de la persona (hallazgo 3)', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `relojesAnotarFalla_` guarda método, ruta como plantilla y código; `mantSalud` lo publica, también SIN token (viaja en el rechazo). */
  const m = p425Mundo();
  const v = p425RosaVincula(m);
  PRUEBAS.igual(m.salud().relojesUltimoError, null, 'sin fallas, nada');
  m.junction.caido = (ruta) => /^\/v2\/user\/providers\//.test(ruta);
  const e = m.reloj('wearable_estado', P425.rosa, 'tel-rosa', v.token);
  const s = m.salud();
  PRUEBAS.igual(e.motivo, 'relojes_no_responde', 'estado: no responde');
  PRUEBAS.cierto(/ · GET \/v2\/user\/providers\/\{id\} · http 503$/.test(String(s.relojesUltimoError)), '🔴 la salud dice cuál y con qué código · ' + s.relojesUltimoError);
  PRUEBAS.igual(s.relojesFallos, 1, 'y cuenta una');
  const todo = JSON.stringify(s) + JSON.stringify(m.propiedades.relojes_ultimo_error);
  PRUEBAS.igual(['a0000000', '12345678', 'Rosa', 'silva-', P425_CLAVE].map(x => todo.indexOf(x) >= 0), [false, false, false, false, false],
    '🔴 sin el id de Junction, la cédula, el nombre, el número de la persona ni la clave');
  const d = p425Parche([['function relojesNoResponde_(metodo, plantilla, http) {\n  relojesAnotarFalla_(metodo, plantilla, http);\n',
                         'function relojesNoResponde_(metodo, plantilla, http) {\n']]);
  if (d) {
    const dv = p425RosaVincula(d);
    d.junction.caido = (ruta) => /^\/v2\/user\/providers\//.test(ruta);
    d.reloj('wearable_estado', P425.rosa, 'tel-rosa', dv.token);
    PRUEBAS.igual(d.salud().relojesUltimoError, null, 'discriminador: sin anotarla, la salud no dice nada');
  }
});

PRUEBAS.caso('P425 · desconectar dos veces, o una marca que no estaba: una sola línea (hallazgo 5)', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `accionRelojDesvincular` anota sólo si la marca estaba en la fila leída DENTRO del candado (`relojesCambiar_`) o en la que se leyó antes del
     DELETE (P426, hallazgo 3: la pasada pudo sacarla en el medio). El DELETE se manda igual: la fila puede no saber de una conexión que se hizo
     sin pasar por `estado`. Desconectar dos veces seguidas no anota dos: la segunda lee la fila que ya escribió la primera. */
  const m = p425Mundo();
  const v = p425RosaVincula(m);
  m.junction.conectar('a0000000-0000-4000-8000-000000000001', 'garmin');
  m.reloj('wearable_estado', P425.rosa, 'tel-rosa', v.token);
  const d1 = m.reloj('wearable_desvincular', P425.rosa, 'tel-rosa', v.token, { marca: 'garmin' });
  const d2 = m.reloj('wearable_desvincular', P425.rosa, 'tel-rosa', v.token, { marca: 'garmin' });
  const d3 = m.reloj('wearable_desvincular', P425.rosa, 'tel-rosa', v.token, { marca: 'oura' });
  PRUEBAS.igual([d1.ok, d2.ok, d3.ok, m.junction.de('delete', /^\/v2\/user\//).length], [true, true, true, 3], 'las tres contestan ok y las tres llegan a Junction');
  PRUEBAS.igual(m.bitReloj().filter(x => x[0] === 'reloj_desvinculado').map(x => [x[2].marca, x[2].origen]), [['garmin', 'persona']],
    '🔴 una sola línea: el doble toque y Oura (que no estaba) no anotan');
  const d = p425Parche([['      return { lineas: suya ? [lineaPersona] : [], fila: Object.assign({}, actual, { persona: q.persona, estado: est, avisos: sinAviso,',
                         '      return { lineas: [lineaPersona], fila: Object.assign({}, actual, { persona: q.persona, estado: est, avisos: sinAviso,']]);
  if (d) {
    const dv = p425RosaVincula(d);
    d.junction.conectar('a0000000-0000-4000-8000-000000000001', 'garmin');
    d.reloj('wearable_estado', P425.rosa, 'tel-rosa', dv.token);
    d.reloj('wearable_desvincular', P425.rosa, 'tel-rosa', dv.token, { marca: 'garmin' });
    d.reloj('wearable_desvincular', P425.rosa, 'tel-rosa', dv.token, { marca: 'garmin' });
    PRUEBAS.igual(d.bitReloj().filter(x => x[0] === 'reloj_desvinculado').length, 2, 'discriminador: sin mirar si estaba, el doble toque anota dos');
  }
});

PRUEBAS.caso('P425 · con el candado ocupado, desconectar igual deja su línea, y conectar no escribe nada a medias (hallazgo 5)', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `relojesCambiar_` no escribe sin el candado. El DELETE ya pasó en Junction y no se deshace: R3 pide la línea igual. El emulador toma el
     candado siempre, así que un parche lo hace fallar cuando `P425_FALLA.candado` está en true. */
  const FALLA = [['    if (!tomado) return { ocupado: true };\n    var v = sh.getDataRange().getValues(), n = 0, actual = null;\n',
                  '    if (!tomado || P425_FALLA.candado) return { ocupado: true };\n    var v = sh.getDataRange().getValues(), n = 0, actual = null;\n']];
  const m = p425Mundo({ cambios: FALLA });
  if (m.faltan) { PRUEBAS.cierto(false, 'el parche no encontró su texto: ' + m.faltan.join(' · ')); return; }
  const v = p425RosaVincula(m);
  m.junction.conectar('a0000000-0000-4000-8000-000000000001', 'garmin');
  m.reloj('wearable_estado', P425.rosa, 'tel-rosa', v.token);
  m.env.P425_FALLA.candado = true;
  const r = m.reloj('wearable_desvincular', P425.rosa, 'tel-rosa', v.token, { marca: 'garmin' });
  PRUEBAS.igual([r.ok, r.desvinculado, r.conectadas, m.junction.conexiones['a0000000-0000-4000-8000-000000000001']], [true, true, [], []], 'desconectado en Junction');
  PRUEBAS.igual(m.bitReloj().filter(x => x[0] === 'reloj_desvinculado').map(x => x[2].origen), ['persona'], '🔴 y la línea quedó, aunque la fila no se pudo escribir');
  const c = m.reloj('wearable_vincular', P425.rosa, 'tel-rosa', v.token, { marca: 'oura', consiento: true });
  PRUEBAS.igual([c.ok, c.motivo, m.bitReloj().filter(x => x[0] === 'reloj_vinculo_pedido').length], [false, 'ocupado', 1], '🔴 conectar con el candado ocupado: «ocupado», sin línea nueva');
  const d = p425Mundo({ cambios: FALLA.concat([['    if (antes.indexOf(marca) >= 0 || caidaAntes) bitacoraServidor(', '    if (false) bitacoraServidor(']]) });
  if (!d.faltan) {
    const dv = p425RosaVincula(d);
    d.junction.conectar('a0000000-0000-4000-8000-000000000001', 'garmin');
    d.reloj('wearable_estado', P425.rosa, 'tel-rosa', dv.token);
    d.env.P425_FALLA.candado = true;
    d.reloj('wearable_desvincular', P425.rosa, 'tel-rosa', dv.token, { marca: 'garmin' });
    PRUEBAS.igual(d.bitReloj().filter(x => x[0] === 'reloj_desvinculado').length, 0, 'discriminador: sin esa rama, la desconexión no queda en ningún lado');
  } else PRUEBAS.cierto(false, 'el parche del discriminador no encontró su texto: ' + d.faltan.join(' · '));
});

PRUEBAS.caso('P425 · dos pedidos que se cruzan: la fila se compara dentro del candado y una respuesta vieja de Junction no se escribe (hallazgo 6)', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `relojesCambiar_` lee la fila adentro del candado, y `accionRelojEstado` no escribe si la fila cambió desde que la leyó afuera
     (`relojesFirma_`). `junction.alResponder` mete el segundo pedido entre la respuesta de Junction y la escritura del primero. */
  const montar = cambios => {
    const mm = p425Mundo({ cambios });
    if (mm.faltan) return { faltan: mm.faltan };
    const v = p425RosaVincula(mm);
    mm.junction.conectar('a0000000-0000-4000-8000-000000000001', 'garmin');
    return { m: mm, v };
  };
  const dosEstados = x => {
    x.m.junction.alResponder = (metodo, ruta) => { if (metodo === 'get') x.m.reloj('wearable_estado', P425.rosa, 'tel-rosa', x.v.token); };
    x.m.reloj('wearable_estado', P425.rosa, 'tel-rosa', x.v.token);
    return x.m.bitReloj().filter(l => l[0] === 'reloj_conectado').length;
  };
  const estadoYDesconexion = x => {
    x.m.reloj('wearable_estado', P425.rosa, 'tel-rosa', x.v.token);
    x.m.junction.alResponder = (metodo, ruta) => { if (metodo === 'get') x.m.reloj('wearable_desvincular', P425.rosa, 'tel-rosa', x.v.token, { marca: 'garmin' }); };
    x.m.reloj('wearable_estado', P425.rosa, 'tel-rosa', x.v.token);
    return { hoja: x.m.hoja('Relojes').map(f => [f[6], f[7]]), lineas: x.m.bitReloj().map(l => l[0]) };
  };
  PRUEBAS.igual(dosEstados(montar()), 1, '🔴 dos «estado» cruzados: una sola línea de «conectado»');
  PRUEBAS.igual(estadoYDesconexion(montar()), { hoja: [['', 'desvinculado']], lineas: ['reloj_vinculo_pedido', 'reloj_conectado', 'reloj_desvinculado'] },
    '🔴 un «estado» que preguntó antes de desconectar y escribe después no la vuelve a poner como conectada');
  /* La misma carrera con una conexión que la fila todavía no tenía (el script 05, D, del verificador): el DELETE no cambia marcas, pero escribe
     la fila (sube la versión), y eso es lo que ve la firma. */
  const sinVer = x => {
    x.m.junction.alResponder = (metodo, ruta) => { if (metodo === 'get') x.m.reloj('wearable_desvincular', P425.rosa, 'tel-rosa', x.v.token, { marca: 'garmin' }); };
    x.m.reloj('wearable_estado', P425.rosa, 'tel-rosa', x.v.token);
    return { junction: x.m.junction.conexiones['a0000000-0000-4000-8000-000000000001'], hoja: x.m.hoja('Relojes').map(f => [f[6], f[7]]), lineas: x.m.bitReloj().map(l => l[0]) };
  };
  PRUEBAS.igual(sinVer(montar()), { junction: [], hoja: [['', 'sin_conectar']], lineas: ['reloj_vinculo_pedido'] },
    '🔴 tampoco cuando la fila no tenía la marca: la hoja dice lo mismo que Junction');
  const SIN_FIRMA = ['    if (!actual || relojesFirma_(actual) !== relojesFirma_(fila)) return null;\n', '    if (!actual) return null;\n'];
  const AFUERA = ['    var viejas = relojesListaMarcas_(actual.marcas).sort(), lineas = [];', '    var viejas = relojesListaMarcas_(fila.marcas).sort(), lineas = [];'];
  const d1 = montar([SIN_FIRMA, AFUERA]);
  if (!d1.faltan) PRUEBAS.igual(dosEstados(d1), 2, 'discriminador: comparando con la fila leída afuera, se anota dos veces');
  const d2 = montar([SIN_FIRMA]);
  if (!d2.faltan) {
    const r2 = estadoYDesconexion(d2);
    PRUEBAS.igual(r2.hoja, [['garmin', 'conectado']], 'discriminador: sin la firma, la respuesta vieja vuelve a poner Garmin');
  }
  const d3 = montar([['      return { lineas: suya ? [lineaPersona] : [], fila: Object.assign({}, actual, { persona: q.persona, estado: est, avisos: sinAviso,\n        actualizada: ahora }) };', '      return null;']]);
  if (!d3.faltan) PRUEBAS.igual(sinVer(d3).hoja, [['garmin', 'conectado']], 'discriminador: si desconectar no escribe la fila, la respuesta vieja vuelve a poner Garmin');
  if (d1.faltan || d2.faltan || d3.faltan) PRUEBAS.cierto(false, 'el parche no encontró su texto: ' + (d1.faltan || d2.faltan || d3.faltan).join(' · '));
});

PRUEBAS.caso('🔒 P425 · las líneas del reloj las escribe sólo el servidor: bitacora_guardar no las acepta (hallazgo 7)', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Niega: `accionBitacoraGuardar` con `RELOJES_ACCIONES_SERVIDOR_GS`. Sin esto, el supervisor dejaba para siempre (R3) «Reloj conectado» sobre
     cualquier persona de su empresa. */
  const m = p425Mundo();
  const guardar = (accion, id) => m.panel('accionBitacoraGuardar', 'sup-h391', { evento: JSON.stringify({ id, ts: Date.parse(P425_RELOJ), accion,
    sujeto: 'Rosa Mena', actor: 'Supervisor', rol: 'supervisor', origen: 'app', detalle: { marca: 'garmin' } }) });
  const rs = ['reloj_conectado', 'Reloj_Desvinculado ', 'reloj_vinculo_pedido', 'relojes_configurados'].map((a, i) => guardar(a, 'p425-bit-' + i));
  PRUEBAS.igual(rs.map(r => r.motivo), ['sin_permiso', 'sin_permiso', 'sin_permiso', 'sin_permiso'], '🔴 las cuatro, rechazadas (también con mayúsculas y espacios)');
  PRUEBAS.igual(m.bitReloj().length, 0, '🔴 y nada quedó en la bitácora');
  const control = guardar('nota_clinica', 'p425-bit-ok');
  PRUEBAS.igual([control.ok, m.hoja('Bitácora').some(f => String(f[2]) === 'nota_clinica')], [true, true], 'control: otra acción del supervisor sí entra');
  const d = p425Parche([['  if (RELOJES_ACCIONES_SERVIDOR_GS[String(ev.accion || "").trim().toLowerCase()]) {', '  if (false) {']]);
  if (d) {
    const rd = d.panel('accionBitacoraGuardar', 'sup-h391', { evento: JSON.stringify({ id: 'p425-bit-d', ts: Date.parse(P425_RELOJ), accion: 'reloj_conectado',
      sujeto: 'Rosa Mena', actor: 'Supervisor', rol: 'supervisor', origen: 'app', detalle: {} }) });
    PRUEBAS.igual([rd.ok, d.bitReloj().length], [true, 1], 'discriminador: sin el rechazo, el supervisor la escribe');
  }
});

PRUEBAS.caso('P425 · freno: treinta pedidos en diez minutos por persona, y después espera (hallazgo 8)', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `relojesFrenado_` cuenta llamadas por persona (empresa + cédula), no por dispositivo: rotar el `dispositivoId` no lo esquiva. */
  const m = p425Mundo();
  const v = p425RosaVincula(m);   // la primera
  for (let i = 0; i < 29; i++) m.reloj('wearable_estado', P425.rosa, 'tel-rosa', v.token);
  const antes = m.junction.pedidos.length;
  const tope = ['wearable_vincular', 'wearable_estado', 'wearable_desvincular'].map(a => m.reloj(a, P425.rosa, 'tel-rosa', v.token, { marca: 'garmin', consiento: true }).motivo);
  PRUEBAS.igual([tope, m.junction.pedidos.length - antes], [['frenado', 'frenado', 'frenado'], 0], '🔴 el pedido 31 se frena, en las tres, sin salir a la red');
  PRUEBAS.igual(m.bitReloj().filter(x => x[0] === 'reloj_vinculo_pedido').length, 1, 'sin líneas nuevas');
  const mis = m.reloj('wearable_mis_datos', P425.rosa, 'tel-rosa', v.token);
  PRUEBAS.igual(mis.ok, true, 'mis_datos no cuenta: sólo lee la hoja');
  const luis = m.entrar(P425.luis, 'tel-luis');
  PRUEBAS.igual(m.reloj('wearable_vincular', P425.luis, 'tel-luis', luis.token, { marca: 'garmin', consiento: true }).ok, true, 'Luis no queda frenado por Rosa');
  const d = p425Parche([['    if (n >= RELOJES_MAX_VENTANA) return true;\n', '']]);
  if (d) {
    const dv = p425RosaVincula(d);
    for (let i = 0; i < 30; i++) d.reloj('wearable_estado', P425.rosa, 'tel-rosa', dv.token);
    PRUEBAS.igual(d.reloj('wearable_vincular', P425.rosa, 'tel-rosa', dv.token, { marca: 'garmin', consiento: true }).ok, true, 'discriminador: sin el tope, el 32 pasa');
  }
});

/* ════════ La segunda vuelta del verificador (2026-12-25) ════════ */

PRUEBAS.caso('🔒 P425 · la baja por la sincronización de la nómina cierra la sesión: después ninguna acción del reloj pasa (2ª vuelta, hallazgo 1)', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* El camino REAL de la baja (R17): RRHH saca a la persona de la hoja de su empresa, y `nominaSincronizarEmpresa_` escribe «Baja» y cierra sus
     sesiones (`sesCerrarDePersona_`). Con la sesión cerrada no pasa ninguna acción del reloj, tampoco desconectar: cortar lo que se trae de
     quien está de baja lo hace el servidor, en el disparador de P426 (ADR 027, punto 8). Este caso fija lo que P425 garantiza: no pasa nada. */
  const correr = mm => {
    const v = p425RosaVincula(mm);
    mm.junction.conectar('a0000000-0000-4000-8000-000000000001', 'garmin');
    mm.reloj('wearable_estado', P425.rosa, 'tel-rosa', v.token);
    const libro = mm.env.SpreadsheetApp.create('Nómina Helitec');
    libro.insertSheet('Nómina').getRange(1, 1, 2, 2).setValues([['Nombre y apellido', 'Cédula'], [P425.luis[0], P425.luis[1]]]);
    const inf = mm.a.nominaSincronizarEmpresa_('Helitec', libro._id, true, true);
    const pedidos = mm.junction.pedidos.length, hoja = JSON.stringify(mm.hoja('Relojes')), lineas = mm.bitReloj().length;
    const ok = ['wearable_vincular', 'wearable_estado', 'wearable_desvincular', 'wearable_mis_datos'].map(a =>
      mm.reloj(a, P425.rosa, 'tel-rosa', v.token, { marca: 'garmin', consiento: true }).ok);
    return { bajas: inf.bajas, ok, pedidos: mm.junction.pedidos.length - pedidos, hojaIgual: JSON.stringify(mm.hoja('Relojes')) === hoja,
             lineas: mm.bitReloj().length - lineas };
  };
  const m = p425Mundo();
  PRUEBAS.igual(correr(m), { bajas: [P425.rosa[0]], ok: [false, false, false, false], pedidos: 0, hojaIgual: true, lineas: 0 },
    '🔴 con la sesión que tenía: las cuatro rechazadas, ningún pedido a Junction, la hoja y la bitácora iguales');
  const vl = m.entrar(P425.luis, 'tel-luis');
  PRUEBAS.cierto(m.reloj('wearable_mis_datos', P425.luis, 'tel-luis', vl.token).ok, 'control: Luis, que sigue en la nómina, sí entra');
  const d = p425Parche([['        if (cedulaNorm(r.cedula)) sesCerrarDePersona_(empresaCanon, r.cedula);', '        if (false) sesCerrarDePersona_(empresaCanon, r.cedula);']]);
  if (d) PRUEBAS.igual(correr(d).ok, [false, false, true, true], 'discriminador: si la sincronización no cerrara la sesión, desconectar y ver lo suyo pasarían');
});

PRUEBAS.caso('P425 · un 404 que no dice «no existe en este equipo» es «no responde»: no vacía la fila ni anota nada (2ª vuelta, hallazgo 2)', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `relojesNoExiste_` y `relojesResolver_`, ceñidos a los dos textos medidos. Junction contesta {"detail":"Not Found"} a una ruta que no existe
     (medido en el sandbox el 2026-12-25): si una ruta cambiara, o un intermediario contestara así, la persona no pierde su fila. */
  const correr = mm => {
    const v = p425RosaVincula(mm);
    mm.junction.conectar('a0000000-0000-4000-8000-000000000001', 'garmin');
    mm.reloj('wearable_estado', P425.rosa, 'tel-rosa', v.token);
    const antes = mm.bitReloj().length;
    mm.junction.perdida = ruta => /^\/v2\/user\/(providers|resolve)\/|^\/v2\/user\/[^/]+\/[^/]+$/.test(ruta);
    const e = mm.reloj('wearable_estado', P425.rosa, 'tel-rosa', v.token);
    const d = mm.reloj('wearable_desvincular', P425.rosa, 'tel-rosa', v.token, { marca: 'garmin' });
    const fila = mm.hoja('Relojes').map(x => [x[4], x[6], x[7]]), lineas = mm.bitReloj().length - antes;
    mm.junction.perdida = null;
    return { e: e.motivo, d: d.motivo, fila, lineas, despues: mm.reloj('wearable_estado', P425.rosa, 'tel-rosa', v.token).conectadas };
  };
  PRUEBAS.igual(correr(p425Mundo()), { e: 'relojes_no_responde', d: 'relojes_no_responde',
    fila: [['a0000000-0000-4000-8000-000000000001', 'garmin', 'conectado']], lineas: 0, despues: ['garmin'] },
    '🔴 estado y desconectar dicen «no responde», la fila queda como estaba, no se anota nada, y al volver Garmin sigue ahí');
  const d = p425Parche([
    ['  return !!r && r.http === 404 && /does not or no longer exists in this team/i.test(String((r.cuerpo && r.cuerpo.detail) || ""));',
     '  return !!r && r.http === 404 && /no longer exists|not found/i.test(String((r.cuerpo && r.cuerpo.detail) || ""));'],
    ['  return { id: noEsta ? "" : null, http: r.http };', '  return { id: relojesNoExiste_(r) ? "" : null, http: r.http };']]);
  if (d) {
    const x = correr(d);
    PRUEBAS.igual([x.fila, x.lineas > 0], [[['', '', 'sin_conectar']], true], 'discriminador: con la regla ancha de antes, el 404 vacía la fila y anota una desconexión que no pasó');
  }
});

PRUEBAS.caso('P425 · si la clave va a un equipo donde la persona no existe y vuelve, su conexión se vuelve a ver (2ª vuelta, hallazgo 3)', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `accionRelojEstado` con la fila SIN usuario: se lo busca por el número (`relojesResolver_`) antes de contestar vacío. */
  const OTRA = 'sk_us_otra-clave-de-otro-equipo-inventada-1';
  const ida = mm => {
    const v = p425RosaVincula(mm);
    mm.junction.conectar('a0000000-0000-4000-8000-000000000001', 'garmin');
    mm.reloj('wearable_estado', P425.rosa, 'tel-rosa', v.token);
    mm.propiedades.JUNCTION_API_KEY = OTRA;
    mm.reloj('wearable_estado', P425.rosa, 'tel-rosa', v.token);   // ahí no existe: la fila queda sin usuario
    mm.propiedades.JUNCTION_API_KEY = P425_CLAVE;
    return v;
  };
  const m = p425Mundo();
  const v = ida(m);
  PRUEBAS.igual(m.hoja('Relojes').map(x => [x[4], x[6]]), [['', '']], 'guarda de medibilidad: la fila quedó sin usuario');
  const e = m.reloj('wearable_estado', P425.rosa, 'tel-rosa', v.token);
  PRUEBAS.igual([e.conectadas, m.hoja('Relojes').map(x => [x[4], x[6], x[7]]), m.bitReloj().slice(-1).map(x => [x[0], x[2].marca, x[2].origen])],
    [['garmin'], [['a0000000-0000-4000-8000-000000000001', 'garmin', 'conectado']], [['reloj_conectado', 'garmin', 'cuenta']]],
    '🔴 de vuelta: Garmin se ve, la fila recupera el usuario y la línea dice que fue por la cuenta');
  /* Desconectar directo, sin un `estado` antes: también lo encuentra, y la línea de la persona sale. */
  const m2 = p425Mundo();
  const v2 = ida(m2);
  const d2 = m2.reloj('wearable_desvincular', P425.rosa, 'tel-rosa', v2.token, { marca: 'garmin' });
  PRUEBAS.igual([d2.desvinculado, m2.junction.conexiones['a0000000-0000-4000-8000-000000000001'], m2.bitReloj().slice(-2).map(x => [x[0], x[2].origen])],
    [true, [], [['reloj_conectado', 'cuenta'], ['reloj_desvinculado', 'persona']]], '🔴 desconectar directo: lo desconecta allá y lo anota como de ella');
  const d = p425Parche([['  if (!fila) return json({ ok:true, entorno: cfg.entorno, marcas: [], conectadas: [], avisos: [] });',
                         '  if (!fila || !fila.idJunction) return json({ ok:true, entorno: cfg.entorno, marcas: [], conectadas: [], avisos: [] });']]);
  if (d) { const dv = ida(d); PRUEBAS.igual(d.reloj('wearable_estado', P425.rosa, 'tel-rosa', dv.token).conectadas, [], 'discriminador: sin buscarlo, la conexión no se ve más'); }
});

PRUEBAS.caso('P425 · desconectar después de un cambio de cuenta anota a la persona sólo si esa marca estaba conectada ahí (2ª vuelta, hallazgo 4)', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `accionRelojDesvincular` con la fila de otro equipo: primero `accionRelojEstado` la pone al día (lo del equipo anterior y lo que ya estaba
     en el vigente van con origen «cuenta»), y después se desconecta en el usuario vigente con la fila al día. */
  const OTRA = 'sk_us_otra-clave-de-otro-equipo-inventada-1', B = 'a0000000-0000-4000-8000-00000000000b';
  const armar = mm => {
    const v = p425RosaVincula(mm);
    mm.junction.conectar('a0000000-0000-4000-8000-000000000001', 'garmin');
    mm.reloj('wearable_estado', P425.rosa, 'tel-rosa', v.token);
    const cid = mm.junction.usuarios['a0000000-0000-4000-8000-000000000001'].client_user_id;
    const eq = mm.junction.equipo(OTRA);
    eq.usuarios[B] = { user_id: B, client_user_id: cid, created_on: '2026-12-25T15:00:00+00:00' };
    eq.conexiones[B] = ['oura'];
    mm.propiedades.JUNCTION_API_KEY = OTRA;
    return v;
  };
  const m = p425Mundo();
  const v = armar(m);
  const antes = m.bitReloj().length;
  const r = m.reloj('wearable_desvincular', P425.rosa, 'tel-rosa', v.token, { marca: 'oura' });
  PRUEBAS.igual([r.ok, r.desvinculado, m.junction.equipo(OTRA).conexiones[B], m.bitReloj().slice(antes).map(x => [x[0], x[2].marca, x[2].origen])],
    [true, true, [], [['reloj_conectado', 'oura', 'cuenta'], ['reloj_desvinculado', 'garmin', 'cuenta'], ['reloj_desvinculado', 'oura', 'persona']]],
    '🔴 Oura estaba en el equipo vigente: se desconecta y la línea de ella sale, después de las de la cuenta');
  const m2 = p425Mundo();
  const v2 = armar(m2);
  const antes2 = m2.bitReloj().length;
  const r2 = m2.reloj('wearable_desvincular', P425.rosa, 'tel-rosa', v2.token, { marca: 'garmin' });
  PRUEBAS.igual([r2.ok, r2.conectadas, m2.bitReloj().slice(antes2).map(x => [x[0], x[2].marca, x[2].origen])],
    [true, ['oura'], [['reloj_conectado', 'oura', 'cuenta'], ['reloj_desvinculado', 'garmin', 'cuenta']]],
    '🔴 Garmin era del equipo anterior: no hay línea de ella, y la respuesta dice lo que sí está conectado');
  const d = p425Parche([['    var e = JSON.parse(accionRelojEstado(p).getContent());', '    var e = { ok: true };']]);
  if (d) { const dv = armar(d); PRUEBAS.igual(d.reloj('wearable_desvincular', P425.rosa, 'tel-rosa', dv.token, { marca: 'oura' }).motivo, 'relojes_no_responde',
    'discriminador: sin poner la fila al día, desconectar después del cambio de cuenta no llega a ningún lado'); }
});

PRUEBAS.caso('P425 · si la fila se borra entre el DELETE y el candado, la desconexión igual queda en la bitácora (2ª vuelta, hallazgo 5)', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `accionRelojDesvincular`: sin escribir la fila (`!g.escrita`), la línea va si la fila leída afuera tenía la marca, como con el candado ocupado. */
  const correr = mm => {
    const v = p425RosaVincula(mm);
    mm.junction.conectar('a0000000-0000-4000-8000-000000000001', 'garmin');
    mm.reloj('wearable_estado', P425.rosa, 'tel-rosa', v.token);
    mm.junction.alResponder = metodo => { if (metodo === 'delete') mm.env.__libro.getSheetByName('Relojes')._datos.splice(1, 1); };
    const r = mm.reloj('wearable_desvincular', P425.rosa, 'tel-rosa', v.token, { marca: 'garmin' });
    return { ok: r.ok, junction: mm.junction.conexiones['a0000000-0000-4000-8000-000000000001'],
             ultima: mm.bitReloj().slice(-1).map(x => [x[0], x[2].marca, x[2].origen]) };
  };
  PRUEBAS.igual(correr(p425Mundo()), { ok: true, junction: [], ultima: [['reloj_desvinculado', 'garmin', 'persona']] },
    '🔴 Junction la desconectó y la línea de ella está');
  const d = p425Parche([['  if (g.ocupado || !g.escrita) {', '  if (g.ocupado) {']]);
  if (d) PRUEBAS.igual(correr(d).ultima, [['reloj_conectado', 'garmin', undefined]], 'discriminador: sin esto, la desconexión no deja rastro');
});

PRUEBAS.caso('P425 · el freno cuenta en ventanas fijas: quien consulta cada 5 minutos no queda frenado nunca (2ª vuelta, hallazgo 7)', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `relojesFrenado_`: el número de ventana va en la clave. `Cache.put` le pone un vencimiento nuevo a cada escritura (documentación de Apps
     Script), así que el caché de acá vence como el de Google, y el reloj avanza. */
  const conTiempo = cambios => {
    const reloj = { ms: Date.parse(P425_RELOJ) }, Real = Date, datos = {};
    class Movil extends Real {
      constructor(...a) { if (a.length) super(...a); else super(reloj.ms); }
      static now() { return reloj.ms; }
      static [Symbol.hasInstance](x) { return x instanceof Real; }
    }
    const vivo = k => datos[k] && datos[k].vence > reloj.ms;
    const cache = { get: k => (vivo(k) ? datos[k].v : null), put: (k, v, s) => { datos[k] = { v: String(v), vence: reloj.ms + (Number(s) || 600) * 1000 }; },
      remove: k => { delete datos[k]; }, removeAll: ks => (ks || []).forEach(k => { delete datos[k]; }),
      getAll: ks => { const o = {}; (ks || []).forEach(k => { if (vivo(k)) o[k] = datos[k].v; }); return o; },
      putAll: (o, s) => Object.keys(o || {}).forEach(k => cache.put(k, o[k], s)) };
    const mm = p425Mundo({ cambios, antesDeCargar: env => { env.Date = Movil; env.CacheService = { getScriptCache: () => cache, getUserCache: () => cache }; } });
    if (mm.faltan) { PRUEBAS.cierto(false, 'el parche del discriminador no encontró su texto: ' + mm.faltan.join(' · ')); return null; }
    mm.reloj_ = reloj;
    return mm;
  };
  const serie = mm => {
    const v = p425RosaVincula(mm);
    let frenado = 0;
    for (let i = 2; i <= 40; i++) {
      mm.reloj_.ms += 5 * 60000;
      if (mm.reloj('wearable_estado', P425.rosa, 'tel-rosa', v.token).motivo === 'frenado' && !frenado) frenado = i;
    }
    return frenado;
  };
  PRUEBAS.igual(serie(conTiempo()), 0, '🔴 40 pedidos, uno cada 5 minutos (3 horas y cuarto): ninguno frenado');
  const seguidos = conTiempo();
  const vs = p425RosaVincula(seguidos);
  const r = []; for (let i = 0; i < 30; i++) r.push(seguidos.reloj('wearable_estado', P425.rosa, 'tel-rosa', vs.token).motivo);
  PRUEBAS.igual([r.filter(x => x === 'frenado').length, r[29]], [1, 'frenado'], 'control: 31 en la misma ventana, el 31 se frena');
  const d = conTiempo([['+ "_" + ventana;', ';']]);
  if (d) PRUEBAS.igual(serie(d), 31, 'discriminador: con la clave sola, la cuenta no vence y el pedido 31 queda frenado (a las 2 horas y media)');
});

PRUEBAS.caso('P425 · a quien está de baja lo nombra su empresa, no lo que tecleó al crear la contraseña (2ª vuelta, hallazgo 9)', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `relojesNombreDe_` lee la nómina con las bajas (`leerNomina(true)`), y la activa manda si hay las dos. La baja va escrita en la celda porque
     así la sesión sigue abierta (con la sincronización se cierra: el caso del hallazgo 1). */
  const correr = mm => {
    const s = mm.entrar(['rosa mena', P425.rosa[1]], 'tel-rosa');
    mm.reloj('wearable_vincular', P425.rosa, 'tel-rosa', s.token, { marca: 'garmin', consiento: true });
    mm.junction.conectar('a0000000-0000-4000-8000-000000000001', 'garmin');
    mm.reloj('wearable_estado', P425.rosa, 'tel-rosa', s.token);
    const sh = mm.env.__libro.getSheetByName('Nómina'), vv = sh.getDataRange().getValues();
    for (let i = 1; i < vv.length; i++) if (String(vv[i][2]) === P425.rosa[1]) sh.getRange(i + 1, 14).setValue('Baja');
    const r = mm.reloj('wearable_desvincular', P425.rosa, 'tel-rosa', s.token, { marca: 'garmin' });
    return { ok: r.ok, sujeto: mm.bitReloj().slice(-1).map(x => x[1]), persona: mm.hoja('Relojes').map(x => x[2]) };
  };
  PRUEBAS.igual(correr(p425Mundo()), { ok: true, sujeto: ['Rosa Mena'], persona: ['Rosa Mena'] }, '🔴 la línea y la fila dicen el nombre de la nómina');
  const d = p425Parche([['    if (r.baja && !deBaja) deBaja = nom;', '    if (false) deBaja = nom;']]);
  if (d) PRUEBAS.igual(correr(d).sujeto, ['rosa mena'], 'discriminador: sin la fila de baja, sale lo que tecleó');
});

PRUEBAS.caso('P425 · toda acción del reloj que escribe el servidor está en las dos listas que la protegen (2ª vuelta, hallazgo 8)', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `ACT_SOLO_MEDICO_GS` (que la vea sólo el servicio médico) y `RELOJES_ACCIONES_SERVIDOR_GS` (que el cliente no la pueda escribir por
     `bitacora_guardar`) son listas escritas a mano: una acción nueva de P426 o P428 que faltara en una saldría al supervisor con la cédula, o el
     cliente la podría inventar. Pregunta sobre el texto del .gs, a propósito, como el contrato P074. */
  const faltan = gs => {
    const deLinea = [...new Set([...gs.matchAll(/relojesLinea_\(q,\s*"([a-z_]+)"/g)].map(x => x[1]))];
    const lista = nombre => { const x = new RegExp('var ' + nombre + ' = \\{([^}]*)\\}').exec(gs); return x ? [...x[1].matchAll(/([a-z_]+)\s*:/g)].map(y => y[1]) : []; };
    const medico = lista('ACT_SOLO_MEDICO_GS'), servidor = lista('RELOJES_ACCIONES_SERVIDOR_GS');
    return { deLinea, medico: deLinea.filter(a => medico.indexOf(a) < 0), servidor: deLinea.filter(a => servidor.indexOf(a) < 0) };
  };
  const f = faltan(CTX.gs);
  PRUEBAS.alMenos(f.deLinea.length, 3, 'guarda de medibilidad: ' + f.deLinea.join(', '));
  PRUEBAS.igual([f.medico, f.servidor], [[], []], '🔴 todas en las dos listas');
  const sinUna = CTX.gs.replace('var ACT_SOLO_MEDICO_GS = { reloj_vinculo_pedido: 1, reloj_conectado: 1, reloj_desvinculado: 1 };',
                                'var ACT_SOLO_MEDICO_GS = { reloj_vinculo_pedido: 1, reloj_conectado: 1 };');
  PRUEBAS.igual([sinUna !== CTX.gs, faltan(sinUna).medico], [true, ['reloj_desvinculado']], 'discriminador: si falta una, se ve');
});

PRUEBAS.caso('🔒 P425 · el visor del administrador y las sesiones del panel no escriben nada del reloj (definición de terminado, punto 5)', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Niega: `relojesPersona_`, que pide la sesión de ESA persona (`sesClavePersona(empresa, cédula)`, la que emite `login`). Las acciones del
     reloj no aceptan credenciales del panel, ni con el visor puesto (ADR 007: el visor mira, no escribe). Por eso no van en `P185_ESCRITURAS`,
     que espera `solo_lectura`: acá la respuesta es `necesita_clave`, antes de tocar nada. Rosa tiene su contraseña creada (credencial activa):
     sin eso, el discriminador no mediría la sesión sino la credencial. */
  const VISOR = { usuario: '*', verEmpresa: 'Helitec', verVista: 'medico' };
  const ACCIONES = ['wearable_vincular', 'wearable_estado', 'wearable_desvincular', 'wearable_mis_datos'];
  const sesionPanel = (mm, x) => JSON.parse(mm.a.manejar(Object.assign({ action: 'supervisor', _post: true, recordar: '1' }, x)).getContent()).sesion;
  const correr = mm => {
    /* La contraseña del administrador sale de la hoja `Accesos` del mismo mundo: las `const` de otro archivo de casos (`P391_ADMIN`) no se
       ven desde éste en el navegador (`pruebas/LEEME.md`, «las const de un archivo de casos NO se ven desde otro archivo»). */
    const ADMIN = String((mm.hoja('Accesos').filter(f => String(f[0]) === '*')[0] || [])[1] || '');
    const s = mm.entrar(P425.rosa, 'tel-rosa');
    const admin = sesionPanel(mm, Object.assign({ pass: ADMIN, dispositivoId: 'tel-admin' }, VISOR));
    const medico = sesionPanel(mm, { usuario: 'helitec', pass: 'med-h391', empresa: 'Helitec', dispositivoId: 'tel-medico' });
    const intentos = {
      claveDelVisor: ACCIONES.map(a => mm.reloj(a, P425.rosa, 'tel-admin', ADMIN, Object.assign({ marca: 'garmin', consiento: true }, VISOR)).motivo),
      sesionDelVisor: ACCIONES.map(a => mm.reloj(a, P425.rosa, 'tel-admin', admin, Object.assign({ marca: 'garmin', consiento: true }, VISOR)).motivo),
      sesionDelMedico: ACCIONES.map(a => mm.reloj(a, P425.rosa, 'tel-medico', medico, { marca: 'garmin', consiento: true }).motivo)
    };
    return { s, admin, medico, intentos, conClave: !!ADMIN, pedidos: mm.junction.pedidos.length, filas: mm.hoja('Relojes').length, lineas: mm.bitReloj().length };
  };
  const m = p425Mundo();
  const x = correr(m);
  PRUEBAS.cierto(x.conClave && !x.s.error && !!x.admin && !!x.medico, 'guarda de medibilidad: Rosa entró, y el visor y el médico tienen su sesión del panel');
  const NECESITA = ACCIONES.map(() => 'necesita_clave');
  PRUEBAS.igual(x.intentos, { claveDelVisor: NECESITA, sesionDelVisor: NECESITA, sesionDelMedico: NECESITA },
    '🔴 con la contraseña del visor, con su sesión y con la del médico: las cuatro piden la sesión de Rosa');
  PRUEBAS.igual([x.pedidos, x.filas, x.lineas], [0, 0, 0], '🔴 y nadie llamó a Junction ni escribió');
  const d = p425Parche([['  if (!sesR || norm(sesR.usuario) !== norm(sesClavePersona(empCanon, ced))) return NECESITA;', '  if (!sesR) return NECESITA;']]);
  if (d) {
    const y = correr(d);
    PRUEBAS.igual([y.intentos.sesionDelVisor[0], y.pedidos > 0], [undefined, true],
      'discriminador: si la sesión no tuviera que ser la de ella, el visor le conectaría el reloj a Rosa');
  }
});
