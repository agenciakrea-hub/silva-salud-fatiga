PRUEBAS.grupo('P432 · cuando Google falla al entrar: sin sesión no hay «Listo», y el error no sale en inglés');

/* `F137` · hallazgos 9 y 10 del verificador de P430 (`docs/specs/P432/`, fuera del repo).
   (9)  Si la hoja `Sesiones` no se podía leer o escribir, `login` y `admin_entrar_como` tragaban la falla de `sesEmitir` y contestaban
        `ok:true` con `sesion:""`: la app decía «Listo. Este dispositivo queda recordado.», guardaba un token vacío y el pedido siguiente
        volvía a abrir el login sin decir por qué.
   (10) Una excepción de Google antes de la puerta (`Accesos`, `Nómina`, `Config Empresa`, `Marca`, `Credenciales`) salía con su texto, en
        inglés, y la app lo mostraba tal cual.
   R19 · lo que se afirma lo deciden, en el servidor, `loginEmitirSesion_` (la sesión de las dos puertas), `sesErrorEmision_` y
   `respuestaDeError_` (lo que contesta el router de `doGet` y `doPost`); en la app, `lgnEntrar`, `clvEntrarConClaveRecien` y `admAtajoIr`
   (un `ok:true` sin `sesion` tampoco es «Listo»: es lo que contesta la GS 2026-12-23.2, la de antes) y `tError` (el texto por idioma).
   R17 · todo entra por el `.gs` real (`doPost`/`doGet`) y, en la app, por el formulario del login, la hoja de la contraseña y el atajo del
   panel, con cada pedido enrutado al mismo mundo. Cada arreglo tiene su DISCRIMINADOR: el código de antes, en una copia de la fuente.
   Nombres y cédulas inventados: el repo es público. */

const P432_REG_CAB = ['Fecha de registro', 'Última actualización', 'Nombre', 'Email', 'Cédula', 'ID Piloto', '¿Piloto?', '¿Supervisor?',
  'Empresa', 'Departamento', 'Cargo', 'Sexo', 'Edad', 'Teléfono', 'Dispositivo', 'Modelo', 'Sistema', 'Navegador', 'App instalada',
  'Idioma', 'Zona horaria', 'Pantalla', 'User-Agent', '¿Servicio médico?'];
const P432_INES = ['Inés Prueba Cuatrotreintaidos', '43243201'];
const P432_CLAVE = 'ClaveLarga2026';
/* Un id con la forma de los de Drive (44 caracteres), para que `sinIds_` lo tape y el aserto «sin el id» mida algo. */
const P432_ID = '1p432IdFalsoDeLaPlanillaConLaFormaDeDrive000';
const P432_FALLA = 'Service Spreadsheets failed while accessing document with id ' + P432_ID + '.';
const P432_ADMIN = 'admin-p185#';   // la del administrador de `p185Hojas` (p185-visor-servidor.js)
const P432_PEDRO = { empresa: 'Aeroambulancias Silva', nombre: 'Pedro Gómez', cedula: 'V-33333' };   // en la Nómina de `p185Hojas`
const P432_TXT_SESION = 'No se pudo guardar la sesión en este momento. No es tu contraseña: vuelve a intentarlo en un momento.';
const P432_TXT_SERVIDOR = 'El servidor no pudo responder. Vuelve a intentarlo en unos minutos.';

/* Lo que hacía la GS 2026-12-23.2 (la de antes): tragar la falla de `sesEmitir` y contestar sin sesión. Con esto se arma también «la app
   nueva contra el `.gs` de antes», que es la combinación del medio de la publicación. */
const P432_GS_TRAGA = [['  } catch (e) { throw sesErrorEmision_(e); }\n  if (!token) throw sesErrorEmision_("sesEmitir devolvió vacío");',
                        '  } catch (e) { token = ""; }']];
const P432_GS_SIN_RAMA = [['  if (err && err.sesEmision) return json({ ok:false, motivo:"sesion_no_emitida", error:SES_EMISION_TXT });', '']];
const P432_GS_CRUDO = [['  return json({ ok:false, motivo:"servidor", error:SERVIDOR_TXT });', '  return json({ ok:false, error:sinIds_(String(err)) });']];

function p432Fuente(pares){
  let s = CTX.gs;
  (pares || []).forEach(par => {
    const n = s.split(par[0]).length - 1;
    if (n !== 1) throw new Error('p432: el sabotaje del .gs no aplica: «' + par[0].slice(0, 70) + '» aparece ' + n + ' veces');
    s = s.replace(par[0], () => par[1]);
  });
  return s;
}
/* El arreglo de la app deshecho en una copia de la función (como `p431Sabotear`). Devuelve con qué reponerla. */
function p432Sabotear(nombre, pares){
  const orig = window[nombre];
  if (typeof orig !== 'function') throw new Error('p432: no existe la función ' + nombre);
  let src = orig.toString();
  pares.forEach(par => {
    const n = src.split(par[0]).length - 1;
    if (n !== 1) throw new Error('p432: el sabotaje de ' + nombre + ' no aplica: «' + par[0].slice(0, 70) + '» aparece ' + n + ' veces');
    src = src.replace(par[0], () => par[1]);
  });
  (0, eval)(src);
  if (window[nombre] === orig) throw new Error('p432: el sabotaje de ' + nombre + ' no reemplazó la función');
  return () => { window[nombre] = orig; };
}

