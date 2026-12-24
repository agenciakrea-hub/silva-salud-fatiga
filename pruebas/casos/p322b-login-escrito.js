PRUEBAS.grupo('P322 · quien entra al panel ESCRIBIENDO la contraseña también se actualiza al volver del fondo (verificador, H1)');

/* ══════════════════════════════════════════════════════════════════════════════════════════════
   P322 · VERIFICADOR, H1 · LO ESCRITO EN LA PUERTA DEL PANEL FRENABA LA ACTUALIZACIÓN TODA LA SESIÓN

   Los campos de la puerta (`pEmpresa`, `pPass`, `pAdminPass`) no se vacían al entrar, y viven en
   `#portalOverlay`, que queda abierto todo el rato que se mira el panel. Para `appOcupada()` eran «algo
   escrito», así que quien entraba ESCRIBIENDO no se actualizaba nunca al volver del fondo mientras
   tuviera el panel abierto. El caso de P322 que lo tenía que ver (R24, «con el panel abierto…») pintaba
   el panel con `onDashData`, sin pasar por el login: no había nada escrito (R17).

   La regla, desde acá: lo escrito en la puerta deja de contar cuando YA SE USÓ y el teléfono guarda la
   sesión que lo reemplaza (`portalPuertaYaUsada`): recargar no pierde nada. Sin sesión guardada
   («Ahora no») sigue contando, porque recargar le pediría la contraseña otra vez.

   CÓMO SE PRUEBA (R17): el login por el camino entero —la puerta, la contraseña tecleada en el campo,
   `portalLoginSupervisor` / `portalLoginAdmin`, «Sí, recordar» (`dashSaveCreds`)— con los pedidos de la
   app desviados al `.gs` REAL en el emulador, como P301. Ningún token ni ranura se escribe a mano. La
   vuelta del fondo es `versionAlVolver`, la función que decide, con un worker de mentira que contesta
   «hay una nueva» (el worker real se mide en p322-se-actualiza-al-abrir.js).
   ══════════════════════════════════════════════════════════════════════════════════════════════ */

const P322B_HOY = new Date().toISOString().substring(0, 10);
/* Los encabezados REALES del CH (`pruebas/encabezados-ch.json`), como P301. */
const P322B_CAB_ACCESOS = ['Usuario (puede ser el que quieras)', 'Contraseña (puede ser la que quieras)',
  'Rol (supervisor ve solo su empresa, admin ve todas)',
  'EMPRESAS (la lista de empresas que usuario ve, separadas por coma)',
  'Contraseña Médica (si no se pone ninguna la de supervisor abre ambas secciones)', 'Contraseña HSQ'];
