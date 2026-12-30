PRUEBAS.grupo('P423 · El teléfono del administrador: abre como administrador, recuerda la vista, guarda la contraseña (2026-12-22)');

/* Pedido de Franco (F130, panel del 2026-12-22): «Arreglar los botones y armar su teléfono de administrador (Recomendado)». La
   opción decía: «Su teléfono abre directo como administrador, recuerda la última empresa y vista (la primera vez, Silva ·
   Dirección, sin nombres) y el iPhone guarda la contraseña».
   Camino real (R17):
   · el ARRANQUE se prueba arrancando la app de nuevo en un iframe, con el arnés de p100 (`_complete` es `const` y se calcula una
     vez). Antes del script de la app se instala un `fetch` de mentira que contesta el pedido del administrador como lo haría
     `accesoPanel_` del .gs, y nada sale a la red;
   · lo demás, por las funciones que llaman los botones (`splashAdmin`, `visorCambiar`, `visorVolverTodas`, `portalLoginAdmin`,
     `admToggle`, `admEntrar`, `admSalir`, `admCerrarSesion`, `miRolPintar`), con `dashRequest` y `fetch` espiados.
   R19 · de dónde sale cada derecho: el panel del administrador lo abre `accesoPanel_` del .gs con el token de la cuenta `*`
   (`validarAcceso` lo resuelve por sesión); el visor no escribe (ADR 007, `acc.soloLectura`); y la sesión que emite `recordar`
   es siempre la del administrador, aunque se pida con el visor puesto (`sesEmitir(…, acc.base || acc)`, ADR 007 regla 3). */

const P423_TOK = 'ses_p423.tok';
const P423_EMP = 'Aeroambulancias Silva';
const P423_PERFIL = { nombre:'Rosa Mena P423', cedula:'V-423423', empresa:P423_EMP, departamento:'Dirección', cargo:'Directora',
                      sexo:'Femenino', edad:'51', telefono:'04141112233', email:'rosa.p423@ejemplo.co', esPiloto:false };

/* La respuesta del servidor a un pedido del administrador, como la arma `accesoPanel_`: sin visor, el administrador de siempre;
   con `verEmpresa`, el rol de la cuenta mirada; Dirección viaja como la vista `hseq`. Es FUENTE para poder escribirla también
   dentro del iframe, antes de que corra la app. */
const P423_RESP_SRC = 'function(b){ var ve = b.verEmpresa || "", vv = b.verVista || "";' +
  ' var d = { ok:true, rol:"admin", vista:"medico", combinada:false, referencia:{ kss:5 }, metricas:["kss"], registros:[],' +
  ' comentarios:[], pvt:[], aptitud:[], operacional:[], turnos:[], config:{}, marca:null, duty:null, ausencias:{}, atajosAdmin:[],' +
  ' visor:null, visorError:null, cuentas:[{ empresa:"Aeroambulancias Silva", combinada:false, tieneHseq:true },' +
  ' { empresa:"Consorcio HELITEC", combinada:false, tieneHseq:true }] };' +
  ' if (ve || vv){ d.rol = ve ? "supervisor" : "admin"; d.vista = vv === "direccion" ? "hseq" : (vv || "medico");' +
  ' d.visor = { empresa: ve, vista: vv || "medico" }; }' +
  ' return d; }';
const p423Responde = (0, eval)('(' + P423_RESP_SRC + ')');

function p423Guardar(){
  const o = {};
  for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); o[k] = localStorage.getItem(k); }
  let ss = null; try { ss = sessionStorage.getItem(K_ADM_OK); } catch(e){}
  return { ls:o, dash:DASH, adm:ADM_PASS, ss:ss, entrada: window._admEntrada };
}
function p423Restaurar(prev){
  /* el almacenamiento PRIMERO: `closePortal` decide si muestra la portada mirando el perfil guardado, y tiene que ver el de la
     suite, no el que dejó el caso. Y el portal se cierra sólo si algo lo abrió (o quedó un panel con sus relojes andando). */
  localStorage.clear();
  Object.keys(prev.ls).forEach(k => { try { localStorage.setItem(k, prev.ls[k]); } catch(e){} });
  const ov = document.getElementById('portalOverlay');
  if ((ov && ov.classList.contains('show')) || DASH){ try { closePortalUI(); } catch(e){} }
  try { portalReponerLoDeEmpresa(); } catch(e){}
  try { if (prev.ss === null) sessionStorage.removeItem(K_ADM_OK); else sessionStorage.setItem(K_ADM_OK, prev.ss); } catch(e){}
  ADM_PASS = prev.adm;
  ['admPanel', 'admBox'].forEach(id => { const e = document.getElementById(id); if (e) e.hidden = true; });
  ['admPass', 'pAdminPass'].forEach(id => { const e = document.getElementById(id); if (e) e.value = ''; });
  ['admErr', 'adminErr'].forEach(id => { const e = document.getElementById(id); if (e) e.textContent = ''; });
  try { DASH = prev.dash; } catch(e){}
  window._admEntrada = prev.entrada;   // la vista de entrada que anota `admEntradaPintar` (H1): la de la suite, no la del caso
  /* los controles que se pintan desde `DASH` (el visor, el flotante del administrador, el botón de gestiones), con el `DASH` que se
     restauró: un caso que sabotea `closePortal` los dejaba a la vista, y P418 medía después la pregunta de «recordar» debajo */
  try { visorPintar(); dashUpdateGestFab(); dashUpdateAdmFab(); } catch(e){}
  try { miRolPintar(); } catch(e){}
  try { syncScrollLock(); } catch(e){}
}
/* `dashRequest`, `fetch` (los cierres de sesión salen por ahí, con `keepalive`), los toasts y `confirm`. `est.auto(p)`, si está,
   contesta al instante; si no, `est.responder` contesta el último pedido. */
function p423Espiar(){
  const o = { req: window.dashRequest, fetch: window.fetch, reloj: window.fetchConReloj, toast: window.showToast, confirm: window.confirm };
  const est = { pedidos: [], toasts: [], cerrados: [], responder: null, auto: null };
  window.dashRequest = p => { est.pedidos.push(Object.assign({}, p)); return new Promise(res => { est.responder = res; if (est.auto) res(est.auto(p)); }); };
  window.fetch = (u, op) => {
    try { const b = JSON.parse((op && op.body) || '{}'); if (b.action === 'sesion_cerrar') est.cerrados.push(b.token); } catch(e){}
    return new Promise(() => {});
  };
  window.fetchConReloj = () => new Promise(() => {});
  window.showToast = m => { est.toasts.push(String(m)); };
  est.restaurar = () => { window.dashRequest = o.req; window.fetch = o.fetch; window.fetchConReloj = o.reloj; window.showToast = o.toast; window.confirm = o.confirm; };
  return est;
}
const p423Espera = (fn, ms) => PRUEBAS.esperarA(fn, ms || 3000);
const p423Adm = p => !!p && p.action === 'supervisor' && p.usuario === '*';
const p423Visor = p => ({ verEmpresa: p.verEmpresa || '', verVista: p.verVista || '' });
/* Los pedidos del PANEL (entrar y cambiar el visor: `action:'supervisor'`). Al abrirse, el panel pide además su actividad
   (`action:'actividad'`, con los mismos parámetros del visor por `dashAuth`): contarlos por posición los mezclaba. */
const p423Panel = e => e.pedidos.filter(p => p.action === 'supervisor');

/* ═══ 1 · EL ARRANQUE ═════════════════════════════════════════════════════════════════════════════════════════════════════ */

PRUEBAS.caso('🔴 P423 · al arrancar, el teléfono con sesión de administrador abre su panel en Dirección; sin esa sesión, abre como siempre', async () => {
  const fuente = await (await fetch('/index.html?p423=' + Date.now())).text();
  /* Lo que se le cambia al HTML, y nada es la lógica que se prueba (lo mismo que en p100):
     · el endpoint apunta a una ruta local muerta, para que nada pueda escribir en producción;
     · el service worker no se registra (desde `document.write` la ruta relativa no resuelve);
     · un `fetch` de mentira, ANTES del script de la app, que anota cada pedido y contesta sólo el del administrador. Y
       `history.pushState` sin efecto: las entradas del iframe suman al historial de la pestaña de la suite (tope de 50,
       `pruebas/LEEME.md`). */
  const ESPIA = '<script>window.__p423 = []; window.__p423Resp = ' + P423_RESP_SRC + ';' +
    ' history.pushState = function(){}; history.back = function(){};' +
    ' window.fetch = function(u, o){ var b = {}; try { b = JSON.parse((o && o.body) || "{}"); } catch(e){} window.__p423.push(b);' +
    ' if (b.action === "supervisor" && b.usuario === "*") return Promise.resolve(new Response(JSON.stringify(window.__p423Resp(b)),' +
    ' { headers: { "Content-Type": "application/json" } }));' +
    ' return new Promise(function(){}); };<\/script>';
  const html = fuente
    .replace(/const SHEETS_DASHBOARD_URL = '[^']*'/, "const SHEETS_DASHBOARD_URL = '/pruebas/_p423-endpoint-inexistente'")
    .replace("if ('serviceWorker' in navigator){", 'if (false){')
    .replace('<head>', '<head>' + ESPIA);
  PRUEBAS.cierto(html.indexOf('_p423-endpoint-inexistente') > 0 && html.indexOf('if (false){') > 0 && html.indexOf('window.__p423 = []') > 0,
    '⚠️ guarda del propio caso · los tres reemplazos entraron (si no, la app del marco apuntaría a PRODUCCIÓN)');
  /* El discriminador de la pieza: el mismo HTML sin la línea que el arranque agrega para el teléfono con perfil. */
  const lineaArranque = '  continuarAlta();\n  admAbrirAlArrancar(true);\n';
  PRUEBAS.igual(html.split(lineaArranque).length, 2, 'guarda · la línea del arranque con perfil está una vez');
  const htmlSin = html.replace(lineaArranque, '  continuarAlta();\n');

  const cons = { items:{} };
  CONSENTIMIENTOS.forEach(c => { cons.items[c.k] = c.v; });
  const base = {};
  base[K_CONSENT] = JSON.stringify(cons);
  base[K_TEXTO] = '1';
  const conRol = Object.assign({}, P423_PERFIL, { rol:'supervisor', rolOrigen:'nomina' });   // la nómina le propone un panel, sin responder
  const sesAdm = JSON.stringify({ usuario:'*', token:P423_TOK });

  async function arrancar(ls, h){
    const marco = document.createElement('iframe');
    marco.style.cssText = 'position:absolute;left:-99999px;top:0;width:390px;height:844px;border:0';
    document.body.appendChild(marco);
    localStorage.clear();
    Object.keys(ls).forEach(k => localStorage.setItem(k, ls[k]));
    const listo = new Promise(res => marco.addEventListener('load', res, { once:true }));
    const d = marco.contentDocument;
    d.open(); d.write(h || html); d.close();
    await listo;
    return marco;
  }
  async function mirar(ls, h, esperarPanel){
    const m = await arrancar(ls, h);
    try {
      const w = m.contentWindow;
      if (esperarPanel) await p423Espera(() => !!w.eval('typeof DASH !== "undefined" && DASH ? 1 : 0'), 3000);
      const adm = w.__p423.filter(p423Adm);
      return {
        complete: w.eval('_complete'),
        portal: w.document.getElementById('portalOverlay').classList.contains('show'),
        panel: w.document.getElementById('portalDash').style.display !== 'none',
        rolOv: w.document.getElementById('rolOv').classList.contains('show'),
        consent: w.document.getElementById('consent').classList.contains('show'),
        splash: w.document.getElementById('splashOv').classList.contains('show'),
        pedidos: adm.length,
        visor: adm[0] ? p423Visor(adm[0]) : null,
        conToken: !!adm[0] && adm[0].pass === P423_TOK && !('recordar' in adm[0]),
        dashVisor: w.eval('typeof DASH !== "undefined" && DASH && DASH.visor ? JSON.stringify(DASH.visor) : ""'),
        scope: (w.document.getElementById('dashScope') || {}).textContent || ''
      };
    } finally { m.remove(); }
  }

  const prev = p423Guardar();
  let A, B, C, D, E, F;
  try {
    /* A · el teléfono de Rafael: su perfil completo, la nómina le propone un panel, y la sesión de administrador guardada */
    const lsA = Object.assign({}, base); lsA[K_PROFILE] = JSON.stringify(conRol); lsA[K_DASH_CREDS_ADM] = sesAdm;
    A = await mirar(lsA, null, true);
    /* B · el mismo teléfono SIN la sesión de administrador (control) */
    const lsB = Object.assign({}, base); lsB[K_PROFILE] = JSON.stringify(conRol);
    B = await mirar(lsB, null, false);
    /* C · un teléfono sólo de administrador, sin perfil */
    const lsC = Object.assign({}, base); lsC[K_DASH_CREDS_ADM] = sesAdm;
    C = await mirar(lsC, null, true);
    /* D · con una vista elegida antes en el visor */
    const lsD = Object.assign({}, lsA); lsD[K_ADM_VISOR] = JSON.stringify({ empresa:'Consorcio HELITEC', vista:'supervisor' });
    D = await mirar(lsD, null, true);
    /* E · sin el consentimiento firmado: va primero */
    const lsE = Object.assign({}, lsA); delete lsE[K_CONSENT];
    E = await mirar(lsE, null, false);
    /* F · ⚠️ discriminador: el arranque sin la línea de P423 */
    F = await mirar(lsA, htmlSin, false);
  } finally { p423Restaurar(prev); }

  PRUEBAS.cierto(A.complete, 'precondición · A arranca con el perfil completo');
  PRUEBAS.cierto(A.portal && A.panel && A.pedidos === 1 && A.conToken,
    '🔴 con perfil y sesión de administrador, el panel de administrador se abre solo, con el token y sin volver a pedir la sesión');
  PRUEBAS.igual(A.visor, { verEmpresa: P423_EMP, verVista: 'direccion' },
    '🔴 la primera vez, en la empresa de su perfil · Dirección (sin nombres), no en «Todas · Servicio médico»');
  PRUEBAS.igual(A.dashVisor, JSON.stringify({ empresa: P423_EMP, vista: 'direccion' }), 'y el panel queda en esa vista (`DASH.visor`)');
  PRUEBAS.cierto(A.scope.indexOf(P423_EMP) >= 0, 'con la empresa en el rótulo, como la pinta `visorCambiar`');
  PRUEBAS.falso(A.rolOv, '🔴 y sin el ofrecimiento obligatorio de rol, que ya ve por el visor');
  PRUEBAS.cierto(!B.portal && B.pedidos === 0, 'sin la sesión de administrador, nada de esto: abre su inicio (control)');
  PRUEBAS.cierto(B.rolOv, '⚠️ y ahí SÍ se le ofrece el rol (P170b): lo que lo frenaba en A era la sesión de administrador');
  PRUEBAS.cierto(C.portal && C.panel && !C.splash && C.pedidos === 1 && C.conToken,
    'sin perfil, entra directo como administrador (lo que hacía tocar «Administrador» en la portada), sin la portada');
  PRUEBAS.igual(C.visor, { verEmpresa: '', verVista: 'direccion' }, 'y sin perfil del que sacar la empresa, en «Todas las empresas · Dirección»');
  PRUEBAS.igual(D.visor, { verEmpresa: 'Consorcio HELITEC', verVista: 'supervisor' }, '🔴 con una vista elegida antes, entra en ésa');
  PRUEBAS.cierto(E.consent && !E.portal && E.pedidos === 0, 'sin el consentimiento firmado, va primero el consentimiento y el panel no se abre');
  PRUEBAS.cierto(!F.portal && F.pedidos === 0,
    '⚠️ discriminador · sin la línea del arranque, el teléfono con perfil y sesión de administrador abría su inicio');
});

