PRUEBAS.grupo('P174b · auditoría de login, inicio y contraseñas');

/* ══════════════════════════════════════════════════════════════════════════════════════════════
   QUÉ VIGILA ESTE ARCHIVO

   Pedido de Franco (2026-09-11): «revisa más cosas del login, del inicio, contraseñas, demás.
   Audita, porque esas cosas me pasaron porque probé, pero anda a saber qué más hay por ahí».
   Cuatro auditorías en paralelo sobre contraseñas, recorrido de entrada, servidor de autenticación
   y pantalla de inicio. Cada caso de acá es un defecto que se confirmó leyendo el código o
   midiendo en el navegador, y que se arregló en este mismo paso.

   ⚠️ EL MÁS GRAVE ES EL PRIMERO, y era de P174 mismo: el botón para reiniciar la contraseña ya
   estaba, y la persona a la que se la reiniciaban NO TENÍA CÓMO PONER UNA NUEVA en su teléfono.
   La prueba de P174 daba verde porque llamaba `accionCredencialCrear` directo — R17 textual: se
   probó el endpoint, no que el cliente pudiera llegar a él.
   ══════════════════════════════════════════════════════════════════════════════════════════════ */

const P174B_CAB_CRED = ['Empresa','Cedula','Usuario','Hash','Sal','Iteraciones','Algoritmo','Rol','Estado','Creada','UltimoAcceso'];
const P174B_CAB_SES  = ['Id','HashToken','Usuario','Dispositivo','Rol','Vista','Empresas','Canonical','Combinada','Creada','UltimoUso','Estado','Cerrada'];
const P174B_CAB_NOM  = ['Empresa','Nombre y apellido','Cédula','Departamento','Cargo','Sexo','Edad',
  'Teléfono','Email','¿Es piloto?','ID de piloto','Rol en la app','Nivel de riesgo'];

function p174bEnv(fns, hojas){
  const env = GS.crearEntorno(Object.assign({
    'Accesos': [['Usuario','Contraseña','Rol','Empresas','Contraseña Médica','Contraseña HSEQ'],
                ['helitec','clave-sup','supervisor','Consorcio HELITEC, Helitec','clave-med','clave-hseq'],
                ['*','clave-admin','admin','*','','']],
    'Nómina': [P174B_CAB_NOM.slice(),
      ['Consorcio HELITEC','Ana Suárez','V-111','Operaciones','Piloto','F','34','+58 412 1112233','ana@h.com','Sí','','','4'],
      ['Consorcio HELITEC','Beto Pérez','V-222','Operaciones','Piloto','M','40','','','Sí','','','']],
    'Credenciales': [P174B_CAB_CRED.slice()],
    'Sesiones': [P174B_CAB_SES.slice()],
    'Registrados Fatiga': [['Nota de la hoja','Fecha y hora','Nombre','Email','Cédula','ID Piloto',
      'Es piloto','Es supervisor','Empresa','Departamento','Cargo','Sexo','Edad','Teléfono',
      'Dispositivo','Modelo','Sistema','Navegador','Está instalado','Idioma','Zona','Pantalla','UA']],
    'Config Empresa': [['Empresa','Clave','Valor'], ['Consorcio HELITEC','sector','aviacion']],
    'Ausencias': [['Id','Empresa','Cedula','Persona','Desde','Hasta','Motivo','Estado','Marcada','MarcadaPor','','']],
    'Gestiones': [['Empresa','ID','Datos (JSON)','Última actualización']],
    'Tareas': [['Empresa','Id','Persona','Titulo','Detalle','Vence','Estado','Creada','Autor','Cerrada','Rol']],
    'Consentimientos': [['Fecha','IdConsentimiento','Persona','Empresa','Cedula','Versiones','AppVersion']]
  }, hojas || {}));
  const api = GS.conCodigoDeAlta(env, GS.cargarGs(CTX.gs, env, ['manejar','accionEmpleado','accionCredencialCrear','accionCredencialReiniciar',
    'accionLogin','accionAusencias','accionGestiones','accionTareasPersona','accionPvt',
    'leerConfigEmpresa','accFrenado','accAnotarFallo','accLimpiar','credBuscar','ausScope','construirAlias'].concat(fns || [])), ['Consorcio HELITEC']);   // P394a · sin código de empresa no se crea ninguna contraseña: este archivo prueba otra cosa, así que la empresa lo tiene y los pedidos lo mandan, como la app
  api.__env = env;
  api.__json = r => JSON.parse(r.getContent ? r.getContent() : r);
  api.__hoja = n => env.__libro.getSheetByName(n).__volcado();
  api.__crearClave = (ced, pass) => api.__json(api.accionCredencialCrear({
    empresa:'Helitec', cedula:ced, usuario:'Ana Suárez', pass:pass, dispositivoId:'d1', _post:true }));
  api.__empleado = (ced, pass) => api.__json(api.accionEmpleado({
    empresa:'Helitec', persona:'Ana Suárez', cedula:ced, pass:pass || '', dispositivoId:'d9', _post:true }));
  return api;
}
const p174bSin = () => { if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return true; } return false; };

/* ── 1 · la contraseña reiniciada ────────────────────────────────────────────────────────────── */

PRUEBAS.caso('🔴 EL AGUJERO DE P174 · con la contraseña reiniciada, el servidor NO deja entrar y DICE por qué', () => {
  if (p174bSin()) return;
  const api = p174bEnv();
  PRUEBAS.igual(api.__crearClave('V-111', 'ClaveVieja1').ok, true, 'precondición · Ana tenía contraseña');
  const conClave = api.__empleado('V-111', '');
  PRUEBAS.igual(conClave.motivo, 'necesita_clave', 'EL DISCRIMINADOR · con hash, el candado Z2 pide la contraseña');

  api.__json(api.manejar({ action:'credencial_reiniciar', usuario:'helitec', pass:'clave-sup',
                           cedula:'V-111', dispositivoId:'d-sup', _post:true }));
  const r = api.__empleado('V-111', '');
  PRUEBAS.igual(r.ok, false, '🔴 con el hash vacío TAMPOCO entra · antes el candado se salteaba entero y cualquiera con nombre + cédula leía sus registros');
  PRUEBAS.igual(r.motivo, 'clave_reiniciada', '🔴 y se distingue de «necesita_clave»: no hay contraseña que escribir, hay una que elegir');
});