/* ── Los mundos ── */
function p432Mundo(fuente){
  const hojas = Object.assign(p391Hojas({ nomina: [p394aNomina('Helitec', P432_INES[0], P432_INES[1])] }), {
    'Registrados Fatiga': [P432_REG_CAB, p394aReg(P432_INES[0], P432_INES[1], 'Helitec')],
    'Config Empresa': [['Empresa', 'Clave', 'Valor'], ['', 'claveExigidaDesde', '2026-12-10']],
    'Credenciales': [['Empresa', 'Cedula', 'Usuario', 'Hash', 'Sal', 'Iteraciones', 'Algoritmo', 'Rol', 'Estado', 'Creada', 'UltimoAcceso']],
    'Tareas': [['Empresa', 'ID', 'Cedula', 'Persona', 'Origen', 'Titulo', 'Detalle', 'Vence', 'Estado', 'Creada', 'Actualizada', 'CreadaPor']]
  });
  const env = GS.crearEntorno(hojas);
  env.Date = GS.relojFijo('2026-12-24T15:00:00Z');
  return p432Api(env, GS.cargarGs(fuente || CTX.gs, env, ['doGet', 'doPost', 'accionCredencialCrear']));
}
/* El del administrador: el de `p185Hojas`, con Pedro en los atajos «Entrar como…» de la configuración general. */
function p432MundoAdmin(fuente){
  const hojas = p185Hojas();
  hojas['Config Empresa'].push(['', 'atajos_admin', JSON.stringify([P432_PEDRO])]);
  const env = GS.crearEntorno(hojas);
  return p432Api(env, GS.cargarGs(fuente || CTX.gs, env, ['doGet', 'doPost']));
}
function p432Api(env, a){
  const c = r => JSON.parse(r.getContent());
  const hoja = n => env.__libro.getSheetByName(n);
  /* Google falla en esa hoja: al leerla (`getDataRange`) o al escribirla (`appendRow` y `getRange().setValues`). */
  const romper = (n, como) => {
    const h = hoja(n);
    if (!h) throw new Error('p432: no existe la hoja ' + n);
    const dr = h.getDataRange, ap = h.appendRow, gr = h.getRange;
    const tira = function () { throw new Error(P432_FALLA); };
    if (como === 'lectura') h.getDataRange = tira;
    else {
      h.appendRow = tira;
      h.getRange = function () { const r = gr.apply(this, arguments); r.setValues = tira; r.setValue = tira; return r; };
    }
    return () => { h.getDataRange = dr; h.appendRow = ap; h.getRange = gr; };
  };
  return {
    env, hoja, romper,
    get: q => c(a.doGet({ parameter: Object.assign({}, q) })),
    post: q => c(a.doPost({ postData: { contents: JSON.stringify(q) }, parameter: {} })),
    crear: tel => c(a.accionCredencialCrear({ empresa: 'Helitec', cedula: P432_INES[1], usuario: P432_INES[0], pass: P432_CLAVE, dispositivoId: tel })),
    login: (tel, extra) => Object.assign({ action: 'login', empresa: 'Helitec', cedula: P432_INES[1], pass: P432_CLAVE, dispositivoId: tel, recordar: '1' },
                                         extra || {}),
    filas: n => { const h = hoja(n); return h ? h.getDataRange().getValues().length : -1; },
    /* Lo que cualquiera lee sin token: el rechazo de mantenimiento trae la salud (a11). */
    salud: () => String((c(a.doGet({ parameter: { action: 'mantenimiento' } })).salud || {}).routerUltimoError || '')
  };
}

/* ═══ 1 · EL SERVIDOR ═══════════════════════════════════════════════════════════════════════════════════════════════════════ */

PRUEBAS.caso('🔴 P432 · servidor · si la sesión no se pudo guardar, el login contesta `sesion_no_emitida`, nunca «ok» sin sesión', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  PRUEBAS.igual(P432_ID.length, 44, 'guarda · el id falso tiene el largo de los de Drive');
  const medir = fuente => {
    const w = p432Mundo(fuente), r = {};
    r.crear = w.crear('tel-a').ok;
    r.control = w.post(w.login('tel-a'));
    r.filas = w.filas('Sesiones');
    let v = w.romper('Sesiones', 'escritura');
    try { r.upsert = w.post(w.login('tel-a')); r.alta = w.post(w.login('tel-b')); } finally { v(); }
    r.filasRota = w.filas('Sesiones');
    v = w.romper('Sesiones', 'lectura');
    try { r.lectura = w.post(w.login('tel-c')); } finally { v(); }
    r.salud = w.salud();
    r.reintento = w.post(w.login('tel-a'));
    r.sinRecordar = w.post(w.login('tel-d', { recordar: '0' }));
    return r;
  };
  const ok = medir();
  PRUEBAS.cierto(ok.crear && ok.control.ok && !!ok.control.sesion, 'guarda · con `Sesiones` sana, Inés entra con su sesión');
  [['upsert', 'el mismo teléfono (se actualiza su fila)'], ['alta', 'un teléfono nuevo (fila nueva)'], ['lectura', '`Sesiones` sin poder leerse']]
    .forEach(([k, que]) => {
      const d = ok[k];
      PRUEBAS.igual([d.ok, d.motivo, d.error], [false, 'sesion_no_emitida', P432_TXT_SESION], '🔴 ' + que + ': `ok:false` con su motivo y su texto');
      PRUEBAS.falso('sesion' in d || 'persona' in d, '   sin sesión ni persona: nada que la app pueda aplicar');
    });
  PRUEBAS.igual(ok.filasRota, ok.filas, 'en `Sesiones` no queda nada a medias');
  PRUEBAS.cierto(/sesion_no_emitida/.test(ok.salud) && /Service Spreadsheets/.test(ok.salud), 'la causa queda en la salud, para diagnosticar');
  PRUEBAS.falso(ok.salud.indexOf(P432_ID) >= 0, '🔒 sin el id de la planilla (`sinIds_`)');
  PRUEBAS.cierto(ok.reintento.ok && !!ok.reintento.sesion, 'con la hoja de vuelta, la misma contraseña entra: reintentar es limpio');
  PRUEBAS.igual([ok.sinRecordar.ok, ok.sinRecordar.sesion], [true, ''], 'CONTROL · sin «recordar», sigue entrando sin sesión, a propósito');
  /* DISCRIMINADOR · con el `catch` de antes */
  const mal = medir(p432Fuente(P432_GS_TRAGA));
  PRUEBAS.igual([mal.upsert.ok, mal.upsert.sesion, mal.alta.ok, mal.alta.sesion, mal.lectura.ok, mal.lectura.sesion], [true, '', true, '', true, ''],
    'DISCRIMINADOR · con el `catch` de antes, las tres eran «ok» con la sesión vacía');
  /* DISCRIMINADOR · sin la rama de `respuestaDeError_`, la falla sale como una excepción cualquiera */
  const sinRama = medir(p432Fuente(P432_GS_SIN_RAMA));
  PRUEBAS.igual(sinRama.upsert.motivo, 'servidor', 'DISCRIMINADOR · sin la rama, el motivo es el genérico: se pierde el «no es tu contraseña»');
});