/* ═══ 2 · EL VISOR RECUERDA LO ELEGIDO ════════════════════════════════════════════════════════════════════════════════════ */

PRUEBAS.caso('🔴 P423 · el visor recuerda la última empresa y vista que se eligió, y las cuatro entradas del administrador la usan', async () => {
  const prev = p423Guardar(), e = p423Espiar();
  try {
    localStorage.removeItem(K_ADM_VISOR);
    localStorage.setItem(K_DASH_CREDS_ADM, JSON.stringify({ usuario:'*', token:P423_TOK }));
    setProfile(Object.assign({}, P423_PERFIL));
    e.auto = p423Responde;
    /* entra (portada → «Administrador», con la sesión guardada) */
    splashAdmin();
    await p423Espera(() => !!DASH && !!DASH.visor);
    PRUEBAS.igual(p423Visor(p423Panel(e)[0]), { verEmpresa: P423_EMP, verVista: 'direccion' }, 'precondición · la primera vez, su empresa · Dirección');
    PRUEBAS.igual(localStorage.getItem(K_ADM_VISOR), null, 'entrar no es elegir: no se guarda nada todavía');
    /* elige HELITEC · Supervisor en el visor */
    document.getElementById('visorEmpresa').value = 'Consorcio HELITEC';
    document.getElementById('visorVista').value = 'supervisor';
    visorCambiar();
    await p423Espera(() => !!DASH && !!DASH.visor && DASH.visor.empresa === 'Consorcio HELITEC');
    PRUEBAS.igual(JSON.parse(localStorage.getItem(K_ADM_VISOR) || 'null'), { empresa: 'Consorcio HELITEC', vista: 'supervisor' },
      '🔴 lo elegido queda guardado en el teléfono, como lo confirmó el servidor');
    /* sale y vuelve a entrar, por las otras puertas */
    closePortalUI();
    toggleAdminLogin();                                        // el selector → «Administrador / Desarrollador»
    await p423Espera(() => p423Panel(e).length >= 3 && !!DASH);
    PRUEBAS.igual(p423Visor(p423Panel(e)[2]), { verEmpresa: 'Consorcio HELITEC', verVista: 'supervisor' },
      '🔴 al volver a entrar, entra en la última vista elegida');
    /* «← Todas las empresas» también es elegir */
    visorVolverTodas();
    await p423Espera(() => !!DASH && !DASH.visor && p423Panel(e).length >= 4);
    PRUEBAS.igual(JSON.parse(localStorage.getItem(K_ADM_VISOR) || 'null'), { empresa: '', vista: 'medico' },
      'volver a «Todas las empresas · Servicio médico» también queda recordado (es lo que eligió)');
    closePortalUI();
    splashAdmin();
    await p423Espera(() => p423Panel(e).length >= 5 && !!DASH);
    PRUEBAS.igual(p423Visor(p423Panel(e)[4]), { verEmpresa: '', verVista: '' },
      'y la próxima entrada es el administrador de siempre, sin visor · secuencia: ' + JSON.stringify(p423Panel(e).map(p423Visor)));
    /* lo que el servidor NO abrió no se guarda */
    const antes = localStorage.getItem(K_ADM_VISOR);
    e.auto = p => Object.assign(p423Responde({}), { visorError: 'empresa' });
    document.getElementById('visorEmpresa').value = 'Consorcio HELITEC';
    document.getElementById('visorVista').value = 'direccion';
    visorCambiar();
    await p423Espera(() => p423Panel(e).length >= 6 && e.toasts.indexOf(t('ts_visor_empresa_no')) >= 0);
    await new Promise(r => setTimeout(r, 30));
    PRUEBAS.igual(localStorage.getItem(K_ADM_VISOR), antes, 'con `visorError` (el servidor siguió como administrador) no se guarda: no es una elección');
    /* ⚠️ discriminador · `visorCambiar` sin la línea que guarda */
    e.auto = p423Responde;
    localStorage.removeItem(K_ADM_VISOR);
    const src = visorCambiar.toString(), linea = "if (!(opc && opc.noRecordar)) admVisorRecordar(d, params);";   // P431 · con su condición: sin ella, sacar sólo la llamada deja un `if` colgado
    PRUEBAS.igual(src.split(linea).length, 2, 'guarda · la línea que guarda está una vez en `visorCambiar`');
    const vieja = (0, eval)('(' + src.replace(linea, '') + ')');
    document.getElementById('visorEmpresa').value = 'Consorcio HELITEC';
    document.getElementById('visorVista').value = 'supervisor';
    vieja();
    await p423Espera(() => !!DASH && !!DASH.visor && DASH.visor.empresa === 'Consorcio HELITEC');
    PRUEBAS.igual(localStorage.getItem(K_ADM_VISOR), null, '⚠️ discriminador · sin esa línea, el visor no recordaba nada');
  } finally { e.restaurar(); p423Restaurar(prev); }
});

PRUEBAS.caso('🔒 P423 · sólo se recuerda lo del administrador maestro, y se olvida al cerrar sesión o la de administrador', async () => {
  const prev = p423Guardar(), e = p423Espiar();
  try {
    /* R19 · el arranque y las entradas sólo usan la vista recordada con la sesión de la cuenta `*` (`admSesionGuardada`). Un
       administrador de fila entra con la ranura de empresa: lo que eligiera no puede quedar como la vista del maestro. */
    localStorage.removeItem(K_ADM_VISOR);
    admVisorRecordar(p423Responde({ verEmpresa:'Consorcio HELITEC', verVista:'supervisor' }), { usuario:'Consorcio HELITEC' });
    PRUEBAS.igual(localStorage.getItem(K_ADM_VISOR), null, 'con otra cuenta (administrador de fila), no se guarda');
    admVisorRecordar(p423Responde({ verEmpresa:'Consorcio HELITEC', verVista:'supervisor' }), { usuario:'*' });
    PRUEBAS.cierto(!!localStorage.getItem(K_ADM_VISOR), 'con la cuenta `*`, sí (control)');
    PRUEBAS.cierto(sesionClavesBorrar().indexOf(K_ADM_VISOR) >= 0, '«Cerrar sesión» se lo lleva (es del administrador que usó el teléfono)');
    /* K07 · es de la capa del TELÉFONO (`sesionClavesTelefono`): «Borrar este teléfono» se la lleva; un cambio de persona, no */
    PRUEBAS.cierto(sesionClavesTelefono().indexOf(K_ADM_VISOR) >= 0 && sesionClavesPersona().indexOf(K_ADM_VISOR) < 0, 'K07 · y es del teléfono: otra persona que entra no se la lleva');
    localStorage.setItem(K_DASH_CREDS_ADM, JSON.stringify({ usuario:'*', token:P423_TOK }));
    window.confirm = () => true;
    admCerrarSesion(null);
    PRUEBAS.igual([localStorage.getItem(K_ADM_VISOR), localStorage.getItem(K_DASH_CREDS_ADM)], [null, null],
      '«Cerrar sesión de administrador» retira la sesión y la vista recordada');
  } finally { e.restaurar(); p423Restaurar(prev); }
});

PRUEBAS.caso('🔴 P423 · si la empresa recordada ya no existe, se entra a «Todas · Dirección», no al panel con nombres', async () => {
  /* El .gs, con un `verEmpresa` que no está en `Accesos`, NO falla: sigue como administrador («Todas · Servicio médico», con
     nombres) y marca `visorError:"empresa"` (`accesoPanel_`). Sin el reintento, eso era lo que se veía al abrir la app. */
  const prev = p423Guardar(), e = p423Espiar();
  const fallaConEmpresa = p => p.verEmpresa ? Object.assign(p423Responde({}), { visorError: 'empresa' }) : p423Responde(p);
  try {
    localStorage.setItem(K_DASH_CREDS_ADM, JSON.stringify({ usuario:'*', token:P423_TOK }));
    localStorage.setItem(K_ADM_VISOR, JSON.stringify({ empresa:'Empresa Que Ya No Está', vista:'supervisor' }));
    setProfile(Object.assign({}, P423_PERFIL));
    e.auto = fallaConEmpresa;
    splashAdmin();
    await p423Espera(() => p423Panel(e).length >= 2 && !!DASH && !!DASH.visor);
    PRUEBAS.igual(p423Panel(e).map(p423Visor), [{ verEmpresa:'Empresa Que Ya No Está', verVista:'supervisor' }, { verEmpresa:'', verVista:'direccion' }],
      '🔴 el segundo pedido va sin empresa, a Dirección');
    PRUEBAS.igual(JSON.stringify(DASH.visor), JSON.stringify({ empresa:'', vista:'direccion' }), 'y el panel queda en «Todas las empresas · Dirección»');
    PRUEBAS.igual(JSON.parse(localStorage.getItem(K_ADM_VISOR) || 'null'), { empresa:'', vista:'direccion' },
      'la que ya no sirve se reemplaza por la que se abrió, «Todas las empresas · Dirección»');
    PRUEBAS.cierto(e.toasts.indexOf(t('ts_visor_empresa_no')) >= 0, 'y se avisa');
    /* lo mismo entrando con la contraseña, y SIN nada recordado: la que no sirve es la empresa del PERFIL (la vista por defecto), por
       ejemplo una empresa sin cuenta en `Accesos`. Sin sesión guardada, la que devuelve el servidor sirve para el reintento. */
    closePortalUI();
    localStorage.removeItem(K_DASH_CREDS_ADM);
    localStorage.removeItem(K_ADM_VISOR);
    e.pedidos.length = 0; e.toasts.length = 0;
    e.auto = p => Object.assign(fallaConEmpresa(p), p.recordar === '1' ? { sesion: P423_TOK } : {});
    splashAdmin();
    document.getElementById('pAdminPass').value = 'una-clave';
    portalLoginAdmin(document.querySelector('#adminBox .save-btn'));
    await p423Espera(() => p423Panel(e).length >= 2 && !!DASH && !!DASH.visor);
    const pl = p423Panel(e);
    PRUEBAS.cierto(pl[0].recordar === '1' && pl[0].pass === 'una-clave' && pl[0].verEmpresa === P423_EMP,
      'con la contraseña, la primera vez pide su empresa · Dirección y la sesión');
    PRUEBAS.cierto(pl.length === 2 && pl[1].pass === P423_TOK && !pl[1].verEmpresa && pl[1].verVista === 'direccion',
      'y el reintento va con el token recién guardado, sin volver a mandar la contraseña');
    /* 🔴 y la PRÓXIMA apertura va directo. El perfil sigue diciendo la misma empresa: sin recordar la caída, cada apertura de la app
       repetía el aviso y los dos pedidos. */
    PRUEBAS.igual(JSON.parse(localStorage.getItem(K_ADM_VISOR) || 'null'), { empresa:'', vista:'direccion' }, 'la caída queda recordada');
    closePortalUI();
    e.pedidos.length = 0; e.toasts.length = 0;
    splashAdmin();
    await p423Espera(() => p423Panel(e).length >= 1 && !!DASH && !!DASH.visor);
    await new Promise(r => setTimeout(r, 30));
    PRUEBAS.igual(p423Panel(e).map(p423Visor), [{ verEmpresa:'', verVista:'direccion' }], '🔴 la apertura siguiente pide «Todas · Dirección», una sola vez');
    PRUEBAS.igual(e.toasts.filter(x => x === t('ts_visor_empresa_no')).length, 0, '🔴 y no vuelve a avisar');
    /* ⚠️ discriminador · `portalAutoLoginSupervisor` sin la línea que recuerda la caída */
    closePortalUI();
    localStorage.removeItem(K_ADM_VISOR);
    e.pedidos.length = 0; e.toasts.length = 0;
    const srcA = portalAutoLoginSupervisor.toString(), lineaA = 'if (opc && opc.todas && !pestana) admVisorRecordar(d, params);';   // P431 · `!pestana`: la caída de una pestaña no se recuerda
    PRUEBAS.igual(srcA.split(lineaA).length, 2, 'guarda · la línea que recuerda la caída está una vez');
    const oAuto = window.portalAutoLoginSupervisor;
    window.portalAutoLoginSupervisor = (0, eval)('(' + srcA.replace(lineaA, '') + ')');
    try {
      splashAdmin();                                   // con el token guardado entra por `portalAutoLoginSupervisor`
      await p423Espera(() => p423Panel(e).length >= 2 && !!DASH && !!DASH.visor);
      closePortalUI();
      e.pedidos.length = 0; e.toasts.length = 0;
      splashAdmin();
      await p423Espera(() => p423Panel(e).length >= 2 && !!DASH && !!DASH.visor);
      PRUEBAS.cierto(p423Panel(e).length === 2 && e.toasts.indexOf(t('ts_visor_empresa_no')) >= 0,
        '⚠️ discriminador · sin esa línea, cada apertura volvía a pedir dos veces y a avisar');
    } finally { window.portalAutoLoginSupervisor = oAuto; }
    /* ⚠️ discriminador */
    closePortalUI();
    localStorage.setItem(K_DASH_CREDS_ADM, JSON.stringify({ usuario:'*', token:P423_TOK }));
    localStorage.setItem(K_ADM_VISOR, JSON.stringify({ empresa:'Empresa Que Ya No Está', vista:'supervisor' }));
    e.pedidos.length = 0; e.auto = fallaConEmpresa;
    const oFall = window.admEntradaFallida;
    window.admEntradaFallida = () => false;
    try {
      splashAdmin();
      await p423Espera(() => p423Panel(e).length >= 1 && !!DASH);
      await new Promise(r => setTimeout(r, 30));
      PRUEBAS.cierto(p423Panel(e).length === 1 && !DASH.visor && DASH.rol === 'admin',
        '⚠️ discriminador · sin el reintento, quedaba en el panel del administrador de siempre, con nombres');
    } finally { window.admEntradaFallida = oFall; }
  } finally { e.restaurar(); p423Restaurar(prev); }
});