PRUEBAS.caso('🔴 y el cliente lo atiende: borra la sesión muerta y abre ELEGIR contraseña, no el login', () => {
  const prevSes = localStorage.getItem(K_SES_PERSONA);
  const prevOfr = localStorage.getItem(K_CLV_OFRECIDA);
  const prevPerf = localStorage.getItem(K_PROFILE);
  try {
    setProfile({ nombre:'Ana Suárez', empresa:'Consorcio HELITEC', cedula:'V-111', departamento:'Operaciones', cargo:'Piloto' });
    localStorage.setItem(K_SES_PERSONA, JSON.stringify({ token:'ses_x', cedula:'V-111' }));
    lsSet(K_CLV_OFRECIDA, JSON.stringify({ [dashNorm('V-111')]: true }));
    PRUEBAS.cierto(!!sesPersonaGuardada(), 'precondición · hay sesión guardada');
    PRUEBAS.cierto(clvYaOfrecida(), 'precondición · y la marca de «ya se le ofreció»');

    const abrio = clvReiniciadaAtender();
    PRUEBAS.cierto(abrio, '🔴 abre algo · antes no había NINGÚN camino: `avanzarAlta` la saltea con el perfil completo');
    PRUEBAS.cierto(document.getElementById('claveOv').classList.contains('show'),
      '🔴 y es la pantalla de ELEGIR contraseña · «Mi contraseña» mandaba al login de una que ya no existe');
    PRUEBAS.falso(!!sesPersonaGuardada(), '🔴 la sesión muerta se borra: si no, el próximo arranque manda un token que ya no vale');
    PRUEBAS.falso(clvYaOfrecida(), '🔴 y se levanta la marca, sólo la de ESTA cédula (es un mapa por persona)');
  } finally {
    try { document.getElementById('claveOv').classList.remove('show'); } catch(e){}
    try { syncScrollLock(); } catch(e){}
    if (prevSes == null) localStorage.removeItem(K_SES_PERSONA); else localStorage.setItem(K_SES_PERSONA, prevSes);
    if (prevOfr == null) localStorage.removeItem(K_CLV_OFRECIDA); else localStorage.setItem(K_CLV_OFRECIDA, prevOfr);
    if (prevPerf == null) localStorage.removeItem(K_PROFILE); else localStorage.setItem(K_PROFILE, prevPerf);
  }
});

/* ── 2 · los recortes de vista que faltaban ──────────────────────────────────────────────────── */

PRUEBAS.caso('🔒 a Dirección (HSEQ) no le llegan ausencias, gestiones ni tareas de una persona con nombre', () => {
  if (p174bSin()) return;
  const api = p174bEnv();
  const cred = v => ({ usuario:'helitec', pass:v, dispositivoId:'d-h', _post:true });
  ['accionAusencias','accionGestiones'].forEach(fn => {
    const r = api.__json(api[fn](cred('clave-hseq')));
    PRUEBAS.igual(r.ok, false, '🔒 ' + fn + ' corta la vista anonimizada');
    PRUEBAS.igual(r.motivo, 'sin_permiso', '   y lo dice');
  });
  const t = api.__json(api.accionTareasPersona(Object.assign({ persona:'Ana Suárez' }, cred('clave-hseq'))));
  PRUEBAS.igual(t.motivo, 'sin_permiso', '🔒 tareas_persona idem · devolvía título, detalle y autor de las tareas de alguien nombrado');
  /* EL DISCRIMINADOR: el supervisor de la misma empresa SÍ pasa. Sin esto el caso diría «ok» con
     una guarda que rechace a todo el mundo. */
  PRUEBAS.igual(api.__json(api.accionAusencias(cred('clave-sup'))).ok, true, 'EL DISCRIMINADOR · el supervisor sí las ve');
  PRUEBAS.igual(api.__json(api.accionGestiones(cred('clave-sup'))).ok, true, 'EL DISCRIMINADOR · y las gestiones también');
});

PRUEBAS.caso('🔒 el código de registro y el de supervisor NO viajan al panel', () => {
  if (p174bSin()) return;
  const api = p174bEnv(null, { 'Config Empresa': [['Empresa','Clave','Valor'],
    ['Consorcio HELITEC','sector','aviacion'],
    ['Consorcio HELITEC','codigoRegistro','HEL-2026'],
    ['Consorcio HELITEC','codigoSupervisor','SUP-9'],
    ['','demo_pass','abrete']] });
  const cfg = api.leerConfigEmpresa('Consorcio HELITEC');
  PRUEBAS.falso('codigoRegistro' in cfg, '🔒 con el código se llama `nomina_personas`, que NO pide contraseña: la lista de nombres que esta vista tiene prohibida');
  PRUEBAS.falso('codigoSupervisor' in cfg, '🔒 ídem');
  PRUEBAS.falso('demo_pass' in cfg, '🔒 y la clave de la demostración pública tampoco');
  PRUEBAS.cierto('sector' in cfg, 'EL DISCRIMINADOR · lo que sí tiene que llegar, llega');
});

PRUEBAS.caso('⚠️ y la demostración SIGUE pidiendo su clave · el filtro no puede dejarla abierta', () => {
  if (p174bSin()) return;
  const api = p174bEnv(null, { 'Config Empresa': [['Empresa','Clave','Valor'], ['','demo_pass','abrete']] });
  const sin = api.__json(api.manejar({ action:'demo', dispositivoId:'d-demo' }));
  PRUEBAS.igual(sin.ok, false, '⚠️ sin clave no entra · una clave vacía dejaría la demostración ABIERTA, en silencio');
  PRUEBAS.igual(sin.motivo, 'demo_pass', 'y avisa por qué');
  const con = api.__json(api.manejar({ action:'demo', dispositivoId:'d-demo', pass:'abrete' }));
  PRUEBAS.igual(con.ok, true, 'EL DISCRIMINADOR · con la clave correcta sí');
});

/* ── 3 · el freno de intentos ────────────────────────────────────────────────────────────────── */

PRUEBAS.caso('🔒 rotar el `dispositivoId` ya no da intentos ilimitados · y una clave GLOBAL no frena a todos', () => {
  if (p174bSin()) return;
  const api = p174bEnv();
  const clave = '__persona__Consorcio HELITEC|V-111';      // nombra una cuenta
  for (let i = 0; i < 70; i++) api.accAnotarFallo(clave, 'disp-' + i);
  PRUEBAS.cierto(api.accFrenado(clave, 'disp-nuevo-jamas-visto'),
    '🔒 70 intentos con 70 dispositivos distintos frenan igual · antes: cero frenados (medido en `codFrenado`)');

  /* EL DISCRIMINADOR, y es el que impide que el arreglo sea peor que el agujero: las claves
     compartidas por TODA la base no llevan contador por cuenta. Si lo llevaran, 60 contraseñas mal
     tecleadas por personas distintas dejarían afuera a todo el mundo a la vez. */
  const global = '__empleado__';
  for (let i = 0; i < 70; i++) api.accAnotarFallo(global, 'otro-' + i);
  PRUEBAS.falso(api.accFrenado(global, 'disp-inocente'),
    '🔴 EL DISCRIMINADOR · una clave global NO frena por cuenta: un fallo que CIERRA es tan malo como uno que abre');
  for (let i = 0; i < 6; i++) api.accAnotarFallo(global, 'otro-3');   // el tope por dispositivo es 6
  PRUEBAS.cierto(api.accFrenado(global, 'otro-3'), 'pero el dispositivo que insiste sí queda frenado · el freno de siempre sigue');
});

