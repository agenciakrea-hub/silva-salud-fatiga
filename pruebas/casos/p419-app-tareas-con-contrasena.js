PRUEBAS.grupo('P419 · la app manda la sesión a `tareas_mias` y dice qué hacer cuando lo privado viene retenido');

/* ══════════════════════════════════════════════════════════════════════════════════════════════
   P419 · LA APP (F123). Los casos del servidor están en `p419-tareas-con-contrasena.js`.

   Lo que tiene que pasar en la app:
   · `tareasCargar` manda la sesión de este teléfono (`sesPersonaToken`) y su `dispositivoId`;
   · si el servidor retuvo lo privado (`motivoClave`), no pisa lo que el teléfono ya tiene (salvo una determinación vencida), aplica el
     plan del ciclo como siempre, y la hoja de tareas dice qué hacer, con un botón, en vez de «No tienes tareas pendientes»;
   · al entrar con la contraseña o al crearla, las tareas se vuelven a pedir y llegan.

   R17 · DE PUNTA A PUNTA: cada pedido que hace la app (`tareas_mias`, `credencial_crear`, `login`, `empleado`) va al `.gs` REAL en el
   emulador (`p419Mundo`, del archivo del servidor), con los parámetros tal cual los arma la app. Ninguna respuesta está escrita a mano:
   si el contrato entre los dos lados se corre, esto se pone en rojo. Por eso necesita el `.gs` (sin él, se saltea con un aviso).
   R18 · se restaura DESPUÉS de esperar la promesa, y la suite comparte el `localStorage`: cada caso empieza con `CTX.resetear`.
   ⚠️ EL REPO ES PÚBLICO: nombres, cédulas y contraseñas inventados (los mismos del archivo del servidor).
   ══════════════════════════════════════════════════════════════════════════════════════════════ */

const P419A_ROSA = ['Rosa Mena', '12345678'];
const P419A_LUIS = ['Luis Conclave', '23456789'];
const P419A_CLAVE = 'ClaveLarga2026';
const P419A_GUARDADA = { id: 't-guardada', titulo: 'Tarea guardada en el teléfono', detalle: '', origen: 'supervisor', estado: 'sin_leer',
                         vence: '', creada: '2026-12-01T10:00:00Z' };

function p419AppPreparar([nombre, cedula]) {
  CTX.resetear({ nombre, cedula, empresa: 'Helitec' });
  document.querySelectorAll('.ios-modal.show').forEach(o => o.classList.remove('show'));
  try { _clvPedidaApertura = false; CLV_MODO_PEDIR = ''; _clvPedirF = null; _clvPedirDespues = null; ALTA_EN_CURSO = false; } catch (e) {}
  try { _misSincronizando = false; _misSincEnVuelo = null; } catch (e) {}
  Object.assign(TAREAS, { lista: [], pendientes: 0, determinacion: null, error: false, motivoClave: '', claveDesde: '', cargando: false, _enVuelo: null });
  try { syncScrollLock(); } catch (e) {}
}
async function p419Esperar(cond, ms) {
  const fin = Date.now() + (ms || 3000);
  while (!cond() && Date.now() < fin) await new Promise(r => setTimeout(r, 20));
  return cond();
}
/* Todo pedido de la app va a la acción real del `.gs` en el mundo `w`. Los GET traen los parámetros en la URL, los POST en el cuerpo.
   Devuelve la lista de pedidos (para mirar qué mandó la app) y la función que restaura. */