/* ═══ 3 · MÁS → VER COMO ADMINISTRADOR ════════════════════════════════════════════════════════════════════════════════════ */

PRUEBAS.caso('🔴 P423 · «Ver como administrador» entra con la sesión guardada, y la contraseña escrita ahí la deja guardada', async () => {
  const prev = p423Guardar(), e = p423Espiar();
  const vista = () => ({ panel: !document.getElementById('admPanel').hidden, caja: !document.getElementById('admBox').hidden });
  try {
    try { sessionStorage.removeItem(K_ADM_OK); } catch(x){}
    ADM_PASS = '';
    /* con el token en el teléfono y sin la marca de la pestaña (el iPhone la borra al cerrar la app) */
    localStorage.setItem(K_DASH_CREDS_ADM, JSON.stringify({ usuario:'*', token:P423_TOK }));
    ['admPanel', 'admBox'].forEach(id => { document.getElementById(id).hidden = true; });
    admToggle();
    PRUEBAS.igual(vista(), { panel: true, caja: false }, '🔴 con la sesión guardada abre el simulador directo, sin pedir la contraseña');
    /* ⚠️ discriminador · la puerta de antes miraba sólo la pestaña */
    ['admPanel', 'admBox'].forEach(id => { document.getElementById(id).hidden = true; });
    const oEs = window.admEsAdmin;
    window.admEsAdmin = function(){ try { return sessionStorage.getItem(K_ADM_OK) === '1'; } catch(x){ return false; } };
    try { admToggle(); } finally { window.admEsAdmin = oEs; }
    PRUEBAS.igual(vista(), { panel: false, caja: true }, '⚠️ discriminador · con la puerta de antes, pedía la contraseña aunque el token estuviera');
    /* sin token: la caja, como siempre (control) */
    localStorage.removeItem(K_DASH_CREDS_ADM);
    ['admPanel', 'admBox'].forEach(id => { document.getElementById(id).hidden = true; });
    admToggle();
    PRUEBAS.igual(vista(), { panel: false, caja: true }, 'sin sesión guardada, pide la contraseña (control)');
    /* escribirla ahí pide la sesión y la guarda (como la portada) */
    document.getElementById('admPass').value = 'una-clave';
    e.auto = p => Object.assign(p423Responde({}), { sesion: P423_TOK });
    admEntrar(document.querySelector('#admBox .save-btn'));
    await p423Espera(() => !!admSesionGuardada());
    PRUEBAS.cierto(p423Adm(e.pedidos[0]) && e.pedidos[0].recordar === '1', '🔴 la contraseña de «Más» pide la sesión al servidor (recordar:1)');
    PRUEBAS.igual(JSON.parse(localStorage.getItem(K_DASH_CREDS_ADM) || 'null'), { usuario:'*', token:P423_TOK },
      '🔴 y la guarda: desde ahora el teléfono abre como administrador (nunca se guarda la contraseña)');
    PRUEBAS.igual(ADM_PASS, '', 'la contraseña no queda en memoria: los pedidos siguen con el token');
    PRUEBAS.igual(vista(), { panel: true, caja: false }, 'y abre el simulador');
    /* sin sesión en la respuesta, como antes: la contraseña en memoria, sólo para esta pestaña */
    localStorage.removeItem(K_DASH_CREDS_ADM); ADM_PASS = '';
    ['admPanel', 'admBox'].forEach(id => { document.getElementById(id).hidden = true; });
    document.getElementById('admBox').hidden = false;
    document.getElementById('admPass').value = 'una-clave';
    e.auto = p => p423Responde({});
    admEntrar(document.querySelector('#admBox .save-btn'));
    await p423Espera(() => ADM_PASS === 'una-clave');
    PRUEBAS.igual(localStorage.getItem(K_DASH_CREDS_ADM), null, 'si el servidor no emitió la sesión, no se guarda nada (control)');
  } finally { e.restaurar(); p423Restaurar(prev); }
});

PRUEBAS.caso('🔒 P423 · los dos «Cerrar sesión de administrador» retiran lo mismo: la sesión, la marca de la pestaña y la vista', async () => {
  /* El de «Más» (`admSalir`) borraba sólo la marca de la pestaña: con P423 la sesión guardada abre «Ver como…», así que tocarlo no
     habría cerrado nada. Y el del visor (`admCerrarSesion`) dejaba viva la contraseña escrita en «Más». Los dos pasan por
     `admRetirar`, y con la confirmación de siempre (R8). */
  const prev = p423Guardar(), e = p423Espiar();
  const sembrar = () => {
    localStorage.setItem(K_DASH_CREDS_ADM, JSON.stringify({ usuario:'*', token:P423_TOK }));
    localStorage.setItem(K_ADM_VISOR, JSON.stringify({ empresa:'', vista:'direccion' }));
    try { sessionStorage.setItem(K_ADM_OK, '1'); } catch(x){}
    ADM_PASS = 'una-clave';
  };
  const queda = () => ({ token: !!localStorage.getItem(K_DASH_CREDS_ADM), vista: !!localStorage.getItem(K_ADM_VISOR),
                         marca: (function(){ try { return sessionStorage.getItem(K_ADM_OK) === '1'; } catch(x){ return false; } })(), pass: ADM_PASS !== '' });
  try {
    sembrar();
    window.confirm = () => false;
    admSalir();
    PRUEBAS.igual(queda(), { token: true, vista: true, marca: true, pass: true }, 'el de «Más», cancelado: no retira nada (R8)');
    window.confirm = () => true;
    admSalir();
    PRUEBAS.igual(queda(), { token: false, vista: false, marca: false, pass: false }, '🔒 el de «Más», confirmado: retira todo');
    PRUEBAS.igual(e.cerrados, [P423_TOK], '🔒 y la sesión se cierra también en el servidor (P422)');
    PRUEBAS.igual(document.getElementById('admPanel').hidden, true, 'y el simulador se cierra');
    e.cerrados.length = 0;
    sembrar();
    admCerrarSesion(null);
    PRUEBAS.igual(queda(), { token: false, vista: false, marca: false, pass: false }, '🔒 el del visor retira lo mismo (antes dejaba viva la contraseña de «Más»)');
    PRUEBAS.igual(e.cerrados, [P423_TOK], 'y cierra la misma sesión en el servidor');
    /* sin sesión guardada, el de «Más» sale como siempre, sin preguntar */
    try { localStorage.removeItem(K_DASH_CREDS_ADM); sessionStorage.setItem(K_ADM_OK, '1'); } catch(x){}
    ADM_PASS = 'una-clave';
    let pregunto = false; window.confirm = () => { pregunto = true; return true; };
    admSalir();
    PRUEBAS.cierto(!pregunto && !queda().marca && !queda().pass, 'sin sesión guardada, sale sin preguntar (no hay nada que el servidor tenga que cerrar)');
    /* ⚠️ discriminador · el `admSalir` de antes */
    sembrar();
    const viejo = function(){ try { sessionStorage.removeItem(K_ADM_OK); } catch(x){} ADM_PASS = ''; };
    viejo();
    PRUEBAS.cierto(queda().token, '⚠️ discriminador · el de antes dejaba la sesión guardada (y con P423, «Ver como…» seguía abriendo)');
  } finally { e.restaurar(); p423Restaurar(prev); }
});

/* ═══ 4 · «MI ACCESO AL PANEL» ════════════════════════════════════════════════════════════════════════════════════════════ */

PRUEBAS.caso('P423 · con sesión de administrador no aparece «Mi acceso al panel», y vuelve al retirarla', async () => {
  const prev = p423Guardar(), e = p423Espiar();
  const visible = () => document.getElementById('miRolBtn').style.display !== 'none';
  try {
    localStorage.removeItem(K_DASH_CREDS_ADM);
    setProfile(Object.assign({}, P423_PERFIL, { rol:'supervisor', rolOrigen:'nomina' }));   // la nómina le propone un panel
    miRolPintar();
    PRUEBAS.cierto(visible(), 'precondición · con un panel propuesto y sin administrador, la fila está');
    document.getElementById('admPass').value = 'una-clave';
    e.auto = p => Object.assign(p423Responde({}), { sesion: P423_TOK });
    admEntrar(document.querySelector('#admBox .save-btn'));
    await p423Espera(() => !!admSesionGuardada());
    PRUEBAS.falso(visible(), '🔴 al guardar la sesión de administrador, la fila se va: ese panel ya lo ve por el visor');
    window.confirm = () => true;
    admSalir();
    PRUEBAS.cierto(visible(), 'y al cerrar la sesión de administrador vuelve (nada quedó marcado)');
  } finally { e.restaurar(); p423Restaurar(prev); }
});

/* ═══ 5 · EL LLAVERO DEL TELÉFONO ═════════════════════════════════════════════════════════════════════════════════════════ */

PRUEBAS.caso('P423 · las dos contraseñas de administrador están en un formulario con usuario, para que el teléfono las guarde como una', async () => {
  /* Lo que se mide es lo que el gestor necesita ver (la convención de `portalCreds`, s4b): un <form> que se envía, un campo de
     usuario y uno de contraseña con su `autocomplete`. Que el iPhone ofrezca guardarla no se puede medir acá: sin probar en un iPhone. */
  const forms = ['pAdminPass', 'admPass'].map(id => {
    const pw = document.getElementById(id), f = pw && pw.form;
    const us = f && f.querySelector('input[autocomplete="username"]');
    return { form: !!f, pw: pw.getAttribute('autocomplete'), usuario: us ? us.value : null,
             submit: !!(f && f.querySelector('button.save-btn[type="submit"]')), fijo: !!(us && us.hasAttribute('data-fijo')) };
  });
  PRUEBAS.igual(forms, [{ form:true, pw:'current-password', usuario:'Administrador', submit:true, fijo:true },
                        { form:true, pw:'current-password', usuario:'Administrador', submit:true, fijo:true }],
    '🔴 los dos campos: en un <form>, `current-password`, el mismo usuario fijo y un botón que envía');
  /* enviar el formulario (la tecla Intro, el botón) llama a lo mismo que el botón de antes */
  const prev = p423Guardar(), e = p423Espiar();
  try {
    localStorage.removeItem(K_DASH_CREDS_ADM);
    splashAdmin();
    document.getElementById('pAdminPass').value = 'una-clave';
    document.getElementById('adminForm').requestSubmit();
    PRUEBAS.cierto(p423Adm(e.pedidos[0]) && e.pedidos[0].pass === 'una-clave' && e.pedidos[0].recordar === '1', 'enviar el de la portada entra como administrador');
    document.getElementById('admBox').hidden = false;
    document.getElementById('admPass').value = 'otra-clave';
    document.getElementById('admForm').requestSubmit();
    PRUEBAS.cierto(p423Adm(e.pedidos[1]) && e.pedidos[1].pass === 'otra-clave', 'y el de «Más», también');
    /* el usuario fijo no cuenta como algo escrito: si contara, la app no se actualizaría nunca con el portal abierto. Los otros
       campos del portal se vacían para medir sólo éste (el usuario de empresa se precarga por el camino normal). */
    const otros = ['pAdminPass', 'pEmpresa', 'pPass'].map(id => document.getElementById(id)).filter(Boolean);
    const valores = otros.map(el => el.value);
    otros.forEach(el => { el.value = ''; });
    const us = document.querySelector('#adminForm input[autocomplete="username"]');
    try {
      PRUEBAS.cierto(document.getElementById('portalOverlay').classList.contains('show'), 'precondición · el portal está abierto');
      PRUEBAS.falso(appOcupada(), '🔴 con el portal abierto y nada escrito, la app no está «ocupada» (se puede actualizar)');
      us.removeAttribute('data-fijo');
      PRUEBAS.cierto(appOcupada(), '⚠️ discriminador · sin la marca, el usuario oculto frenaba la actualización');
    } finally { us.setAttribute('data-fijo', '1'); otros.forEach((el, i) => { el.value = valores[i]; }); }
  } finally { e.restaurar(); p423Restaurar(prev); }
});

/* ═══ 6 · EL CAMINO DE VUELTA ═════════════════════════════════════════════════════════════════════════════════════════════ */