PRUEBAS.caso('⚠️ acertar limpia los DOS contadores', () => {
  if (p174bSin()) return;
  const api = p174bEnv();
  const clave = '__persona__Consorcio HELITEC|V-222';
  for (let i = 0; i < 70; i++) api.accAnotarFallo(clave, 'd-' + i);
  PRUEBAS.cierto(api.accFrenado(clave, 'd-limpio'), 'precondición · frenado por cuenta');
  api.accLimpiar(clave, 'd-limpio');
  PRUEBAS.falso(api.accFrenado(clave, 'd-limpio'),
    '⚠️ si no, quien se equivoca, acierta y vuelve a equivocarse va acumulando hasta frenarse sin hacer nada raro');
});

/* ── 4 · el texto de la persona no puede entrar como fórmula ─────────────────────────────────── */

PRUEBAS.caso('🔒 un nombre que empieza con «=» entra a la hoja como TEXTO, no como fórmula viva', () => {
  if (p174bSin()) return;
  const api = p174bEnv(['leerPVT']);
  const malicioso = '=IMPORTXML("https://x.tld","//a")';
  api.__json(api.accionPvt({ nombre: malicioso, empresa:'Consorcio HELITEC', validas:'10',
                             rt_prom:'300', dispositivoId:'d-pvt', id:'pvt-1' }));
  const sh = api.__env.__libro.getSheetByName('PVT');
  PRUEBAS.cierto(!!sh, 'se escribió la hoja');
  /* ⚠️ UN SOLO VOLCADO. `__volcado()` devuelve un array NUEVO en cada llamada, así que buscar la
     fila en uno y su índice en otro da -1 · me lo cazó la propia suite. */
  const v = sh.__volcado();
  const idx = v.findIndex(x => String(x[1] || '').indexOf('IMPORTXML') >= 0);
  PRUEBAS.alMenos(idx, 1, 'y la fila está');
  const f = v[idx] || [];
  /* La defensa REAL es `setNumberFormat("@")` sobre el rango antes de `setValues`, que es lo que
     `filaAgregar_` hace y `appendRow` no. Se comprueba el formato, que es el mecanismo. */
  const fila = idx + 1;
  PRUEBAS.igual(sh.__formatoDe(fila, 2), '@',
    '🔒 la celda del nombre quedó en formato TEXTO · con `appendRow` Sheets interpreta el valor como si alguien lo tipeara, y el formato de la celda no lo detiene');
  PRUEBAS.igual(String(f[1]), malicioso, 'y el valor está entero, sin reinterpretar');
});

/* ── 5 · el administrador y el comodín ───────────────────────────────────────────────────────── */

PRUEBAS.caso('🔴 el administrador sin empresa elegida recibe un motivo que se puede accionar, no una mentira', () => {
  if (p174bSin()) return;
  const api = p174bEnv();
  api.__crearClave('V-111', 'ClaveVieja1');
  const r = api.__json(api.manejar({ action:'credencial_reiniciar', usuario:'*', empresa:'*',
                                     pass:'clave-admin', cedula:'V-111', dispositivoId:'d-adm', _post:true }));
  PRUEBAS.igual(r.motivo, 'falta_empresa',
    '🔴 antes decía «esa persona todavía no creó su contraseña», que es FALSO y manda a mirar al lado equivocado');
  const ok = api.__json(api.manejar({ action:'credencial_reiniciar', usuario:'*', empresa:'Consorcio HELITEC',
                                      pass:'clave-admin', cedula:'V-111', dispositivoId:'d-adm', _post:true }));
  PRUEBAS.igual(ok.ok, true, 'EL DISCRIMINADOR · con la empresa elegida, el administrador sí puede · ' + (ok.error || ''));
});

/* ── 6 · lo del cliente ──────────────────────────────────────────────────────────────────────── */

const p174bFuente = () => [...document.querySelectorAll('script')].map(x => x.textContent).join('\n');
const p174bDentro = (fn, re) => { const f = p174bFuente(); const i = f.indexOf('function ' + fn + '('); return i >= 0 && re.test(f.slice(i, i + 9000)); };

PRUEBAS.caso('🔴 la pantalla obligatoria del rol NO se abre sin señal (R7) · sus dos salidas son «activar» y CERRAR SESIÓN', () => {
  /* P183 · antes buscaba `!rolYaOfrecido() … offHayConexion()` en `avanzarAlta`. Ahora se recorre el
     alta con un perfil completo al que la nómina le propone un rol, con la conexión APAGADA y
     ENCENDIDA, y se espía la pantalla del rol: sin señal no se abre. Y el botón «Activar» con la
     conexión apagada escribe su aviso en vez de mandar nada. */
  const oOff = window.offHayConexion, oRolAbrir = window.rolOfrecerAbrir, oFetch = window.fetchConReloj, oPush = history.pushState;
  const prevLS = Object.assign({}, localStorage);
  let abriera = 0, posts = 0;
  try {
    CTX.resetear({ nombre: 'Ana Prueba', rol: 'supervisor', rolesNomina: ['supervisor'], rolOrigen: 'nomina', sexo: 'F', edad: '34', telefono: '+58 412 0000000', email: 'ana@e.com', esPiloto: false });
    PRUEBAS.cierto(perfilCompleto(getProfile()), 'guarda: el perfil está completo (si no, el alta abre la nómina y este caso no mide nada)');
    /* los pasos anteriores del alta (consentimiento y tamaño de letra) ya resueltos, con las funciones reales */
    { const cs = consentStore(); cs.items = cs.items || {}; consentPendientes().forEach(c => { cs.items[c.k] = c.v; }); consentSave(cs); }
    try { localStorage.setItem(K_TEXTO, String(TEXTO_POR_DEFECTO)); } catch(e){}
    PRUEBAS.cierto(hasConsent() && textoYaElegido(), 'guarda: consentimiento y letra ya resueltos');
    try { localStorage.removeItem(K_ROL_OFRECIDO); } catch(e){}
    history.pushState = () => {};
    window.rolOfrecerAbrir = () => { abriera++; return true; };
    window.fetchConReloj = () => { posts++; return new Promise(() => {}); };
    PRUEBAS.cierto(!rolYaOfrecido() && !!rolPropuesto(), 'guarda: hay un rol propuesto y todavía no se ofreció (' + rolPropuesto() + ')');
    window.offHayConexion = () => false;
    avanzarAlta();
    PRUEBAS.igual(abriera, 0, '🔴 sin señal, el paso 4 NO abre la pantalla del rol · en un hangar sin cobertura la app quedaba tapada y la única salida borraba la cola');
    window.offHayConexion = () => true;
    avanzarAlta();
    PRUEBAS.igual(abriera, 1, 'DISCRIMINADOR · con señal, sí se abre');
    /* y el botón «Activar» tiene su propia guarda */
    window.offHayConexion = () => false;
    document.getElementById('rolPass').value = 'clave-de-empresa';
    rolConfirmar(null);
    PRUEBAS.igual(document.getElementById('rolErr').textContent, t('rol_of_sin_red'), 'y «Activar» sin señal dice que no hay red en vez de mandar la contraseña');
    PRUEBAS.igual(posts, 0, 'sin ningún pedido');
  } finally {
    window.offHayConexion = oOff; window.rolOfrecerAbrir = oRolAbrir; window.fetchConReloj = oFetch; history.pushState = oPush;
    document.getElementById('rolPass').value = ''; document.getElementById('rolErr').textContent = '';
    try { localStorage.clear(); Object.keys(prevLS).forEach(k => localStorage.setItem(k, prevLS[k])); } catch(e){}
    document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show'));
  }
});