PRUEBAS.caso('🔴 P432 · servidor · «Entrar como…» del administrador, igual: si la sesión no se pudo guardar, `sesion_no_emitida`', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  const como = (tel, extra) => Object.assign({ action: 'admin_entrar_como', usuario: '*', pass: P432_ADMIN, dispositivoId: tel,
                                               cedula: P432_PEDRO.cedula, recordar: '1' }, extra || {});
  const medir = fuente => {
    const w = p432MundoAdmin(fuente), r = {};
    r.control = w.post(como('tel-adm'));
    let v = w.romper('Sesiones', 'escritura');
    try { r.escritura = w.post(como('tel-adm2')); } finally { v(); }
    v = w.romper('Sesiones', 'lectura');
    try { r.lectura = w.post(como('tel-adm3')); } finally { v(); }
    r.sinRecordar = w.post(como('tel-adm4', { recordar: '0' }));
    return r;
  };
  const ok = medir();
  PRUEBAS.cierto(ok.control.ok && !!ok.control.sesion, 'guarda · con `Sesiones` sana, el administrador entra como Pedro, con su sesión');
  ['escritura', 'lectura'].forEach(k => {
    PRUEBAS.igual([ok[k].ok, ok[k].motivo, ok[k].error], [false, 'sesion_no_emitida', P432_TXT_SESION], '🔴 `Sesiones` sin poder la ' + k);
    PRUEBAS.falso('sesion' in ok[k] || 'persona' in ok[k], '   sin sesión ni persona');
  });
  PRUEBAS.igual([ok.sinRecordar.ok, ok.sinRecordar.sesion], [true, ''], 'CONTROL · sin «recordar», sin sesión, a propósito');
  const mal = medir(p432Fuente(P432_GS_TRAGA));
  PRUEBAS.igual([mal.escritura.ok, mal.escritura.sesion, mal.lectura.ok, mal.lectura.sesion], [true, '', true, ''],
    'DISCRIMINADOR · con el `catch` de antes (las dos puertas tenían su copia), «ok» con la sesión vacía');
});

PRUEBAS.caso('P432 · servidor · CONTROL · lo que queda igual a propósito: el panel con «recordar» abre sin recordar (S4) y `sesion_crear` dice que no pudo', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  /* No entran en P432: el panel abre igual aunque no se pueda recordar el teléfono (la sesión es un extra), y `sesion_crear` ya contestaba
     `ok:false` con su texto. La decisión está en `docs/specs/P432/plan.md`. */
  const w = p432MundoAdmin();
  const sup = tel => ({ action: 'supervisor', usuario: 'helitec', pass: 'sup-185', dispositivoId: tel, recordar: '1' });
  const crea = tel => ({ action: 'sesion_crear', usuario: 'helitec', empresa: 'helitec', pass: 'sup-185', dispositivoId: tel });
  const c1 = w.post(sup('tel-s')), c2 = w.post(crea('tel-c'));
  const v = w.romper('Sesiones', 'escritura');
  let s, k;
  try { s = w.post(sup('tel-s2')); k = w.post(crea('tel-c2')); } finally { v(); }
  PRUEBAS.cierto(c1.ok && !!c1.sesion && c2.ok && !!c2.sesion, 'guarda · con la hoja sana, los dos emiten su sesión');
  PRUEBAS.cierto(s.ok && !s.sesion, 'el panel abre igual, sin recordar el teléfono');
  PRUEBAS.igual([k.ok, k.error], [false, 'No se pudo crear la sesión'], '«Recordar este dispositivo» sigue diciendo que no pudo');
});

PRUEBAS.caso('🔴 P432 · servidor · una excepción de Google antes de la puerta ya no sale en inglés: `motivo:"servidor"` y un texto propio, por POST y por GET', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  /* Las cinco hojas que el login lee sin un `try` propio (medido en la fase 1: con las otras catorce, el login no las lee). */
  const HOJAS = ['Accesos', 'Nómina', 'Config Empresa', 'Marca', 'Credenciales'];
  const medir = fuente => {
    const w = p432Mundo(fuente);
    w.crear('tel-a'); w.post(w.login('tel-a'));
    const r = { post: {} };
    HOJAS.forEach(n => { const v = w.romper(n, 'lectura'); try { r.post[n] = w.post(w.login('tel-a')); } finally { v(); } });
    const v = w.romper('Accesos', 'lectura');
    try { r.get = w.get(w.login('tel-a')); } finally { v(); }
    r.salud = w.salud();
    return r;
  };
  const ok = medir();
  HOJAS.forEach(n => PRUEBAS.igual([ok.post[n].ok, ok.post[n].motivo, ok.post[n].error], [false, 'servidor', P432_TXT_SERVIDOR],
    '🔴 `' + n + '` sin poder leerse: el texto propio, en español'));
  PRUEBAS.igual([ok.get.ok, ok.get.motivo, ok.get.error], [false, 'servidor', P432_TXT_SERVIDOR], '🔴 y lo mismo por GET (`doGet`)');
  const todo = JSON.stringify(ok.post) + JSON.stringify(ok.get);
  PRUEBAS.falso(/Service Spreadsheets|failed while/i.test(todo) || todo.indexOf(P432_ID) >= 0, '🔒 ni el inglés de Google ni el id de la planilla');
  PRUEBAS.cierto(/Service Spreadsheets/.test(ok.salud) && ok.salud.indexOf(P432_ID) < 0, 'la causa queda en la salud, sin el id');
  /* DISCRIMINADOR · la rama genérica de antes */
  const mal = medir(p432Fuente(P432_GS_CRUDO));
  PRUEBAS.cierto(HOJAS.every(n => /Service Spreadsheets/.test(String(mal.post[n].error || ''))),
    'DISCRIMINADOR · con la rama de antes, las cinco salían con el texto de Google');
});