PRUEBAS.caso('P423 · cerrado el panel, se vuelve con «Estadísticas» → «Administrador / Desarrollador», sin escribir la contraseña', async () => {
  /* En el iPhone la app casi siempre vuelve del fondo sin arrancar de nuevo: el panel se abre solo nada más en un arranque. Con
     los paneles que le da la nómina (la fila de Rafael tiene los cuatro roles, informe de F130), «Estadísticas» abre el selector
     (`abrirDestinoEstadisticas` → `openPortal` → `openPortalGate`, porque hay más de uno), y su botón fijo «Administrador /
     Desarrollador» (`toggleAdminLogin`) entra con la sesión guardada, en la última vista. */
  const prev = p423Guardar(), e = p423Espiar();
  try {
    [K_DASH_CREDS, K_DASH_CREDS_MED, K_DASH_CREDS_HSEQ].forEach(k => localStorage.removeItem(k));   // sin paneles de empresa recordados
    localStorage.setItem(K_DASH_CREDS_ADM, JSON.stringify({ usuario:'*', token:P423_TOK }));
    localStorage.setItem(K_ADM_VISOR, JSON.stringify({ empresa:'Consorcio HELITEC', vista:'supervisor' }));
    setProfile(Object.assign({}, P423_PERFIL, { rolesNomina: ['supervisor', 'medico', 'hseq'] }));
    e.auto = p423Responde;
    abrirDestinoEstadisticas();
    const gate = document.getElementById('portalGate'), sep = document.getElementById('adminSep');
    PRUEBAS.cierto(document.getElementById('portalOverlay').classList.contains('show') && gate.style.display !== 'none',
      'precondición · «Estadísticas» abre el selector (tres paneles en la nómina)');
    PRUEBAS.igual(p423Panel(e).length, 0, 'y no entra solo a ningún panel');
    const btn = sep && sep.querySelector('.admin-toggle');
    PRUEBAS.cierto(!!btn && gate.contains(sep) && getComputedStyle(sep).display !== 'none' && getComputedStyle(btn).display !== 'none',
      '«Administrador / Desarrollador» está a la vista en el selector');
    btn.click();
    await p423Espera(() => p423Panel(e).length >= 1 && !!DASH && !!DASH.visor);
    const p0 = p423Panel(e)[0];
    PRUEBAS.cierto(p423Adm(p0) && p0.pass === P423_TOK, '🔴 un toque más: entra con la sesión guardada, sin pedir la contraseña');
    PRUEBAS.igual(p423Visor(p0), { verEmpresa:'Consorcio HELITEC', verVista:'supervisor' }, '🔴 y en la última vista que eligió');
    /* CONTROL · sin la sesión guardada, el mismo toque abre la caja de la contraseña y no pide nada */
    closePortalUI();
    localStorage.removeItem(K_DASH_CREDS_ADM);
    e.pedidos.length = 0;
    abrirDestinoEstadisticas();
    document.querySelector('#adminSep .admin-toggle').click();
    PRUEBAS.cierto(p423Panel(e).length === 0 && document.getElementById('adminBox').style.display !== 'none',
      'sin la sesión guardada, el mismo toque pide la contraseña (control)');
  } finally {
    try { document.getElementById('adminBox').style.display = 'none'; } catch(x){}
    e.restaurar(); p423Restaurar(prev);
  }
});

/* ═══ 7 · LO QUE ENCONTRÓ EL VERIFICADOR (2026-12-22) ═════════════════════════════════════════════════════════════════════ */

/* `navPush`/`navConsumir` sin efecto, como en p309: las entradas suman al historial de la pestaña de la suite (tope de 50). Se
   restauran DESPUÉS de `p423Restaurar`, que cierra el portal: con el `navConsumir` real, ese cierre haría un `history.back()` de
   una entrada que nadie apiló. */
function p423SinHistorial(){
  const np = window.navPush, nc = window.navConsumir;
  window.navPush = () => {}; window.navConsumir = () => {};
  return () => { window.navPush = np; window.navConsumir = nc; };
}
/* Reemplaza una función de la app por su propia fuente con cambios, como `p386Sabotear`. Falla en voz alta si el cambio no aplica:
   un sabotaje que no reemplaza nada es un discriminador que mide su propio no-op. */
function p423Sabotear(nombre, pares){
  const orig = window[nombre];
  if (typeof orig !== 'function') throw new Error('p423: no existe la función ' + nombre);
  let src = orig.toString();
  pares.forEach(par => {
    const n = src.split(par[0]).length - 1;
    if (n !== 1) throw new Error('p423: el sabotaje de ' + nombre + ' no aplica: «' + par[0].slice(0, 80) + '» aparece ' + n + ' veces');
    src = src.replace(par[0], () => par[1]);
  });
  (0, eval)(src);
  if (window[nombre] === orig) throw new Error('p423: el sabotaje de ' + nombre + ' no reemplazó la función');
  return () => { window[nombre] = orig; };
}
/* El teléfono de Rafael al abrir: perfil completo, consentimiento firmado y la sesión de administrador guardada. */
function p423TelefonoDelAdmin(visor){
  const cons = { items:{} };
  CONSENTIMIENTOS.forEach(c => { cons.items[c.k] = c.v; });
  localStorage.setItem(K_CONSENT, JSON.stringify(cons));
  localStorage.setItem(K_TEXTO, '1');
  setProfile(Object.assign({}, P423_PERFIL));
  localStorage.setItem(K_DASH_CREDS_ADM, JSON.stringify({ usuario:'*', token:P423_TOK }));
  if (visor) localStorage.setItem(K_ADM_VISOR, JSON.stringify(visor)); else localStorage.removeItem(K_ADM_VISOR);
}
const p423Tic = ms => new Promise(res => setTimeout(res, ms || 60));

PRUEBAS.caso('🔒 P423 · verificador H1 · «atrás» desde la vista de entrada sale; desde otra, vuelve a la de entrada: nunca a la de los nombres de todas las empresas', async () => {
  /* R19 · lo decide `dashAtras` con `admEnEntrada`, contra la vista que anotó `admEntradaPintar`. Al gesto llegan la ← de la cabecera
     (`portalBackToGate`) y el «atrás» del teléfono (`silvaAtras`), los dos por `dashAtras`. Antes de P423 la entrada era la casa,
     «Todas · Servicio médico», y volver a la casa (`visorVolverTodas`, P386 · D9) era volver al principio. Con la entrada nueva, un
     «atrás» llevaba a los nombres de todas las empresas, y `visorCambiar` la guardaba para cada apertura siguiente. */
  const medir = async (sab) => {
    const prev = p423Guardar(), e = p423Espiar(), hist = p423SinHistorial();
    const volver = sab ? p423Sabotear('dashAtras', sab) : null;
    const r = {};
    try {
      p423TelefonoDelAdmin(null);
      e.auto = p423Responde;
      PRUEBAS.cierto(admAbrirAlArrancar(true), 'guarda · el arranque abrió el panel');
      await p423Espera(() => p423Panel(e).length >= 1 && !!DASH && !!DASH.visor);
      r.entrada = p423Visor(p423Panel(e)[0]);
      const flecha = () => (document.getElementById('portalBackBtn') || {}).style.display !== 'none';
      r.flechaEnEntrada = flecha();
      /* 1 · en la vista de entrada */
      const n0 = p423Panel(e).length;
      r.atrasEnEntrada = dashAtras();
      await p423Tic();
      r.pidioEnEntrada = p423Panel(e).slice(n0).map(p423Visor);
      r.guardadoTras1 = localStorage.getItem(K_ADM_VISOR);
      /* 2 · otra vista, elegida con el visor */
      const antes = DASH;
      document.getElementById('visorEmpresa').value = 'Consorcio HELITEC';
      document.getElementById('visorVista').value = 'supervisor';
      visorCambiar();
      await p423Espera(() => DASH !== antes && !!DASH && !!DASH.visor && DASH.visor.empresa === 'Consorcio HELITEC');
      r.flechaEnOtra = flecha();
      const n1 = p423Panel(e).length, antes2 = DASH;
      for (let k = 0; k < 6 && p423Panel(e).length === n1 && dashAtras(); k++) await p423Tic(20);   // primero se sueltan los filtros, si hay
      await p423Espera(() => DASH !== antes2 && !!DASH);
      r.pidioEnOtra = p423Panel(e).slice(n1).map(p423Visor);
      r.guardadoTras2 = JSON.parse(localStorage.getItem(K_ADM_VISOR) || 'null');
      r.atrasDeNuevo = dashAtras();
      /* 3 · la ← de la cabecera, desde la entrada. Hasta P431 salía: esta persona no tenía selector al que volver. Desde P431 (F134) el
         administrador con perfil completo tiene SUS pestañas en «Estadísticas», así que la ← lo lleva ahí; sin perfil completo no hay
         pestañas y sigue cerrando (lo mide `p431-pestanas-del-administrador.js`). El «atrás» del teléfono sigue saliendo. */
      const n2 = p423Panel(e).length;
      portalBackToGate();
      await p423Tic();
      r.volvioConFlecha = document.getElementById('portalOverlay').classList.contains('show')
        && document.getElementById('portalGate').style.display !== 'none' && p423Panel(e).length === n2;
    } finally { if (volver) volver(); e.restaurar(); p423Restaurar(prev); hist(); }
    return r;
  };
  const ok = await medir(null);
  PRUEBAS.igual(ok.entrada, { verEmpresa: P423_EMP, verVista: 'direccion' }, 'guarda · abrió en la empresa del perfil · Dirección');
  PRUEBAS.falso(ok.atrasEnEntrada, '🔒 en la vista de entrada, «atrás» no tiene a dónde volver: sale');
  PRUEBAS.igual(ok.pidioEnEntrada, [], '🔒 y no pide «Todas las empresas · Servicio médico»');
  PRUEBAS.igual(ok.guardadoTras1, null, '🔒 ni la deja guardada');
  PRUEBAS.cierto(ok.flechaEnEntrada, 'en la entrada se ofrece la ← (P431: vuelve al selector de sus pestañas)');
  PRUEBAS.cierto(ok.flechaEnOtra, 'en otra vista sí');
  PRUEBAS.igual(ok.pidioEnOtra, [{ verEmpresa: P423_EMP, verVista: 'direccion' }], '🔒 desde otra vista, «atrás» vuelve a la de entrada');
  PRUEBAS.igual(ok.guardadoTras2, { empresa: P423_EMP, vista: 'direccion' }, 'y esa queda recordada: es donde estaba al salir');
  PRUEBAS.falso(ok.atrasDeNuevo, 'otro «atrás» ya sale');
  PRUEBAS.cierto(ok.volvioConFlecha, 'la ← de la cabecera, desde la entrada, vuelve al selector sin pedir nada (P431)');
  const mal = await medir([['if (L && !L.enCasa && !admEnEntrada(L) && !fallo){ visorVolverEntrada(); return true; }',
                            'if (L && !L.enCasa && !fallo){ visorVolverTodas(); return true; }']]);
  PRUEBAS.igual(mal.pidioEnEntrada, [{ verEmpresa: '', verVista: '' }], 'DISCRIMINADOR · con el «atrás» de antes, desde la entrada pide la de los nombres');
  PRUEBAS.igual(JSON.parse(mal.guardadoTras1 || 'null'), { empresa: '', vista: 'medico' }, 'DISCRIMINADOR · y la deja guardada para la próxima apertura');
});

PRUEBAS.caso('🔒 P423 · verificador H2 · cerrar el panel mientras carga la entrada no deja un visor escondido: el inicio sigue escribiendo', async () => {
  /* R19 · lo decide `cargaVigente` en `portalAutoLoginSupervisor`: la carga que `closePortal` cancela (`cargaCancelar`). Lo que está
     en juego es `visorSoloLectura()` (`DASH.visor`), lo que `visorBloquea` mira antes de cada escritura del empleado: la
     confiabilidad de un test (`empEncolar`), la opinión anónima, la suscripción a los avisos. */
  const medir = async (cerrar, sab) => {
    const prev = p423Guardar(), e = p423Espiar(), hist = p423SinHistorial();
    const volver = sab ? p423Sabotear('portalAutoLoginSupervisor', sab) : null;
    const r = {};
    try {
      p423TelefonoDelAdmin({ empresa: 'Consorcio HELITEC', vista: 'supervisor' });
      DASH = null;
      r.abrio = admAbrirAlArrancar(true);           // la respuesta queda en vuelo: `e.auto` vacío
      r.pidio = p423Panel(e).length;
      if (cerrar) closePortalUI();                  // la ✕, durante la carga
      e.responder(p423Responde(p423Panel(e)[0]));   // llega tarde
      await p423Tic(120);
      r.soloLectura = visorSoloLectura();
      r.bloquea = visorBloquea('');
      r.dashNulo = DASH === null;
      r.overlay = document.getElementById('portalOverlay').classList.contains('show');
    } finally { if (volver) volver(); e.restaurar(); p423Restaurar(prev); hist(); }
    return r;
  };
  const ok = await medir(true);
  PRUEBAS.cierto(ok.abrio && ok.pidio === 1, 'guarda · el arranque abrió el panel y pidió la entrada');
  PRUEBAS.cierto(ok.dashNulo && !ok.overlay, '🔒 la respuesta tardía no arma un panel con el portal cerrado');
  PRUEBAS.cierto(!ok.soloLectura && !ok.bloquea, '🔒 y el inicio no queda en sólo lectura: lo que escribe el empleado sale');
  const ctl = await medir(false);
  PRUEBAS.cierto(ctl.soloLectura && ctl.overlay, 'CONTROL · sin cerrar, esa misma respuesta arma el visor (era un visor lo que quedaba escondido)');
  const mal = await medir(true, [["dashRequest(params).then(d => {\n    if (!cargaVigente(carga)) return;", "dashRequest(params).then(d => {"]]);
  PRUEBAS.cierto(mal.soloLectura && mal.bloquea, 'DISCRIMINADOR · sin `cargaVigente`, el inicio queda en sólo lectura con el portal cerrado');
});

PRUEBAS.caso('P423 · verificador H3 · sin señal, el teléfono del administrador abre su inicio, y no la contraseña con «Sin conexión.»', async () => {
  /* R19 · lo decide `offHayConexion()` (`navigator.onLine`) en `admAbrirAlArrancar`. Sin señal, el pedido fallaba y dejaba la caja
     de la contraseña con «Sin conexión.» encima del inicio, que sí anda sin señal. */
  const medir = async (enLinea, sab) => {
    const prev = p423Guardar(), e = p423Espiar(), hist = p423SinHistorial();
    const volver = sab ? p423Sabotear('admAbrirAlArrancar', sab) : null;
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => enLinea });
    const r = {};
    try {
      p423TelefonoDelAdmin(null);
      e.auto = p423Responde;
      r.sinSenal = !offHayConexion();
      r.abrio = admAbrirAlArrancar(true);
      r.pidio = p423Panel(e).length;
      r.overlay = document.getElementById('portalOverlay').classList.contains('show');
      await p423Tic();
    } finally { delete navigator.onLine; if (volver) volver(); e.restaurar(); p423Restaurar(prev); hist(); }
    return r;
  };
  const ok = await medir(false);
  PRUEBAS.cierto(ok.sinSenal, 'guarda · `offHayConexion()` ve el teléfono sin señal');
  PRUEBAS.igual([ok.abrio, ok.pidio, ok.overlay], [false, 0, false], 'sin señal no abre el panel ni pide nada: queda el inicio');
  const ctl = await medir(true);
  PRUEBAS.igual([ctl.abrio, ctl.pidio, ctl.overlay], [true, 1, true], 'CONTROL · con señal, abre');
  PRUEBAS.cierto(navigator.onLine === true || navigator.onLine === false, 'guarda · `navigator.onLine` volvió a ser el del navegador');
  const mal = await medir(false, [['  if (!offHayConexion()) return false;\n', '']]);
  PRUEBAS.igual([mal.abrio, mal.pidio], [true, 1], 'DISCRIMINADOR · sin mirar la señal, abre y pide igual');
});