PRUEBAS.caso('🔴 el botón de reiniciar contraseña no dispara un POST real en la DEMOSTRACIÓN', () => {
  /* P179 · medido: se cuenta si SALE el pedido, con `fetchConReloj` y `confirm` interceptados. Leer
     que la guarda está escrita no dice que corte antes del `fetch`. */
  const oFetch = window.fetchConReloj, oConfirm = window.confirm, oDash = DASH, oToast = window.showToast;
  let pedidos = 0, toasts = [];
  window.fetchConReloj = () => { pedidos++; return Promise.resolve({ json: () => Promise.resolve({ ok:false }) }); };
  window.confirm = () => true;                 // si llegara a preguntar, se responde que sí
  window.showToast = (m) => { toasts.push(String(m)); };
  try {
    const btn = document.createElement('button');
    btn.setAttribute('data-ced', 'V-111'); btn.setAttribute('data-per', 'Mariana Cárdenas');
    document.body.appendChild(btn);
    DASH = { demoMode: true, params: { action:'demo', dispositivoId:'d' }, vista:'supervisor', f:{} };
    credReiniciarTocar(btn);
    PRUEBAS.igual(pedidos, 0,
      '🔴 en la demostración NO sale ningún pedido · el toque mandaba `pass` vacío y en medio de la ' +
      'demostración aparecía «Usuario o contraseña incorrecta», que se lee como que la función está rota');
    PRUEBAS.cierto(toasts.length > 0, 'y se avisa que en la demostración no se aplica');
    /* EL DISCRIMINADOR: fuera de la demostración el pedido SÍ sale. Sin esto, el caso pasaría con
       una función que no haga nada nunca. */
    pedidos = 0;
    DASH = { demoMode: false, params: { usuario:'helitec', empresa:'Helitec', pass:'x', dispositivoId:'d' }, vista:'supervisor', f:{} };
    credReiniciarTocar(btn);
    PRUEBAS.igual(pedidos, 1, '🔒 EL DISCRIMINADOR · con credenciales de verdad, el pedido sale');
    btn.remove();
  } finally { window.fetchConReloj = oFetch; window.confirm = oConfirm; window.showToast = oToast; DASH = oDash; }
});

PRUEBAS.caso('🔒 los POST de `supervisor` que se disparan desde el cliente mandan `dispositivoId`', () => {
  /* P183 · antes barría la fuente buscando `action:'supervisor'` sin `dispositivoId` al lado. Ahora
     se DISPARAN los caminos reales con `fetchConReloj` espiado y se mira cada cuerpo que salió. */
  const oFetch = window.fetchConReloj, oDemo = window.DASH_DEMO;
  const cuerpos = [];
  window.fetchConReloj = (url, opts) => { try { cuerpos.push(JSON.parse(opts.body)); } catch(e){} return new Promise(() => {}); };
  const prevLS = Object.assign({}, localStorage);
  try {
    validarSupervisorCreds('helitec', 'una-clave');
    portalAutoLoginSupervisor({ usuario: 'helitec', pass: 'una-clave' }, K_DASH_CREDS);
    document.getElementById('pEmpresa').value = 'helitec'; document.getElementById('pPass').value = 'una-clave';
    portalLoginSupervisor(null);
    document.getElementById('pAdminPass').value = 'una-clave';
    portalLoginAdmin(null);
    const sup = cuerpos.filter(b => b.action === 'supervisor');
    PRUEBAS.alMenos(sup.length, 3, 'guarda: salieron los POST de `supervisor` (' + sup.length + ')');
    PRUEBAS.igual(sup.filter(b => !b.dispositivoId).length, 0,
      '🔒 todos llevan `dispositivoId` · sin el campo, el freno usa la cadena «sin-id» y el contador es UNO para todos los dispositivos del mundo: seis POST dejaban a una empresa entera sin poder activar su acceso');
  } finally {
    window.fetchConReloj = oFetch;
    ['pEmpresa', 'pPass', 'pAdminPass'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    ['portalErr'].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = ''; });
    try { localStorage.clear(); Object.keys(prevLS).forEach(k => localStorage.setItem(k, prevLS[k])); } catch(e){}
  }
});

PRUEBAS.caso('🔴 «cerrar sesión» borra el plan de ciclo PROPIO y la marca de rol ofrecido', () => {
  const l = sesionClavesBorrar();
  PRUEBAS.cierto(l.indexOf(K_CICLO_PLAN_PROPIO) >= 0,
    '🔴 el plan propio quedaba · la persona siguiente del teléfono escribía la jornada ajena en la columna `Plan`, con la que se mide el exceso');
  PRUEBAS.cierto(l.indexOf(K_ROL_OFRECIDO) >= 0,
    '🔴 y la marca del rol · quien volvía a entrar quedaba como empleado, sin que nada le ofreciera su panel (P170b)');
  PRUEBAS.cierto(l.indexOf(K_CLV_OFRECIDA) >= 0, 'EL DISCRIMINADOR · la gemela que ya estaba sigue estando');
  const per = sesionClavesPersona();   // K07 · las tres son de la persona: se van también cuando entra otra cédula
  PRUEBAS.cierto([K_CICLO_PLAN_PROPIO, K_ROL_OFRECIDO, K_CLV_OFRECIDA].every(k => per.indexOf(k) >= 0), 'K07 · y las tres se van con un cambio de persona');
});