PRUEBAS.caso('🔒 P432 · contrato · el texto del servidor es el de la app, en inglés va la traducción, y ninguno es «contraseña incorrecta»', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  /* R17 · las respuestas salen del servidor real, no de un literal. Las versiones de la app sin las claves nuevas (6.81 a 7.84) muestran
     en español el texto del servidor tal cual (`tError`): por eso tiene que ser el mismo. */
  const w = p432Mundo();
  w.crear('tel-a'); w.post(w.login('tel-a'));
  let v = w.romper('Sesiones', 'escritura'), d1, d2;
  try { d1 = w.post(w.login('tel-a')); } finally { v(); }
  v = w.romper('Accesos', 'lectura');
  try { d2 = w.post(w.login('tel-a')); } finally { v(); }
  const antes = localStorage.getItem(K_LANG);
  const r = {};
  try {
    localStorage.setItem(K_LANG, 'es');
    r.es = [tError(d1), tError(d2), t('err_sesion_no_emitida'), t('err_servidor')];
    r.cred = [errEsCredencial(d1), errEsCredencial(d2)];
    r.expr = ERR_SERVIDOR.filter(x => x[0].test(d1.error) || x[0].test(d2.error)).map(x => x[1]);
    localStorage.setItem(K_LANG, 'en');
    r.en = [tError(d1), tError(d2), t('err_sesion_no_emitida'), t('err_servidor')];
    /* DISCRIMINADOR · sin las claves en `ERR_MOTIVO`, en inglés salía el español del servidor */
    const k1 = ERR_MOTIVO.sesion_no_emitida, k2 = ERR_MOTIVO.servidor;
    delete ERR_MOTIVO.sesion_no_emitida; delete ERR_MOTIVO.servidor;
    try { r.enSin = [tError(d1), tError(d2)]; } finally { ERR_MOTIVO.sesion_no_emitida = k1; ERR_MOTIVO.servidor = k2; }
  } finally { if (antes == null) localStorage.removeItem(K_LANG); else localStorage.setItem(K_LANG, antes); }
  PRUEBAS.igual([d1.motivo, d2.motivo], ['sesion_no_emitida', 'servidor'], 'guarda · las dos respuestas del servidor real');
  PRUEBAS.igual(r.es, [d1.error, d2.error, d1.error, d2.error], 'en español se ve el texto del servidor, que es el mismo de la app');
  PRUEBAS.igual(r.cred, [false, false], '🔒 ninguno es «contraseña incorrecta»: la app no borra la sesión guardada (`errEsCredencial`)');
  PRUEBAS.igual(r.expr, [], 'y ninguno casa con una expresión que lo cambie por otro texto (`ERR_SERVIDOR`)');
  PRUEBAS.igual([r.en[0], r.en[1]], [r.en[2], r.en[3]], 'en inglés, la traducción de la app');
  PRUEBAS.cierto(r.en[0] !== d1.error && r.en[1] !== d2.error, '   y no el español del servidor');
  PRUEBAS.igual(r.enSin, [d1.error, d2.error], 'DISCRIMINADOR · sin las claves en `ERR_MOTIVO`, en inglés salía el español');
});

/* ═══ 2 · LA APP, DE PUNTA A PUNTA ═════════════════════════════════════════════════════════════════════════════════════════ */

/* Cada pedido de la app va al router real del mundo (como `p430aEnrutar`). Se anota la acción, con qué fue la contraseña y qué volvió. */
function p432Enrutar(w){
  const prev = window.fetchConReloj, prevF = window.fetch, pedidos = [];
  const atender = (url, opc) => {
    let q, r;
    if (opc && opc.body) { q = JSON.parse(opc.body); r = w.post(q); }
    else { q = Object.fromEntries(new URL(String(url), location.href).searchParams); r = w.get(q); }
    pedidos.push({ action: q.action, pass: !q.pass ? 'vacía' : (q.pass === P432_CLAVE ? 'clave' : 'otra'),
                   r: r && (r.ok ? 'ok' : (r.motivo || String(r.error || '').slice(0, 40))) });
    return Promise.resolve({ ok: true, json: () => Promise.resolve(r) });
  };
  window.fetchConReloj = atender; window.fetch = atender;
  return { pedidos, restaurar: () => { window.fetchConReloj = prev; window.fetch = prevF; } };
}
function p432Toasts(){
  const prev = window.showToast, vistos = [];
  window.showToast = function (m) { vistos.push(String(m)); return prev.apply(this, arguments); };
  return { vistos, restaurar: () => { window.showToast = prev; } };
}
const p432Esp = async (cond, ms) => { const fin = Date.now() + (ms || 4000); while (!cond() && Date.now() < fin) await new Promise(r => setTimeout(r, 20)); return cond(); };
const p432Tic = ms => new Promise(r => setTimeout(r, ms || 60));
const p432Login = () => document.getElementById('loginOv').classList.contains('show');
const p432Ses = () => { try { const s = JSON.parse(localStorage.getItem(K_SES_PERSONA) || 'null'); return s ? { cedula: s.cedula, token: (s.token || '').length } : null; }
                        catch (e) { return 'ilegible'; } };
function p432Foto(){
  const o = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); }
  return o;
}
/* Después de una entrada que sí se aplicó, la app pide sus datos (`misSincronizar`) y sus tareas: se espera a que terminen ANTES de reponer
   nada (R18: un `.then` que corre después del `finally` escribe en el estado del caso siguiente). */
async function p432Calma(rt, desde){
  await p432Esp(() => rt.pedidos.slice(desde || 0).some(p => p.action === 'empleado'), 2500);
  await p432Esp(() => { try { return !_misSincronizando; } catch (e) { return true; } }, 3000);
  await p432Tic(300);
}
function p432Reponer(foto){
  try { if (p432Login()) lgnCerrarUI(); } catch (e) {}
  ['loginOv', 'claveOv', 'setup', 'consent', 'textoOverlay', 'rolOv', 'nominaOv', 'admAtajosOv', 'splashOv'].forEach(id => {
    const e = document.getElementById(id); if (e) e.classList.remove('show'); });
  try { hideToast(); } catch (e) {}
  localStorage.clear();
  Object.keys(foto).forEach(k => { try { localStorage.setItem(k, foto[k]); } catch (e) {} });
  try { ALTA_EN_CURSO = false; } catch (e) {}
  try { _misSincronizando = false; _misSincEnVuelo = null; } catch (e) {}
  try { if (typeof TAREAS === 'object' && TAREAS) { TAREAS.cargando = false; TAREAS._enVuelo = null; } } catch (e) {}
  try { syncScrollLock(); } catch (e) {}
}

/* El login de la persona, por su formulario. `opc`: `fuente` (el .gs), `hoja` y `como` (qué falla), `idioma`, `reintentar` (con la hoja de
   vuelta, «Entrar» otra vez con lo que quedó escrito). */