/* Cuentas de PRUEBA, sólo de este emulador. */
const P322B_ADMIN = 'adm-p322b#';
function p322bFila(persona, dep, empresa, kss) {
  const f = new Array(90).fill('');
  f[0] = P322B_HOY + ' 08:00:00'; f[1] = persona; f[2] = dep; f[72] = empresa; f[73] = P322B_HOY; f[86] = kss;
  return f;
}
/* ⚠️ `Bitácora` y `Sesiones` NO se declaran: el `.gs` las crea con su propio encabezado. */
function p322bHojas() {
  return {
    'Accesos': [P322B_CAB_ACCESOS,
      ['*',       P322B_ADMIN, 'admin',      '',                             '',        ''],
      ['helitec', 'sup-322',   'supervisor', 'Consorcio HELITEC, Helitec',   'med-322', 'dir-322'],
      ['silva',   'sil-322',   'supervisor', 'Aeroambulancias Silva, Silva', '',        'dsil-322']],
    'Respuestas de formulario 1': [
      new Array(90).fill('bloque'), new Array(90).fill('pregunta'),
      p322bFila('Ana Suárez',  'Operaciones', 'Consorcio HELITEC',     7),
      p322bFila('Pedro Gómez', 'Vuelo',       'Aeroambulancias Silva', 5)],
    'Nómina': [['Empresa', 'Nombre', 'Cedula', 'Departamento', 'Cargo', 'Sexo', 'Edad', 'Telefono',
                'Email', 'EsPiloto', 'IdPiloto', 'Rol', 'Nivel'],
      ['Consorcio HELITEC',     'Ana Suárez',  'V-11111', 'Operaciones', 'Piloto', 'F', '40', '', '', 'Si', '', 'empleado', '3'],
      ['Aeroambulancias Silva', 'Pedro Gómez', 'V-33333', 'Vuelo',       'Piloto', 'M', '30', '', '', 'Si', '', 'empleado', '3']],
    'Niveles Riesgo': [['Empresa', 'Departamento', 'Cargo', 'Persona', 'Nivel']],
    'Config Empresa': [['Empresa', 'Clave', 'Valor']],
    'PVT': [['Fecha', 'Persona', 'Empresa', 'rt_prom', 'lapsos']],
    'Operacional': [['Fecha', 'Hora', 'ISO', 'IdEvento', 'Persona', 'Empresa', 'Departamento', 'Cargo', 'Evento', 'Test', 'Resultado', 'Plan']],
    'Turnos': [['Fecha', 'Hora', 'Id', 'Tipo', 'Persona', 'Empresa', 'Departamento', 'Cargo', 'KSS', 'Carga']],
    'Marca': [['Empresa', 'Nombre', 'Color', 'Logo']],
    'Registrados Fatiga': [['Marca', 'Nombre', 'Empresa', 'Departamento', 'Cargo']],
    'Gestiones': [['Empresa', 'ID', 'Datos (JSON)', 'Última actualización']]
  };
}
/* Desvía los pedidos de la app al `.gs` real en el emulador (lo mismo que `p301Banco`, con sus hojas): lo que va a
   `SHEETS_DASHBOARD_URL` entra por `doPost`/`doGet`; cualquier otro webhook queda cortado (nunca resuelve). Además deja
   quietas las sincronizaciones que el panel dispara y que no son de este caso. Restaura en `fin()`. */
function p322bBanco() {
  const env = GS.crearEntorno(p322bHojas());
  const api = GS.cargarGs(CTX.gs, env, ['doPost', 'doGet']);
  const responder = (u, opts) => {
    if (String(u).indexOf(SHEETS_DASHBOARD_URL) !== 0) return new Promise(() => {});
    let salida;
    if (opts && String(opts.method || '').toUpperCase() === 'POST') {
      salida = api.doPost({ postData: { contents: String(opts.body || '') }, parameter: {} });
    } else {
      const q = {}; new URL(String(u)).searchParams.forEach((v, k) => { q[k] = v; });
      salida = api.doGet({ parameter: q });
    }
    const txt = salida.getContent();
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(txt)), text: () => Promise.resolve(txt) });
  };
  const prev = { fetchConReloj: window.fetchConReloj, fetch: window.fetch, showToast: window.showToast,
                 recargar: window.versionRecargar, tareas: window.tareasCargar, mis: window.misSincronizar };
  const est = { recargas: 0 };
  window.fetchConReloj = (u, o) => responder(u && u.url ? u.url : u, o);
  window.fetch = (u, o) => {
    const url = String(u && u.url ? u.url : u);
    if (url.indexOf(SHEETS_DASHBOARD_URL) === 0) return responder(url, o);
    return prev.fetch.apply(window, arguments);
  };
  window.showToast = () => {};
  window.versionRecargar = () => { est.recargas++; };
  window.tareasCargar = () => {};
  window.misSincronizar = () => Promise.resolve(false);
  /* El worker de mentira: acusa y contesta «hay una versión nueva», que es lo único que lleva a recargar. */
  const ctrl = { postMessage: (m, ports) => {
    const p = ports && ports[0]; if (!p) return;
    p.postMessage({ tipo: 'revisando' });
    p.postMessage({ tipo: 'revisado', estado: 'nueva', app: '99.0' });
  } };
  Object.defineProperty(navigator.serviceWorker, 'controller', { value: ctrl, configurable: true });
  est.fin = () => {
    window.fetchConReloj = prev.fetchConReloj; window.fetch = prev.fetch; window.showToast = prev.showToast;
    window.versionRecargar = prev.recargar; window.tareasCargar = prev.tareas; window.misSincronizar = prev.mis;
    delete navigator.serviceWorker.controller;
    try { versionTapar(false); } catch (e) {}
  };
  return est;
}
/* El estado de partida. ⚠️ `DASH = null` no es opcional (P301): `CTX.resetear()` no lo toca. */
function p322bPartida() {
  try { closePortal(true); } catch (e) {}
  CTX.resetear();
  localStorage.clear();
  DASH = null;
  ['pEmpresa', 'pPass', 'pAdminPass', 'pDemoPass'].forEach(id => { const el = document.getElementById(id); if (el) { el.value = ''; el.removeAttribute('data-precargado'); } });
}
/* Volver del fondo después de 11 minutos: la función que decide, con lo que contestó y si recargó. */
async function p322bVolver(est) {
  const antes = est.recargas;
  const r = await versionAlVolver(11 * 60000);
  try { versionTapar(false); } catch (e) {}
  return { r: r, recargo: est.recargas - antes };
}
/* Entra por la puerta de empresa como lo hace el teléfono: «Soy supervisor», la pestaña, usuario y contraseña TECLEADOS, «Entrar». */
async function p322bEntrarEscribiendo(pestana, usuario, pass) {
  DASH = null;
  splashPortal();
  portalMode(pestana);
  document.getElementById('pEmpresa').value = usuario;
  document.getElementById('pPass').value = pass;
  portalLoginSupervisor(document.querySelector('#portalSup .save-btn'));
  return PRUEBAS.esperarA(() => !!(DASH && DASH.vista && DASH.params && DASH.params.pass === pass), CARGA_MIN_MS + 3000);
}
const p322bPanelAlaVista = () => document.getElementById('portalOverlay').classList.contains('show') &&
  document.getElementById('portalDash').style.display !== 'none';