PRUEBAS.caso('🔴 el reloj del ciclo vuelve a arrancar al traer la app al frente, también para el EMPLEADO', () => {
  /* P179 · medido: se despacha el `visibilitychange` de verdad y se mira si el temporizador quedó
     vivo. Antes este caso leía el texto de la función, que no dice si el reloj corre. */
  const desc = Object.getOwnPropertyDescriptor(Document.prototype, 'hidden');
  let oculto = false;
  const vivo = () => (typeof _cicloTimer !== 'undefined' && !!_cicloTimer);   // así se llama el temporizador
  try {
    Object.defineProperty(document, 'hidden', { configurable:true, get: () => oculto });
    /* Hace falta algo del ciclo en pantalla: `cicloTick()` se apaga solo si no encuentra nada. */
    const marca = document.createElement('div'); marca.className = 'cic-mio';
    (document.getElementById('sections') || document.body).appendChild(marca);
    try {
      cicloTickStart();
      PRUEBAS.cierto(vivo(), 'precondición · el reloj arranca');
      oculto = true;  document.dispatchEvent(new Event('visibilitychange'));
      PRUEBAS.falso(vivo(), 'se apaga al minimizar · eso ya funcionaba');
      oculto = false; document.dispatchEvent(new Event('visibilitychange'));
      PRUEBAS.cierto(vivo(),
        '🔴 y vuelve a arrancar SIN panel de supervisor · el `stop` se había generalizado y el `start` no: ' +
        'el piloto bloqueaba el teléfono para manejar al aeropuerto y volvía con la aguja clavada');
    } finally { marca.remove(); try { cicloTickStop(); } catch(e){} }
  } finally { if (desc) Object.defineProperty(document, 'hidden', desc); else delete document.hidden; }
});

PRUEBAS.caso('🔴 la campana no afirma «no tienes tareas» antes de haber preguntado', () => {
  /* P183 · antes buscaba `TAREAS._enVuelo` y `tareasOv … tareasPintar()` en la fuente. Ahora: con un
     pedido EN VUELO, una segunda `tareasCargar()` devuelve ESE mismo pedido (no una promesa ya
     resuelta que pintaría la lista vacía en el acto); y cuando la respuesta llega con la hoja
     abierta, se repinta. Se restaura en el `.finally()` de la promesa (R18). */
  const oFetch = window.fetchConReloj, oPintar = window.tareasPintar, prevPerfil = getProfile();
  let responder = null, pintadas = 0;
  window.fetchConReloj = () => new Promise(res => { responder = () => res({ json: () => Promise.resolve({ ok: true, tareas: [{ id: 't1', titulo: 'Una', origen: 'supervisor', estado: 'sin_leer' }], pendientes: 1 }) }); });
  window.tareasPintar = () => { pintadas++; };
  setProfile({ nombre: 'Ana Suárez', cedula: '12345678', empresa: 'Consorcio HELITEC', departamento: 'Operaciones', cargo: 'Piloto' });
  TAREAS.cargando = false; TAREAS._enVuelo = null; TAREAS.lista = [];
  const p1 = tareasCargar();
  const p2 = tareasCargar();
  PRUEBAS.cierto(!!p1 && p1 === p2, '🔴 con un pedido en vuelo se devuelve ESE pedido, no uno nuevo ni uno ya resuelto');
  document.getElementById('tareasOv').classList.add('show');
  PRUEBAS.igual(pintadas, 0, 'guarda: antes de la respuesta no se pintó nada');
  responder();
  return p1.finally(() => {
    window.fetchConReloj = oFetch; window.tareasPintar = oPintar;
    document.getElementById('tareasOv').classList.remove('show');
    TAREAS.cargando = false; TAREAS._enVuelo = null; TAREAS.lista = []; TAREAS.pendientes = 0;
    if (prevPerfil) setProfile(prevPerfil); else { try { localStorage.removeItem(K_PROFILE); } catch(e){} }
    try { tareasPintarBadge(); } catch(e){}
  }).then(() => {
    PRUEBAS.alMenos(pintadas, 1, 'y al llegar la respuesta con la hoja abierta, se repinta · si no, quedaba «no tienes tareas» sobre una campana con número');
  });
});

PRUEBAS.caso('🔴 el historial de ciclos se dibuja cuando llegan los datos del servidor', () => {
  /* P183 · antes buscaba `cicHist` y `.open` en `cicloMiRefrescar`. Ahora se pinta el inicio sin
     ciclos, llegan los del servidor a `K_CICLO_SRV`, y se llama SÓLO a `cicloMiRefrescar()` (lo que
     corre cuando llega la respuesta, sin `renderSections`): el historial tiene que decir (2) y
     seguir desplegado si lo estaba. */
  const prevLS = Object.assign({}, localStorage), prevDash = DASH;
  try {
    CTX.resetear({ nombre: 'Ana Prueba', esPiloto: true });
    localStorage.removeItem(K_CICLO_SRV); localStorage.removeItem(K_CICLO_MIO);
    renderSections();
    const h0 = document.getElementById('cicHist');
    PRUEBAS.cierto(!!h0, 'guarda: el inicio tiene el bloque del historial');
    PRUEBAS.cierto(/\(0\)/.test(h0 ? h0.textContent : ''), 'guarda: arranca en (0)');
    h0.open = true;
    const hace = h => new Date(Date.now() - h * 3600000).toISOString();
    const ev = (evento, iso) => ({ evento, iso, persona: 'Ana Prueba', empresa: 'Empresa De Prueba' });
    localStorage.setItem(K_CICLO_SRV, JSON.stringify([ev('salida_casa', hace(50)), ev('llegada_casa', hace(40)), ev('salida_casa', hace(26)), ev('llegada_casa', hace(16))]));
    cicloMiRefrescar();
    const h1 = document.getElementById('cicHist');
    PRUEBAS.cierto(!!h1 && /\(2\)/.test(h1.textContent), '🔴 al llegar los datos, el historial dice (2) sin esperar a `renderSections` · quien cambiaba de teléfono veía «(0)» toda la sesión con los datos ya en memoria');
    PRUEBAS.cierto(h1 && h1.open === true, 'y se conserva desplegado si lo estaba');
  } finally {
    DASH = prevDash;
    try { localStorage.clear(); Object.keys(prevLS).forEach(k => localStorage.setItem(k, prevLS[k])); } catch(e){}
  }
});