async function p432AppLogin(opc){
  opc = opc || {};
  const foto = p432Foto();
  const w = p432Mundo(opc.fuente);
  CTX.resetear({ nombre: P432_INES[0], cedula: P432_INES[1], empresa: 'Helitec' });
  if (opc.idioma) localStorage.setItem(K_LANG, opc.idioma);
  try { _misSincronizando = false; _misSincEnVuelo = null; } catch (e) {}
  w.crear(dispositivoId());
  w.post(w.login('tel-otro'));   // la primera emisión crea la hoja `Sesiones`
  const rt = p432Enrutar(w), ts = p432Toasts();
  let v = opc.como ? w.romper(opc.hoja || 'Sesiones', opc.como) : null;
  const r = { esperado: { sesion: t('err_sesion_no_emitida'), servidor: t('err_servidor'), listo: t('lgn_listo') } };
  const foto2 = () => ({ abierto: p432Login(), err: document.getElementById('lgnErr').textContent, pass: document.getElementById('lgnPass').value,
                         ses: p432Ses(), toasts: ts.vistos.slice() });
  try {
    lgnAbrir(null, 'Helitec', P432_INES[1]);
    await p432Tic(80);
    document.getElementById('lgnCed').value = P432_INES[1];
    document.getElementById('lgnPass').value = P432_CLAVE;
    document.getElementById('lgnForm').requestSubmit();
    await p432Esp(() => rt.pedidos.some(p => p.action === 'login'));
    await p432Tic(250);
    r.uno = foto2();
    if (!r.uno.abierto) await p432Calma(rt, 0);
    if (opc.reintentar && r.uno.abierto) {
      if (v) { v(); v = null; }
      ts.vistos.length = 0;
      const n = rt.pedidos.length;
      document.getElementById('lgnForm').requestSubmit();
      await p432Esp(() => rt.pedidos.slice(n).some(p => p.action === 'login'));
      await p432Tic(250);
      r.dos = foto2();
      if (!r.dos.abierto) await p432Calma(rt, n);
    }
    r.pedidos = rt.pedidos.slice();
  } finally { if (v) v(); rt.restaurar(); ts.restaurar(); p432Reponer(foto); }
  return r;
}

PRUEBAS.caso('🔴 P432 · app · el login sin sesión guardada no dice «Listo»: dice qué pasó, y «Entrar» reintenta con lo escrito', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  const ctl = await p432AppLogin({});
  const LISTO = ctl.esperado.listo, TXT = ctl.esperado.sesion;
  PRUEBAS.cierto(!ctl.uno.abierto && ctl.uno.toasts.indexOf(LISTO) >= 0 && !!ctl.uno.ses && ctl.uno.ses.token > 0,
    'guarda · con `Sesiones` sana: «Listo», el login se cierra y la sesión queda guardada');
  for (const como of ['escritura', 'lectura']) {
    const r = await p432AppLogin({ como: como, reintentar: true });
    PRUEBAS.cierto(r.uno.abierto, '🔴 `Sesiones` sin poder la ' + como + ' · el login sigue abierto');
    PRUEBAS.igual(r.uno.err, TXT, '🔴   y dice qué pasó');
    PRUEBAS.falso(r.uno.toasts.indexOf(LISTO) >= 0, '🔴   sin «Listo»');
    PRUEBAS.igual(r.uno.ses, null, '🔴   sin un token vacío guardado');
    PRUEBAS.igual(r.uno.pass, P432_CLAVE, '   la contraseña queda escrita: «Entrar» es el reintento');
    PRUEBAS.cierto(!!r.dos && !r.dos.abierto && r.dos.toasts.indexOf(LISTO) >= 0 && !!r.dos.ses && r.dos.ses.token > 0,
      '🔴   con la hoja de vuelta, «Entrar» entra y guarda la sesión');
    PRUEBAS.igual(r.pedidos.filter(p => p.action === 'empleado' && p.pass === 'vacía').length, 0,
      '   y nunca salió el pedido sin sesión que antes volvía a abrir el login');
  }
  /* La combinación del medio: la app nueva con el `.gs` de antes, que contesta `ok:true` sin sesión */
  const vieja = await p432AppLogin({ fuente: p432Fuente(P432_GS_TRAGA), como: 'escritura' });
  PRUEBAS.cierto(vieja.uno.abierto && vieja.uno.err === TXT && vieja.uno.toasts.indexOf(LISTO) < 0 && vieja.uno.ses === null,
    '🔴 con el `.gs` de antes, la app nueva dice lo mismo y no guarda nada');
  /* DISCRIMINADOR · la app sin el arreglo, con el `.gs` de antes: el defecto que midió la fase 1 */
  const volver = p432Sabotear('lgnEntrar', [["      if (!d.sesion){ err.textContent = t('err_sesion_no_emitida'); return; }", '']]);
  let mal;
  try { mal = await p432AppLogin({ fuente: p432Fuente(P432_GS_TRAGA), como: 'escritura' }); } finally { volver(); }
  PRUEBAS.cierto(mal.uno.toasts.indexOf(LISTO) >= 0, 'DISCRIMINADOR · sin el arreglo, «Listo» sin sesión');
  PRUEBAS.alMenos(mal.pedidos.filter(p => p.action === 'empleado' && p.pass === 'vacía').length, 1,
    'DISCRIMINADOR · y enseguida el pedido sin sesión, que volvía a abrir el login');
});

PRUEBAS.caso('🔴 P432 · app · una excepción de Google al entrar se lee en español (y en inglés, traducida), nunca el texto de Google', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  const es = await p432AppLogin({ hoja: 'Accesos', como: 'lectura' });
  PRUEBAS.cierto(es.uno.abierto && es.uno.err === es.esperado.servidor, '🔴 en español: «' + es.esperado.servidor + '»');
  const en = await p432AppLogin({ hoja: 'Accesos', como: 'lectura', idioma: 'en' });
  PRUEBAS.cierto(en.uno.abierto && en.uno.err === en.esperado.servidor && en.uno.err !== es.uno.err, '🔴 en inglés, la traducción');
  const sesEn = await p432AppLogin({ como: 'escritura', idioma: 'en' });
  PRUEBAS.cierto(sesEn.uno.err === sesEn.esperado.sesion && sesEn.uno.err !== P432_TXT_SESION, '🔴 y la sesión no guardada, también traducida');
  PRUEBAS.falso([es, en, sesEn].some(x => /Service Spreadsheets|failed while/i.test(x.uno.err)), '🔒 ninguno con el texto de Google');
  const mal = await p432AppLogin({ fuente: p432Fuente(P432_GS_CRUDO), hoja: 'Accesos', como: 'lectura' });
  PRUEBAS.cierto(/Service Spreadsheets/.test(mal.uno.err), 'DISCRIMINADOR · con la rama de antes, la persona leía el inglés de Google');
});