function p419Enrutar(w) {
  const prev = window.fetchConReloj, pedidos = [];
  const ACCION = { tareas_mias: 'accionTareasMias', empleado: 'accionEmpleado', credencial_crear: 'accionCredencialCrear', login: 'accionLogin' };
  window.fetchConReloj = (url, opc) => {
    let q = null;
    if (opc && opc.body) { try { q = Object.assign(JSON.parse(opc.body), { _post: true }); } catch (e) { q = null; } }
    if (!q) { try { q = Object.fromEntries(new URL(String(url)).searchParams); } catch (e) { q = {}; } }
    pedidos.push(q);
    const fn = ACCION[q.action];
    const r = fn ? w.llamar(fn, q) : { ok: false, error: 'acción fuera de este caso: ' + q.action };
    return Promise.resolve({ ok: true, json: () => Promise.resolve(r) });
  };
  return { pedidos, restaurar: () => { window.fetchConReloj = prev; TAREAS.cargando = false; TAREAS._enVuelo = null; } };
}
function p419Cerrar() {
  try {
    if (document.getElementById('claveOv').classList.contains('show')) {
      if (CLV_MODO_PEDIR) clvPosponer(); else { document.getElementById('claveOv').classList.remove('show'); syncScrollLock(); }
    }
    if (document.getElementById('loginOv').classList.contains('show')) lgnCerrarUI();
  } catch (e) {}
  try { document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show')); syncScrollLock(); } catch (e) {}
  /* Lo que estos casos dejan en `TAREAS` no lo limpia `CTX.resetear`: los archivos que vienen después arrancan sin aviso ni lista. */
  Object.assign(TAREAS, { lista: [], pendientes: 0, determinacion: null, error: false, motivoClave: '', claveDesde: '', cargando: false, _enVuelo: null });
}
const p419Aviso = () => document.querySelector('#tareasLista .tar-clave');
const p419Lista = () => (document.getElementById('tareasLista') || {}).textContent || '';

PRUEBAS.caso('🔒 P419 · contrato: con la respuesta real `necesita_clave`, la app manda su dispositivo, no pisa lo guardado, aplica el plan y dice qué hacer', async () => {
  /* R19 · lo que lo CONCEDE a lo guardado: la rama `if (!TAREAS.motivoClave)` de `tareasCargar` (sólo sin motivo se reemplaza la lista).
     Lo que dice qué hacer: `tareasAvisoClave` en `tareasPintar`. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const armar = () => {
    const w = p419Mundo('2026-12-10');
    if (w.faltan || !w.entrar(P419A_ROSA, 'otro-telefono').token) return null;   // tiene contraseña; ESTE teléfono, sin sesión
    p419AppPreparar(P419A_ROSA);
    Object.assign(TAREAS, { lista: [P419A_GUARDADA], pendientes: 1, determinacion: { nivel: 'medio', medico: 'Dra. Prueba', vigenciaHasta: Date.now() + 86400000 } });
    return w;
  };
  const w = armar();
  PRUEBAS.cierto(!!w, 'precondición · Rosa tiene contraseña, creada desde otro teléfono');
  if (!w) return;
  const r = p419Enrutar(w);
  try {
    await tareasCargar();
    const q = r.pedidos.filter(x => x.action === 'tareas_mias')[0] || {};
    PRUEBAS.igual([q.dispositivoId, q.pass], [dispositivoId(), ''], 'manda el dispositivo de este teléfono y su sesión (vacía: acá no entró)');
    PRUEBAS.igual([TAREAS.motivoClave, TAREAS.lista.map(x => x.id), TAREAS.pendientes, !!TAREAS.determinacion], ['necesita_clave', ['t-guardada'], 1, true],
      '🔒 lo guardado en el teléfono sigue (es suyo), y queda dicho por qué no llegó lo nuevo');
    PRUEBAS.cierto(!!cicloPlanEmpresa() && cicloPlanEmpresa().jornada === 480, 'el plan del ciclo de su empresa se aplicó igual (lo usa al marcar el ciclo)');
    tareasPintar();
    const aviso = p419Aviso();
    PRUEBAS.cierto(!!aviso && aviso.textContent.indexOf(t('tar_clave_entrar_t')) >= 0, 'la hoja dice que entre con su contraseña');
    PRUEBAS.igual(aviso ? aviso.querySelector('button').textContent : '', t('tar_clave_entrar_btn'), 'con su botón');
    PRUEBAS.cierto(p419Lista().indexOf(P419A_GUARDADA.titulo) >= 0, 'y debajo, lo guardado');
  } finally { r.restaurar(); p419Cerrar(); }
  /* DISCRIMINADOR · un `tareasCargar` que ignora `motivoClave` (la 7.79) pisa lo guardado con la lista vacía que manda el servidor y la
     hoja vuelve a decir «No tienes tareas pendientes». */
  const src = tareasCargar.toString();
  const roto = src.replace("TAREAS.motivoClave = d.motivoClave ? String(d.motivoClave) : '';", "TAREAS.motivoClave = '';");
  PRUEBAS.cierto(roto !== src, 'guarda: el sabotaje entró');
  const w2 = armar(), r2 = p419Enrutar(w2);
  try {
    await (0, eval)('(' + roto + ')')();
    tareasPintar();
    PRUEBAS.igual([TAREAS.lista.length, p419Lista().indexOf(t('tar_vacio')) >= 0], [0, true],
      '⚠️ discriminador · sin esa rama, lo guardado se borraba y la hoja afirmaba que no hay tareas');
  } finally { r2.restaurar(); p419Cerrar(); }
});

PRUEBAS.caso('🔒 P419 · retenida, la determinación guardada se queda mientras valga; una vencida se va', async () => {
  /* R19 · lo que lo NIEGA a la vencida: `tareasDetVencida` en la rama retenida de `tareasCargar`. Sin eso, una determinación vencida
     quedaba a la vista en el inicio para siempre: ya no llega la respuesta que la reemplazaba. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const correr = async (det) => {
    const w = p419Mundo('2026-12-04');   // Luis no la creó y pasó la fecha: `crear_clave`
    p419AppPreparar(P419A_LUIS);
    TAREAS.determinacion = det;
    const r = p419Enrutar(w);
    try { await tareasCargar(); } finally { r.restaurar(); }
    return [TAREAS.motivoClave, TAREAS.determinacion ? TAREAS.determinacion.nivel : null];
  };
  PRUEBAS.igual(await correr({ nivel: 'alto', vigenciaHasta: Date.now() + 86400000 }), ['crear_clave', 'alto'], 'vigente, se queda');
  PRUEBAS.igual(await correr({ nivel: 'alto', vigenciaHasta: Date.now() - 60000 }), ['crear_clave', null], '🔒 vencida, se va');
  const prev = window.tareasDetVencida;
  try {
    window.tareasDetVencida = () => false;
    PRUEBAS.igual((await correr({ nivel: 'alto', vigenciaHasta: Date.now() - 60000 }))[1], 'alto',
      '⚠️ discriminador · sin mirar la vigencia, la vencida quedaba');
  } finally { window.tareasDetVencida = prev; p419Cerrar(); }
});

PRUEBAS.caso('🔒 P419 · pasada la fecha: el aviso dice desde cuándo, «Crear mi contraseña» la crea, entra con ella y llegan sus tareas', async () => {
  /* R19 · lo que lo CONCEDE al final: la sesión que deja `lgnAplicarEntrada` (por `clvEntrarConClaveRecien`) y el nuevo pedido de
     tareas. Todo por el `.gs` real: la contraseña se crea en el emulador y la sesión que vuelve es la que el servidor acepta. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const w = p419Mundo('2026-12-04');
  p419AppPreparar(P419A_LUIS);
  const r = p419Enrutar(w);
  try {
    await tareasCargar();
    tareasPintar();
    const aviso = p419Aviso();
    PRUEBAS.igual(TAREAS.motivoClave, 'crear_clave', 'precondición · retenido');
    PRUEBAS.cierto(!!aviso && aviso.textContent.indexOf(clvFechaTexto('2026-12-04')) >= 0, 'el aviso dice desde cuándo');
    aviso.querySelector('button').click();
    PRUEBAS.cierto(await p419Esperar(() => document.getElementById('claveOv').classList.contains('show')), 'el botón abre la hoja de crearla');
    PRUEBAS.igual(CLV_MODO_PEDIR, 'exigida', 'con la explicación de que la necesita');
    ['clvPass', 'clvPass2'].forEach(id => { const el = document.getElementById(id); el.value = P419A_CLAVE; el.dispatchEvent(new Event('input')); });
    clvGuardar(document.getElementById('clvBtn'));
    const llego = await p419Esperar(() => !TAREAS.motivoClave && TAREAS.lista.some(x => x.titulo === 'Tarea de Luis'), 4000);
    PRUEBAS.cierto(llego, '🔒 la creó, entró con ella y llegaron sus tareas (' + JSON.stringify([TAREAS.motivoClave, TAREAS.lista.map(x => x.titulo)]) + ')');
    const q = r.pedidos.filter(x => x.action === 'tareas_mias').slice(-1)[0] || {};
    PRUEBAS.cierto(!!q.pass && q.dispositivoId === dispositivoId(), 'el último pedido llevó la sesión nueva y el dispositivo');
    PRUEBAS.igual(TAREAS.determinacion ? TAREAS.determinacion.nivel : null, 'medio', 'y la determinación del servicio médico');
    tareasPintar();
    PRUEBAS.falso(!!p419Aviso(), 'el aviso se fue');
  } finally { r.restaurar(); p419Cerrar(); }
});

PRUEBAS.caso('🔒 P419 · si el login lo abre otro (el arranque, sin nada que hacer después), al entrar las tareas igual se vuelven a pedir', async () => {
  /* R19 · lo que lo CONCEDE: la línea de `lgnAplicarEntrada` que vuelve a llamar a `tareasCargar` si estaban retenidas. Es el camino
     de todos los días: `misSincronizar` recibe `necesita_clave` y abre el login sin decir qué hacer después. Sin ella, el aviso de la
     hoja quedaba hasta la próxima apertura de la campana. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const correr = async () => {
    const w = p419Mundo('2026-12-10');
    w.entrar(P419A_ROSA, 'otro-telefono');   // tiene contraseña; ESTE teléfono, sin sesión
    p419AppPreparar(P419A_ROSA);
    const r = p419Enrutar(w);
    try {
      await tareasCargar();
      if (TAREAS.motivoClave !== 'necesita_clave') return 'precondición: ' + TAREAS.motivoClave;
      lgnAbrir();
      document.getElementById('lgnPass').value = P419A_CLAVE;
      lgnEntrar(document.getElementById('lgnBtn'));
      await p419Esperar(() => !TAREAS.motivoClave && TAREAS.lista.length > 0, 4000);
      return [TAREAS.motivoClave, TAREAS.lista.map(x => x.titulo)];
    } finally { r.restaurar(); p419Cerrar(); }
  };
  PRUEBAS.igual(await correr(), ['', ['Tarea de Rosa']], '🔒 entró con su contraseña y llegaron sus tareas, sin tocar la campana');
  const prev = window.lgnAplicarEntrada, linea = '      try { if (TAREAS.motivoClave) tareasCargar(); } catch(e){}';
  const src = prev.toString();
  PRUEBAS.igual(src.split(linea).length, 2, 'guarda: la línea está una vez');
  try {
    window.lgnAplicarEntrada = (0, eval)('(' + src.replace(linea, '') + ')');
    PRUEBAS.igual((await correr())[0], 'necesita_clave', '⚠️ discriminador · sin esa línea, el aviso seguía aunque ya hubiera entrado');
  } finally { window.lgnAplicarEntrada = prev; }
});

PRUEBAS.caso('P419 · los textos del aviso están en los dos idiomas, en neutro y sin color a mano (R1, R13, R14)', () => {
  const claves = ['entrar', 'crear', 'reiniciada'].flatMap(k => ['tar_clave_' + k + '_t', 'tar_clave_' + k + '_d', 'tar_clave_' + k + '_btn'])
    .concat(['tar_clave_crear_d_sin', 'ini_firmada_ret_entrar', 'ini_firmada_ret_crear', 'ini_firmada_ret_reiniciada']);
  const antes = localStorage.getItem(K_LANG);
  try {
    ['es', 'en'].forEach(l => { localStorage.setItem(K_LANG, l); claves.forEach(k => PRUEBAS.cierto(t(k) !== k, k + ' en ' + l)); });
    localStorage.setItem(K_LANG, 'es');
    const todo = claves.map(k => t(k)).join(' ');
    /* El voseo lleva la tilde donde el neutro no: «entrá», «creá», «elegí», «tenés», «podés». */
    PRUEBAS.falso(/(tenés|podés|querés|entrá|creá|elegí)/i.test(todo) || /\bvos\b/i.test(todo), 'sin voseo (R1): ' + todo.slice(0, 80));
    PRUEBAS.cierto(t('tar_clave_crear_d', { fecha: '4 de diciembre' }).indexOf('4 de diciembre') >= 0, 'la fecha entra en el texto');
  } finally { if (antes == null) localStorage.removeItem(K_LANG); else localStorage.setItem(K_LANG, antes); }
  const css = [...document.querySelectorAll('style')].map(s => s.textContent).join('\n').replace(/\/\*[\s\S]*?\*\//g, ' ');
  const i = css.indexOf('.tar-clave {');
  PRUEBAS.cierto(i > 0, 'guarda: el CSS existe');
  PRUEBAS.falso(/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(css.slice(i, css.indexOf('.tar-item {', i))), 'sin color a mano (R13)');
});

PRUEBAS.caso('🔒 P419 · si entra mientras el pedido de tareas viaja, al volver se pide otra vez y llegan (verificador, H2)', async () => {
  /* R19 · lo que lo CONCEDE: el bloque de `tareasCargar` que compara la sesión guardada con la que viajó y vuelve a pedir. Sin él, el
     login recibía el pedido en vuelo (salido sin sesión) y la hoja le decía «Entra con tu contraseña» a quien acababa de entrar. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const ACCION = { tareas_mias: 'accionTareasMias', empleado: 'accionEmpleado', credencial_crear: 'accionCredencialCrear', login: 'accionLogin' };
  const correr = async (tc) => {
    const w = p419Mundo('2026-12-10');
    w.entrar(P419A_ROSA, 'otro-telefono');   // tiene contraseña; ESTE teléfono, sin sesión
    p419AppPreparar(P419A_ROSA);
    const prev = window.fetchConReloj, pedidos = [];
    let soltar = null, primero = true;
    const retenido = new Promise(res => { soltar = res; });
    /* Como `p419Enrutar`, pero la respuesta del PRIMER `tareas_mias` (calculada al salir, sin sesión) se entrega cuando el caso lo dice. */
    window.fetchConReloj = (url, opc) => {
      let q = null;
      if (opc && opc.body) { try { q = Object.assign(JSON.parse(opc.body), { _post: true }); } catch (e) { q = null; } }
      if (!q) { try { q = Object.fromEntries(new URL(String(url)).searchParams); } catch (e) { q = {}; } }
      pedidos.push(q);
      const r = ACCION[q.action] ? w.llamar(ACCION[q.action], q) : { ok: false };
      const resp = { ok: true, json: () => Promise.resolve(r) };
      if (q.action === 'tareas_mias' && primero) { primero = false; return retenido.then(() => resp); }
      return Promise.resolve(resp);
    };
    try {
      const vuelo = (tc || tareasCargar)();
      lgnAbrir();
      document.getElementById('lgnPass').value = P419A_CLAVE;
      lgnEntrar(document.getElementById('lgnBtn'));
      const entro = await p419Esperar(() => !!sesPersonaToken(getProfile() || {}), 3000);
      soltar();
      await vuelo;
      await p419Esperar(() => !TAREAS.motivoClave && TAREAS.lista.length > 0, 2500);
      return { entro, motivo: TAREAS.motivoClave, lista: TAREAS.lista.map(x => x.titulo), pedidos: pedidos.filter(x => x.action === 'tareas_mias').length };
    } finally { window.fetchConReloj = prev; TAREAS.cargando = false; TAREAS._enVuelo = null; p419Cerrar(); }
  };
  const r = await correr();
  PRUEBAS.cierto(r.entro, 'precondición · entró con su contraseña mientras el pedido viajaba');
  PRUEBAS.igual([r.motivo, r.lista, r.pedidos], ['', ['Tarea de Rosa'], 2], '🔒 al volver el pedido viejo se pidió otra vez, con la sesión, y llegaron sus tareas');
  const src = tareasCargar.toString(), linea = 'if (tokAhora && tokAhora !== tokEnviado) setTimeout(function(){ try { tareasCargar(); } catch(e){} }, 0);';
  PRUEBAS.igual(src.split(linea).length, 2, 'guarda: la línea está una vez');
  const s = await correr((0, eval)('(' + src.replace(linea, '') + ')'));
  PRUEBAS.igual([s.motivo, s.pedidos], ['necesita_clave', 1], '⚠️ discriminador · sin volver a pedir, quedaba «Entra con tu contraseña» con la sesión ya guardada');
});

