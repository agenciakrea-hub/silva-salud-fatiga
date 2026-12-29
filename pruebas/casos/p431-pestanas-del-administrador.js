PRUEBAS.grupo('P431 · Las pestañas de «Estadísticas» en el teléfono del administrador (2026-12-23)');

/* Pedido de Franco (F134, panel del 2026-12-23), la opción que eligió: «Toca Supervisor, Servicio médico o Dirección y entra al de
   Silva con los datos reales, sin escribir nada. Es para mirar».
   Camino real (R17): «Estadísticas» es `abrirDestinoEstadisticas` (el botón de la barra); las pestañas se tocan con `.click()` sobre
   los botones de verdad (`#ptabSup`, `#ptabMed`, `#ptabHseq`); la ← es `#portalBackBtn` y el «atrás» del teléfono, `silvaAtras`.
   `dashRequest` está espiado y contesta como `accesoPanel_` del .gs; nada sale a la red.
   R19 · de dónde sale el derecho: el panel lo abre `accesoPanel_` del .gs con el token de la cuenta `*` y los parámetros del visor
   (`verEmpresa`, `verVista`, que arma `visorParams`), los mismos que manda el selector del visor desde P386; el visor no escribe
   (ADR 007, `acc.soloLectura`). La app no agrega un derecho: arma el pedido que el administrador ya podía hacer desde el visor. */

const P431_TOK = 'ses_p431.tok';
const P431_EMP = 'Aeroambulancias Silva';
const P431_CUENTAS = ['Aeroambulancias Silva', 'Consorcio HELITEC'];
const P431_PERFIL = { nombre:'Rosa Mena P431', cedula:'V-431431', empresa:P431_EMP, departamento:'Dirección', cargo:'Directora',
                      sexo:'Femenino', edad:'51', telefono:'04141112233', email:'rosa.p431@ejemplo.co', esPiloto:false };

/* La respuesta de `accesoPanel_` a un pedido del administrador: sin visor, el administrador de siempre; con `verEmpresa` de una cuenta
   que existe, el rol de esa cuenta (Dirección viaja como la vista `hseq`); con una que no está en `Accesos`, el administrador de
   siempre con `visorError:"empresa"`, como en p423. */
function p431Responde(b){
  const ve = b.verEmpresa || '', vv = b.verVista || '';
  const d = { ok:true, rol:'admin', vista:'medico', combinada:false, referencia:{ kss:5 }, metricas:['kss'], registros:[], comentarios:[],
              pvt:[], aptitud:[], operacional:[], turnos:[], config:{}, marca:null, duty:null, ausencias:{}, atajosAdmin:[], visor:null,
              visorError:null, cuentas: P431_CUENTAS.map(e => ({ empresa:e, combinada:false, tieneHseq:true })) };
  if (ve && P431_CUENTAS.indexOf(ve) < 0){ d.visorError = 'empresa'; return d; }
  if (ve || vv){ d.rol = ve ? 'supervisor' : 'admin'; d.vista = vv === 'direccion' ? 'hseq' : (vv || 'medico'); d.visor = { empresa: ve, vista: vv || 'medico' }; }
  if (vv === 'hseq') d.panel = 'hseq';   // el panel de HSEQ sólo con el visor pedido así (`esPanelHseq_`); Dirección no lo es
  return d;
}

/* El estado de la suite, como en p423: se guarda todo y se repone con el portal cerrado. */
function p431Guardar(){
  const o = {};
  for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); o[k] = localStorage.getItem(k); }
  let ss = null; try { ss = sessionStorage.getItem(K_ADM_OK); } catch(e){}
  return { ls:o, dash:DASH, adm:ADM_PASS, ss:ss, entrada: window._admEntrada };
}
function p431Restaurar(prev){
  localStorage.clear();
  Object.keys(prev.ls).forEach(k => { try { localStorage.setItem(k, prev.ls[k]); } catch(e){} });
  const ov = document.getElementById('portalOverlay');
  if ((ov && ov.classList.contains('show')) || DASH){ try { closePortalUI(); } catch(e){} }
  try { portalDemoModo(false); } catch(e){}
  try { portalReponerLoDeEmpresa(); } catch(e){}
  try { if (prev.ss === null) sessionStorage.removeItem(K_ADM_OK); else sessionStorage.setItem(K_ADM_OK, prev.ss); } catch(e){}
  ADM_PASS = prev.adm;
  ['admPanel', 'admBox'].forEach(id => { const e = document.getElementById(id); if (e) e.hidden = true; });
  try { document.getElementById('adminBox').style.display = 'none'; } catch(e){}
  ['admPass', 'pAdminPass'].forEach(id => { const e = document.getElementById(id); if (e) e.value = ''; });
  ['admErr', 'adminErr', 'portalErr'].forEach(id => { const e = document.getElementById(id); if (e) e.textContent = ''; });
  try { DASH = prev.dash; } catch(e){}
  window._admEntrada = prev.entrada;
  try { visorPintar(); dashUpdateGestFab(); dashUpdateAdmFab(); } catch(e){}
  try { miRolPintar(); } catch(e){}
  try { syncScrollLock(); } catch(e){}
}
/* `dashRequest` (con `est.auto` contesta al instante; con `est.falla`, el pedido del panel falla como sin señal), `fetch`, los
   toasts. */
function p431Espiar(){
  const o = { req: window.dashRequest, fetch: window.fetch, reloj: window.fetchConReloj, toast: window.showToast };
  const est = { pedidos: [], toasts: [], auto: null, falla: null };
  window.dashRequest = p => {
    est.pedidos.push(Object.assign({}, p));
    if (est.falla && p.action === 'supervisor') return Promise.reject(est.falla);
    return new Promise(res => { if (est.auto) res(est.auto(p)); });
  };
  window.fetch = () => new Promise(() => {});
  window.fetchConReloj = () => new Promise(() => {});
  window.showToast = m => { est.toasts.push(String(m)); };
  est.restaurar = () => { window.dashRequest = o.req; window.fetch = o.fetch; window.fetchConReloj = o.reloj; window.showToast = o.toast; };
  return est;
}
/* `navPush`/`navConsumir` sin efecto (tope de 50 entradas del historial de la pestaña, `pruebas/LEEME.md`). Se restauran DESPUÉS de
   `p431Restaurar`: con el `navConsumir` real, su cierre haría un `history.back()` de una entrada que nadie apiló. */
function p431SinHistorial(){
  const np = window.navPush, nc = window.navConsumir;
  window.navPush = () => {}; window.navConsumir = () => {};
  return () => { window.navPush = np; window.navConsumir = nc; };
}
/* Reemplaza una función de la app por su propia fuente con cambios, como `p423Sabotear`: falla en voz alta si el cambio no aplica. */
function p431Sabotear(nombre, pares){
  const orig = window[nombre];
  if (typeof orig !== 'function') throw new Error('p431: no existe la función ' + nombre);
  let src = orig.toString();
  pares.forEach(par => {
    const n = src.split(par[0]).length - 1;
    if (n !== 1) throw new Error('p431: el sabotaje de ' + nombre + ' no aplica: «' + par[0].slice(0, 80) + '» aparece ' + n + ' veces');
    src = src.replace(par[0], () => par[1]);
  });
  (0, eval)(src);
  if (window[nombre] === orig) throw new Error('p431: el sabotaje de ' + nombre + ' no reemplazó la función');
  return () => { window[nombre] = orig; };
}
/* El teléfono del administrador: consentimiento firmado, la sesión de administrador guardada, sin contraseñas de empresa, y el perfil
   que se pase (por defecto, completo y SIN paneles en la nómina). */
function p431Telefono(visor, perfil){
  const cons = { items:{} };
  CONSENTIMIENTOS.forEach(c => { cons.items[c.k] = c.v; });
  localStorage.setItem(K_CONSENT, JSON.stringify(cons));
  localStorage.setItem(K_TEXTO, '1');
  [K_DASH_CREDS, K_DASH_CREDS_MED, K_DASH_CREDS_HSEQ].forEach(k => localStorage.removeItem(k));
  setProfile(perfil || Object.assign({}, P431_PERFIL));
  localStorage.setItem(K_DASH_CREDS_ADM, JSON.stringify({ usuario:'*', token:P431_TOK }));
  if (visor) localStorage.setItem(K_ADM_VISOR, JSON.stringify(visor)); else localStorage.removeItem(K_ADM_VISOR);
}
const p431Espera = (fn, ms) => PRUEBAS.esperarA(fn, ms || 3000);
const p431Tic = ms => new Promise(res => setTimeout(res, ms || 60));
const p431Panel = e => e.pedidos.filter(p => p.action === 'supervisor');
const p431Pedido = p => ({ admin: p.usuario === '*' && p.pass === P431_TOK, verEmpresa: p.verEmpresa || '', verVista: p.verVista || '' });
const p431Visor = () => (DASH && DASH.visor) ? { empresa: DASH.visor.empresa, vista: DASH.visor.vista } : null;
const p431Flecha = () => (document.getElementById('portalBackBtn') || {}).style.display !== 'none';
/* Lo que se ve del selector: si está abierto, qué pestañas, cuál está marcada, si está la nota y si está el formulario. */
function p431Selector(){
  const ov = document.getElementById('portalOverlay'), gate = document.getElementById('portalGate');
  const nota = document.getElementById('portalAdmNota'), tira = document.querySelector('#portalGate .portal-tabs');
  return {
    abierto: !!ov && ov.classList.contains('show'),
    gate: !!gate && gate.style.display !== 'none',
    tira: !!tira && tira.style.display !== 'none',
    tabs: ['ptabEmp', 'ptabSup', 'ptabMed', 'ptabHseq'].filter(id => { const b = document.getElementById(id); return !!b && b.style.display !== 'none'; }),
    activa: (document.querySelector('#portalGate .ptab.active') || {}).id || '',
    nota: !!nota && !nota.hidden && nota.textContent.indexOf(P431_EMP) >= 0,
    form: !!gate && gate.style.display !== 'none' && document.getElementById('portalSup').style.display !== 'none'
  };
}