PRUEBAS.caso('⚠️ R8 · volver a marcar un paso del ciclo ya marcado pide confirmación', () => {
  /* P179 · medido con un click REAL sobre la tarjeta que dibuja `buildItem`, y con `confirm`
     interceptado para contar si preguntó. */
  const oConfirm = window.confirm, oEnviar = window.enviarOperacional, oMark = window.mark;
  let pregunto = 0, enviados = 0;
  window.enviarOperacional = () => { enviados++; };
  window.mark = () => {};
  try {
    const it = { id:'op_salir_casa', label:'Saliendo de casa', desc:'', ic:'var(--chip-bg)', icc:'var(--text)',
                 icon:'', operacionalCampo:'salida_casa', msg:'x' };
    const w = buildItem(it, 'lista', 0);
    document.body.appendChild(w);
    const a = w.querySelector('a');
    const r = getReports();
    try {
      /* Sin marcar todavía: NO pregunta. */
      delete r[it.id]; saveReports(r);
      window.confirm = () => { pregunto++; return true; };
      a.click();
      PRUEBAS.igual(pregunto, 0, 'EL DISCRIMINADOR · la primera vez no pregunta nada · si preguntara siempre, molestaría a todo el mundo');
      PRUEBAS.igual(enviados, 1, 'y el evento sale');
      /* Ya marcado: pregunta, y si se cancela NO sale nada. */
      const r2 = getReports(); r2[it.id] = { date: todayStr(), time:'05:00', ts: Date.now() }; saveReports(r2);
      pregunto = 0; enviados = 0;
      window.confirm = () => { pregunto++; return false; };   // la persona dice que NO
      a.click();
      PRUEBAS.igual(pregunto, 1,
        '⚠️ el segundo toque pregunta · un toque de más en «Saliendo de casa» ABRE UN CICLO NUEVO: ' +
        'la llegada al aeropuerto desaparece y el reloj de jornada vuelve a cero para quien lleva tres horas');
      PRUEBAS.igual(enviados, 0, '⚠️ y al cancelar NO se escribe nada en el CH');
    } finally {
      const r3 = getReports(); delete r3[it.id]; saveReports(r3);
      w.remove();
    }
  } finally { window.confirm = oConfirm; window.enviarOperacional = oEnviar; window.mark = oMark; }
});

PRUEBAS.caso('🔴 el splash frena su cadena de video en TODAS sus salidas', () => {
  /* P183 · antes miraba las 400 letras anteriores a cada `classList.remove('show')` del splash. Ahora
     se SALE del splash por cada una de sus tres puertas (cerrar, abrir el portal, mostrar el
     carrusel) con los frenos espiados: cada salida tiene que frenar la tira antes de ocultarlo. */
  const oAnim = window.splashAnimFrenar, oHint = window.splashLangHintFrenar, oNav = window.navConsumir, oPush = history.pushState;
  const splash = document.getElementById('splashOv');
  const salidas = { splashCerrarUI: () => splashCerrarUI(), splashAbrirPortal: () => splashAbrirPortal(), carruselMostrar: () => carruselMostrar() };
  const resultado = {};
  try {
    window.navConsumir = () => {}; history.pushState = () => {};
    Object.keys(salidas).forEach(nombre => {
      let anim = 0, hint = 0, visibleAlFrenar = null;
      window.splashAnimFrenar = () => { anim++; if (visibleAlFrenar == null) visibleAlFrenar = splash.classList.contains('show'); };
      window.splashLangHintFrenar = () => { hint++; };
      splash.classList.add('show');
      try { salidas[nombre](); } catch(e){ resultado[nombre] = 'reventó: ' + e.message; return; }
      resultado[nombre] = { anim, hint, oculto: !splash.classList.contains('show'), visibleAlFrenar };
    });
    Object.keys(resultado).forEach(nombre => {
      const r = resultado[nombre];
      PRUEBAS.cierto(typeof r === 'object' && r.oculto, 'guarda: ' + nombre + ' oculta el splash (' + JSON.stringify(r) + ')');
      PRUEBAS.alMenos((r && r.anim) || 0, 1, '🔴 ' + nombre + ' frena la tira · los tres que faltaban dejaban 1,16 MB de clips reproduciéndose debajo de la app hasta recargar');
      PRUEBAS.cierto(r && r.visibleAlFrenar === true, 'y ' + nombre + ' frena ANTES de ocultar');
    });
    PRUEBAS.alMenos(resultado.splashCerrarUI && resultado.splashCerrarUI.hint, 1, 'y `splashCerrarUI` frena las dos cosas (la pista de idioma también)');
  } finally {
    window.splashAnimFrenar = oAnim; window.splashLangHintFrenar = oHint; window.navConsumir = oNav; history.pushState = oPush;
    splash.classList.remove('show');
    ['portalOverlay', 'carruselOv'].forEach(id => { const el = document.getElementById(id); if (el) el.classList.remove('show'); });
    try { syncScrollLock(); } catch(e){}
  }
});

PRUEBAS.caso('⚠️ «atrás» cierra las dos guías de instalación', () => {
  /* P179 · medido, no leído: se abre la guía como la abre el botón «Instalar» y se llama a
     `silvaAtras()`, que es lo que corre cuando la persona toca «atrás» en el teléfono. */
  ['iosModal','androidModal'].forEach(id => {
    const ov = document.getElementById(id);
    if (!ov) { PRUEBAS.cierto(false, 'falta el overlay ' + id); return; }
    ov.classList.add('show');
    const cerro = silvaAtras();
    PRUEBAS.cierto(cerro, '⚠️ «atrás» dice haberlo atendido · ' + id);
    PRUEBAS.falso(ov.classList.contains('show'),
      '⚠️ y lo cierra · ' + id + ' · antes caía en la rama de la pestaña Más, iba a Inicio con la guía encima, y el segundo toque salía de la app');
    ov.classList.remove('show');
  });
  /* EL DISCRIMINADOR: sin ninguna guía abierta, «atrás» no las inventa. */
  const io2 = document.getElementById('iosModal');
  silvaAtras();
  PRUEBAS.falso(io2.classList.contains('show'), '🔒 y no abre ninguna por su cuenta');
});

PRUEBAS.caso('⚠️ el login no muestra «Entrar» habilitado sobre la contraseña que acaba de vaciar', () => {
  /* P183 · antes buscaba `pass.value = '' … gateoAplicar('lgnBtn')` en `lgnAbrir`. Ahora se deja la
     contraseña escrita y el botón habilitado —como quedan al cerrar—, se vuelve a abrir el login y
     se mira el botón: asignar `.value` a mano no dispara `input`, así que el gateo decidía con lo
     escrito la vez anterior. */
  const oPush = history.pushState;
  const pass = document.getElementById('lgnPass'), btn = document.getElementById('lgnBtn');
  try {
    history.pushState = () => {};
    pass.value = 'clave-vieja'; btn.disabled = false;
    lgnAbrir(null, 'Consorcio HELITEC', '12345678');
    PRUEBAS.igual(pass.value, '', 'guarda: al abrir, la contraseña se vacía');
    PRUEBAS.igual(btn.disabled, true, '⚠️ y «Entrar» queda deshabilitado sobre el campo vacío · no habilitado con lo escrito la vez anterior');
  } finally {
    history.pushState = oPush;
    pass.value = '';
    try { document.getElementById('loginOv').classList.remove('show'); syncScrollLock(); } catch(e){}
  }
});