PRUEBAS.caso('🔒 P423 · K08 · D9 · «Cerrar sesión en este dispositivo» cierra el panel guardado y deja entero al administrador', async () => {
  /* K08 · D9 (decisión de Franco, F147a: «en administrador me pide contraseña nuevamente, cuando ya lo puse»), que enmienda la regla 3 de
     la ADR 025. R19 · `portalOlvidarDispositivo` borra y le pide cerrar al servidor sólo los paneles (supervisor, servicio médico,
     Dirección); lo del administrador (el token, la vista recordada, la marca de la pestaña y la contraseña en memoria) lo retira
     `admOlvidarAca`, que desde K08 sólo llama `admRetirar` (los dos «Cerrar sesión de administrador», en el caso de arriba). Hasta K08,
     verificador H4, la portada retiraba lo mismo que esos dos botones. */
  const TOK_SUP = 'ses_p423.sup';
  const medir = async (sab) => {
    const prev = p423Guardar(), e = p423Espiar(), hist = p423SinHistorial();
    const volver = sab ? p423Sabotear('portalOlvidarDispositivo', sab) : null;
    const r = {};
    try {
      p423TelefonoDelAdmin({ empresa: '', vista: 'medico' });
      localStorage.setItem(K_DASH_CREDS, JSON.stringify({ usuario: 'helitec', token: TOK_SUP }));   // un panel de empresa guardado
      try { sessionStorage.setItem(K_ADM_OK, '1'); } catch(x){}
      ADM_PASS = 'clave-en-memoria';
      window.confirm = () => true;
      portalOlvidarDispositivo(null);
      r.quedo = { token: localStorage.getItem(K_DASH_CREDS_ADM) !== null, visor: localStorage.getItem(K_ADM_VISOR) !== null,
                  marca: (function(){ try { return sessionStorage.getItem(K_ADM_OK); } catch(x){ return 'x'; } })(), pass: ADM_PASS };
      r.panel = localStorage.getItem(K_DASH_CREDS);
      r.cerrados = e.cerrados.slice();
    } finally { if (volver) volver(); e.restaurar(); p423Restaurar(prev); hist(); }
    return r;
  };
  const ok = await medir(null);
  PRUEBAS.igual([ok.panel, ok.cerrados.indexOf(TOK_SUP) >= 0], [null, true], 'guarda · el panel guardado se fue, y se le pidió cerrarlo al servidor');
  PRUEBAS.igual(ok.cerrados.indexOf(P423_TOK), -1, '🔒 no se le pide al servidor que cierre la sesión de administrador');
  PRUEBAS.igual(ok.quedo, { token: true, visor: true, marca: '1', pass: 'clave-en-memoria' },
    '🔒 del administrador queda todo: el token, la vista, la marca de la pestaña y la contraseña en memoria');
  /* DISCRIMINADOR · la portada de antes de K08: borraba también la del administrador y llamaba a `admOlvidarAca`. */
  const mal = await medir([['  try { localStorage.removeItem(K_DASH_CREDS_HSEQ); } catch(e){}   // P177 · también la de Dirección\n',
    '  try { localStorage.removeItem(K_DASH_CREDS_HSEQ); } catch(e){}\n  try { localStorage.removeItem(K_DASH_CREDS_ADM); } catch(e){}\n  try { admOlvidarAca(); } catch(e){}\n']]);
  PRUEBAS.igual(mal.quedo, { token: false, visor: false, marca: null, pass: '' }, 'DISCRIMINADOR · con la portada de antes, no quedaba nada del administrador');
});

PRUEBAS.caso('P423 · verificador H5 · si guardar la sesión falla, se usa la que llegó y no se pierde la contraseña en memoria', async () => {
  /* R19 · `admEntrar` deja la contraseña en memoria sólo si el token no quedó guardado (`admSesionGuardada`); `portalLoginAdmin`
     reintenta con `d.sesion` en la mano, no con lo que relee del almacenamiento. El almacenamiento lleno se arma rompiendo
     `setItem` para la ranura del administrador (en el prototipo: `localStorage` no deja ponerle una propiedad propia). */
  const medir = async (sab, cual) => {
    const prev = p423Guardar(), e = p423Espiar(), hist = p423SinHistorial();
    const volver = sab ? p423Sabotear(cual, sab) : null;
    const setOrig = Storage.prototype.setItem, mig = window.dashMigrarCredsAToken;
    const r = { migro: [] };
    try {
      /* quién vuelve a mandar una credencial para pedir una sesión (`dashMigrarCredsAToken`: si entra con `pass`, la cambia por un token) */
      window.dashMigrarCredsAToken = function(k, u, pw){ r.migro.push([k, u, pw === P423_TOK]); return mig.apply(this, arguments); };
      p423TelefonoDelAdmin(null);
      localStorage.removeItem(K_DASH_CREDS_ADM);
      Storage.prototype.setItem = function(k, v){
        if (this === localStorage && k === K_DASH_CREDS_ADM) throw new DOMException('lleno', 'QuotaExceededError');
        return setOrig.call(this, k, v);
      };
      if (cual === 'admEntrar'){
        e.auto = p => Object.assign(p423Responde(p), { sesion: P423_TOK });
        document.getElementById('admBox').hidden = false;
        document.getElementById('admPass').value = 'la-clave';
        admEntrar(document.querySelector('#admBox .save-btn'));
        await p423Tic();
        r.pass = ADM_PASS; r.guardada = admSesionGuardada();
      } else {
        localStorage.setItem(K_ADM_VISOR, JSON.stringify({ empresa: 'Empresa Que Ya No Existe', vista: 'supervisor' }));
        e.auto = p => p.verEmpresa ? Object.assign(p423Responde({}), { visorError: 'empresa', sesion: P423_TOK }) : p423Responde(p);
        splashAdmin();
        document.getElementById('pAdminPass').value = 'la-clave';
        portalLoginAdmin(document.querySelector('#adminBox .save-btn'));
        await p423Espera(() => p423Panel(e).length >= 2 && !!DASH);
        r.reintento = p423Panel(e)[1] ? { pass: p423Panel(e)[1].pass, visor: p423Visor(p423Panel(e)[1]) } : null;
      }
    } finally { Storage.prototype.setItem = setOrig; window.dashMigrarCredsAToken = mig; if (volver) volver(); e.restaurar(); p423Restaurar(prev); hist(); }
    return r;
  };
  const a = await medir(null, 'admEntrar');
  PRUEBAS.igual(a.guardada, null, 'guarda · el token no se pudo guardar');
  PRUEBAS.igual(a.pass, 'la-clave', '«Más»: sin token guardado, la contraseña queda en memoria y «Ver como…» no la vuelve a pedir');
  const b = await medir(null, 'portalLoginAdmin');
  PRUEBAS.igual(b.reintento, { pass: P423_TOK, visor: { verEmpresa: '', verVista: 'direccion' } },
    '🔒 la portada: la empresa ya no existe y el reintento va con la sesión que llegó, a «Todas · Dirección» (no a los nombres)');
  PRUEBAS.igual(b.migro, [], 'y la usa como sesión: no la reenvía como contraseña para pedir otra');
  const malA = await medir([['ADM_PASS = admSesionGuardada() ? \'\' : pass;', 'ADM_PASS = \'\';']], 'admEntrar');
  PRUEBAS.igual(malA.pass, '', 'DISCRIMINADOR · «Más» sin la comprobación: no queda ni token ni contraseña');
  const malB = await medir([["const ses = d.sesion ? { usuario: '*', token: d.sesion } : admSesionGuardada();", 'const ses = admSesionGuardada();']], 'portalLoginAdmin');
  /* Desde la segunda vuelta (H4, sección 8), sin sesión a mano se reintenta con `paramsSesion.pass`, que con `d.sesion` YA ES la sesión
     (`portalLoginAdmin` la pone ahí): el sabotaje ya no deja la portada sin reintento. Lo que queda es CÓMO viaja: como contraseña, y
     al entrar `portalAutoLoginSupervisor` la «migra» pidiendo una sesión nueva con ella. */
  PRUEBAS.igual(malB.reintento && malB.reintento.pass, P423_TOK, 'guarda del discriminador · el reintento lleva la sesión que llegó, por `paramsSesion.pass`');
  PRUEBAS.igual(malB.migro, [[K_DASH_CREDS_ADM, '*', true]],
    'DISCRIMINADOR · la portada releyendo el almacenamiento no encuentra la sesión que llegó: la reenvía como contraseña y pide otra');
});

PRUEBAS.caso('P423 · verificador H6 · un error pasajero del servidor no vence la sesión; un rechazo de la credencial, sí', async () => {
  /* R19 · `errEsCredencial` (la misma tabla que traduce el error: `ERR_MOTIVO` y `ERR_SERVIDOR`, clave `err_credenciales`) decide
     en `portalAutoLoginSupervisor`. Las respuestas son las que arma el `.gs` real: `accionSupervisor` rechaza con «Usuario o
     contraseña incorrecta» y `doPost` devuelve una excepción como `{ok:false, error:String(err)}`. Vale para todas las ranuras. */
  const medir = async (resp, credKey, sab) => {
    const prev = p423Guardar(), e = p423Espiar(), hist = p423SinHistorial();
    const volver = sab ? p423Sabotear('portalAutoLoginSupervisor', sab) : null;
    const r = {};
    try {
      p423TelefonoDelAdmin(null);
      const c = credKey === K_DASH_CREDS_ADM ? { usuario:'*', token:P423_TOK } : { usuario:'Consorcio HELITEC', token:'tok-sup-p423' };
      localStorage.setItem(credKey, JSON.stringify(c));
      e.auto = () => resp;
      portalAutoLoginSupervisor(c, credKey);
      await p423Tic();
      const g = JSON.parse(localStorage.getItem(credKey) || 'null');
      r.token = !!(g && g.token);
      const d = document.querySelector('#dashBody .derr .derr-d');   // `dashMostrarError`
      r.reintentar = !!document.querySelector('#dashBody .derr .derr-btn');
      r.texto = !!d && d.textContent === t('err_d_fallo');
      r.crudo = (document.getElementById('dashBody').textContent || '').indexOf('Exception') >= 0;
    } finally { if (volver) volver(); e.restaurar(); p423Restaurar(prev); hist(); }
    return r;
  };
  const PASAJERO = { ok:false, error:'Exception: Service Spreadsheets failed while accessing document with id 0000.' };
  const RECHAZO = { ok:false, error:'Usuario o contraseña incorrecta' };
  const a = await medir(PASAJERO, K_DASH_CREDS_ADM);
  PRUEBAS.cierto(a.token, '🔴 un error pasajero no borra la sesión del administrador');
  PRUEBAS.cierto(a.texto && a.reintentar && !a.crudo, 'y avisa «no es tu contraseña», con «Reintentar» y sin la excepción cruda (inglés, con el id de la planilla)');
  const s = await medir(PASAJERO, K_DASH_CREDS);
  PRUEBAS.cierto(s.token, 'ídem en la ranura de supervisor');
  const b = await medir(RECHAZO, K_DASH_CREDS_ADM);
  PRUEBAS.falso(b.token, 'CONTROL · el rechazo de la credencial sí vence la sesión (Q4d: se conserva sólo el usuario)');
  const m = await medir({ ok:false, motivo:'credenciales', error:'x' }, K_DASH_CREDS_ADM);
  PRUEBAS.falso(m.token, 'CONTROL · y el `motivo:"credenciales"`, también');
  const mal = await medir(PASAJERO, K_DASH_CREDS_ADM, [["    if (!d || (!d.ok && !errEsCredencial(d))){ dashMostrarError(t('err_d_fallo'), function(){ portalAutoLoginSupervisor(c, credKey, opc); }); return; }\n", '']]);
  PRUEBAS.falso(mal.token, 'DISCRIMINADOR · sin distinguir, el error pasajero borraba la sesión');
});

/* ═══ 8 · LA SEGUNDA VUELTA DEL VERIFICADOR (2026-12-22) ══════════════════════════════════════════════════════════════════ */