/* Entrar solo, recién creada la contraseña (`clvGuardar` ya la guardó: acá se crea en el mundo y se llama a lo que llama ella). */
async function p432AppClv(opc){
  opc = opc || {};
  const foto = p432Foto();
  const w = p432Mundo(opc.fuente);
  CTX.resetear({ nombre: P432_INES[0], cedula: P432_INES[1], empresa: 'Helitec' });
  try { _misSincronizando = false; _misSincEnVuelo = null; } catch (e) {}
  w.crear(dispositivoId());
  w.post(w.login('tel-otro'));
  const rt = p432Enrutar(w), ts = p432Toasts();
  const v = opc.como ? w.romper('Sesiones', opc.como) : null;
  const btn = document.createElement('button'); document.body.appendChild(btn);
  const r = { esperado: { linea: t('clv_guardada_no_entro'), clvListo: t('clv_listo'), listo: t('lgn_listo') } };
  try {
    document.getElementById('claveOv').classList.add('show');
    clvEntrarConClaveRecien('Helitec', P432_INES[1], opc.clave || P432_CLAVE, btn, null);
    await p432Esp(() => rt.pedidos.some(p => p.action === 'login'));
    await p432Tic(300);
    r.clave = document.getElementById('claveOv').classList.contains('show');
    r.abierto = p432Login();
    r.ced = document.getElementById('lgnCed').value;
    r.pass = document.getElementById('lgnPass').value;
    r.err = document.getElementById('lgnErr').textContent;
    r.ses = p432Ses();
    r.toasts = ts.vistos.slice();
    if (!r.abierto) await p432Calma(rt, 0);
    r.pedidos = rt.pedidos.slice();
  } finally { if (v) v(); rt.restaurar(); ts.restaurar(); btn.remove(); p432Reponer(foto); }
  return r;
}

PRUEBAS.caso('🔴 P432 · app · recién creada la contraseña, si no se pudo entrar se dice que quedó guardada, sin dos «Listo»', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  const ctl = await p432AppClv({});
  const E = ctl.esperado;
  PRUEBAS.cierto(!ctl.abierto && ctl.toasts.indexOf(E.clvListo) >= 0 && ctl.toasts.indexOf(E.listo) >= 0 && !!ctl.ses && ctl.ses.token > 0,
    'guarda · con `Sesiones` sana: los dos «Listo» y la sesión guardada');
  const comprobar = (r, que) => {
    PRUEBAS.cierto(!r.clave && r.abierto, '🔴 ' + que + ' · se cierra la hoja de la contraseña y se abre el login');
    PRUEBAS.igual([r.ced, r.pass], [P432_INES[1], ''], '   con la cédula puesta y sin contraseña');
    PRUEBAS.igual(r.err, E.linea, '🔴   y dice que la contraseña quedó guardada');
    PRUEBAS.falso(r.toasts.indexOf(E.clvListo) >= 0 || r.toasts.indexOf(E.listo) >= 0, '🔴   sin ningún «Listo»');
    PRUEBAS.igual(r.ses, null, '   sin un token vacío guardado');
  };
  comprobar(await p432AppClv({ como: 'escritura' }), '`Sesiones` sin poder escribirse');
  comprobar(await p432AppClv({ fuente: p432Fuente(P432_GS_TRAGA), como: 'escritura' }), 'con el `.gs` de antes (`ok:true` sin sesión)');
  /* CONTROL · un rechazo de la contraseña no es del servidor: el login se abre como antes, sin la línea */
  const malClave = await p432AppClv({ clave: 'OtraClave2026x' });
  PRUEBAS.cierto(malClave.abierto && malClave.err === '' && malClave.pedidos.some(p => p.action === 'login' && p.r === 'credenciales'),
    'CONTROL · con una contraseña que no es, el login se abre sin la línea (que la escriba)');
  /* DISCRIMINADOR · sin el arreglo, con el `.gs` de antes */
  const volver = p432Sabotear('clvEntrarConClaveRecien', [['if (d && d.ok && d.sesion){', 'if (d && d.ok){']]);
  let mal;
  try { mal = await p432AppClv({ fuente: p432Fuente(P432_GS_TRAGA), como: 'escritura' }); } finally { volver(); }
  PRUEBAS.cierto(mal.toasts.indexOf(E.clvListo) >= 0 && mal.toasts.indexOf(E.listo) >= 0, 'DISCRIMINADOR · sin el arreglo, los dos «Listo» sin sesión');
});

/* «Entrar como…» desde el panel del administrador: el panel sale del servidor real (`supervisor`), por `onDashData`, y se toca el atajo. */
async function p432AppComo(opc){
  opc = opc || {};
  const foto = p432Foto(), dashAntes = DASH;
  const w = p432MundoAdmin(opc.fuente);
  CTX.resetear();
  localStorage.removeItem(K_PROFILE);   // sin perfil: el atajo entra directo (con perfil de otra persona, pide cerrar sesión)
  const params = { action: 'supervisor', usuario: '*', empresa: '*', pass: P432_ADMIN };
  const pay = w.post(Object.assign({ dispositivoId: dispositivoId() }, params));
  const rt = p432Enrutar(w), ts = p432Toasts();
  const ov = document.getElementById('portalOverlay'), dash = document.getElementById('portalDash'), dAntes = dash.style.display;
  let v = null;
  const r = { pay: { ok: pay.ok, atajos: (pay.atajosAdmin || []).length }, esperado: { sesion: t('err_sesion_no_emitida'), listo: t('lgn_listo'),
              entrando: t('adm_atajo_entrando', { nombre: P432_PEDRO.nombre }) } };
  try {
    ov.classList.add('show'); dash.style.display = '';
    onDashData(pay, 'Todas las empresas', params, pay.vista);
    if (opc.como) v = w.romper('Sesiones', opc.como);
    r.i = ((DASH && DASH.atajosAdmin) || []).findIndex(a => a.cedula === P432_PEDRO.cedula);
    admAtajosAbrir(); admAtajoIr(r.i);
    await p432Esp(() => rt.pedidos.some(p => p.action === 'admin_entrar_como'));
    await p432Tic(250);
    r.portal = ov.classList.contains('show');
    r.cargando = (document.getElementById('dashBody').textContent || '').indexOf(r.esperado.entrando) >= 0;
    r.ses = p432Ses();
    r.perfil = (getProfile() || {}).nombre || '';
    r.toasts = ts.vistos.slice();
    if (!r.portal) await p432Calma(rt, 0);
    r.pedidos = rt.pedidos.slice();
  } finally {
    if (v) v();
    rt.restaurar(); ts.restaurar();
    if (ov.classList.contains('show') || DASH) { try { closePortalUI(); } catch (e) {} }
    try { DASH = dashAntes; } catch (e) {}
    dash.style.display = dAntes; ov.classList.remove('show');
    p432Reponer(foto);
    try { dashUpdateAdmFab(); dashUpdateGestFab(); } catch (e) {}
  }
  return r;
}