/* ═══ 1 · LAS TRES PESTAÑAS ═════════════════════════════════════════════════════════════════════════════════════════════════ */

PRUEBAS.caso('🔴 P431 · con la sesión de administrador, «Estadísticas» muestra las tres pestañas y cada una abre el panel de su empresa sin contraseña; la ← vuelve al selector', async () => {
  const PESTANAS = [['ptabSup', 'supervisor'], ['ptabMed', 'medico'], ['ptabHseq', 'direccion']];
  const medir = async (sabs, cuantas) => {
    const prev = p431Guardar(), e = p431Espiar(), hist = p431SinHistorial();
    const r = { vistas: [] };
    let volver = [];
    try {
      volver = (sabs || []).map(s => p431Sabotear(s[0], s[1]));
      /* lo recordado es OTRA empresa y otra vista: la pestaña no la usa, y no la pisa */
      p431Telefono({ empresa:'Consorcio HELITEC', vista:'hseq' });
      e.auto = p431Responde;
      abrirDestinoEstadisticas();
      await p431Tic();
      r.selector = p431Selector();
      r.pedidosAlAbrir = p431Panel(e).length;
      for (const [id, vista] of PESTANAS.slice(0, cuantas === undefined ? 3 : cuantas)){
        const n = p431Panel(e).length, antes = DASH;
        document.getElementById(id).click();
        const entro = await p431Espera(() => p431Panel(e).length > n && !!DASH && DASH !== antes && !!DASH.visor, 1500);
        await p431Tic();
        const v = { id: id, vista: vista, entro: entro, pedidos: p431Panel(e).slice(n).map(p431Pedido), visor: p431Visor(),
                    panel: document.getElementById('portalDash').style.display !== 'none', flecha: p431Flecha(), form: p431Selector().form };
        const n2 = p431Panel(e).length;
        document.getElementById('portalBackBtn').click();
        await p431Tic();
        v.alVolver = p431Selector();
        v.pidioAlVolver = p431Panel(e).length - n2;
        r.vistas.push(v);
      }
      r.recordado = JSON.parse(localStorage.getItem(K_ADM_VISOR) || 'null');
    } finally { volver.reverse().forEach(f => f()); e.restaurar(); p431Restaurar(prev); hist(); }
    return r;
  };

  const ok = await medir();
  PRUEBAS.cierto(ok.selector.abierto && ok.selector.gate, 'precondición · «Estadísticas» abre el selector');
  PRUEBAS.igual(ok.selector.tabs, ['ptabEmp', 'ptabSup', 'ptabMed', 'ptabHseq'], '🔴 con las tres pestañas de empresa, aunque la nómina no le dé ningún panel');
  PRUEBAS.igual(ok.selector.activa, 'ptabEmp', 'abre en «Mis estadísticas»');
  PRUEBAS.falso(ok.selector.form, 'sin el formulario de usuario y contraseña');
  PRUEBAS.cierto(ok.selector.nota, 'y una línea, con la empresa, dice qué hacen las pestañas');
  PRUEBAS.igual(ok.pedidosAlAbrir, 0, 'abrir el selector no entra solo a ningún panel');
  PRUEBAS.igual(ok.vistas.length, 3, 'guarda · se tocaron las tres');
  ok.vistas.forEach(v => {
    PRUEBAS.igual(v.pedidos, [{ admin:true, verEmpresa:P431_EMP, verVista:v.vista }],
      '🔴 ' + v.id + ' · un pedido con la sesión de administrador, en la empresa del perfil y la vista ' + v.vista);
    PRUEBAS.igual(v.visor, { empresa:P431_EMP, vista:v.vista }, v.id + ' · y abre ese panel en el visor, que es de sólo lectura');
    PRUEBAS.cierto(v.panel && !v.form, v.id + ' · sin pasar por el formulario');
    PRUEBAS.cierto(v.flecha, v.id + ' · con la ← a la vista');
    PRUEBAS.cierto(v.alVolver.abierto && v.alVolver.gate && v.alVolver.nota && v.alVolver.tabs.length === 4 && v.alVolver.activa === 'ptabEmp',
      '🔒 ' + v.id + ' · la ← vuelve al selector de las pestañas');
    PRUEBAS.igual(v.pidioAlVolver, 0, v.id + ' · y volver no pide nada');
  });
  PRUEBAS.igual(ok.recordado, { empresa:'Consorcio HELITEC', vista:'hseq' }, '🔒 la vista recordada para la próxima apertura no cambia');

  /* DISCRIMINADORES · uno por pieza */
  const d1 = await medir([['portalPestana', [['if (vista && admPestanas()){ admAbrirPestana(vista); return; }', '']]]], 1);
  PRUEBAS.igual(d1.vistas[0].pedidos, [], 'DISCRIMINADOR · con la pestaña de antes (`portalMode`), tocar Supervisor no pide nada');
  PRUEBAS.cierto(d1.vistas[0].form, 'DISCRIMINADOR · y muestra el formulario de la contraseña');
  const d2 = await medir([['abrirDestinoEstadisticas', [['if (admPestanas()){ openPortalGate(); return; }', '']]]], 0);
  PRUEBAS.falso(d2.selector.gate, 'DISCRIMINADOR · sin el atajo, «Estadísticas» (la nómina no le da paneles) va a sus estadísticas, sin selector');
  const d3 = await medir([['openPortalGate', [["const panelesG = empAdm ? ['supervisor', 'medico', 'hseq'] : rolesConPanel(p);", 'const panelesG = rolesConPanel(p);']]]], 0);
  PRUEBAS.igual(d3.selector.tabs, ['ptabEmp'], 'DISCRIMINADOR · sin las tres pestañas del administrador, el selector sólo trae «Mis estadísticas»');
  const d4 = await medir([['admVisorDeEntrada', [['if (opc && opc.pestana && ADM_VISOR_VISTAS.indexOf(opc.pestana.vista) >= 0) return', 'if (false) return']]]], 1);
  PRUEBAS.igual(d4.vistas[0].pedidos, [{ admin:true, verEmpresa:'Consorcio HELITEC', verVista:'hseq' }],
    'DISCRIMINADOR · sin la vista de la pestaña, el pedido va a la recordada');
  const d5 = await medir([['portalBackToGate', [['p.esSupervisor || p.esServicioMedico || admPestanas()', 'p.esSupervisor || p.esServicioMedico']]]], 1);
  PRUEBAS.falso(d5.vistas[0].alVolver.abierto, 'DISCRIMINADOR · con la ← de antes, el administrador sale del panel en vez de volver al selector');
});

/* ═══ 2 · LA EMPRESA DEL PERFIL SIN CUENTA ══════════════════════════════════════════════════════════════════════════════════ */

PRUEBAS.caso('🔴 P431 · si la empresa del perfil no tiene cuenta, la pestaña avisa y abre «Todas las empresas · Dirección», y no toca la vista recordada', async () => {
  const SIN = 'Transportes Sin Cuenta P431';
  const medir = async (sabs) => {
    const prev = p431Guardar(), e = p431Espiar(), hist = p431SinHistorial();
    const r = {};
    let volver = [];
    try {
      volver = (sabs || []).map(s => p431Sabotear(s[0], s[1]));
      p431Telefono({ empresa:'Consorcio HELITEC', vista:'supervisor' }, Object.assign({}, P431_PERFIL, { empresa: SIN }));
      e.auto = p431Responde;
      abrirDestinoEstadisticas();
      document.getElementById('ptabMed').click();
      r.entro = await p431Espera(() => p431Panel(e).length >= 2 && !!DASH && !!DASH.visor);
      await p431Tic();
      r.pedidos = p431Panel(e).map(p431Pedido);
      r.visor = p431Visor();
      r.aviso = e.toasts.indexOf(t('ts_visor_empresa_no')) >= 0;
      r.recordado = JSON.parse(localStorage.getItem(K_ADM_VISOR) || 'null');
    } finally { volver.reverse().forEach(f => f()); e.restaurar(); p431Restaurar(prev); hist(); }
    return r;
  };
  const ok = await medir();
  PRUEBAS.cierto(ok.entro, 'guarda · entró');
  PRUEBAS.igual(ok.pedidos, [{ admin:true, verEmpresa:SIN, verVista:'medico' }, { admin:true, verEmpresa:'', verVista:'direccion' }],
    '🔴 pide la empresa del perfil y, como no tiene cuenta, «Todas las empresas · Dirección»: no el panel con nombres de todas');
  PRUEBAS.igual(ok.visor, { empresa:'', vista:'direccion' }, 'y ése es el panel que queda abierto');
  PRUEBAS.cierto(ok.aviso, 'con el aviso de que esa empresa no tiene cuenta');
  PRUEBAS.igual(ok.recordado, { empresa:'Consorcio HELITEC', vista:'supervisor' },
    '🔒 la vista recordada sigue siendo la que se eligió en el visor: la pestaña no la olvida ni la pisa');
  const mal = await medir([['portalAutoLoginSupervisor', [['if (!pestana) admVisorOlvidar();', 'admVisorOlvidar();'],
                                                         ['if (opc && opc.todas && !pestana) admVisorRecordar(d, params);', 'if (opc && opc.todas) admVisorRecordar(d, params);']]]]);
  PRUEBAS.igual(mal.recordado, { empresa:'', vista:'direccion' }, 'DISCRIMINADOR · con la caída de antes, la vista recordada se pierde y queda «Todas · Dirección»');
});

/* ═══ 3 · «ATRÁS» ═══════════════════════════════════════════════════════════════════════════════════════════════════════════ */