PRUEBAS.caso('🔒 P423 · verificador, segunda vuelta, H1 · «atrás» desde «Trabajar sobre» vuelve a la vista de entrada; el chip «Quitar filtro» sigue soltando la empresa', async () => {
  /* R19 · lo decide `dashAtras`: con sólo la empresa de trabajo puesta (`dashSoloQuedaEmpresa`) y una entrada que no es la casa
     (`admEntradaFueraDeCasa`, lo que anotó `admEntradaPintar`), vuelve por `visorVolverEntrada`. Antes soltaba la empresa
     (`dashClearOne` → `dashClear('emp')` → `dashEmpresaAdminCambiar` sin empresa), que pide la casa: «Todas · Servicio médico», con
     los nombres de todas las empresas. El chip «‹ Quitar filtro» llama a `dashClearOne` directo, sin pasar por `dashAtras`. */
  const medir = async (como, sab) => {
    const prev = p423Guardar(), e = p423Espiar(), hist = p423SinHistorial();
    const volver = sab ? p423Sabotear('dashAtras', sab) : null;
    const r = {};
    try {
      p423TelefonoDelAdmin(null);
      e.auto = p423Responde;
      r.abrio = admAbrirAlArrancar(true);
      await p423Espera(() => p423Panel(e).length >= 1 && !!DASH && !!DASH.visor);
      r.entrada = p423Visor(p423Panel(e)[0]);
      /* «Trabajar sobre» HELITEC, por el selector de verdad (su `onchange` es `dashEmpresaAdminCambiar()`) */
      const sel = document.getElementById('dashEmpAdmin'), antes = DASH;
      r.opcion = !!sel && [...sel.options].some(o => o.value === 'Consorcio HELITEC');
      sel.value = 'Consorcio HELITEC';
      sel.dispatchEvent(new Event('change'));
      await p423Espera(() => DASH !== antes && !!DASH && !DASH.visor && !!DASH.f && DASH.f.emp === 'Consorcio HELITEC');
      const L = adminLente();
      r.trabajo = !!L && L.modo === 'trabajo' && L.empresa === 'Consorcio HELITEC' && dashSoloQuedaEmpresa();
      const n1 = p423Panel(e).length, antes2 = DASH;
      r.devolvio = como === 'chip' ? (dashClearOne(), true) : dashAtras();
      await p423Espera(() => DASH !== antes2 && !!DASH);
      r.pidio = p423Panel(e).slice(n1).map(p => Object.assign(p423Visor(p), { empresa: p.empresa || '' }));
    } finally { if (volver) volver(); e.restaurar(); p423Restaurar(prev); hist(); }
    return r;
  };
  const CASA = { verEmpresa: '', verVista: '', empresa: '' };
  const ok = await medir('atras');
  PRUEBAS.cierto(ok.abrio, 'guarda · el arranque abrió el panel');
  PRUEBAS.igual(ok.entrada, { verEmpresa: P423_EMP, verVista: 'direccion' }, 'guarda · abrió en la empresa del perfil · Dirección');
  PRUEBAS.cierto(ok.opcion && ok.trabajo, 'guarda · «Trabajar sobre» dejó puesta sólo la empresa de trabajo');
  PRUEBAS.cierto(ok.devolvio, '«atrás» tiene a dónde volver');
  PRUEBAS.igual(ok.pidio, [{ verEmpresa: P423_EMP, verVista: 'direccion', empresa: '' }], '🔒 vuelve a la vista de entrada, no a «Todas · Servicio médico»');
  const chip = await medir('chip');
  PRUEBAS.igual(chip.pidio, [CASA], 'CONTROL · el chip «‹ Quitar filtro» suelta la empresa, que es lo que dice');
  const mal = await medir('atras', [['    if (dashSoloQuedaEmpresa() && admEntradaFueraDeCasa()){ visorVolverEntrada(); return true; }\n', '']]);
  PRUEBAS.igual(mal.pidio, [CASA], 'DISCRIMINADOR · con el «atrás» de antes, soltaba la empresa hacia los nombres de todas las empresas');
});

PRUEBAS.caso('🔒 P423 · verificador, segunda vuelta, H3 · volver al selector olvida la vista de entrada: la cuenta que entra después vuelve a SU casa, no a la Dirección del administrador', async () => {
  /* R19 · `_admEntrada` la anota `admEntradaPintar` (sólo las entradas del administrador maestro) y la leen `admEnEntrada` y
     `admEntradaFueraDeCasa` en `dashAtras`, que vuelve por `visorVolverEntrada`. `portalBackToGate` vuelve al selector por
     `openPortalGate`, sin `closePortal` (que ya la borraba, H1): la cuenta siguiente —una fila de `Accesos` con rol admin, que entra
     por la ranura de supervisor— no pasa por `admEntradaPintar` y heredaba la de antes. */
  const medir = async (sab) => {
    const prev = p423Guardar(), e = p423Espiar(), hist = p423SinHistorial();
    const volver = sab ? p423Sabotear('openPortalGate', sab) : null;
    const r = {};
    try {
      p423TelefonoDelAdmin(null);
      setProfile(Object.assign({}, P423_PERFIL, { esSupervisor: true }));   // con selector: la ← vuelve a él (`portalBackToGate`)
      e.auto = p423Responde;
      r.abrio = admAbrirAlArrancar(true);
      await p423Espera(() => !!DASH && !!DASH.visor);
      r.entrada = window._admEntrada ? Object.assign({}, window._admEntrada) : null;
      portalBackToGate();                        // desde la entrada no hay nada que deshacer: al selector
      r.enSelector = document.getElementById('portalGate').style.display !== 'none' &&
                     document.getElementById('portalOverlay').classList.contains('show');
      r.tras = window._admEntrada;
      /* la cuenta siguiente, con su sesión guardada en la ranura de supervisor */
      const c = { usuario: 'Consorcio HELITEC', token: 'tok-sup-p423' };
      localStorage.setItem(K_DASH_CREDS, JSON.stringify(c));
      const n0 = p423Panel(e).length;
      portalAutoLoginSupervisor(c, K_DASH_CREDS);
      await p423Espera(() => p423Panel(e).length > n0 && !!DASH && DASH.rol === 'admin' && !DASH.visor);
      const L0 = adminLente();
      r.enCasa = !!L0 && L0.enCasa;
      const antes = DASH;
      document.getElementById('visorEmpresa').value = 'Consorcio HELITEC';
      document.getElementById('visorVista').value = 'supervisor';
      visorCambiar();
      await p423Espera(() => DASH !== antes && !!DASH && !!DASH.visor && DASH.visor.empresa === 'Consorcio HELITEC');
      const n1 = p423Panel(e).length, antes2 = DASH;
      for (let k = 0; k < 6 && p423Panel(e).length === n1 && dashAtras(); k++) await p423Tic(20);   // primero los filtros, si hay
      await p423Espera(() => DASH !== antes2 && !!DASH);
      r.pidio = p423Panel(e).slice(n1).map(p423Visor);
    } finally { if (volver) volver(); e.restaurar(); p423Restaurar(prev); hist(); }
    return r;
  };
  const ok = await medir(null);
  PRUEBAS.cierto(ok.abrio, 'guarda · el arranque abrió el panel');
  PRUEBAS.igual(ok.entrada, { empresa: P423_EMP, vista: 'direccion', enCasa: false, pestana: false }, 'guarda · la entrada anotada: la empresa del perfil · Dirección (P431: la de la apertura no es de una pestaña)');
  PRUEBAS.cierto(ok.enSelector, 'guarda · la ← llevó al selector, con el portal abierto');
  PRUEBAS.igual(ok.tras, null, '🔒 y la vista de entrada se olvidó: era de ese panel');
  PRUEBAS.cierto(ok.enCasa, 'guarda · la cuenta siguiente entró en su casa');
  PRUEBAS.igual(ok.pidio, [{ verEmpresa: '', verVista: '' }], '🔒 su «atrás», desde otra vista, vuelve a su casa');
  const mal = await medir([['  _admEntrada = null;\n', '']]);
  PRUEBAS.cierto(!!mal.tras, 'DISCRIMINADOR · sin olvidarla, la vista de entrada sobrevivía al selector');
  PRUEBAS.igual(mal.pidio, [{ verEmpresa: P423_EMP, verVista: 'direccion' }], 'DISCRIMINADOR · y el «atrás» de la otra cuenta la llevaba a la Dirección del administrador');
});

PRUEBAS.caso('🔒 P423 · verificador, segunda vuelta, H4 · la portada sin sesión emitida: si la empresa ya no existe, se reintenta con la contraseña a «Todas · Dirección», sin pintar los nombres ni guardarla', async () => {
  /* R19 · `portalLoginAdmin`, rama `admEntradaFallida`: sin `d.sesion` (la emisión falló en el servidor) ni sesión guardada, el
     reintento va por `portalAutoLoginSupervisor` con `paramsSesion.pass`, la contraseña escrita, que es lo que llevan igual todos los
     pedidos que siguen. No la guarda: si entra, `dashMigrarCredsAToken` la cambia por una sesión y guarda sólo el token. */
  const medir = async (sab) => {
    const prev = p423Guardar(), e = p423Espiar(), hist = p423SinHistorial();
    const volver = sab ? p423Sabotear('portalLoginAdmin', sab) : null;
    const mig = window.dashMigrarCredsAToken;
    const r = { migro: [] };
    try {
      window.dashMigrarCredsAToken = function(k, u, p){ r.migro.push([k, u, p === 'la-clave']); return mig.apply(this, arguments); };
      p423TelefonoDelAdmin(null);
      localStorage.removeItem(K_DASH_CREDS_ADM);
      localStorage.setItem(K_ADM_VISOR, JSON.stringify({ empresa: 'Empresa Que Ya No Existe', vista: 'supervisor' }));
      /* la empresa recordada ya no existe, y la respuesta no trae `sesion` */
      e.auto = p => p.verEmpresa === 'Empresa Que Ya No Existe' ? Object.assign(p423Responde({}), { visorError: 'empresa' }) : p423Responde(p);
      splashAdmin();
      document.getElementById('pAdminPass').value = 'la-clave';
      portalLoginAdmin(document.querySelector('#adminBox .save-btn'));
      await p423Espera(() => p423Panel(e).length >= 1 && !!DASH);
      await p423Tic(80);
      r.pedidos = p423Panel(e).map(p => ({ pass: p.pass, visor: p423Visor(p) }));
      r.panel = DASH ? { vista: DASH.vista, visor: DASH.visor ? { empresa: DASH.visor.empresa, vista: DASH.visor.vista } : null } : null;
      r.clave = [];
      for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); if (String(localStorage.getItem(k)).indexOf('la-clave') >= 0) r.clave.push(k); }
    } finally { window.dashMigrarCredsAToken = mig; if (volver) volver(); e.restaurar(); p423Restaurar(prev); hist(); }
    return r;
  };
  const ok = await medir(null);
  PRUEBAS.igual(ok.pedidos.length, 2, 'guarda · dos pedidos: la entrada y el reintento');
  PRUEBAS.igual(ok.pedidos[0], { pass: 'la-clave', visor: { verEmpresa: 'Empresa Que Ya No Existe', verVista: 'supervisor' } },
    'guarda · la entrada pidió la empresa recordada, con la contraseña escrita');
  PRUEBAS.igual(ok.pedidos[1], { pass: 'la-clave', visor: { verEmpresa: '', verVista: 'direccion' } }, '🔒 sin sesión, el reintento va con la contraseña a «Todas · Dirección»');
  PRUEBAS.igual(ok.panel, { vista: 'hseq', visor: { empresa: '', vista: 'direccion' } }, '🔒 y el panel queda en Dirección, sin nombres');
  PRUEBAS.igual(ok.migro, [[K_DASH_CREDS_ADM, '*', true]], 'al entrar, la contraseña se cambia por una sesión (`dashMigrarCredsAToken`)');
  PRUEBAS.igual(ok.clave, [], '🔒 y no queda escrita en el teléfono');
  const mal = await medir([["        portalAutoLoginSupervisor(ses || { usuario: '*', pass: paramsSesion.pass }, K_DASH_CREDS_ADM, { todas: true });\n        return;",
                            "        if (ses){ portalAutoLoginSupervisor(ses, K_DASH_CREDS_ADM, { todas: true }); return; }"]]);
  PRUEBAS.igual(mal.pedidos.length, 1, 'DISCRIMINADOR · sin el reintento con la contraseña, no hay segundo pedido');
  PRUEBAS.igual(mal.panel, { vista: 'medico', visor: null }, 'DISCRIMINADOR · y se pintaba lo que llegó: «Todas · Servicio médico», con los nombres');
});

PRUEBAS.caso('🔒 P423 · verificador, segunda vuelta, H5 · la ✕ durante «Ver como…»: la respuesta tardía no arma el panel de la demostración, y su error no lleva a «Más»', async () => {
  /* R19 · lo decide `cargaVigente` en las tres ramas de `simEntrar` (la respuesta, la red y el `.catch`), con la carga que
     `closePortal` cancela (`cargaCancelar`). Sin preguntar, la respuesta tardía armaba un `DASH` de la demostración con el portal
     cerrado, y un error tardío llevaba a «Más» (`simSalir`) a quien ya estaba en otra pantalla. La respuesta, con el `.gs` real (el
     mundo de p387); los errores, con el pedido en la mano. La rama del `.catch` (una excepción adentro de la respuesta) tiene la misma
     guarda y no se ejercita aparte. */
  const RESP = "dashRequest(paramsSim)\n    .then(d => {\n      if (!cargaVigente(carga)) return;";
  const RESP_SIN = "dashRequest(paramsSim)\n    .then(d => {";
  const RED = "      if (!cargaVigente(carga)) return;\n      simSalir(true); showToast(t('sin_conexion'));";
  const RED_SIN = "      simSalir(true); showToast(t('sin_conexion'));";
  const conHist = async f => { const h = p423SinHistorial(); try { return await f(); } finally { h(); } };
  /* A · la respuesta tardía, con el `.gs` real */
  const exito = sab => p387Correr(async B => {
    const volver = sab ? p423Sabotear('simEntrar', sab) : null;
    const r = {};
    try {
      r.entro = await p387AdmEntrar();
      B.retener = c => c.action === 'demo';
      const n0 = B.retenidos.length, b = p387Boton('hseqPanel');
      r.boton = !!b;
      if (b) b.click();
      r.enVuelo = await PRUEBAS.esperarA(() => B.retenidos.length > n0, 2000);
      closePortalUI();                          // la ✕ de la cabecera, durante la carga
      r.vistaTrasCruz = _vistaActual;
      B.soltar();                               // la respuesta llega tarde
      await p423Tic(200);
      r.dashNulo = DASH === null; r.sinPayload = DEMO_PAYLOAD === null; r.simulando = simulando();
      r.overlay = document.getElementById('portalOverlay').classList.contains('show');
      r.vista = _vistaActual;
    } finally { if (volver) volver(); }
    return r;
  });
  if (!CTX.hayGs) PRUEBAS.cierto(true, 'la mitad de la respuesta se saltea: sin el .gs no hay demostración de verdad');
  else if (typeof p387Correr !== 'function') PRUEBAS.cierto(false, 'SIN MEDIR · falta `p387Correr`: esta mitad usa el mundo de p387-empresa-demo.js');
  else {
    const ok = await conHist(() => exito(null));
    PRUEBAS.cierto(ok.entro && ok.boton && ok.enVuelo, 'guarda · «Ver como… HSEQ» salió y quedó en vuelo');
    PRUEBAS.cierto(ok.vistaTrasCruz !== 'mas', 'guarda · después de la ✕, la persona está en el inicio');
    PRUEBAS.cierto(ok.dashNulo && ok.sinPayload && !ok.simulando && !ok.overlay, '🔒 la respuesta tardía no arma el panel de la demostración con el portal cerrado');
    PRUEBAS.igual(ok.vista, ok.vistaTrasCruz, 'ni cambia de pantalla');
    const mal = await conHist(() => exito([[RESP, RESP_SIN]]));
    PRUEBAS.cierto(!mal.dashNulo && !mal.sinPayload, 'DISCRIMINADOR · sin `cargaVigente`, la respuesta tardía armaba el `DASH` de la demostración con el portal cerrado');
  }
  /* B · los errores tardíos, con el pedido en la mano */
  const tardio = async (como, sab) => {
    const prev = p423Guardar(), e = p423Espiar(), hist = p423SinHistorial(), vista0 = _vistaActual;
    const volver = sab ? p423Sabotear('simEntrar', sab) : null;
    let resolver = null, rechazar = null;
    const r = {};
    try {
      p423TelefonoDelAdmin(null);              // «Ver como…» sale con la sesión del administrador (`admAuth`, sin `DASH`)
      DASH = null; ADM_PASS = '';
      window.dashRequest = p => { e.pedidos.push(Object.assign({}, p)); return new Promise((a, b) => { resolver = a; rechazar = b; }); };
      mostrarVista('mas');
      simEntrar('hseqPanel');
      r.pidio = e.pedidos.filter(p => p.action === 'demo').length;
      closePortalUI();                          // la ✕, durante la carga
      r.vistaTrasCruz = _vistaActual;
      const t0 = e.toasts.length;
      if (como === 'red') rechazar(new TypeError('Failed to fetch')); else resolver({ ok: false, error: 'x' });
      await p423Tic(120);
      r.vista = _vistaActual; r.avisos = e.toasts.slice(t0);
    } finally {
      if (volver) volver(); e.restaurar(); p423Restaurar(prev);
      try { if (vista0 && _vistaActual !== vista0) mostrarVista(vista0); } catch(x){}   // con el historial todavía apagado
      hist();
    }
    return r;
  };
  const s = await tardio('servidor');
  PRUEBAS.igual(s.pidio, 1, 'guarda · «Ver como…» pidió la demostración con la sesión guardada');
  PRUEBAS.cierto(s.vistaTrasCruz !== 'mas', 'guarda · después de la ✕, la persona está en el inicio');
  PRUEBAS.igual([s.vista, s.avisos], [s.vistaTrasCruz, []], '🔒 un error tardío del servidor no la lleva a «Más» ni le avisa de algo que ya cerró');
  const n = await tardio('red');
  PRUEBAS.igual([n.vista, n.avisos], [n.vistaTrasCruz, []], '🔒 ídem un error de red tardío');
  const malS = await tardio('servidor', [[RESP, RESP_SIN]]);
  PRUEBAS.igual(malS.vista, 'mas', 'DISCRIMINADOR · sin `cargaVigente`, el error tardío del servidor llevaba a «Más»');
  const malN = await tardio('red', [[RED, RED_SIN]]);
  PRUEBAS.igual(malN.vista, 'mas', 'DISCRIMINADOR · ídem el de red');
});