PRUEBAS.caso('🔴 P432 · app · «Entrar como…» sin sesión guardada: el panel queda donde estaba y dice qué pasó, sin «Listo»', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  const ctl = await p432AppComo({});
  PRUEBAS.cierto(ctl.pay.ok && ctl.pay.atajos >= 1 && ctl.i >= 0, 'guarda · el panel real del administrador trae el atajo de Pedro');
  PRUEBAS.cierto(!ctl.portal && !!ctl.ses && ctl.ses.token > 0 && !!ctl.perfil, 'guarda · con `Sesiones` sana, entra como Pedro y guarda su sesión');
  const comprobar = (r, que) => {
    PRUEBAS.cierto(r.portal && !r.cargando, '🔴 ' + que + ' · el panel queda donde estaba (sin el «Entrando como…»)');
    PRUEBAS.cierto(r.toasts.indexOf(r.esperado.sesion) >= 0, '🔴   y dice qué pasó');
    PRUEBAS.falso(r.toasts.indexOf(r.esperado.listo) >= 0, '🔴   sin «Listo»');
    PRUEBAS.igual([r.ses, r.perfil], [null, ''], '   sin sesión ni perfil de Pedro en el teléfono');
  };
  comprobar(await p432AppComo({ como: 'escritura' }), '`Sesiones` sin poder escribirse');
  comprobar(await p432AppComo({ fuente: p432Fuente(P432_GS_TRAGA), como: 'escritura' }), 'con el `.gs` de antes (`ok:true` sin sesión)');
  /* DISCRIMINADOR · sin el arreglo, con el `.gs` de antes */
  const volver = p432Sabotear('admAtajoIr', [["      if (!d.sesion){ volver(); showToast(t('err_sesion_no_emitida')); return; }", '']]);
  let mal;
  try { mal = await p432AppComo({ fuente: p432Fuente(P432_GS_TRAGA), como: 'escritura' }); } finally { volver(); }
  PRUEBAS.cierto(!mal.portal && mal.toasts.indexOf(mal.esperado.listo) >= 0, 'DISCRIMINADOR · sin el arreglo, cerraba el panel y decía «Listo» sin sesión');
});

/* ═══ 3 · LO QUE ENCONTRÓ EL VERIFICADOR ═════════════════════════════════════════════════════════════════════════════════════ */

/* Las colas del panel (`gestPush`, `bitPush`, `casosOdooPush`) le pasan a `colaAvisarMotivo` la respuesta del servidor en cada vuelta del
   reloj de 60 s. Acá se le pasa lo que contesta el `.gs` REAL, en ese orden. Devuelve los avisos que mostró. */
function p432ColaAvisos(respuestas){
  const ts = p432Toasts(), antes = _ultimoMotivoCola;
  try { _ultimoMotivoCola = undefined; respuestas.forEach(d => colaAvisarMotivo(d)); return ts.vistos.slice(); }
  finally { ts.restaurar(); _ultimoMotivoCola = antes; try { hideToast(); } catch (e) {} }
}

PRUEBAS.caso('🔴 P432 · app · las colas del panel no avisan un tropiezo de Google, que reintentan solas; el rechazo de negocio se avisa una vez', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  const w = p432MundoAdmin();
  const adm = { usuario: '*', pass: P432_ADMIN, dispositivoId: 'tel-p432' };
  const gest = n => JSON.stringify({ id: 'g-p432-' + n, tipo: 'nota', persona: P432_PEDRO.nombre, texto: 'x' });
  const ses = w.post(Object.assign({ action: 'sesion_crear' }, adm));
  /* Las tres respuestas del servidor que no piden nada a la persona, y el rechazo de negocio (P213: el administrador sin empresa). */
  const negocio = w.post(Object.assign({ action: 'gestion_guardar', empresa: '*', gestion: gest(1) }, adm));
  let v = w.romper('Accesos', 'lectura');
  let tropG, tropB;
  try {
    tropG = w.post(Object.assign({ action: 'gestion_guardar', empresa: P432_PEDRO.empresa, gestion: gest(2) }, adm));
    tropB = w.post(Object.assign({ action: 'bitacora_guardar', empresa: P432_PEDRO.empresa,
                                   evento: JSON.stringify({ id: 'b-p432', tipo: 'nota', persona: P432_PEDRO.nombre, ts: 1 }) }, adm));
  } finally { v(); }
  v = w.romper('Sesiones', 'lectura');
  let tropS;
  try { tropS = w.post({ action: 'gestion_guardar', usuario: '*', empresa: P432_PEDRO.empresa, pass: ses.sesion, dispositivoId: 'tel-p432', gestion: gest(3) }); }
  finally { v(); }
  PRUEBAS.igual([negocio.motivo, tropG.motivo, tropB.motivo, tropS.motivo], ['sin_empresa', 'servidor', 'servidor', 'sesion_no_leida'],
    'guarda · lo que contesta el `.gs` real a las colas');
  PRUEBAS.igual(p432ColaAvisos([tropG, tropG, tropB, tropS, tropS]), [],
    '🔴 un tropiezo de Google (`servidor`, y `sesion_no_leida` de P423), dos vueltas en las dos colas: ningún aviso');
  PRUEBAS.igual(p432ColaAvisos([negocio, tropG, negocio, tropB, negocio, tropS, negocio]), [tError(negocio)],
    '🔴 con un rechazo de negocio en el mismo ciclo, ése se avisa una sola vez: no alterna con el tropiezo');
  /* CONTROL · lo de P213 sigue: lo que pide algo a la persona se avisa, y vuelve a avisarse si algo entró en el medio */
  const ctl = p432ColaAvisos([negocio, negocio]);
  const ts = p432Toasts(), antes = _ultimoMotivoCola;
  let otraVez;
  try { _ultimoMotivoCola = undefined; colaAvisarMotivo(negocio); colaMotivoOk(); colaAvisarMotivo(negocio); otraVez = ts.vistos.length; }
  finally { ts.restaurar(); _ultimoMotivoCola = antes; try { hideToast(); } catch (e) {} }
  PRUEBAS.cierto(ctl.length === 1 && /empresa/i.test(ctl[0]) && otraVez === 2, 'CONTROL · el rechazo de negocio se avisa (una vez por motivo, otra después de un envío bueno)');
  /* DISCRIMINADOR · la condición de antes del arreglo */
  const volver = p432Sabotear('colaAvisarMotivo', [[
    "if (!m || m === 'servidor' || m === 'sesion_no_leida' || m === 'sesion_no_emitida' || m === _ultimoMotivoCola) return;",
    'if (!m || m === _ultimoMotivoCola) return;']]);
  let mal1, mal2;
  try { mal1 = p432ColaAvisos([tropG, tropG, tropS]); mal2 = p432ColaAvisos([negocio, tropG, negocio, tropB, negocio]); } finally { volver(); }
  PRUEBAS.igual(mal1.length, 2, 'DISCRIMINADOR · sin el arreglo, cada tropiezo distinto se avisaba («vuelve a intentarlo» de lo que la cola reintenta)');
  PRUEBAS.alMenos(mal2.length, 5, 'DISCRIMINADOR · y alternaba con el de negocio en cada vuelta');
});