PRUEBAS.caso('🔒 P431 · el «atrás» del teléfono cierra el panel abierto desde una pestaña, sin pedir otro; sin perfil completo, la ← sigue cerrando como antes', async () => {
  /* R19 · el «atrás» lo decide `dashAtras` contra la vista de entrada que anota `admEntradaPintar` (P423 · H1): la de la pestaña es
     la entrada, así que «atrás» no tiene a dónde volver y sale, como en todos los paneles. Sin esa anotación, `visorVolverEntrada`
     volvería a la entrada por defecto, «Todas · Servicio médico», que es la de los nombres de todas las empresas. */
  const medir = async (sabs) => {
    const prev = p431Guardar(), e = p431Espiar(), hist = p431SinHistorial();
    const r = {};
    let volver = [];
    try {
      volver = (sabs || []).map(s => p431Sabotear(s[0], s[1]));
      p431Telefono(null);
      e.auto = p431Responde;
      abrirDestinoEstadisticas();
      document.getElementById('ptabSup').click();
      r.entro = await p431Espera(() => p431Panel(e).length >= 1 && !!DASH && !!DASH.visor);
      await p431Tic();
      const n = p431Panel(e).length;
      silvaAtras();
      await p431Tic();
      r.telefonoCerro = !document.getElementById('portalOverlay').classList.contains('show');
      r.telefonoPidio = p431Panel(e).slice(n).map(p431Pedido);
      /* el teléfono sin perfil completo: no hay «empresa del perfil», así que no hay pestañas. El panel del administrador se abre solo al
         arrancar (`admAbrirAlArrancar(false)`, como lo llama el arranque sin perfil) y la ← de su entrada cierra, como en P423 */
      closePortalUI();
      p431Telefono(null, { nombre:'Rosa Mena P431', empresa:P431_EMP });
      e.pedidos.length = 0;
      r.abrioSinPerfil = admAbrirAlArrancar(false);
      await p431Espera(() => p431Panel(e).length >= 1 && !!DASH && !!DASH.visor);
      await p431Tic();
      r.flechaSinPerfil = p431Flecha();
      const n2 = p431Panel(e).length;
      document.getElementById('portalBackBtn').click();
      await p431Tic();
      r.cerroSinPerfil = !document.getElementById('portalOverlay').classList.contains('show') && p431Panel(e).length === n2;
    } finally { volver.reverse().forEach(f => f()); e.restaurar(); p431Restaurar(prev); hist(); }
    return r;
  };
  const ok = await medir();
  PRUEBAS.cierto(ok.entro, 'guarda · la pestaña abrió el panel');
  PRUEBAS.cierto(ok.telefonoCerro, '🔒 el «atrás» del teléfono, desde la entrada de la pestaña, cierra el panel');
  PRUEBAS.igual(ok.telefonoPidio, [], '🔒 sin pedir otro panel (nunca «Todas · Servicio médico»)');
  PRUEBAS.cierto(ok.abrioSinPerfil, 'guarda · sin perfil completo, el arranque abrió el panel del administrador');
  PRUEBAS.falso(ok.flechaSinPerfil, 'sin perfil completo no hay selector de pestañas: en la entrada no se ofrece la ←');
  PRUEBAS.cierto(ok.cerroSinPerfil, 'y la ← de la entrada cierra el panel, como antes de P431');
  const mal = await medir([['admEntradaPintar', [['_admEntrada = L ? { empresa: L.empresa, vista: L.vista, enCasa: L.enCasa, pestana: !!pestana } : null;', '_admEntrada = null;']]]]);
  PRUEBAS.falso(mal.telefonoCerro, 'DISCRIMINADOR · sin la vista de entrada anotada, el «atrás» no cierra');
  PRUEBAS.igual(mal.telefonoPidio, [{ admin:true, verEmpresa:'', verVista:'' }], 'DISCRIMINADOR · y pide «Todas · Servicio médico», la de los nombres');
  const mal2 = await medir([['admPestanas', [["return perfilCompleto(p) ? String(p.empresa || '').trim() : '';", "return '" + P431_EMP + "';"]]]]);
  PRUEBAS.cierto(mal2.flechaSinPerfil && !mal2.cerroSinPerfil, 'DISCRIMINADOR · si las pestañas no miraran el perfil, sin perfil la ← iría a un selector');
});

/* ═══ 4 · SIN SEÑAL ═════════════════════════════════════════════════════════════════════════════════════════════════════════ */

PRUEBAS.caso('🔒 P431 · sin señal, la pestaña vuelve al selector con el aviso, y la sesión de administrador queda guardada', async () => {
  const medir = async (sabs) => {
    const prev = p431Guardar(), e = p431Espiar(), hist = p431SinHistorial();
    const r = {};
    let volver = [];
    try {
      volver = (sabs || []).map(s => p431Sabotear(s[0], s[1]));
      p431Telefono(null);
      e.falla = new TypeError('Failed to fetch');
      abrirDestinoEstadisticas();
      document.getElementById('ptabHseq').click();
      r.pidio = await p431Espera(() => p431Panel(e).length >= 1, 1500);
      await p431Tic(120);
      r.sel = p431Selector();
      r.adminErr = (document.getElementById('adminErr') || {}).textContent || '';
      r.aviso = e.toasts.indexOf(t('sin_conexion_reintenta')) >= 0;
      r.sesion = !!admSesionGuardada();
    } finally { volver.reverse().forEach(f => f()); e.restaurar(); p431Restaurar(prev); hist(); }
    return r;
  };
  const ok = await medir();
  PRUEBAS.cierto(ok.pidio, 'guarda · la pestaña pidió el panel');
  PRUEBAS.cierto(ok.sel.abierto && ok.sel.gate && ok.sel.tira && ok.sel.tabs.length === 4 && ok.sel.nota,
    '🔒 vuelve al selector de las pestañas, no a la pantalla de la contraseña de administrador');
  PRUEBAS.cierto(ok.aviso, 'con el aviso de que no se pudo conectar');
  PRUEBAS.igual(ok.adminErr, '', 'y sin el error de la pantalla de administrador');
  PRUEBAS.cierto(ok.sesion, '🔒 la sesión de administrador sigue guardada');
  const mal = await medir([['portalAutoLoginSupervisor', [["if (credKey === K_DASH_CREDS_ADM && opc && opc.pestana){ showToast(t('sin_conexion_reintenta')); return; }", '']]]]);
  PRUEBAS.cierto(!mal.sel.tira && mal.adminErr !== '', 'DISCRIMINADOR · sin la vuelta al selector, queda en la pantalla de la contraseña de administrador');
});

/* ═══ 5 · DONDE NO APLICA ═══════════════════════════════════════════════════════════════════════════════════════════════════ */

PRUEBAS.caso('P431 · sin la sesión de administrador, sin perfil completo o en la demostración, las pestañas siguen pidiendo la contraseña', async () => {
  const medir = async (sabs) => {
    const prev = p431Guardar(), e = p431Espiar(), hist = p431SinHistorial();
    const r = {};
    let volver = [];
    const tocar = async id => {
      const n = p431Panel(e).length;
      document.getElementById(id).click();
      await p431Tic(120);
      const s = p431Selector();
      return { pedidos: p431Panel(e).length - n, form: s.form, nota: s.nota };
    };
    try {
      volver = (sabs || []).map(s => p431Sabotear(s[0], s[1]));
      e.auto = p431Responde;
      /* 1 · sin la sesión de administrador, con los tres paneles en la nómina */
      p431Telefono(null, Object.assign({}, P431_PERFIL, { rolesNomina: ['supervisor', 'medico', 'hseq'] }));
      localStorage.removeItem(K_DASH_CREDS_ADM);
      abrirDestinoEstadisticas();
      r.sinSesionSel = p431Selector();
      r.sinSesion = await tocar('ptabSup');
      closePortalUI();
      /* 2 · con la sesión, sin perfil completo (le falta el correo) y con dos paneles en la nómina: «Estadísticas» → `openPortal` →
         `openPortalGate`. Es el camino real; hasta la primera vuelta del verificador esto entraba por `splashPortal`, que nadie
         llama (hallazgo 5, R17). */
      p431Telefono(null, Object.assign({}, P431_PERFIL, { email: '', rolesNomina: ['supervisor', 'medico'] }));
      abrirDestinoEstadisticas();
      r.sinPerfilSel = p431Selector();
      r.sinPerfil = await tocar('ptabMed');
      closePortalUI();
      /* 3 · con la sesión y el perfil completo, en el selector de la demostración (`demoAbrirGate`, ya con la clave validada) */
      p431Telefono(null);
      demoAbrirGate();
      r.demo = await tocar('ptabHseq');
    } finally { volver.reverse().forEach(f => f()); e.restaurar(); p431Restaurar(prev); hist(); }
    return r;
  };
  const ok = await medir();
  PRUEBAS.igual(ok.sinSesionSel.tabs, ['ptabEmp', 'ptabSup', 'ptabMed', 'ptabHseq'], 'guarda · sin la sesión, el selector trae los paneles de la nómina');
  PRUEBAS.falso(ok.sinSesionSel.nota, 'sin la nota de las pestañas del administrador');
  PRUEBAS.cierto(ok.sinSesion.pedidos === 0 && ok.sinSesion.form, 'sin la sesión de administrador, la pestaña muestra el formulario y no pide nada');
  PRUEBAS.igual(ok.sinPerfilSel.tabs, ['ptabSup', 'ptabMed'], 'guarda · sin perfil completo, «Estadísticas» llega al selector por la nómina: sus dos paneles, sin «Mis estadísticas» (sin perfil no hay datos propios)');
  PRUEBAS.cierto(ok.sinPerfil.pedidos === 0 && ok.sinPerfil.form && !ok.sinPerfil.nota, 'sin perfil completo, ídem');
  PRUEBAS.cierto(ok.demo.pedidos === 0 && ok.demo.form && !ok.demo.nota, 'en la demostración, ídem');
  const mal = await medir([['admPestanas', [["if (PORTAL_SOLO_DEMO || !admSesionGuardada()) return '';", ''],
                                            ["return perfilCompleto(p) ? String(p.empresa || '').trim() : '';", "return '" + P431_EMP + "';"]]]]);
  PRUEBAS.cierto(mal.sinPerfil.pedidos > 0 && mal.demo.pedidos > 0, 'DISCRIMINADOR · si las pestañas no miraran el perfil ni la demostración, ahí también abrirían el panel');
});

/* ═══ 6 · QUE ENTREN EN LA PANTALLA ═════════════════════════════════════════════════════════════════════════════════════════ */