/* ═══ 9 · LA TERCERA PASADA DEL VERIFICADOR (2026-12-23) ═════════════════════════════════════════════════════════════════ */

PRUEBAS.caso('🔒 P423 · verificador, tercera pasada, H3 · con el selector a la vista, el «atrás» del teléfono cierra: el panel escondido no pide «Todas · Servicio médico»', async () => {
  /* R19 · lo decide `dashAtras`, que deshace pasos del panel sólo con `#portalDash` a la vista; si no deshace nada, `silvaAtras`
     cierra (`closePortal`). Al selector se llega con la ← (`portalBackToGate` → `openPortalGate`), que dejaba `DASH` vivo y olvida la
     vista de entrada (segunda vuelta, H3). R24 · las dos familias del gesto en `silvaAtras`: con el panel a la vista (vuelve a la
     vista de entrada, como la ←) y con el selector a la vista (cierra).
     ⚠️ P431 · desde entonces el selector también suelta el panel (`openPortalGate` → `dashPanelSoltar`): el estado de este hallazgo
     (el selector con `DASH` vivo) ya no se produce por la ←. Quedan DOS protecciones para lo mismo, así que el discriminador rompe las
     dos (`sabGate` saca la de P431), y cada una sola se mide como suficiente. */
  const medir = async (sab, sabGate) => {
    const prev = p423Guardar(), e = p423Espiar(), hist = p423SinHistorial();
    const volver = sab ? p423Sabotear('dashAtras', sab) : null;
    const volverGate = sabGate ? p423Sabotear('openPortalGate', sabGate) : null;
    const r = {};
    try {
      p423TelefonoDelAdmin(null);
      setProfile(Object.assign({}, P423_PERFIL, { esSupervisor: true }));   // con selector: la ← vuelve a él
      e.auto = p423Responde;
      r.abrio = admAbrirAlArrancar(true);
      await p423Espera(() => !!DASH && !!DASH.visor);
      /* 1 · con el panel a la vista, en otra vista elegida con el visor */
      const antes = DASH;
      document.getElementById('visorEmpresa').value = 'Consorcio HELITEC';
      document.getElementById('visorVista').value = 'supervisor';
      visorCambiar();
      await p423Espera(() => DASH !== antes && !!DASH && !!DASH.visor && DASH.visor.empresa === 'Consorcio HELITEC');
      const ov = () => document.getElementById('portalOverlay').classList.contains('show');
      const n1 = p423Panel(e).length, antes2 = DASH;
      for (let k = 0; k < 6 && ov() && p423Panel(e).length === n1 && silvaAtras(); k++) await p423Tic(20);   // primero los filtros, si hay
      await p423Espera(() => DASH !== antes2 && !!DASH);
      r.pidioConPanel = p423Panel(e).slice(n1).map(p423Visor);
      r.guardadoConPanel = JSON.parse(localStorage.getItem(K_ADM_VISOR) || 'null');
      /* 2 · la ← lleva al selector; ahí, el «atrás» del teléfono */
      portalBackToGate();
      r.enSelector = document.getElementById('portalGate').style.display !== 'none' &&
                     document.getElementById('portalDash').style.display === 'none' && ov();
      r.dashVivo = !!DASH;
      const n2 = p423Panel(e).length;
      r.atras = silvaAtras();
      await p423Tic(120);
      r.pidioEnSelector = p423Panel(e).slice(n2).map(p423Visor);
      r.cerro = !ov();
      r.guardadoAlFinal = JSON.parse(localStorage.getItem(K_ADM_VISOR) || 'null');
    } finally { if (volverGate) volverGate(); if (volver) volver(); e.restaurar(); p423Restaurar(prev); hist(); }
    return r;
  };
  const ok = await medir(null);
  PRUEBAS.cierto(ok.abrio, 'guarda · el arranque abrió el panel');
  PRUEBAS.igual(ok.pidioConPanel, [{ verEmpresa: P423_EMP, verVista: 'direccion' }],
    'CONTROL · con el panel a la vista, el «atrás» del teléfono vuelve a la vista de entrada, como la ←');
  PRUEBAS.igual(ok.guardadoConPanel, { empresa: P423_EMP, vista: 'direccion' }, 'guarda · y ésa queda recordada');
  PRUEBAS.cierto(ok.enSelector, 'guarda · la ← llevó al selector, con el panel escondido');
  PRUEBAS.falso(ok.dashVivo, 'P431 · y sin el panel vivo detrás (`dashPanelSoltar`): el estado del hallazgo ya no se produce por la ←');
  PRUEBAS.cierto(ok.atras, 'guarda · el «atrás» del teléfono atendió el gesto');
  PRUEBAS.igual(ok.pidioEnSelector, [], '🔒 con el selector a la vista, el panel escondido no pide nada');
  PRUEBAS.cierto(ok.cerro, '🔒 el «atrás» cierra el portal, como antes de P423');
  PRUEBAS.igual(ok.guardadoAlFinal, { empresa: P423_EMP, vista: 'direccion' }, '🔒 y la vista recordada sigue siendo la elegida, no la de los nombres');
  const sinGuarda = [["  if (!pd || pd.style.display === 'none') return false;\n", '']], sinSoltar = [['dashPanelSoltar();', ';']];
  const soloGuarda = await medir(null, sinSoltar);
  PRUEBAS.cierto(soloGuarda.dashVivo && soloGuarda.pidioEnSelector.length === 0 && soloGuarda.cerro,
    'P423 sola alcanza · con el panel vivo detrás (sin la protección de P431), la guarda de `dashAtras` hace que el «atrás» cierre sin pedir');
  const soloSoltar = await medir(sinGuarda, null);
  PRUEBAS.cierto(!soloSoltar.dashVivo && soloSoltar.pidioEnSelector.length === 0 && soloSoltar.cerro,
    'P431 sola alcanza · sin la guarda de `dashAtras`, el selector sin panel vivo tampoco deja nada que pedir');
  const mal = await medir(sinGuarda, sinSoltar);
  PRUEBAS.igual(mal.pidioEnSelector, [{ verEmpresa: '', verVista: '' }], 'DISCRIMINADOR · sin las dos, el panel escondido pedía «Todas · Servicio médico»');
  PRUEBAS.igual(mal.guardadoAlFinal, { empresa: '', vista: 'medico' }, 'DISCRIMINADOR · y la dejaba recordada para la apertura siguiente');
});

PRUEBAS.caso('🔴 P423 · verificador, tercera pasada, H1 · «Ver como…» con la sesión guardada y `Sesiones` sin poder leerse: avisa que no abrió, la sesión queda y el toque siguiente abre', () => {
  /* R19 · lo que se olvida lo decide `simEntrar`: sólo con `demo_pass` o `demo_pass_mal` llama a `admCredencialVencida`, que deja la
     ranura `K_DASH_CREDS_ADM` sin el token y pide la contraseña. Que la credencial no sirve lo dice `accionDemo`; desde esta vuelta,
     el tropiezo de `validarAcceso` (la marca `sesLectura`) sube al router, que contesta `sesion_no_leida` (`respuestaDeError_`).
     El contrato entero con el `.gs` real (el mundo de p387). Su control es el caso de p387 «con la sesión guardada CERRADA»: ahí el
     servidor dice que el token no sirve, y la ranura sí se vacía. */
  if (!CTX.hayGs || typeof onDashData !== 'function') { PRUEBAS.cierto(true, 'se saltea (sin app o sin .gs)'); return; }
  if (typeof p387Correr !== 'function' || typeof p387RegistrarSabotaje !== 'function') {
    PRUEBAS.cierto(false, 'SIN MEDIR · falta el mundo de p387-empresa-demo.js'); return;
  }
  const SAB = 'p423DemoTragaElTropiezo';
  p387RegistrarSabotaje(SAB, [['      if (e && e.sesLectura) throw e;\n', '']]);   // el `catch` vacío de antes
  /* el historial, apagado POR FUERA de `p387Correr`: su limpieza vuelve de vista (`mostrarVista`), como en el H5 de la sección 8 */
  const correr = sab => { const hist = p423SinHistorial(); return p387Correr(async B => {
    const r = { faltan: B.faltan.slice() };
    let volverHoja = null;
    try {
      /* la contraseña escrita en «Más» deja guardada la sesión (P423): el camino real, sin armar la ranura a mano */
      r.entro = await p387AdmEntrar();
      r.ranuraAntes = JSON.parse(localStorage.getItem(K_DASH_CREDS_ADM) || 'null');
      r.tok = (r.ranuraAntes && r.ranuraAntes.token) || '';
      ADM_PASS = '';                               // «recargar»: la contraseña en memoria se pierde; «Ver como…» sale con el token
      const h = B.env.SpreadsheetApp.openById('maestro').getSheetByName('Sesiones'), orig = h.getDataRange;
      h.getDataRange = function () { throw new Error('Service Spreadsheets failed while accessing document with id 1p423IdFalsoDeLaPlanillaConLaFormaDeDrive0.'); };
      volverHoja = () => { h.getDataRange = orig; };
      const n0 = B.demos().length, t0 = B.toasts.length;
      await p387TocarRol('hseqPanel', () => B.demos().length > n0 && !simulando());
      await p423Tic(120);
      volverHoja(); volverHoja = null;
      const iDemo = B.pedidos.map(p => p.action).lastIndexOf('demo');
      r.pedidos = B.demos().length - n0;
      r.motivo = (B.respuestas[iDemo] || {}).motivo;
      r.ranura = JSON.parse(localStorage.getItem(K_DASH_CREDS_ADM) || 'null');
      r.caja = !document.getElementById('admBox').hidden;
      r.avisos = B.toasts.slice(t0);
      /* con la hoja de vuelta, el toque siguiente (con el sabotaje no hace falta: ya se pidió la contraseña) */
      const b2 = p387Boton('hseqPanel');
      r.grillaSigue = !!b2 && !document.getElementById('admPanel').hidden;
      if (!sab && r.grillaSigue) {
        const n1 = B.demos().length;
        b2.click();
        r.reabrio = await PRUEBAS.esperarA(() => B.demos().length > n1 && simulando(), 4000);
      }
    } finally { if (volverHoja) volverHoja(); }
    return r;
  }, sab ? { sabotaje: SAB } : undefined).finally(() => hist()); };
  return correr(false).then(ok => {
    PRUEBAS.cierto(ok.entro && !!ok.tok, 'guarda · «Ver como administrador» abrió la grilla y dejó la sesión guardada, con su token');
    PRUEBAS.igual(ok.pedidos, 1, 'guarda · el toque pidió la demostración una vez');
    PRUEBAS.igual(ok.motivo, 'sesion_no_leida', 'guarda · el servidor dijo qué pasó');
    PRUEBAS.igual(ok.ranura, ok.ranuraAntes, '🔴 la sesión del administrador sigue guardada, con su token');
    PRUEBAS.falso(ok.caja, '🔴 no se pidió la contraseña');
    PRUEBAS.cierto(ok.avisos.indexOf(t('ts_sim_no_abre')) >= 0, 'avisa que la simulación no se pudo abrir');
    PRUEBAS.cierto(ok.grillaSigue && ok.reabrio, '🔴 y con la hoja de vuelta, el toque siguiente abre: no hay que escribir nada');
    return correr(true);
  }).then(mal => {
    PRUEBAS.igual(mal.faltan, [], 'guarda del discriminador: el sabotaje del .gs aplica');
    PRUEBAS.igual(mal.motivo, 'demo_pass_mal', 'DISCRIMINADOR · con el `catch` vacío de antes, el tropiezo salía como «Clave incorrecta.»');
    PRUEBAS.igual(mal.ranura, { usuario: '*' }, 'DISCRIMINADOR · y la app borraba el token');
    PRUEBAS.cierto(mal.caja, 'DISCRIMINADOR · y pedía la contraseña');
  }).finally(() => { p387RegistrarSabotaje(SAB, null); });
});