/* La hoja de la contraseña por su camino entero: el aviso al abrir (`clvPedirAbrir`), escribirla dos veces y «Guardar» (`clvGuardar`), que
   llama a `clvEntrarConClaveRecien` desde sus dos ramas. `previa`: la persona ya tenía una, creada en otro teléfono, y el servidor contesta
   `ya_tiene`. `romperAlEntrar`: Google falla al leer `Credenciales` en el pedido de entrar, no en el de crearla. */
async function p432AppGuardar(opc){
  opc = opc || {};
  const foto = p432Foto();
  const w = p432Mundo(opc.fuente);
  CTX.resetear({ nombre: P432_INES[0], cedula: P432_INES[1], empresa: 'Helitec' });
  try { _misSincronizando = false; _misSincEnVuelo = null; } catch (e) {}
  if (opc.previa) w.crear('tel-otro');
  let v = null;
  const mundo = { get: w.get, post: q => { if (q.action === 'login' && opc.romperAlEntrar && !v) v = w.romper('Credenciales', 'lectura'); return w.post(q); } };
  const rt = p432Enrutar(mundo), ts = p432Toasts();
  const r = { esperado: { linea: t('clv_guardada_no_entro'), servidor: t('err_servidor'), clvListo: t('clv_listo'), listo: t('lgn_listo') } };
  try {
    r.abrio = clvPedirAbrir({});
    const clave = opc.clave || P432_CLAVE;
    ['clvPass', 'clvPass2'].forEach(id => { const el = document.getElementById(id); el.value = clave; el.dispatchEvent(new Event('input')); });
    clvGuardar(document.getElementById('clvBtn'));
    await p432Esp(() => rt.pedidos.some(p => p.action === 'login'));
    await p432Tic(300);
    const de = a => (rt.pedidos.filter(p => p.action === a)[0] || {}).r;
    r.crear = de('credencial_crear');
    r.login = de('login');
    r.clave = document.getElementById('claveOv').classList.contains('show');
    r.abierto = p432Login();
    r.err = document.getElementById('lgnErr').textContent;
    r.ses = p432Ses();
    r.toasts = ts.vistos.slice();
    if (!r.abierto) await p432Calma(rt, 0);
  } finally {
    if (v) v();
    rt.restaurar(); ts.restaurar();
    try { CLV_MODO_PEDIR = ''; _clvPedirDespues = null; } catch (e) {}
    p432Reponer(foto);
  }
  return r;
}

PRUEBAS.caso('🔴 P432 · app · «tu contraseña quedó guardada» sólo cuando se sabe: con `ya_tiene` y Google caído antes de comparar, no', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  const OTRA = 'OtraClave2026x';
  const ctl = await p432AppGuardar({});
  const E = ctl.esperado;
  PRUEBAS.cierto(ctl.abrio && ctl.crear === 'ok' && ctl.login === 'ok' && !ctl.abierto && ctl.toasts.indexOf(E.listo) >= 0 && !!ctl.ses && ctl.ses.token > 0,
    'guarda · por el camino entero, con todo sano: la crea, entra y guarda la sesión');
  /* Recién guardada por este pedido: la línea es cierta aunque Google falle al entrar */
  const nueva = await p432AppGuardar({ romperAlEntrar: true });
  PRUEBAS.igual([nueva.crear, nueva.login], ['ok', 'servidor'], 'guarda · la crea, y al entrar Google falla al leer `Credenciales`');
  PRUEBAS.cierto(nueva.abierto && !nueva.clave && nueva.err === E.linea, '🔴 recién creada: el login se abre y dice que quedó guardada');
  /* Ya tenía otra: no se sabe cuál vale. Antes decía «quedó guardada»; la reescribía y recibía «contraseña incorrecta» */
  const ya = await p432AppGuardar({ previa: true, clave: OTRA, romperAlEntrar: true });
  PRUEBAS.igual([ya.crear, ya.login], ['ya_tiene', 'servidor'], 'guarda · `ya_tiene`, y al entrar Google falla antes de comparar');
  PRUEBAS.cierto(ya.abierto && ya.err === E.servidor && ya.err !== E.linea, '🔴 con `ya_tiene`: dice que el servidor no pudo responder, no que quedó guardada');
  PRUEBAS.falso(ya.toasts.indexOf(E.clvListo) >= 0 || ya.toasts.indexOf(E.listo) >= 0, '   sin ningún «Listo»');
  /* CONTROL · `ya_tiene` con Google sano: la que escribió no es la que vale, y el login se abre como antes, sin línea */
  const yaSana = await p432AppGuardar({ previa: true, clave: OTRA });
  PRUEBAS.cierto(yaSana.crear === 'ya_tiene' && yaSana.login === 'credenciales' && yaSana.abierto && yaSana.err === '',
    'CONTROL · `ya_tiene` y otra contraseña, con Google sano: el login se abre sin línea, como antes');
  /* DISCRIMINADORES · la condición de antes, y cada rama de `clvGuardar` con el valor de la otra */
  let volver = p432Sabotear('clvEntrarConClaveRecien', [["(comparada || guardadaRecien) ? t('clv_guardada_no_entro') : t('err_servidor')", "t('clv_guardada_no_entro')"]]);
  let mal;
  try { mal = await p432AppGuardar({ previa: true, clave: OTRA, romperAlEntrar: true }); } finally { volver(); }
  PRUEBAS.igual(mal.err, E.linea, 'DISCRIMINADOR · con la condición de antes, `ya_tiene` decía «quedó guardada» (el hallazgo)');
  volver = p432Sabotear('clvGuardar', [['btn, dspYa, false);', 'btn, dspYa, true);']]);
  try { mal = await p432AppGuardar({ previa: true, clave: OTRA, romperAlEntrar: true }); } finally { volver(); }
  PRUEBAS.igual(mal.err, E.linea, 'DISCRIMINADOR · si la rama `ya_tiene` dijera «la guardé», volvía la línea falsa');
  volver = p432Sabotear('clvGuardar', [['btn, dsp, true); return; }', 'btn, dsp, false); return; }']]);
  try { mal = await p432AppGuardar({ romperAlEntrar: true }); } finally { volver(); }
  PRUEBAS.igual(mal.err, E.servidor, 'DISCRIMINADOR · y si la rama `ok` no lo dijera, la recién creada perdía su línea');
});