PRUEBAS.caso('P431 · las cuatro pestañas entran: si no caben en un renglón pasan a dos, en vez de deslizarse escondidas', async () => {
  /* Medido en P431 (Playwright, 320 a 430 px, letra normal y «Muy grande»): sin `flex-wrap`, «Dirección / HSEQ» quedaba fuera de la
     tira en todos los teléfonos con letra «Muy grande», y a 320 px también con la normal; la tira se deslizaba sin barra. La tira de
     un teléfono de 320 px con letra «Muy grande» mide 255 px: se fija ese ancho, con la letra que tenga la suite. */
  const prev = p431Guardar(), e = p431Espiar(), hist = p431SinHistorial();
  const r = {};
  try {
    p431Telefono(null);
    abrirDestinoEstadisticas();
    const tira = document.querySelector('#portalGate .portal-tabs');
    const medir = () => {
      const rt = tira.getBoundingClientRect();
      const vis = Array.from(tira.querySelectorAll('.ptab')).filter(b => b.style.display !== 'none');
      return { n: vis.length, desborda: tira.scrollWidth > tira.clientWidth + 1,
               fuera: vis.filter(b => { const q = b.getBoundingClientRect(); return q.right > rt.right + 0.5 || q.left < rt.left - 0.5; }).map(b => b.id),
               renglones: new Set(vis.map(b => Math.round(b.getBoundingClientRect().top))).size };
    };
    const w0 = tira.style.width;
    try {
      tira.style.width = '255px';
      r.ok = medir();
      tira.style.flexWrap = 'nowrap';
      r.mal = medir();
    } finally { tira.style.flexWrap = ''; tira.style.width = w0; }
  } finally { e.restaurar(); p431Restaurar(prev); hist(); }
  PRUEBAS.igual(r.ok.n, 4, 'guarda · las cuatro a la vista');
  PRUEBAS.falso(r.ok.desborda, '🔴 la tira no se desliza de costado');
  PRUEBAS.igual(r.ok.fuera, [], 'ninguna pestaña queda fuera de la tira');
  PRUEBAS.cierto(r.ok.renglones >= 2, 'pasan a dos renglones');
  PRUEBAS.cierto(r.mal.desborda && r.mal.fuera.length > 0, 'DISCRIMINADOR · sin `flex-wrap`, en un renglón no entran y alguna queda afuera');
});

/* ═══ 7 · LO QUE QUEDA DEL PANEL ANTERIOR ═══════════════════════════════════════════════════════════════════════════════════ */

PRUEBAS.caso('🔒 P431 · volver con la ← y tocar otra pestaña: mientras carga no se puede tocar nada del panel anterior (el visor, el flotante del administrador, las gestiones, el glosario, el menú de HSEQ)', async () => {
  /* R25 · desde qué estado se llega: la ← (`portalBackToGate`) NO anula `DASH` (a diferencia de la ✕, que lo mide p423), y la pestaña
     siguiente carga en `#portalDash` (`portalAutoLoginSupervisor` lo muestra ANTES de la respuesta). Se mide por alcance (lo que toca
     el dedo en el centro de cada control) contra la misma carga sin un panel antes, como en p423.
     R24 · una instancia de cada familia de panel anterior: Servicio médico (visor, flotante, gestiones y glosario), Supervisor y
     Dirección, que es el panel de HSEQ (su ☰ y su glosario van en la cabecera, `dashUpdateHseqUI`).
     ⚠️ K04 (P442) · el Servicio médico abre con su INICIO, y ahí las gestiones se abren desde la botonera (⌂ · «Abrir panel de
     gestiones ›» · ⓘ), no desde el botón flotante (decisión de Franco, D2). El botón vuelve con una persona elegida (`dashGoPerson`),
     pero desde ahí la ← no vuelve al selector: primero suelta a la persona (`dashUpdateBackBtn`) y deja el inicio, que es el estado
     que se mide. Medido: con una persona elegida, la ← dejó el inicio a la vista y no el selector. Se miden los dos botones de
     gestiones igual (SEIS): ninguno puede quedar tocable mientras carga. */
  const CUATRO = ['#visorCabBtn', '#admFab', '#hseqBar .hseq-bar-sem', '#hseqInfoBtn'];               // el médico con su inicio
  const SEIS = CUATRO.concat(['#gestFab .gest-fab-main', '#gestFabInfoBtn']);
  const alcanza = el => { const b = el.getBoundingClientRect(); if (b.width < 1 || b.height < 1) return false;
    const c = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, b.left + b.width / 2)), Math.min(innerHeight - 1, Math.max(0, b.top + b.height / 2)));
    return !!(c && (c === el || el.contains(c))); };
  const cuatro = () => SEIS.filter(sel => { const el = document.querySelector(sel); return !!el && alcanza(el); });
  const todos = () => [...document.querySelectorAll('#portalDash button, #portalDash a[href], #portalDash [onclick], #portalDash input, #portalDash select')]
    .filter(alcanza).map(el => el.id ? '#' + el.id : el.tagName + '.' + String(el.className || '').trim().split(/\s+/)[0]).sort();
  const medir = async (sabs, previa, siguiente) => {
    const prev = p431Guardar(), e = p431Espiar(), hist = p431SinHistorial();
    const r = {};
    let volver = [];
    try {
      volver = (sabs || []).map(s => p431Sabotear(s[0], s[1]));
      /* «adm» es el panel de HSEQ como vista recordada, abierto con «Administrador / Desarrollador» desde el selector */
      p431Telefono(previa === 'adm' ? { empresa: P431_EMP, vista: 'hseq' } : null);
      e.auto = p431Responde;
      /* la línea de base: un panel de la MISMA vista que la siguiente, abierto y cerrado con la ✕, para que la tira de la cabecera
         quede pintada para esa vista y no por lo que haya dejado el caso anterior de la suite */
      abrirDestinoEstadisticas();
      document.getElementById(siguiente).click();
      await p431Espera(() => !!DASH && !!DASH.visor);
      await p431Tic();
      closePortalUI();
      abrirDestinoEstadisticas();
      if (previa){
        if (previa === 'adm') document.querySelector('#adminSep .admin-toggle').click();
        else document.getElementById(previa).click();
        await p431Espera(() => !!DASH && !!DASH.visor);
        await p431Tic();
        r.conPanel = cuatro();
        r.todosConPanel = todos();
        /* en el panel de HSEQ la ← va adentro del ☰ (`#dfmVolverBtn`, P309): mismo destino */
        document.getElementById(hseqEsPanel() ? 'dfmVolverBtn' : 'portalBackBtn').click();
        await p431Tic();
        r.volvio = p431Selector().gate;
        r.enSelector = cuatro();
      }
      e.auto = null;                                          // la carga de la pestaña siguiente queda en vuelo
      const n0 = p431Panel(e).length;
      document.getElementById(siguiente).click(); void document.body.offsetWidth;
      r.pidio = p431Panel(e).length - n0;
      r.cargando = document.getElementById('portalDash').style.display !== 'none';
      r.cuatro = cuatro();
      r.todos = todos();
      closePortalUI();
      await p431Tic();
    } finally { volver.reverse().forEach(f => f()); e.restaurar(); p431Restaurar(prev); hist(); }
    return r;
  };
  const sinTocar = (ok, base) => ok.todos.filter(x => base.todos.indexOf(x) < 0);
  const baseSup = await medir(null, null, 'ptabSup'), baseMed = await medir(null, null, 'ptabMed');
  PRUEBAS.cierto(baseSup.pidio === 1 && baseSup.cargando && baseMed.pidio === 1 && baseMed.cargando, 'guarda · sin panel antes, la pestaña pidió y la pantalla está cargando');
  PRUEBAS.igual([baseSup.cuatro, baseMed.cuatro], [[], []], 'guarda · sin panel antes, ninguno de los cuatro se puede tocar');
  const FAMILIAS = [['ptabMed', 'ptabSup', baseSup], ['ptabHseq', 'ptabSup', baseSup], ['ptabSup', 'ptabMed', baseMed], ['adm', 'ptabSup', baseSup]];
  const res = [];
  for (const [previa, siguiente, base] of FAMILIAS){
    const ok = await medir(null, previa, siguiente);
    res.push(ok);
    PRUEBAS.cierto(ok.volvio && ok.pidio === 1 && ok.cargando, 'guarda · ' + previa + ' → ' + siguiente + ' · volvió al selector, la otra pestaña pidió y la pantalla está cargando');
    PRUEBAS.igual(ok.enSelector, [], previa + ' · en el selector no se puede tocar ninguno de los cuatro');
    PRUEBAS.igual(ok.cuatro, [], '🔒 ' + previa + ' → ' + siguiente + ' · mientras carga no se puede tocar el visor, el flotante ni las gestiones del panel anterior');
    PRUEBAS.igual(sinTocar(ok, base), [], '🔒 ' + previa + ' → ' + siguiente + ' · mientras carga no se puede tocar nada que no esté sin un panel antes · ' +
      ok.todos.join(' ') + ' contra ' + base.todos.join(' '));
  }
  PRUEBAS.igual(res[0].conPanel, CUATRO, 'CONTROL · con Servicio médico abierto en su inicio, el visor, el flotante y la botonera (con sus gestiones) se pueden tocar');
  /* K03 · D1 · el glosario de los tests clínicos ya no está a la vista: es una fila del menú del ☰ (`#glossToggle`, adentro de
     `#dfmPanel`). Lo que queda a la vista es el ☰, en todos los paneles. */
  PRUEBAS.cierto(res[0].todosConPanel.indexOf('#hseqMenuBtn') >= 0, 'CONTROL · y el ☰, que lleva el menú y el glosario de los tests clínicos (K03)');
  PRUEBAS.cierto(res[3].todosConPanel.indexOf('#hseqMenuBtn') >= 0, 'CONTROL · con el panel de HSEQ abierto, su ☰ se puede tocar');
  /* K03 · el ☰, la franja y la botonera de HSEQ los suelta también el esqueleto (`dashMostrarEsqueleto` → `dashCabSoltar`, V08): para
     que el discriminador los vea quedarse, se sacan las dos. El visor, el flotante y las gestiones (los CUATRO) sólo los suelta el
     selector. */
  const sinSoltar = [['openPortalGate', [['dashCromoSoltar();', ';']]], ['dashMostrarEsqueleto', [['dashCabSoltar();', ';']]]];
  const mal = await medir(sinSoltar, 'ptabMed', 'ptabSup');
  PRUEBAS.igual(mal.cuatro, CUATRO, 'DISCRIMINADOR · sin soltar lo pintado al volver al selector, los cuatro se podían tocar mientras cargaba');
  PRUEBAS.cierto(mal.todos.indexOf('#hseqMenuBtn') >= 0, 'DISCRIMINADOR · y el ☰ del médico (K03)');
  const malH = await medir(sinSoltar, 'adm', 'ptabSup');
  PRUEBAS.cierto(malH.todos.indexOf('#hseqMenuBtn') >= 0, 'DISCRIMINADOR · desde el panel de HSEQ, su ☰');
});