/* ═══ 10 · LO QUE QUEDABA DEL PANEL CERRADO (2026-12-23) ════════════════════════════════════════════════════════════════════ */

/* K04 (P442) · la respuesta del panel con una fila de una persona: para poder elegirla y que el servicio médico muestre su ficha y el
   botón de gestiones (con el inicio, las gestiones van en la botonera). */
const P423_UNO = 'Luis Prueba P423';
function p423ConUnaFila(b){
  const d = p423Responde(b);
  if (d && d.ok && Array.isArray(d.registros)) d.registros = [{ persona: P423_UNO, empresa: P423_EMP, departamento: 'Operaciones', cargo: 'Piloto', fecha: todayStr(), kss: 3 }];
  return d;
}

PRUEBAS.caso('🔒 P423 · cerrar el panel del administrador y tocar «Estadísticas»: mientras carga no queda tocable nada del panel cerrado (el visor, el flotante del administrador, las gestiones)', async () => {
  /* R19 · lo decide `closePortal`, que apaga cada control con la función que lo pinta (`visorPintar`, `dashUpdateGestFab`,
     `dashUpdateAdmFab`): con `DASH` en `null`, las tres esconden. Lo destapó P418 en la suite: un caso anterior dejaba el botón de
     gestiones encima de la pregunta de «recordar». El camino real: el arranque abre el panel con la sesión guardada, en una vista con
     gestiones; la ✕ de la cabecera lo cierra; «Estadísticas» (`abrirDestinoEstadisticas`) va a la carga del empleado
     (`portalAutoLoginEmpleado`), porque el perfil no da paneles. Se mide por alcance (lo que toca el dedo en el centro de cada control),
     y contra la misma carga sin un panel cerrado antes: mientras carga no se suma nada que no esté sin él.
     Es una INCLUSIÓN y no una igualdad, medido: después de cerrar el panel falta la ← (`#portalBackBtn`). La pinta
     `dashUpdateBackBtn` con el perfil de ahora, y en la línea de base aparece sólo porque nadie la pintó desde que abrió la página (el
     HTML la trae visible). Que falte no ofrece nada de otro panel; que sobre, sí.
     ⚠️ P431 (F134) · DESDE ACÁ, «ESTADÍSTICAS» ABRE EL SELECTOR DE LAS PESTAÑAS DEL ADMINISTRADOR, y la carga que se mide es la de una
     pestaña (`portalPestana` → `portalAutoLoginSupervisor`, que muestra `#portalDash` antes de la respuesta). Ahora la protegen DOS
     lugares: `closePortal` (estas tres líneas) y `openPortalGate`, que esconde lo pintado para el panel que se deja (`dashCromoSoltar`,
     P431: soltar el panel no despinta lo que se pintó para él). Cada uno alcanza solo en este camino: el discriminador saca los dos («la redundancia tapa el discriminador»).
     Las tres líneas solas tienen su discriminador en el caso siguiente, por la portada, donde no pasa `openPortalGate`.
     ⚠️ K04 (P442) · el servicio médico abre con su INICIO, y ahí las gestiones van en la botonera, no en el botón flotante (decisión de
     Franco, D2): el botón vuelve con una persona elegida (`dashGoPerson`, el toque de la lista). Para medir las tres líneas, el panel
     que se cierra tiene a una persona elegida (la respuesta trae una fila suya). La botonera la suelta la carga (`dashMostrarEsqueleto`
     → `dashCabSoltar`), y eso lo mide p431 con su discriminador. */
  const CUATRO = ['#visorCabBtn', '#admFab', '#gestFab .gest-fab-main', '#gestFabInfoBtn'];
  const alcanza = el => { const b = el.getBoundingClientRect(); if (b.width < 1 || b.height < 1) return false;
    const c = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, b.left + b.width / 2)), Math.min(innerHeight - 1, Math.max(0, b.top + b.height / 2)));
    return !!(c && (c === el || el.contains(c))); };
  const cuatro = () => CUATRO.filter(sel => { const el = document.querySelector(sel); return !!el && alcanza(el); });
  const todos = () => [...document.querySelectorAll('#portalDash button, #portalDash a[href], #portalDash [onclick], #portalDash input, #portalDash select')]
    .filter(alcanza).map(el => el.id ? '#' + el.id : el.tagName + '.' + String(el.className || '').trim().split(/\s+/)[0]).sort();
  const medir = async (sab, conPanel, sabGate) => {
    const prev = p423Guardar(), e = p423Espiar(), hist = p423SinHistorial();
    const volver = sab ? p423Sabotear('closePortal', sab) : null;
    const volverGate = sabGate ? p423Sabotear('openPortalGate', sabGate) : null;
    const r = {};
    try {
      p423TelefonoDelAdmin({ empresa: P423_EMP, vista: 'medico' });   // una vista con gestiones
      e.auto = p423ConUnaFila;
      if (conPanel) {
        r.abrio = admAbrirAlArrancar(true);
        await p423Espera(() => !!DASH && !!DASH.visor);
        await p423Tic();
        dashGoPerson(P423_UNO); await p423Tic();   // K04 · con una persona elegida está el botón de gestiones
        r.conPanel = cuatro();
        document.querySelector('#portalDash .portal-x').click();   // la ✕ de la cabecera
        r.cerro = !document.getElementById('portalOverlay').classList.contains('show') && !DASH;
      }
      e.auto = null;                       // la carga de la pestaña queda en vuelo: es el momento que se mide
      const n0 = e.pedidos.length;
      abrirDestinoEstadisticas();
      r.selector = document.getElementById('portalGate').style.display !== 'none' && e.pedidos.length === n0;   // P431
      document.getElementById('ptabSup').click(); void document.body.offsetWidth;
      r.pidio = e.pedidos.slice(n0).map(p => p.action);
      r.cargando = document.getElementById('portalDash').style.display !== 'none' && !DASH;
      r.cuatro = cuatro();
      r.todos = todos();
      closePortalUI();                     // la carga se cancela (`cargaCancelar`): su respuesta ya no se aplica
      if (e.responder) e.responder({ ok: false });
      await p423Tic();
    } finally { if (volverGate) volverGate(); if (volver) volver(); e.restaurar(); p423Restaurar(prev); hist(); }
    return r;
  };
  const base = await medir(null, false);
  PRUEBAS.cierto(base.selector, 'guarda · «Estadísticas» abre el selector de las pestañas, sin pedir nada (P431)');
  PRUEBAS.igual(base.pidio, ['supervisor'], 'guarda · sin panel antes, la pestaña pidió su panel');
  PRUEBAS.cierto(base.cargando, 'guarda · y la pantalla está cargando, sin panel');
  PRUEBAS.igual(base.cuatro, [], 'guarda · sin panel antes, ninguno de los cuatro se puede tocar');
  const ok = await medir(null, true);
  PRUEBAS.cierto(ok.abrio, 'guarda · el arranque abrió el panel');
  PRUEBAS.igual(ok.conPanel, CUATRO, 'CONTROL · con el panel abierto, los cuatro se pueden tocar: la vista tiene visor, flotante y gestiones');
  PRUEBAS.cierto(ok.cerro, 'guarda · la ✕ cerró el panel');
  PRUEBAS.cierto(ok.selector, 'guarda · «Estadísticas» abre el selector (P431)');
  PRUEBAS.igual(ok.pidio, ['supervisor'], 'guarda · la pestaña pidió su panel');
  PRUEBAS.cierto(ok.cargando, 'guarda · y la pantalla está cargando, sin panel');
  PRUEBAS.igual(ok.cuatro, [], '🔒 mientras carga, no se puede tocar nada del panel cerrado');
  PRUEBAS.igual(ok.todos.filter(x => base.todos.indexOf(x) < 0), [],
    '🔒 mientras carga no se puede tocar nada que no esté sin un panel cerrado antes · ' + ok.todos.join(' ') + ' contra ' + base.todos.join(' '));
  const sinGate = [['dashCromoSoltar();', ';']];
  const mal = await medir([['  try { visorPintar(); } catch(e){}\n  try { dashUpdateGestFab(); } catch(e){}\n  try { dashUpdateAdmFab(); } catch(e){}\n', '']], true, sinGate);
  PRUEBAS.igual(mal.conPanel, CUATRO, 'guarda del discriminador · el panel abrió con los cuatro');
  PRUEBAS.igual(mal.cuatro, CUATRO, 'DISCRIMINADOR · sin las tres líneas de `closePortal` ni `dashCromoSoltar`, los cuatro quedaban tocables mientras carga');
});

PRUEBAS.caso('🔒 P423 · y por «Administrador» de la portada: sin perfil completo, la ✕ lleva a la portada y volver a entrar no deja tocable nada del panel cerrado mientras carga', async () => {
  /* R19 · lo decide `closePortal` con las tres líneas del caso anterior (`visorPintar`, `dashUpdateGestFab`, `dashUpdateAdmFab`).
     ⚠️ P431, verificador 2ª vuelta · ÉSTE es el camino donde esas tres líneas son la ÚNICA protección. Sin perfil completo no hay
     pestañas (`admPestanas()` vacío), la ✕ lleva a la portada y «Administrador» entra por `splashAdmin` → `splashAbrirPortal` +
     `portalAutoLoginSupervisor`, que muestra `#portalDash` antes de la respuesta SIN pasar por `openPortalGate` (que desde P431 esconde
     lo pintado, `dashCromoSoltar`). En P431 el caso anterior pasó a medir la carga de una pestaña, donde protegen las dos, y su
     discriminador saca las dos: sacar sólo estas tres líneas no ponía nada en rojo (el verificador lo corrió sobre 188 casos: el mismo
     rojo ajeno con y sin ellas). Éste les devuelve su discriminador propio.
     ⚠️ K04 (P442) · como en el caso anterior, el panel que se cierra tiene a una persona elegida: es donde está el botón de gestiones. */
  const CUATRO = ['#visorCabBtn', '#admFab', '#gestFab .gest-fab-main', '#gestFabInfoBtn'];
  const TRES = '  try { visorPintar(); } catch(e){}\n  try { dashUpdateGestFab(); } catch(e){}\n  try { dashUpdateAdmFab(); } catch(e){}\n';
  const alcanza = el => { const b = el.getBoundingClientRect(); if (b.width < 1 || b.height < 1) return false;
    const c = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, b.left + b.width / 2)), Math.min(innerHeight - 1, Math.max(0, b.top + b.height / 2)));
    return !!(c && (c === el || el.contains(c))); };
  const cuatro = () => CUATRO.filter(sel => { const el = document.querySelector(sel); return !!el && alcanza(el); });
  const medir = async (sab) => {
    const prev = p423Guardar(), e = p423Espiar(), hist = p423SinHistorial();
    const volver = sab ? p423Sabotear('closePortal', sab) : null;
    const og = window.openPortalGate;
    const r = {};
    try {
      p423TelefonoDelAdmin({ empresa: P423_EMP, vista: 'medico' });   // una vista con gestiones
      setProfile({ nombre: P423_PERFIL.nombre, empresa: P423_EMP });   // sin perfil completo: no hay pestañas y la ✕ lleva a la portada
      r.sinPestanas = !perfilCompleto(getProfile()) && admPestanas() === '';
      e.auto = p423ConUnaFila;
      r.abrio = admAbrirAlArrancar(false);
      await p423Espera(() => !!DASH && !!DASH.visor, 4000);
      await p423Espera(() => !document.getElementById('portalDash').hasAttribute('inert'));
      await p423Tic(80);
      dashGoPerson(P423_UNO); await p423Tic();   // K04 · con una persona elegida está el botón de gestiones
      r.conPanel = cuatro();
      document.querySelector('#portalDash .portal-x').click();   // la ✕ de la cabecera
      r.portada = document.getElementById('splashOv').classList.contains('show') && !DASH;
      e.auto = null;                       // la carga queda en vuelo: es el momento que se mide
      let porGate = 0;
      window.openPortalGate = function(){ porGate++; return og.apply(this, arguments); };
      const n0 = e.pedidos.length;
      document.querySelector('.splash-link--admin').click(); void document.body.offsetWidth;
      window.openPortalGate = og;
      r.porGate = porGate;
      r.pidio = e.pedidos.slice(n0).map(p => p.action);
      r.cargando = document.getElementById('portalDash').style.display !== 'none' && !DASH;
      r.cuatro = cuatro();
      closePortalUI();                     // la carga se cancela (`cargaCancelar`): su respuesta ya no se aplica
      if (e.responder) e.responder({ ok: false });
      await p423Tic();
    } finally { window.openPortalGate = og; if (volver) volver(); e.restaurar(); p423Restaurar(prev); hist(); }
    return r;
  };
  const ok = await medir(null);
  PRUEBAS.cierto(ok.sinPestanas, 'guarda · sin perfil completo no hay pestañas del administrador');
  PRUEBAS.cierto(ok.abrio, 'guarda · el arranque abrió el panel');
  PRUEBAS.igual(ok.conPanel, CUATRO, 'CONTROL · con el panel abierto, los cuatro se pueden tocar');
  PRUEBAS.cierto(ok.portada, 'guarda · la ✕ llevó a la portada');
  PRUEBAS.igual(ok.porGate, 0, 'guarda · «Administrador» de la portada no pasa por `openPortalGate`: las tres líneas son la única protección');
  PRUEBAS.igual(ok.pidio, ['supervisor'], 'guarda · «Administrador» pidió su panel');
  PRUEBAS.cierto(ok.cargando, 'guarda · y la pantalla está cargando, sin panel');
  PRUEBAS.igual(ok.cuatro, [], '🔒 mientras carga, no se puede tocar nada del panel cerrado');
  const mal = await medir([[TRES, '']]);
  PRUEBAS.igual(mal.conPanel, CUATRO, 'guarda del discriminador · el panel abrió con los cuatro');
  PRUEBAS.cierto(mal.cargando && mal.porGate === 0, 'guarda del discriminador · el mismo camino, cargando');
  PRUEBAS.igual(mal.cuatro, CUATRO, 'DISCRIMINADOR · sin las tres líneas de `closePortal` (y sin tocar `openPortalGate`), los cuatro quedaban tocables mientras carga');
});