PRUEBAS.caso('🔴 P322 · H1 · entró ESCRIBIENDO la contraseña: con «Sí, recordar» se actualiza al volver del fondo; antes de recordar, no (recargar se la pediría otra vez)', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(false, 'se necesita el .gs servido'); return; }
  p322bPartida();
  const est = p322bBanco();
  try {
    const entro = await p322bEntrarEscribiendo('sup', 'helitec', 'sup-322');
    PRUEBAS.cierto(entro, 'guarda: entró con la contraseña tecleada');
    if (!entro) return;
    PRUEBAS.cierto(await PRUEBAS.esperarA(() => enviosEnVuelo() === 0, 3000), 'guarda: sin envíos en vuelo (lo que se mide es lo escrito)');
    PRUEBAS.cierto(p322bPanelAlaVista(), 'guarda: el panel quedó a la vista, dentro de #portalOverlay abierto');
    PRUEBAS.igual([document.getElementById('pEmpresa').value, document.getElementById('pPass').value], ['helitec', 'sup-322'],
      'guarda: los campos de la puerta conservan lo tecleado (la premisa de H1: entrar no los vacía)');
    PRUEBAS.cierto(document.getElementById('dashRemember').classList.contains('show'), 'guarda: y se ofrece «¿Recordar este dispositivo?»');

    /* Antes de contestar: la sesión vive sólo en memoria. Recargar la perdería. */
    PRUEBAS.cierto(appOcupada(), '🔴 sin sesión guardada, lo tecleado cuenta: recargar le pediría la contraseña otra vez');
    let v = await p322bVolver(est);
    PRUEBAS.igual([v.r, v.recargo], ['ocupada', 0], '🔴 y volver del fondo no recarga');

    /* «Sí, recordar»: el escritor real de la ranura. */
    dashSaveCreds(document.querySelector('#dashRemember .dr-yes'));
    const recordo = await PRUEBAS.esperarA(() => !!(dashGetCreds() || {}).token, 3000);
    PRUEBAS.cierto(recordo, 'guarda: «Sí, recordar» guardó el token en la ranura de supervisor');
    if (!recordo) return;
    PRUEBAS.igual(document.getElementById('pPass').value, 'sup-322', 'guarda: la contraseña sigue tecleada en la puerta (no se vacía: el gestor de contraseñas la lee)');
    PRUEBAS.falso(appOcupada(), '🔴 H1 · con la sesión guardada, lo tecleado ya se usó: la app no está «ocupada»');
    v = await p322bVolver(est);
    PRUEBAS.igual([v.r, v.recargo], ['recarga', 1], '🔴 H1 · y volver del fondo con una versión nueva recarga (antes: «ocupada» toda la sesión)');

    /* DISCRIMINADOR · el teléfono deja de guardar la sesión con el panel abierto (otro botón la cerró): vuelve a contar. */
    const tok = localStorage.getItem(K_DASH_CREDS);
    localStorage.removeItem(K_DASH_CREDS);
    PRUEBAS.cierto(appOcupada(), 'DISCRIMINADOR · sin la sesión guardada, lo mismo tecleado vuelve a frenar');
    localStorage.setItem(K_DASH_CREDS, tok);
    PRUEBAS.falso(appOcupada(), 'guarda: con la sesión de vuelta, otra vez libre');

    /* Otro usuario tecleado en la puerta (un segundo intento que no entró): eso no se usó, y cuenta. */
    document.getElementById('pEmpresa').value = 'silva';
    PRUEBAS.cierto(appOcupada(), '🔴 con OTRO usuario tecleado en la puerta, cuenta: no es el del panel abierto');
    document.getElementById('pEmpresa').value = 'helitec';

    /* Y un campo DEL PANEL con algo escrito sigue frenando, con la sesión guardada o sin ella. */
    const campo = [...document.querySelectorAll('#portalDash input[type=text], #portalDash input[type=search], #portalDash input:not([type]), #portalDash textarea')]
      .find(c => !c.hasAttribute('data-fijo'));
    PRUEBAS.cierto(!!campo, 'guarda: hay un campo de texto en el panel');
    if (campo) {
      const antes = campo.value;
      campo.value = 'algo escrito';
      PRUEBAS.cierto(appOcupada(), '🔴 lo escrito DENTRO del panel (' + (campo.id || campo.name) + ') sigue frenando: la regla nueva mira sólo la puerta');
      campo.value = antes;
    }

    /* De vuelta en la puerta (la flecha ← de quien gestiona): lo que se teclee ahí es lo que la persona está haciendo, aunque el
       panel de antes tenga su sesión guardada.
       ⚠️ P431 · hasta entonces la ← escondía el panel sin anular `DASH`; desde P431 el selector lo suelta (`openPortalGate` →
       `dashPanelSoltar`, ADR 025 regla 6). `portalPuertaYaUsada` da false por las dos cosas (panel escondido, sin `DASH`). La premisa
       de este tramo es la otra: la sesión del panel de antes sigue guardada en su ranura. */
    setProfile({ nombre: 'Prueba P322b', empresa: 'Consorcio HELITEC', cedula: 'V-32201', esSupervisor: true });
    portalBackToGate();
    PRUEBAS.cierto(document.getElementById('portalGate').style.display !== 'none' && document.getElementById('portalDash').style.display === 'none' && !DASH
      && !!(dashGetCreds() || {}).token,
      'guarda: la flecha ← volvió a la puerta, escondió el panel y lo soltó (P431), y su sesión sigue guardada');
    PRUEBAS.falso(appOcupada(), 'guarda: con la puerta como la deja la app (el usuario precargado y marcado, la contraseña vacía), libre');
    document.getElementById('pPass').value = 'otra-322';
    PRUEBAS.cierto(appOcupada(), '🔴 con la puerta A LA VISTA, una contraseña tecleada cuenta: la sesión guardada del panel de antes no la vuelve «ya usada»');
  } finally {
    est.fin();
    p322bPartida();
  }
});