/* ═══ 8 · CON EL SELECTOR DELANTE NO QUEDA UN PANEL VIVO DETRÁS (verificador, hallazgos 1 y 4) ═════════════════════════════════════ */
/* La ← vuelve al selector y la pestaña siguiente muestra `#portalDash` ANTES de la respuesta. Con el panel anterior vivo, un «atrás»
   durante esa carga actuaba sobre él: pedía «Todas las empresas · Servicio médico» y la dejaba guardada para la apertura siguiente
   (ZZA1 y ZZB1 del verificador). Y el reloj del ciclo seguía pidiendo el panel que se dejó (ZZB4). Lo que lo cierra es
   `dashPanelSoltar` en `openPortalGate`. Familias de llegada al selector: desde una pestaña, desde la apertura de la app
   (`admAbrirAlArrancar`), y el control con la ✕, que ya soltaba el panel (`closePortal`). Gestos: la ← y el «atrás» del teléfono. */
PRUEBAS.caso('🔒 P431 · con el selector delante no queda un panel vivo: «atrás» mientras carga una pestaña no pide «Todas las empresas» ni la deja guardada, y el reloj del ciclo no pide el panel que se dejó', async () => {
  const GUARDADO = { empresa: P431_EMP, vista: 'direccion' };
  const medir = async (sabs, llegada, gesto) => {
    const prev = p431Guardar(), e = p431Espiar(), hist = p431SinHistorial();
    const r = {};
    let volver = [];
    try {
      volver = (sabs || []).map(s => p431Sabotear(s[0], s[1]));
      p431Telefono(GUARDADO);
      e.auto = p431Responde;
      if (llegada === 'arranque') admAbrirAlArrancar(true);
      else { abrirDestinoEstadisticas(); document.getElementById('ptabMed').click(); }
      await p431Espera(() => !!DASH && !!DASH.visor);
      await p431Tic();
      if (llegada === 'cruz'){ closePortalUI(); abrirDestinoEstadisticas(); }
      else document.getElementById('portalBackBtn').click();
      await p431Tic();
      r.selector = p431Selector().gate;
      r.panelVivo = !!DASH;
      e.auto = null;                                       // la pestaña siguiente queda cargando
      const n0 = e.pedidos.length;
      document.getElementById('ptabSup').click();
      r.cargando = document.getElementById('portalDash').style.display !== 'none';
      e.auto = p431Responde;                               // lo que se pida desde acá, contesta
      if (gesto === 'flecha') document.getElementById('portalBackBtn').click();
      else silvaAtras();
      await p431Tic(250);
      r.pedidos = e.pedidos.slice(n0).map(x => x.action + ':' + (x.verEmpresa || '') + '|' + (x.verVista || ''));
      r.recordado = JSON.parse(localStorage.getItem(K_ADM_VISOR) || 'null');
      const s = p431Selector();
      r.abierto = s.abierto; r.gate = s.gate; r.panel = !!DASH;
    } finally { volver.reverse().forEach(f => f()); e.restaurar(); p431Restaurar(prev); hist(); }
    return r;
  };
  /* el reloj del ciclo: con el panel de Supervisor (que trae el ciclo) a la vista, un tic pasado el minuto pide; con el selector
     delante, no */
  const reloj = async (sabs) => {
    const prev = p431Guardar(), e = p431Espiar(), hist = p431SinHistorial();
    const r = {};
    let volver = [];
    try {
      volver = (sabs || []).map(s => p431Sabotear(s[0], s[1]));
      p431Telefono(null);
      e.auto = p431Responde;
      abrirDestinoEstadisticas();
      document.getElementById('ptabSup').click();
      await p431Espera(() => !!DASH && !!DASH.visor);
      await p431Tic();
      r.conCiclo = !!document.getElementById('dsec-ciclo');
      let n0 = e.pedidos.length;
      _cicloUltimoPull = 0; cicloTick();                   // como si hubiera pasado el minuto
      await p431Tic(120);
      r.conPanel = p431Panel({ pedidos: e.pedidos.slice(n0) }).length;
      document.getElementById('portalBackBtn').click();
      await p431Tic();
      n0 = e.pedidos.length;
      _cicloUltimoPull = 0; cicloTick();
      await p431Tic(120);
      r.enSelector = p431Panel({ pedidos: e.pedidos.slice(n0) }).length;
    } finally { try { cicloTickStop(); } catch(x){} volver.reverse().forEach(f => f()); e.restaurar(); p431Restaurar(prev); hist(); }
    return r;
  };
  const TAB = ['supervisor:' + P431_EMP + '|supervisor'];
  for (const [llegada, gesto] of [['pestana', 'flecha'], ['pestana', 'telefono'], ['arranque', 'telefono'], ['arranque', 'flecha'], ['cruz', 'flecha']]){
    const r = await medir(null, llegada, gesto);
    const q = llegada + ' + ' + gesto + ' · ';
    PRUEBAS.cierto(r.selector && r.cargando, 'guarda · ' + q + 'llegó al selector y la pestaña quedó cargando');
    PRUEBAS.falso(r.panelVivo, '🔒 ' + q + 'con el selector delante no queda el panel anterior vivo');
    PRUEBAS.igual(r.pedidos, TAB, '🔒 ' + q + '«atrás» durante la carga no pide nada más que la pestaña (ni «Todas las empresas», ni su actividad)');
    PRUEBAS.igual(r.recordado, GUARDADO, '🔒 ' + q + 'y la vista guardada para la próxima apertura no cambia');
    if (gesto === 'flecha') PRUEBAS.cierto(r.abierto && r.gate && !r.panel, q + 'la ← vuelve al selector');
    else PRUEBAS.cierto(!r.abierto && !r.panel, q + 'el «atrás» del teléfono cierra');
  }
  const rl = await reloj();
  PRUEBAS.cierto(rl.conCiclo, 'guarda · el panel de Supervisor trae el ciclo');
  PRUEBAS.cierto(rl.conPanel >= 1, 'CONTROL · con el panel a la vista, el reloj del ciclo pide sus datos cada minuto');
  PRUEBAS.igual(rl.enSelector, 0, '🔒 con el selector delante, el reloj no pide el panel que se dejó');
  /* DISCRIMINADOR · sin soltar el panel en el selector vuelven los dos defectos */
  const sinSoltar = [['openPortalGate', [['dashPanelSoltar();', ';']]]];
  const mal = await medir(sinSoltar, 'pestana', 'flecha');
  PRUEBAS.cierto(mal.panelVivo && mal.pedidos.indexOf('supervisor:|') >= 0 && mal.recordado && mal.recordado.empresa === '',
    'DISCRIMINADOR · sin soltar el panel, «atrás» pedía «Todas las empresas» y la dejaba guardada');
  const malR = await reloj(sinSoltar);
  PRUEBAS.cierto(malR.enSelector >= 1, 'DISCRIMINADOR · y el reloj seguía pidiendo el panel que se dejó');
});

/* ═══ 9 · VOLVER A LA VISTA DE UNA PESTAÑA NO LA GUARDA (verificador, hallazgo 2) ═══════════════════════════════════════════════════ */
/* Desde la vista de una pestaña, cambiar el visor (eso se guarda) o «Trabajar sobre» (eso no) y después «atrás» vuelve a la vista de la
   pestaña. Volver es un gesto, no una elección: lo guardado sigue siendo lo último elegido en el visor (ADR 025, reglas 2 y 6). El
   control es la entrada por la apertura de la app, que es la vista guardada: ahí volver la guarda igual que antes (P423). */