PRUEBAS.caso('🔒 P419 · retenida, la determinación del inicio dice que puede haber una más reciente (verificador, H5)', async () => {
  /* R19 · lo que lo dice: `iniFirmadaRetenida` en `renderInicio`, sólo con `motivoClave`. Que la guardada no esté vencida no quiere decir que
     siga siendo la vigente: el médico pudo haberla reemplazado. Se conserva (es de la persona y está en su teléfono) y se rotula. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const correr = async (fecha) => {
    const w = p419Mundo(fecha);
    p419AppPreparar(P419A_LUIS);
    TAREAS.determinacion = { nivel: 'ok', medico: 'Dra. Prueba', vigenciaHasta: Date.now() + 30 * 86400000 };
    const r = p419Enrutar(w);
    try { await tareasCargar(); } finally { r.restaurar(); }
    renderSections();
    const blk = document.querySelector('#inicio .ini-firmada');
    const out = { hay: !!blk, nivel: TAREAS.determinacion ? TAREAS.determinacion.nivel : null, rotulo: !!(blk && blk.querySelector('.ini-firmada-ret')),
                  texto: blk ? blk.textContent : '' };
    p419Cerrar();
    return out;
  };
  const ret = await correr('2026-12-04');   // Luis no la creó y pasó la fecha: retenida
  PRUEBAS.igual([ret.hay, ret.nivel, ret.rotulo], [true, 'ok', true], '🔒 la guardada sigue a la vista y lleva el rótulo');
  PRUEBAS.cierto(ret.texto.indexOf(t('ini_firmada_ret_crear')) >= 0, 'que dice cómo verla (crear su contraseña)');
  const lib = await correr('2026-12-10');   // antes de la fecha: llega la del servidor
  PRUEBAS.igual([lib.nivel, lib.rotulo], ['medio', false], 'sin retención llega la vigente del servidor, sin rótulo (discriminador de la condición)');
  renderSections();
});

PRUEBAS.caso('P419 · «Crear mi contraseña» abre la hoja de «la necesitas» aunque haya quedado la marca de antes de la fecha', async () => {
  /* R19 · lo que lo decide: `tareasClaveResolver` pasa `exigida:true` siempre (lo dijo el servidor). La marca de `clvFaltaRecordar` que dejó
     la sincronización antes de la fecha dice `exigida:false`, y con ella la hoja decía «desde el … la necesitarás». */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const correr = async () => {
    const w = p419Mundo('2026-12-04');
    p419AppPreparar(P419A_LUIS);
    clvFaltaRecordar({ falta: true, exigidaDesde: '2026-12-04', exigida: false }, P419A_LUIS[1]);
    const r = p419Enrutar(w);
    try {
      await tareasCargar();
      tareasPintar();
      const av = p419Aviso();
      if (!av) return 'sin aviso';
      av.querySelector('button').click();
      await p419Esperar(() => document.getElementById('claveOv').classList.contains('show'));
      return CLV_MODO_PEDIR;
    } finally { r.restaurar(); p419Cerrar(); }
  };
  PRUEBAS.igual(await correr(), 'exigida', 'la hoja dice que la necesita para ver sus tareas');
  const prev = window.tareasClaveResolver, src = prev.toString();
  const nuevo = "      const prev = clvFaltaDe(p.cedula) || {};\n      if (clvPedirAbrir({ falta: true, exigidaDesde: TAREAS.claveDesde || prev.exigidaDesde || '', exigida: true }, despues)) return;";
  PRUEBAS.igual(src.split(nuevo).length, 2, 'guarda: el texto está una vez');
  try {
    window.tareasClaveResolver = (0, eval)('(' + src.replace(nuevo, "      if (clvPedirAbrir(clvFaltaDe(p.cedula) || { falta: true, exigidaDesde: TAREAS.claveDesde, exigida: true }, despues)) return;") + ')');
    PRUEBAS.igual(await correr(), 'pedir', '⚠️ discriminador · con la marca guardada, decía «la necesitarás»');
  } finally { window.tareasClaveResolver = prev; }
});