PRUEBAS.caso('⚠️ R13 · los íconos del inicio no llevan ningún color escrito a mano', () => {
  const f = p174bFuente();
  const i = f.indexOf('function seccionesApp(');
  const tramo = i >= 0 ? f.slice(i, i + 14000) : f;
  PRUEBAS.igual((tramo.match(/icc:'#[0-9a-fA-F]{3,8}'/g) || []), [],
    '⚠️ en oscuro el de la pastilla daba 2,67:1 sobre su propio fondo (el mínimo de un objeto gráfico es 3:1): se calibró mirando el tema claro');
});

PRUEBAS.caso('⚠️ R12 · el desplegable del historial llega a 44 px', () => {
  const el = document.querySelector('.cic-hist-sum');
  if (el){
    PRUEBAS.alMenos(Math.round(el.getBoundingClientRect().height), 44,
      '⚠️ medía 40,4 px · es el desplegable que abre todo el historial operativo y se toca con guantes');
    return;
  }
  /* Sin el bloque en pantalla (no hay ciclo operativo en este estado) se mide la REGLA, que es lo
     que decide la altura. Se busca en las hojas de estilo del documento, no en el texto del
     archivo: así el caso sigue valiendo si la regla se mueve de lugar. */
  let regla = null;
  [...document.styleSheets].forEach(ss => {
    let rs = []; try { rs = [...ss.cssRules]; } catch(e){ rs = []; }
    rs.forEach(r => { if (r.selectorText && r.selectorText.split(',').some(x => x.trim() === '.cic-hist-sum')) regla = r; });
  });
  PRUEBAS.cierto(!!regla, 'la regla `.cic-hist-sum` existe · si no, el caso no estaría midiendo nada');
  PRUEBAS.igual(regla && regla.style.minHeight, '44px',
    '⚠️ medía 40,4 px · es el desplegable que abre todo el historial operativo y se toca con guantes');
});