PRUEBAS.caso('🔴 P322 · H1 · con «Ahora no», la app no se actualiza mientras el panel siga abierto; al cerrarlo, sí', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(false, 'se necesita el .gs servido'); return; }
  p322bPartida();
  const est = p322bBanco();
  try {
    const entro = await p322bEntrarEscribiendo('med', 'helitec', 'med-322');
    PRUEBAS.cierto(entro, 'guarda: entró al servicio médico con la contraseña tecleada');
    if (!entro) return;
    PRUEBAS.igual(DASH.vista, 'medico', 'guarda: el servidor abrió Servicio médico');
    PRUEBAS.cierto(await PRUEBAS.esperarA(() => enviosEnVuelo() === 0, 3000), 'guarda: sin envíos en vuelo');
    dismissRemember();
    PRUEBAS.falso(document.getElementById('dashRemember').classList.contains('show'), 'guarda: «Ahora no» cerró el ofrecimiento');
    PRUEBAS.igual(localStorage.getItem(K_DASH_CREDS_MED), null, 'guarda: y no quedó sesión guardada');
    PRUEBAS.cierto(appOcupada(), '🔴 con «Ahora no», lo tecleado es lo único que tiene para volver a entrar: cuenta');
    const v = await p322bVolver(est);
    PRUEBAS.igual([v.r, v.recargo], ['ocupada', 0], '🔴 y volver del fondo no recarga: no se le pide la contraseña a mitad de uso');

    /* Una sesión guardada de OTRO panel (supervisor) no reemplaza a la del servicio médico: la contraseña médica es otra. */
    localStorage.setItem(K_DASH_CREDS, JSON.stringify({ usuario: 'helitec', token: 'sst_otro_panel' }));
    PRUEBAS.cierto(appOcupada(), '🔴 la sesión de Supervisor guardada no sirve para volver al Servicio médico: sigue contando');
    localStorage.removeItem(K_DASH_CREDS);

    closePortal(true);
    PRUEBAS.falso(document.getElementById('portalOverlay').classList.contains('show'), 'guarda: se cerró el panel');
    PRUEBAS.falso(appOcupada(), '🔴 con el panel cerrado, lo de la puerta no frena: la vuelta siguiente actualiza');
  } finally {
    est.fin();
    p322bPartida();
  }
});