PRUEBAS.caso('🔒 P431 · volver con «atrás» a la vista de una pestaña no la deja guardada, ni después de cambiar el visor ni después de «Trabajar sobre»', async () => {
  const GUARDADO = { empresa: 'Consorcio HELITEC', vista: 'supervisor' };
  const medir = async (sabs, llegada, paso) => {
    const prev = p431Guardar(), e = p431Espiar(), hist = p431SinHistorial();
    const r = {};
    let volver = [];
    try {
      volver = (sabs || []).map(s => p431Sabotear(s[0], s[1]));
      p431Telefono(GUARDADO);
      e.auto = p431Responde;
      if (llegada === 'arranque') admAbrirAlArrancar(true);
      else { abrirDestinoEstadisticas(); document.getElementById('ptabMed').click(); }
      await p431Espera(() => !!DASH && !!DASH.visor);
      await p431Tic();
      r.entrada = p431Visor();
      if (paso === 'visor'){
        document.getElementById('visorEmpresa').value = 'Consorcio HELITEC';
        document.getElementById('visorVista').value = 'hseq';
        visorCambiar();
        await p431Espera(() => !!DASH && !!DASH.visor && DASH.visor.vista === 'hseq');
      } else {
        const sel = document.getElementById('dashEmpAdmin');
        sel.value = 'Consorcio HELITEC';
        dashEmpresaAdminCambiar();
        await p431Espera(() => !!DASH && !DASH.visor && !!DASH.f && !!DASH.f.emp);
      }
      await p431Tic();
      r.trasPaso = JSON.parse(localStorage.getItem(K_ADM_VISOR) || 'null');
      silvaAtras();
      await p431Espera(() => !!DASH && !!DASH.visor && DASH.visor.vista === r.entrada.vista && DASH.visor.empresa === r.entrada.empresa);
      await p431Tic();
      r.trasAtras = p431Visor();
      r.recordado = JSON.parse(localStorage.getItem(K_ADM_VISOR) || 'null');
    } finally { volver.reverse().forEach(f => f()); e.restaurar(); p431Restaurar(prev); hist(); }
    return r;
  };
  const vis = await medir(null, 'pestana', 'visor');
  PRUEBAS.igual(vis.entrada, { empresa: P431_EMP, vista: 'medico' }, 'guarda · la pestaña «Servicio médico» abrió el de la empresa del perfil');
  PRUEBAS.igual(vis.trasPaso, { empresa: 'Consorcio HELITEC', vista: 'hseq' }, 'guarda · lo elegido en el visor se guarda');
  PRUEBAS.igual(vis.trasAtras, vis.entrada, 'guarda · «atrás» volvió a la vista de la pestaña');
  PRUEBAS.igual(vis.recordado, { empresa: 'Consorcio HELITEC', vista: 'hseq' }, '🔒 y lo guardado sigue siendo lo elegido en el visor, no la vista de la pestaña');
  const tra = await medir(null, 'pestana', 'trabajar');
  PRUEBAS.igual(tra.trasPaso, GUARDADO, 'guarda · «Trabajar sobre» no se guarda (ADR 014)');
  PRUEBAS.igual(tra.trasAtras, tra.entrada, 'guarda · «atrás» desde «Trabajar sobre» volvió a la vista de la pestaña');
  PRUEBAS.igual(tra.recordado, GUARDADO, '🔒 y lo guardado no cambia');
  const arr = await medir(null, 'arranque', 'visor');
  PRUEBAS.igual(arr.entrada, GUARDADO, 'guarda · la apertura de la app abrió la vista guardada');
  PRUEBAS.igual(arr.recordado, GUARDADO, 'CONTROL · desde la entrada de la apertura, volver la deja guardada, como desde P423');
  const mal = await medir([['visorCambiar', [['if (!(opc && opc.noRecordar)) admVisorRecordar(d, params);', 'admVisorRecordar(d, params);']]]], 'pestana', 'visor');
  PRUEBAS.igual(mal.recordado, { empresa: P431_EMP, vista: 'medico' }, 'DISCRIMINADOR · si volver guardara, la app abriría en la vista de la pestaña');
});

/* ═══ 10 · «VER MIS ESTADÍSTICAS» CUANDO HACE FALTA LA CONTRASEÑA PROPIA (verificador, hallazgo 3) ═════════════════════════════════ */
/* Desde P431 el teléfono del administrador pasa por el selector aunque la nómina no le dé paneles, y «Ver mis estadísticas» no abría
   el login (`necesita_clave`) ni la hoja de crear la contraseña (`crear_clave`): sólo un aviso que se va. La entrada directa sí. El
   control es esa entrada directa (sin la sesión de administrador, sin paneles: `portalAutoLoginEmpleado`). */
PRUEBAS.caso('🔒 P431 · «Ver mis estadísticas» del selector abre el login o la hoja de crear la contraseña, como la entrada directa', async () => {
  const medir = async (sabs, conAdm, motivo) => {
    const prev = p431Guardar(), e = p431Espiar(), hist = p431SinHistorial();
    const vars = { lp: _lgnPendiente, le: _lgnEmpresa, cm: CLV_MODO_PEDIR, cd: _clvPedirDespues, cf: (typeof _clvPedirF === 'undefined') ? undefined : _clvPedirF, ca: _clvPedidaApertura };
    const r = {};
    let volver = [];
    try {
      volver = (sabs || []).map(s => p431Sabotear(s[0], s[1]));
      p431Telefono(null);                                  // perfil completo, sin paneles en la nómina
      if (!conAdm) localStorage.removeItem(K_DASH_CREDS_ADM);
      localStorage.removeItem(K_SES_PERSONA);
      e.auto = x => x.action === 'empleado'
        ? { ok:false, motivo: motivo, exigidaDesde: '2026-12-01',
            error: motivo === 'crear_clave' ? 'Para ver tus resultados necesitas crear tu contraseña.' : 'Necesitas tu contraseña para ver tus resultados.' }
        : p431Responde(x);
      abrirDestinoEstadisticas();
      await p431Tic();
      r.selector = p431Selector().gate;
      if (r.selector) document.getElementById('portalEmpBtn').click();
      await p431Tic(250);
      r.login = document.getElementById('loginOv').classList.contains('show');
      r.crear = document.getElementById('claveOv').classList.contains('show');
      r.pidio = e.pedidos.map(x => x.action);
    } finally {
      ['loginOv', 'claveOv'].forEach(id => { const el = document.getElementById(id); if (el) el.classList.remove('show'); });
      _lgnPendiente = vars.lp; _lgnEmpresa = vars.le; CLV_MODO_PEDIR = vars.cm; _clvPedirDespues = vars.cd; _clvPedidaApertura = vars.ca;
      try { if (vars.cf !== undefined) _clvPedirF = vars.cf; } catch(x){}
      volver.reverse().forEach(f => f()); e.restaurar(); p431Restaurar(prev); hist();
    }
    return r;
  };
  for (const motivo of ['necesita_clave', 'crear_clave']){
    const abre = motivo === 'necesita_clave' ? 'login' : 'crear';
    const dir = await medir(null, false, motivo);
    PRUEBAS.cierto(!dir.selector && dir[abre], 'CONTROL · ' + motivo + ' · la entrada directa (sin la sesión de administrador) abre ' + (abre === 'login' ? 'el login' : 'la hoja de crearla'));
    const sel = await medir(null, true, motivo);
    PRUEBAS.cierto(sel.selector && sel.pidio.indexOf('empleado') >= 0, 'guarda · ' + motivo + ' · con la sesión, «Ver mis estadísticas» del selector pidió lo suyo');
    PRUEBAS.cierto(sel[abre], '🔒 ' + motivo + ' · y abre ' + (abre === 'login' ? 'el login' : 'la hoja de crear la contraseña') + ', no sólo un aviso');
    const mal = await medir([['portalLoginEmpleado', [['if (portalEmpleadoPideClave(d, p, true)) return;', '']]]], true, motivo);
    PRUEBAS.falso(mal[abre], 'DISCRIMINADOR · ' + motivo + ' · sin el manejo compartido, el selector no lo abría');
  }
});

/* ═══ 11 · SOLTAR EL PANEL TAMBIÉN SUELTA LA DEMOSTRACIÓN Y LA SIMULACIÓN (R25 sobre el arreglo de los hallazgos 1 y 4) ═════════════ */
/* `dashPanelSoltar` deja `DASH` en `null` con el selector delante. `closePortal` lee dos cosas del panel ANTES de soltarlo: si era de
   la demostración (para borrar lo que escribió, en la partición de la empresa de ejemplo) y si se estaba simulando un rol (`SIMUL`).
   La ← de un panel de la demostración llega al selector con perfil de supervisor o de servicio médico (`dashUpdateBackBtn`,
   `portalBackToGate`): es el teléfono de quien muestra la demo. Lo escrito se siembra a mano, como p107 (el cuaderno de la demo escribe
   en esa partición); el panel se abre por el camino real: la clave de la demo, el selector y «Ver el panel de…». Familias: la demo
   sola (`demoClaveEnviar`) y la simulación del administrador (`simEntrar`). Control: la ✕ desde el panel, que ya borraba (p107). */