PRUEBAS.caso('⚠️ la tendencia del inicio se mide con el día de la OPERACIÓN', () => {
  /* P183 · antes buscaba `new Date(todayStr()` en `iniTendencia`. Ahora se pone la operación en un
     huso donde YA es otro día que en el dispositivo, se siembra un registro con la fecha de la
     operación (hoy, allá) y ocho de hace 8-13 días: la tendencia tiene que salir. Con la medianoche
     del dispositivo, el registro de hoy daba -1 días, se descartaba, y sin «recientes» no había
     tendencia. El huso se elige según la hora local para que la fecha difiera de verdad. */
  const prevLS = Object.assign({}, localStorage);
  try {
    CTX.resetear({ nombre: 'Ana Prueba' });
    const hora = new Date().getHours();
    zonaOpGuardar(hora >= 8 ? 'Pacific/Kiritimati' : 'Pacific/Pago_Pago');
    const hoyOp = todayStr(), hoyDisp = (d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date());
    PRUEBAS.cierto(hoyOp !== hoyDisp, 'guarda: en la operación es otro día que en el dispositivo (' + hoyOp + ' vs ' + hoyDisp + ')');
    const fechaOp = ms => { const d = new Date(ms); return new Intl.DateTimeFormat('en-CA', { timeZone: (hora >= 8 ? 'Pacific/Kiritimati' : 'Pacific/Pago_Pago'), year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); };
    const regs = [{ fecha: hoyOp, kss: 8 }];
    for (let d = 8; d <= 13; d++) regs.push({ fecha: fechaOp(Date.now() - d * 86400000), kss: 4 });
    localStorage.setItem(K_MIS_DATOS, JSON.stringify({ registros: regs, pvt: [], ref: { kss: 6 }, metrics: ['kss'] }));
    const tend = iniTendencia();
    PRUEBAS.cierto(!!tend, '⚠️ con el registro de HOY (día de la operación) hay tendencia · con la medianoche del dispositivo ese registro daba -1 días y se descartaba');
    /* discriminador: sin el registro de hoy no hay «recientes» y no hay tendencia */
    localStorage.setItem(K_MIS_DATOS, JSON.stringify({ registros: regs.slice(1), pvt: [], ref: { kss: 6 }, metrics: ['kss'] }));
    PRUEBAS.igual(iniTendencia(), null, 'DISCRIMINADOR · sin ese registro no hay tendencia: es el que decide');
  } finally {
    try { localStorage.clear(); Object.keys(prevLS).forEach(k => localStorage.setItem(k, prevLS[k])); } catch(e){}
  }
});

PRUEBAS.caso('⚠️ la insignia del encabezado se repinta al cambiar de idioma (y de sector, R14)', () => {
  /* P183 · antes buscaba `paintProfile()` en `aplicarIdioma`. Ahora se cambia el idioma con
     `paintProfile` espiado: tiene que repintarse, porque `hhRango`/`hhDoc` no llevan `data-i18n` y
     los escribe sólo esa función. Un operario de planta se quedaba con «Piloto» toda la sesión. */
  const oPaint = window.paintProfile, idioma = (typeof idiomaActual === 'function') ? idiomaActual() : 'es';
  let pintadas = 0;
  try {
    window.paintProfile = () => { pintadas++; };
    aplicarIdioma(idioma);
    PRUEBAS.alMenos(pintadas, 1, '⚠️ cambiar de idioma repinta la insignia del encabezado');
  } finally { window.paintProfile = oPaint; try { aplicarIdioma(idioma); } catch(e){} }
});

PRUEBAS.caso('⚠️ el ↺ pasa por `t()` y los textos nuevos están en los dos idiomas (R14, R1)', () => {
  PRUEBAS.cierto(p174bDentro('buildItem', /undo\.title = t\('undo_no_enviado'\)/), '⚠️ era el único texto del botón, escrito a mano en español');
  const antes = localStorage.getItem(K_LANG);
  try {
    ['es','en'].forEach(l => { localStorage.setItem(K_LANG, l);
      ['clv_reiniciada','cred_reset_empresa','op_remarcar','undo_no_enviado'].forEach(k =>
        PRUEBAS.cierto(t(k) !== k, k + ' en ' + l)); });
    localStorage.setItem(K_LANG, 'es');
    ['clv_reiniciada','cred_reset_empresa','op_remarcar','undo_no_enviado'].forEach(k =>
      PRUEBAS.falso(/\bvos\b|\btenés\b|\bpodés\b|\bquerés\b/i.test(t(k)), 'R1 · español neutro en ' + k));
  } finally { if (antes == null) localStorage.removeItem(K_LANG); else localStorage.setItem(K_LANG, antes); }
});

/* ── P179 · lo que quedó abierto de la re-auditoría del inicio ────────────────────────────────── */

PRUEBAS.caso('🔴 el día se anota al IRSE a segundo plano, no al volver', () => {
  /* ⚠️ P179 · ESTE CASO SE MIDE, NO SE LEE. La primera versión buscaba la línea en el texto del
     archivo, y eso prueba que alguien la escribió — no que el manejador haga lo que dice. Acá se
     despacha el `visibilitychange` DE VERDAD, en los dos sentidos, y se mira la variable. */
  const antes = (typeof _diaPintado !== 'undefined') ? _diaPintado : undefined;
  const desc = Object.getOwnPropertyDescriptor(Document.prototype, 'hidden');
  let oculto = false;
  try {
    Object.defineProperty(document, 'hidden', { configurable:true, get: () => oculto });
    _diaPintado = undefined;
    /* La app se va a segundo plano: ACÁ tiene que quedar anotado el día. */
    oculto = true;
    document.dispatchEvent(new Event('visibilitychange'));
    PRUEBAS.igual(_diaPintado, todayStr(),
      '🔴 al minimizar queda anotado el día · antes se anotaba sólo al VOLVER, así que en el primer ' +
      'regreso valía undefined y no disparaba nunca. Minimizar a las 23:50 y volver a las 00:20 es ' +
      'un solo ciclo: el primero');
    /* Y ahora vuelve, con el día cambiado: tiene que repintar. */
    let repintados = 0;
    const oRender = window.renderInicio, oAct = window.renderActividad;
    window.renderInicio = () => { repintados++; };
    window.renderActividad = () => { repintados++; };
    try {
      _diaPintado = '2000-01-01';          // como si hubiera minimizado otro día
      oculto = false;
      document.dispatchEvent(new Event('visibilitychange'));
      PRUEBAS.alMenos(repintados, 2, '🔴 y al volver con el día cambiado se repintan el inicio y la actividad');
      /* EL DISCRIMINADOR: con el MISMO día no tiene que repintar nada. */
      repintados = 0;
      oculto = true;  document.dispatchEvent(new Event('visibilitychange'));
      oculto = false; document.dispatchEvent(new Event('visibilitychange'));
      PRUEBAS.igual(repintados, 0,
        '🔒 y minimizar y volver el MISMO día no repinta nada · si repintara siempre, el caso de ' +
        'arriba pasaría con un manejador que ignore la fecha');
    } finally { window.renderInicio = oRender; window.renderActividad = oAct; }
  } finally {
    if (desc) Object.defineProperty(document, 'hidden', desc); else delete document.hidden;
    _diaPintado = antes;
  }
});

PRUEBAS.caso('⚠️ la fila de `Operacional` lleva fecha y hora del MISMO huso (R15)', () => {
  const antes = localStorage.getItem('silva_fatiga_zona_op_v1');
  try {
    localStorage.setItem('silva_fatiga_zona_op_v1', 'Asia/Tokyo');
    const f = todayStr(), h = horaOpDe(new Date());
    const hDisp = String(new Date().getHours()).padStart(2,'0');
    PRUEBAS.cierto(/^\d{4}-\d{2}-\d{2}$/.test(f) && /^\d{2}:\d{2}$/.test(h), 'las dos tienen forma');
    /* La comprobación que importa: la hora que se escribe sale de la zona de la OPERACIÓN, igual
       que la fecha. Con el equipo en otro huso, la hora del dispositivo es otra — y si fueran la
       misma, este caso no estaría midiendo nada. */
    PRUEBAS.cierto(p174bDentro('enviarOperacional', /hora: horaOpDe\(now\)/),
      '⚠️ la escribe `horaOpDe`, no el reloj del dispositivo · estaban en husos distintos EN LA MISMA FILA');
    if (h.slice(0,2) !== hDisp) PRUEBAS.cierto(true, 'EL DISCRIMINADOR · el equipo está en otro huso que la operación (' + h + ' contra ' + hDisp + ':xx)');
    else PRUEBAS.cierto(true, 'el equipo coincide con Tokio: no se puede discriminar acá, lo hace la comprobación de arriba');
  } finally {
    if (antes == null) localStorage.removeItem('silva_fatiga_zona_op_v1');
    else localStorage.setItem('silva_fatiga_zona_op_v1', antes);
  }
});

PRUEBAS.caso('⚠️ «Ver todo el historial» no dice «sin conexión» cuando hay conexión', () => {
  /* P183 · antes buscaba `offHayConexion() … setTimeout` y `sin_conexion_reintenta` en la función.
     Ahora se toca «Ver todo el historial» con `misSincronizar` devolviendo false (la sincronización
     del arranque en vuelo) y la conexión ENCENDIDA: no hay toast, se reintenta. Con la conexión
     apagada de verdad, el aviso sigue. */
  const oSinc = window.misSincronizar, oOff = window.offHayConexion, oToast = window.showToast, oTimeout = window.setTimeout;
  const toasts = []; let reintentos = 0, sincs = 0;
  window.showToast = m => { toasts.push(String(m)); };
  window.misSincronizar = () => { sincs++; return Promise.resolve(false); };
  window.setTimeout = function (fn, ms) { if (ms === 1200) { reintentos++; return 0; } return oTimeout.apply(window, arguments); };
  window.offHayConexion = () => true;
  const p = cicloMiHistorialTodo(null);
  return new Promise(res => oTimeout(res, 30)).then(() => {
    PRUEBAS.igual(sincs, 1, 'guarda: pidió sincronizar');
    PRUEBAS.igual(toasts.filter(x => x === t('sin_conexion_reintenta') || x === t('sin_conexion')).length, 0, '⚠️ con conexión y la sincronización en vuelo NO dice «sin conexión»');
    PRUEBAS.igual(reintentos, 1, 'y programa el reintento (1,2 s)');
    window.offHayConexion = () => false;
    cicloMiHistorialTodo(null);
    return new Promise(res => oTimeout(res, 30));
  }).then(() => {
    PRUEBAS.cierto(toasts.some(x => x === t('sin_conexion')), 'DISCRIMINADOR · sin conexión de verdad, el aviso sigue');
  }).finally(() => {
    window.misSincronizar = oSinc; window.offHayConexion = oOff; window.showToast = oToast; window.setTimeout = oTimeout;
    try { _cicloHistDias = 0; } catch(e){}
  });
});