PRUEBAS.caso('🔴 P322 · H1 · el administrador que entra escribiendo su contraseña también se actualiza (su sesión se guarda sola)', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(false, 'se necesita el .gs servido'); return; }
  p322bPartida();
  const est = p322bBanco();
  try {
    splashAbrirPortal(); admGateModo();
    document.getElementById('pAdminPass').value = P322B_ADMIN;
    portalLoginAdmin(document.querySelector('#adminBox .save-btn') || null);
    const entro = await PRUEBAS.esperarA(() => !!(DASH && DASH.rol === 'admin'), CARGA_MIN_MS + 3000);
    PRUEBAS.cierto(entro, 'guarda: el administrador entró con la contraseña tecleada');
    if (!entro) return;
    PRUEBAS.cierto(await PRUEBAS.esperarA(() => enviosEnVuelo() === 0, 3000), 'guarda: sin envíos en vuelo');
    PRUEBAS.cierto(!!admSesionGuardada(), 'guarda: su sesión quedó guardada sola (`recordar:"1"`)');
    PRUEBAS.igual(document.getElementById('pAdminPass').value, P322B_ADMIN, 'guarda: la contraseña sigue tecleada en la puerta (la premisa de H1)');
    PRUEBAS.cierto(p322bPanelAlaVista(), 'guarda: el panel está a la vista');
    PRUEBAS.falso(appOcupada(), '🔴 H1 · el administrador con la sesión guardada no queda «ocupado» por su contraseña tecleada');
    const v = await p322bVolver(est);
    PRUEBAS.igual([v.r, v.recargo], ['recarga', 1], '🔴 H1 · y volver del fondo con una versión nueva recarga (vuelve a entrar solo: `admAbrirAlArrancar`)');

    /* DISCRIMINADOR · sin la sesión guardada (el servidor no la emitió, o el almacenamiento estaba lleno): recargar le pediría la
       contraseña, y lo tecleado cuenta. */
    const ses = localStorage.getItem(K_DASH_CREDS_ADM);
    localStorage.removeItem(K_DASH_CREDS_ADM);
    PRUEBAS.cierto(appOcupada(), 'DISCRIMINADOR · el administrador sin sesión guardada: su contraseña tecleada vuelve a frenar');
    localStorage.setItem(K_DASH_CREDS_ADM, ses);
  } finally {
    try { document.getElementById('pAdminPass').value = ''; } catch (e) {}
    try { portalReponerLoDeEmpresa(); } catch (e) {}
    est.fin();
    p322bPartida();
  }
});