const P431_DEMO = () => Object.assign(p431Responde({}), { demo: true, rol: 'supervisor', vista: 'supervisor', cuentas: [] });
PRUEBAS.caso('🔒 P431 · volver con la ← desde un panel de la demostración borra lo que escribió, y desde «Ver como…» apaga la simulación', async () => {
  const k = dashNorm(EMPRESA_DEMO_NOMBRE);
  const sembrar = () => {
    gestSaveStoreAll({ [k]: { items: [{ id: 'g-demo-p431' }], up: {}, del: {} }, helitec: { items: [{ id: 'g-real-p431' }], up: {}, del: {} } });
    bitSaveStoreAll({ [k]: { items: [{ id: 'bdemo-p431' }], up: {} }, helitec: { items: [{ id: 'b-real-p431' }], up: {} } });
  };
  const queda = () => ({ demo: !!gestStoreAll()[k] || !!bitStoreAll()[k], real: !!gestStoreAll().helitec && !!bitStoreAll().helitec });
  const demo = async (sabs, salida) => {
    const prev = p431Guardar(), e = p431Espiar(), hist = p431SinHistorial();
    const r = {};
    let volver = [];
    try {
      volver = (sabs || []).map(s => p431Sabotear(s[0], s[1]));
      localStorage.removeItem(K_DASH_CREDS_ADM);
      setProfile(Object.assign({}, P431_PERFIL, { esSupervisor: true }));
      DEMO_PAYLOAD = null;
      e.auto = x => x.action === 'demo' ? P431_DEMO() : p431Responde(x);
      splashVerDemo();
      document.getElementById('dcPass').value = 'clave-p431';
      demoClaveEnviar(document.querySelector('#demoClaveOv .save-btn'));
      await p431Espera(() => !!DEMO_PAYLOAD && document.getElementById('portalOverlay').classList.contains('show'));
      portalMode('sup');
      portalVerDemo(document.getElementById('portalDemoBtn'));
      await p431Espera(() => !!DASH && DASH.demoMode);
      await p431Tic();
      r.panelDemo = !!(DASH && DASH.demoMode);
      r.flecha = document.getElementById('portalBackBtn').style.display !== 'none';
      sembrar();
      if (salida === 'cruz') closePortalUI();
      else {
        document.getElementById('portalBackBtn').click();
        await p431Tic();
        r.selector = document.getElementById('portalGate').style.display !== 'none' && PORTAL_SOLO_DEMO && !!DEMO_PAYLOAD;
        r.alSelector = queda();
        closePortalUI();                                   // la ✕ del selector de la demo
      }
      await p431Tic();
      r.alFinal = queda();
    } finally {
      try { closePortal(true); } catch(x){}
      volver.reverse().forEach(f => f()); e.restaurar(); p431Restaurar(prev); hist();
    }
    return r;
  };
  const sim = async (sabs) => {
    const prev = p431Guardar(), e = p431Espiar(), hist = p431SinHistorial();
    const r = {};
    let volver = [];
    try {
      volver = (sabs || []).map(s => p431Sabotear(s[0], s[1]));
      p431Telefono(null, Object.assign({}, P431_PERFIL, { esSupervisor: true }));
      e.auto = x => x.action === 'demo' ? P431_DEMO() : p431Responde(x);
      simEntrar('supervisor');
      await p431Espera(() => !!DASH && DASH.demoMode);
      await p431Tic();
      /* con la demostración detrás, el aviso de la simulación es el ojo (`demoPintarBarra` esconde la barra: «una sola señal») */
      r.simulando = simulando() && document.getElementById('demoFab').style.display !== 'none';
      document.getElementById('portalBackBtn').click();
      await p431Tic();
      r.selector = p431Selector().gate;
      r.simEnSelector = simulando();
      r.barraEnSelector = document.getElementById('simBar').style.display !== 'none' || document.documentElement.classList.contains('simulando');
      document.getElementById('ptabSup').click();         // la pestaña abre el panel real de su empresa
      await p431Espera(() => !!DASH && !!DASH.visor);
      await p431Tic();
      r.panelReal = !!(DASH && DASH.visor && !DASH.demoMode);
      r.simEnPanelReal = simulando();
    } finally {
      try { closePortal(true); } catch(x){}
      SIMUL = null; try { simPintarBarra(); } catch(x){}
      volver.reverse().forEach(f => f()); e.restaurar(); p431Restaurar(prev); hist();
    }
    return r;
  };
  const cruz = await demo(null, 'cruz');
  PRUEBAS.cierto(cruz.panelDemo, 'guarda · la demostración abrió su panel por la clave y el selector');
  PRUEBAS.cierto(!cruz.alFinal.demo && cruz.alFinal.real, 'CONTROL · la ✕ desde el panel borra lo de la demostración y deja lo de una empresa real (p107)');
  const fl = await demo(null, 'flecha');
  PRUEBAS.cierto(fl.flecha, 'guarda · con perfil de supervisor, el panel de la demostración tiene la ←');
  PRUEBAS.cierto(fl.selector, 'guarda · la ← vuelve al selector de la demostración, con la clave en memoria (p171)');
  PRUEBAS.cierto(!fl.alSelector.demo && fl.alSelector.real, '🔒 al soltar el panel de la demostración se borra lo que escribió, y lo de una empresa real sigue');
  PRUEBAS.cierto(!fl.alFinal.demo, '🔒 y la ✕ del selector no deja nada para la demostración siguiente');
  const mal = await demo([['dashPanelSoltar', [['if (DASH && DASH.demoMode) demoBorrarLoEscrito();', '']]]], 'flecha');
  PRUEBAS.cierto(mal.alFinal.demo, 'DISCRIMINADOR · sin borrar al soltar, la ✕ del selector ya no sabía que era la demostración y lo dejaba');
  const s = await sim(null);
  PRUEBAS.cierto(s.simulando, 'guarda · «Ver como…» abrió la simulación, con su aviso (el ojo)');
  PRUEBAS.cierto(s.selector, 'guarda · la ← llevó al selector');
  PRUEBAS.cierto(!s.simEnSelector && !s.barraEnSelector, '🔒 con el selector delante no se sigue simulando, ni queda la barra');
  PRUEBAS.cierto(s.panelReal && !s.simEnPanelReal, '🔒 y la pestaña abre el panel real sin la simulación encima');
  const malS = await sim([['dashPanelSoltar', [['if (SIMUL){ SIMUL = null; try { simPintarBarra(); } catch(e){} }', '']]]]);
  PRUEBAS.cierto(malS.simEnPanelReal, 'DISCRIMINADOR · sin apagarla, el panel real quedaba simulado');
});

/* ═══ 12 · EL AVISO DEL PANEL SE VA CON ÉL (verificador, 2ª vuelta, hallazgo 1) ═══════════════════════════════════════════════════ */
/* R19 · lo decide `dashPanelSoltar`, que esconde el aviso como `closePortal` (P189), sólo si había panel. El «Deshacer» de una ausencia es
   el mismo toque otra vez sobre ESE panel (`ausTocar`, candado `DASH === mio`): con el panel suelto no puede actuar. El de operaciones
   (`opsResultado`) tiene el mismo candado en sus dos «Deshacer»: leído, no medido; el arreglo actúa sobre el aviso, no sobre quien lo crea.
   Camino real: perfil de supervisora con su sesión de empresa y SIN la de administrador (la regresión era de todo el que vuelve con la ←),
   «Estadísticas» → su panel; el botón de la Nómina; el de ausencia de la fila; «‹ Estadísticas» de la hoja; la ← o la ✕. La red,
   espiada: `ausencia_guardar` contesta bien. Formas de seguir a la vista: en pantalla (la ←) y repuesto al volver de otra app
   (`toastReponerAlVolver`, hasta 15 minutos). Controles: la ✕ (P189) y el aviso del inicio, que el selector abierto desde «Estadísticas»
   (sin panel) no toca. Medido por el verificador antes del arreglo: sin soltar el panel (antes de P431) el «Deshacer» mandaba el anular. */
const P431_SUP = { nombre:'Ana Prueba P431', cedula:'V-43177701', empresa:'Consorcio HELITEC', departamento:'Operaciones', cargo:'Supervisora',
  sexo:'Femenino', edad:'45', telefono:'04141117777', email:'ana.p431@ejemplo.co', esPiloto:false, esSupervisor:true, rolesNomina:['supervisor'] };
function p431RespSup(b){
  const hoy = todayStr();
  if (b.action === 'supervisor') return { ok:true, rol:'supervisor', vista:'supervisor', combinada:false, referencia:{ kss:5 }, metricas:['kss'],
    registros:[{ persona:'Luis Prueba P431', empresa:'Consorcio HELITEC', departamento:'Operaciones', cargo:'Piloto', fecha:hoy, kss:3 }],
    comentarios:[], pvt:[], aptitud:[], operacional:[], turnos:[], config:{}, marca:null, duty:null, ausencias:{}, visor:null, visorError:null, nominaTotal:1 };
  if (b.action === 'nomina_listar') return { ok:true, total:1, registrados:1,
    nomina:[{ persona:'Luis Prueba P431', cedula:'V-43177702', departamento:'Operaciones', cargo:'Piloto', empresa:'Consorcio HELITEC', registrado:true }] };
  return null;
}
/* lo que el dedo alcanza en el centro del elemento (como el caso 7) */
function p431Alcanza(el){
  if (!el) return false;
  const b = el.getBoundingClientRect(); if (b.width < 1 || b.height < 1) return false;
  const c = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, b.left + b.width / 2)), Math.min(innerHeight - 1, Math.max(0, b.top + b.height / 2)));
  return !!(c && (c === el || el.contains(c)));
}
PRUEBAS.caso('🔒 P431 · volver con la ← se lleva el aviso del panel: el «Deshacer» de una ausencia no queda a la vista sin poder actuar, ni vuelve al volver de otra app', async () => {
  const LINEA = 'if (DASH){ try { hideToast(); _toastPendiente = null; } catch(e){} }';
  const ausencia = async (modo, sabs) => {
    const prev = p431Guardar(), hist = p431SinHistorial();
    const o = { req: window.dashRequest, fetch: window.fetch, reloj: window.fetchConReloj, off: window.offHayConexion, hap: window.haptic };
    const posts = [], r = {};
    let volver = [];
    try {
      volver = (sabs || []).map(s => p431Sabotear(s[0], s[1]));
      const cons = { items:{} }; CONSENTIMIENTOS.forEach(c => { cons.items[c.k] = c.v; });
      localStorage.setItem(K_CONSENT, JSON.stringify(cons)); localStorage.setItem(K_TEXTO, '1');
      [K_DASH_CREDS_ADM, K_DASH_CREDS_MED, K_DASH_CREDS_HSEQ, K_ADM_VISOR].forEach(k => localStorage.removeItem(k));
      setProfile(Object.assign({}, P431_SUP));
      localStorage.setItem(K_DASH_CREDS, JSON.stringify({ usuario:'helitec', token:'ses_p431sup.tok' }));
      window.dashRequest = p => { const d = p431RespSup(p); return d ? Promise.resolve(d) : new Promise(() => {}); };
      window.fetch = () => new Promise(() => {});
      window.fetchConReloj = (u, op) => { let b = null; try { b = JSON.parse(op && op.body); } catch(e){}
        if (b && b.action === 'ausencia_guardar'){ posts.push(b.anular === '1' ? 'anular' : 'marcar'); return Promise.resolve({ json: () => Promise.resolve({ ok:true }) }); }
        return new Promise(() => {}); };
      window.offHayConexion = () => true; window.haptic = () => {};
      r.sinAdm = admPestanas() === '';
      abrirDestinoEstadisticas();
      r.abrio = await p431Espera(() => !!DASH && DASH.vista === 'supervisor', 5000);
      await p431Espera(() => !document.getElementById('portalDash').hasAttribute('inert'));
      await p431Tic(80);
      document.getElementById('nomFabBtn').click();
      await p431Espera(() => !!document.querySelector('#nomListBody .nomlist-aus[data-ced]'));
      const b = document.querySelector('#nomListBody .nomlist-aus[data-ced]');
      if (!b) return r;
      b.click();
      await p431Tic(40);
      const toast = document.getElementById('toast');
      r.marco = posts.slice();
      r.deshacerEnPanel = toast.classList.contains('show') && !!toast.querySelector('.toast-btn');
      document.querySelector('#nominaListOv .gest-back').click();
      if (modo === 'cruz') closePortalUI(); else document.getElementById('portalBackBtn').click();
      await p431Tic(40);
      r.selector = modo === 'cruz' ? null : p431Selector().gate;
      r.dashVivo = !!DASH;
      if (modo === 'fondo'){ toastAnotarAlOcultarse(); toastReponerAlVolver(); }   // otra app y de vuelta, como el oyente de `visibilitychange`
      const tb = toast.querySelector('.toast-btn');
      r.deshacerALaVista = toast.classList.contains('show') && !!tb;
      /* el aviso entra deslizándose (.35 s, `.toast`): con las transiciones prendidas —las apaga `html.sin-animaciones`, y depende de lo
         que corrió antes en la pestaña— medirlo a los 80 ms lo encontraba fuera de la pantalla. Se espera a que llegue, como lo ve el dedo. */
      r.animado = !document.documentElement.classList.contains('sin-animaciones');
      r.alcanzaYa = p431Alcanza(tb);
      if (tb) await p431Espera(() => p431Alcanza(tb), 1500);
      r.deshacerTocable = p431Alcanza(tb);
      if (tb) tb.click();
      await p431Tic(80);
      r.despues = posts.slice(1);
    } finally {
      volver.reverse().forEach(f => f());
      window.dashRequest = o.req; window.fetch = o.fetch; window.fetchConReloj = o.reloj; window.offHayConexion = o.off; window.haptic = o.hap;
      try { hideToast(); _toastPendiente = null; } catch(e){}
      p431Restaurar(prev); hist();
    }
    return r;
  };
  /* el aviso del inicio (cualquiera: el de un reporte enviado, por ejemplo) y «Estadísticas» con las pestañas del administrador: el selector
     se abre sin panel detrás */
  const inicio = async (sabs) => {
    const real = window.showToast;
    const prev = p431Guardar(), e = p431Espiar(), hist = p431SinHistorial();
    const r = {};
    let volver = [];
    try {
      window.showToast = real;   // el espía lo cambia por un registro; acá hace falta el aviso de verdad (`e.restaurar` lo deja igual)
      volver = (sabs || []).map(s => p431Sabotear(s[0], s[1]));
      p431Telefono(null);
      e.auto = p431Responde;
      /* R18 · sin un panel que haya dejado otro archivo: `p431Restaurar` repone el `DASH` de la suite, y en una corrida con los casos de
         la demostración delante llegaba vivo (medido: esta guarda cayó así). Con perfil completo, la ✕ lleva al inicio. */
      try { if (DASH || document.getElementById('portalOverlay').classList.contains('show')) closePortal(true); } catch(x){}
      r.sinPanel = !DASH;
      showToast('Aviso del inicio P431', 4000);
      abrirDestinoEstadisticas();
      await p431Tic();
      r.selector = p431Selector().gate;
      r.avisoALaVista = document.getElementById('toast').classList.contains('show') && document.getElementById('toastMsg').textContent === 'Aviso del inicio P431';
    } finally {
      try { hideToast(); _toastPendiente = null; } catch(x){}
      volver.reverse().forEach(f => f()); e.restaurar(); p431Restaurar(prev); hist();
    }
    return r;
  };
  const fl = await ausencia('flecha');
  PRUEBAS.cierto(fl.sinAdm && fl.abrio, 'guarda · la supervisora (sin la sesión de administrador) abrió su panel por «Estadísticas»');
  PRUEBAS.igual(fl.marco, ['marcar'], 'guarda · el botón de la fila marcó la ausencia');
  PRUEBAS.cierto(fl.deshacerEnPanel, 'guarda · y el aviso con «Deshacer» salió en el panel');
  PRUEBAS.cierto(fl.selector && !fl.dashVivo, 'guarda · la ← llevó al selector y soltó el panel');
  PRUEBAS.cierto(!fl.deshacerALaVista && !fl.deshacerTocable, '🔒 con el selector delante no queda un «Deshacer» que no puede actuar');
  PRUEBAS.igual(fl.despues, [], 'guarda · y no salió nada más');
  const fo = await ausencia('fondo');
  PRUEBAS.cierto(fo.selector && !fo.deshacerALaVista, '🔒 y al volver de otra app no se repone');
  const cr = await ausencia('cruz');
  PRUEBAS.cierto(!cr.deshacerALaVista, 'CONTROL · la ✕ también se lo lleva (P189)');
  const mal = await ausencia('flecha', [['dashPanelSoltar', [[LINEA, '']]]]);
  PRUEBAS.cierto(mal.deshacerALaVista, 'DISCRIMINADOR · sin esconderlo, el «Deshacer» quedaba a la vista sobre el selector');
  PRUEBAS.cierto(mal.deshacerTocable, 'DISCRIMINADOR · y se podía tocar · animado ' + mal.animado + ', al instante ' + mal.alcanzaYa);
  PRUEBAS.igual(mal.despues, [], 'DISCRIMINADOR · y tocarlo no mandaba nada');
  const malFo = await ausencia('fondo', [['dashPanelSoltar', [[LINEA, '']]]]);
  PRUEBAS.cierto(malFo.deshacerALaVista, 'DISCRIMINADOR · y al volver de otra app se reponía');
  const ini = await inicio(null);
  PRUEBAS.cierto(ini.sinPanel && ini.selector, 'guarda · «Estadísticas» abrió el selector de las pestañas sin un panel detrás · ' + JSON.stringify(ini));
  PRUEBAS.cierto(ini.avisoALaVista, '🔒 el aviso del inicio sigue a la vista: no era del panel');
  const malIni = await inicio([['dashPanelSoltar', [[LINEA, 'try { hideToast(); _toastPendiente = null; } catch(e){}']]]]);
  PRUEBAS.falso(malIni.avisoALaVista, 'DISCRIMINADOR · sin mirar si había panel, abrir el selector desde el inicio se llevaba el aviso del inicio');
});

/* ═══ 13 · LA ← DEL ADMINISTRADOR CON PESTAÑAS, EN CUALQUIER PANEL (verificador, 2ª vuelta, hallazgo 3) ═════════════════════════════ */
/* R19 · lo decide `dashUpdateBackBtn` con `admPestanas()`, como con `esSupervisor`; el destino lo decide `portalBackToGate`, que ya miraba
   `admPestanas()`. Hasta acá la ← del administrador exigía `adminLente()`, que es `null` en los paneles que no se abrieron con su sesión de
   administrador: «Ver mis estadísticas» del selector de quien administra sin roles en la nómina se quedaba sin ← (la única salida era la
   ✕, que cierra todo). Familias de panel donde cambia: «Mis estadísticas» (la sesión propia) y «Ver como…» (`simEntrar`, demostración:
   `adminLente()` también es `null`). Control: el mismo perfil con `esSupervisor`, que ya la tenía. */
PRUEBAS.caso('🔒 P431 · con las pestañas del administrador, «Ver mis estadísticas» y «Ver como…» tienen la ← al selector, como el supervisor', async () => {
  const SAB = [['dashUpdateBackBtn', [['|| admPestanas());', '|| (_lente && admPestanas()));']]]];
  const medir = async (camino, extra, sabs) => {
    const prev = p431Guardar(), e = p431Espiar(), hist = p431SinHistorial();
    const r = {};
    let volver = [];
    try {
      volver = (sabs || []).map(s => p431Sabotear(s[0], s[1]));
      p431Telefono(null, Object.assign({}, P431_PERFIL, extra || {}));
      e.auto = x => x.action === 'empleado'
        ? { ok:true, rol:'empleado', vista:'empleado', referencia:{ kss:5 }, metricas:['kss'], registros:[], comentarios:[], pvt:[], aptitud:[], operacional:[], turnos:[], config:{}, marca:null }
        : (x.action === 'demo' ? P431_DEMO() : p431Responde(x));
      if (camino === 'mis'){
        abrirDestinoEstadisticas();
        await p431Tic();
        r.tabs = p431Selector().tabs;
        document.getElementById('portalEmpBtn').click();
        r.abrio = await p431Espera(() => !!DASH && DASH.vista === 'empleado', 4000);
      } else {
        simEntrar('supervisor');
        r.abrio = await p431Espera(() => !!DASH && DASH.demoMode, 4000);
      }
      await p431Espera(() => !document.getElementById('portalDash').hasAttribute('inert'));
      await p431Tic(80);
      r.lente = !!adminLente();
      const fl = document.getElementById('portalBackBtn');
      r.flecha = p431Flecha() && p431Alcanza(fl);
      if (r.flecha){
        fl.click();
        await p431Tic();
        r.selector = p431Selector().gate && p431Selector().abierto;
        r.soltado = !DASH && !simulando();
      }
    } finally {
      try { closePortal(true); } catch(x){}
      SIMUL = null; try { simPintarBarra(); } catch(x){}
      volver.reverse().forEach(f => f()); e.restaurar(); p431Restaurar(prev); hist();
    }
    return r;
  };
  const ctl = await medir('mis', { esSupervisor: true });
  PRUEBAS.cierto(ctl.abrio && ctl.flecha && ctl.selector, 'CONTROL · con `esSupervisor`, «Mis estadísticas» ya tenía la ← y volvía al selector');
  const mis = await medir('mis');
  PRUEBAS.igual(mis.tabs, ['ptabEmp', 'ptabSup', 'ptabMed', 'ptabHseq'], 'guarda · sin roles en la nómina, el selector muestra las pestañas del administrador');
  PRUEBAS.cierto(mis.abrio && !mis.lente, 'guarda · «Ver mis estadísticas» abrió su panel, que no es del administrador (`adminLente()` es `null`)');
  PRUEBAS.cierto(mis.flecha, '🔒 y tiene la ←, que se puede tocar');
  PRUEBAS.cierto(mis.selector && mis.soltado, '🔒 la ← vuelve al selector y suelta el panel');
  const sim = await medir('sim');
  PRUEBAS.cierto(sim.abrio && !sim.lente, 'guarda · «Ver como…» abrió la demostración (`adminLente()` es `null`)');
  PRUEBAS.cierto(sim.flecha && sim.selector && sim.soltado, '🔒 «Ver como…» también tiene la ←: vuelve al selector y apaga la simulación');
  const mal = await medir('mis', null, SAB);
  PRUEBAS.cierto(mal.abrio && !mal.flecha, 'DISCRIMINADOR · con la ← atada al panel del administrador, «Mis estadísticas» se quedaba sin ella');
  const malSim = await medir('sim', null, SAB);
  PRUEBAS.cierto(malSim.abrio && !malSim.flecha, 'DISCRIMINADOR · y «Ver como…» también');
});
