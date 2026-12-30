PRUEBAS.grupo('P422 · cada botón cierra en el servidor sólo lo que borra del teléfono');

/* ══════════════════════════════════════════════════════════════════════════════════════════════
   P422 · F130 · «SIEMPRE ALGO NUEVO» AL ENTRAR (informe: docs/specs/F130/investigacion.md, fuera del repo)

   `sesionAvisarCierre()` cerraba en el servidor las CINCO sesiones del teléfono (supervisor, servicio médico, Dirección/HSEQ,
   administrador y la propia) cada vez que algo borraba una sola. Los tokens que quedaban guardados estaban muertos, y el síntoma
   aparecía después y en otra pantalla. Ahora cada camino le pasa las mismas claves que borra.

   Cada caso entra por el camino REAL (R17): el botón, `saveProfile` con el formulario lleno, o `tareasCargar` con la respuesta del
   servidor que quita el rol. Se siembra un teléfono con las cinco sesiones y se mira qué tokens se le piden cerrar al servidor
   (`sesion_cerrar`). R19: lo que CONCEDE que una sesión sobreviva es que su clave no esté en la lista que el llamador le pasa a
   `sesionAvisarCierre`. Discriminador: la función de antes (las cinco siempre), puesta en el lugar de la nueva.
   ⚠️ EL REPO ES PÚBLICO: nombres, cédulas y tokens inventados.
   ══════════════════════════════════════════════════════════════════════════════════════════════ */

const P422_TOK = { sup: 'tok422-sup', med: 'tok422-med', hseq: 'tok422-hseq', adm: 'tok422-adm', persona: 'tok422-per' };
const P422_TODAS = ['sup', 'med', 'hseq', 'adm', 'persona'];

function p422Sembrar(perfil) {
  CTX.resetear(Object.assign({ nombre: 'Rosa Mena', cedula: '12345678', empresa: 'Helitec' }, perfil || {}));
  localStorage.setItem(K_DASH_CREDS, JSON.stringify({ usuario: 'helitec', token: P422_TOK.sup }));
  localStorage.setItem(K_DASH_CREDS_MED, JSON.stringify({ usuario: 'helitec', token: P422_TOK.med }));
  localStorage.setItem(K_DASH_CREDS_HSEQ, JSON.stringify({ usuario: 'helitec', token: P422_TOK.hseq }));
  localStorage.setItem(K_DASH_CREDS_ADM, JSON.stringify({ usuario: '*', token: P422_TOK.adm }));
  localStorage.setItem(K_SES_PERSONA, JSON.stringify({ cedula: '12345678', token: P422_TOK.persona }));
}
/* `sesionAvisarCierre` usa `fetch` (con `keepalive`); el resto del camino, `fetchConReloj`. Se espían los dos y se confirma todo. */
function p422Espiar(respuestaFcr) {
  const prev = { fetch: window.fetch, fcr: window.fetchConReloj, confirm: window.confirm };
  const cerrados = [];
  window.fetch = (url, opc) => {
    try { const b = JSON.parse((opc && opc.body) || 'null'); if (b && b.action === 'sesion_cerrar') cerrados.push(b.token); } catch (e) {}
    return Promise.resolve({ ok: true, json: () => Promise.resolve({ ok: true }) });
  };
  window.fetchConReloj = (url, opc) => Promise.resolve({ ok: true, json: () => Promise.resolve(typeof respuestaFcr === 'function' ? respuestaFcr(url, opc) : (respuestaFcr || { ok: true })) });
  window.confirm = () => true;
  return { cerrados, restaurar: () => { window.fetch = prev.fetch; window.fetchConReloj = prev.fcr; window.confirm = prev.confirm; } };
}
const p422Cuales = arr => P422_TODAS.filter(k => arr.indexOf(P422_TOK[k]) >= 0);
function p422Limpiar() {
  [K_DASH_CREDS, K_DASH_CREDS_MED, K_DASH_CREDS_HSEQ, K_DASH_CREDS_ADM, K_SES_PERSONA].forEach(k => { try { localStorage.removeItem(k); } catch (e) {} });
  try { document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show')); syncScrollLock(); } catch (e) {}
  try { TAREAS.cargando = false; TAREAS._enVuelo = null; } catch (e) {}
  DASH = null;
}
/* La función de antes de P422: cierra las cinco, pase lo que pase. */
function p422Vieja() {
  const src = sesionAvisarCierre.toString();
  const a = 'const cuales = Array.isArray(claves) ? ranuras.filter(r => claves.indexOf(r[0]) >= 0) : ranuras;';
  return src.split(a).length === 2 ? (0, eval)('(' + src.replace(a, 'const cuales = ranuras;') + ')') : null;
}
/* Corre un camino dos veces: con la función de hoy y con la de antes, puesta en su lugar. Devuelve qué cerró cada una. */
async function p422Correr(armar, camino, respuestaFcr) {
  const vuelta = async () => {
    p422Sembrar(armar && armar.perfil);
    const e = p422Espiar(respuestaFcr);
    try { await camino(); await new Promise(r => setTimeout(r, 40)); return p422Cuales(e.cerrados); }
    finally { e.restaurar(); p422Limpiar(); }
  };
  const hoy = await vuelta();
  const prev = window.sesionAvisarCierre, vieja = p422Vieja();
  let antes = null;
  if (vieja) { try { window.sesionAvisarCierre = vieja; antes = await vuelta(); } finally { window.sesionAvisarCierre = prev; } }
  return { hoy, antes };
}

PRUEBAS.caso('🔒 P422 · «Cerrar sesión de administrador» cierra sólo la de administrador, como dice su aviso', async () => {
  const r = await p422Correr(null, () => admCerrarSesion(null));
  PRUEBAS.igual(r.hoy, ['adm'], '🔒 sólo la de administrador: los paneles y la sesión propia siguen vivos');
  PRUEBAS.igual(r.antes, P422_TODAS, '⚠️ discriminador · con la función de antes se cerraban las cinco');
});

PRUEBAS.caso('🔒 P422 · K08 · olvidar el panel en la portada cierra los tres paneles que borra: ni la sesión propia ni la de administrador', async () => {
  /* K08 · D9 (decisión de Franco, F147a): «Cerrar sesión en este dispositivo» cierra sólo los paneles guardados (`portalOlvidarDispositivo`
     le pasa a `sesionAvisarCierre` sus tres claves); la sesión de administrador se cierra con su propio botón (`admCerrarSesion`, arriba).
     Hasta K08 también se llevaba la de administrador. */
  const r = await p422Correr(null, () => portalOlvidarDispositivo(null));
  PRUEBAS.igual(r.hoy, ['sup', 'med', 'hseq'], '🔒 los tres paneles, que es lo que borra del teléfono; la propia y la de administrador siguen');
  PRUEBAS.igual(r.antes, P422_TODAS, '⚠️ discriminador · con la función de antes también caían la propia y la de administrador');
});

PRUEBAS.caso('🔒 P422 · guardar el perfil sin roles de panel no le cierra la sesión propia ni la de administrador', async () => {
  /* El camino más común: un empleado guarda su perfil. Antes, `!esSupervisor || !esServicioMedico` mandaba a cerrar las cinco, y en la
     siguiente apertura el servidor le pedía la contraseña propia otra vez. */
  const prevListas = { empresas: SETUP_LISTS.empresas.slice(), cargadas: SETUP_LISTS_LOADED };
  window.p422Diag = [];
  try {
    SETUP_LISTS.empresas = ['Helitec'];
    SETUP_LISTS_LOADED = true;
    const llenar = () => {
      openSetup(false);
      const v = { inName: 'Rosa Mena', inCed: '12345678', inEmp: 'Helitec', inDep: 'Operaciones', inCargo: 'Piloto', inSexo: 'Femenino',
                  inEdad: '34', inTelefono: '04121112233', inEmail: 'rosa@ejemplo.com', inPiloto: 'P-422' };   // el perfil de prueba es de piloto: pide su número
      Object.keys(v).forEach(id => { const el = document.getElementById(id); if (el) el.value = v[id]; });
      document.getElementById('inEsSupervisor').checked = false;
      document.getElementById('inEsMedico').checked = false;
      saveProfile();
      p422Diag.push([...document.querySelectorAll('#setup .field.invalid')].map(x => x.id).join(',') || '(ninguno)');
    };
    const r = await p422Correr(null, async () => { llenar(); await new Promise(res => setTimeout(res, 60)); try { closeSetup(); } catch (e) {} });
    PRUEBAS.igual(p422Diag, ['(ninguno)', '(ninguno)'], 'guarda: el formulario pasa la validación en las dos vueltas (campos inválidos)');
    PRUEBAS.igual(r.hoy, ['sup', 'med', 'hseq'], '🔒 sólo las de los paneles que borra; la propia y la de administrador siguen');
    PRUEBAS.igual(r.antes, P422_TODAS, '⚠️ discriminador · con la función de antes, guardar el perfil le cerraba la sesión propia');
  } finally { SETUP_LISTS.empresas = prevListas.empresas; SETUP_LISTS_LOADED = prevListas.cargadas; try { closeSetup(); } catch (e) {} }
});

PRUEBAS.caso('🔒 P422 · la nómina que le quita el rol (camino viejo) cierra los paneles, no la sesión propia ni la de administrador', async () => {
  const r = await p422Correr({ perfil: { esSupervisor: true, esServicioMedico: true } }, () => tareasCargar(),
    { ok: true, tareas: [], pendientes: 0, rolNomina: 'empleado' });
  PRUEBAS.igual(r.hoy, ['sup', 'med', 'hseq'], '🔒 las tres de los paneles que borra');
  PRUEBAS.igual(r.antes, P422_TODAS, '⚠️ discriminador · con la función de antes caían las cinco');
});

PRUEBAS.caso('🔒 P422 · la nómina que le quita UN rol cierra sólo la sesión de ese rol', async () => {
  /* `rolesNomina: ['medico']` a quien tenía supervisor y médico: pierde supervisor. Se cierra lo que borra `rolCredClave('supervisor')`. */
  const r = await p422Correr({ perfil: { esSupervisor: true, esServicioMedico: true, rolesActivados: ['supervisor', 'medico'] } }, () => tareasCargar(),
    { ok: true, tareas: [], pendientes: 0, rolNomina: 'medico', rolesNomina: ['medico'] });
  PRUEBAS.igual(r.hoy, ['sup'], '🔒 sólo la de supervisor: el panel médico, el administrador y la sesión propia siguen');
  PRUEBAS.igual(r.antes, P422_TODAS, '⚠️ discriminador · con la función de antes caían las cinco');
});

PRUEBAS.caso('P422 · «Cerrar sesión» (todo) sigue cerrando las cinco: es el resguardo del teléfono compartido', async () => {
  /* `cerrarSesion()` termina en `location.reload()`, que no se puede probar sin recargar la suite (s4b lo cuenta): se prueba la llamada
     que hace, sin argumentos. Y que `cerrarSesion` la llame así: el texto de la función, sin comentarios. */
  const r = await p422Correr(null, () => sesionAvisarCierre());
  PRUEBAS.igual(r.hoy, P422_TODAS, 'sin argumentos, las cinco');
  const src = cerrarSesion.toString().replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');
  PRUEBAS.cierto(/sesionAvisarCierre\(\s*\)/.test(src), '«Cerrar sesión» la llama sin argumentos: cierra todo');
});

/* El formulario del perfil lleno, con la cédula que se le pase (el perfil de prueba es de piloto: pide su número). */
function p422Formulario(cedula) {
  openSetup(false);
  const v = { inName: 'Rosa Mena', inCed: cedula, inEmp: 'Helitec', inDep: 'Operaciones', inCargo: 'Piloto', inSexo: 'Femenino',
              inEdad: '34', inTelefono: '04121112233', inEmail: 'rosa@ejemplo.com', inPiloto: 'P-422' };
  Object.keys(v).forEach(id => { const el = document.getElementById(id); if (el) el.value = v[id]; });
  document.getElementById('inEsSupervisor').checked = false;
  document.getElementById('inEsMedico').checked = false;
}

PRUEBAS.caso('🔒 P422 · verificador, H1 · si otra persona completa el alta en este teléfono, la sesión propia de la anterior se cierra y se borra', async () => {
  /* R19 · lo que la CIERRA: el bloque de `saveProfile` que compara la cédula de la sesión propia guardada con la del formulario. Antes de
     P422 la mataba de rebote el cierre total; con P422 quedaba viva, con su token guardado al lado de la cédula de su dueña. */
  const prevListas = { empresas: SETUP_LISTS.empresas.slice(), cargadas: SETUP_LISTS_LOADED };
  const correr = async (cedula, fn) => {
    p422Sembrar();   // la sesión propia guardada es de 12345678
    const e = p422Espiar();
    try {
      SETUP_LISTS.empresas = ['Helitec']; SETUP_LISTS_LOADED = true;
      p422Formulario(cedula);
      (fn || saveProfile)();
      await new Promise(r => setTimeout(r, 60));
      try { closeSetup(); } catch (x) {}
      return [p422Cuales(e.cerrados), !!localStorage.getItem(K_SES_PERSONA)];
    } finally { e.restaurar(); p422Limpiar(); SETUP_LISTS.empresas = prevListas.empresas; SETUP_LISTS_LOADED = prevListas.cargadas; }
  };
  PRUEBAS.igual(await correr('87654321'), [['sup', 'med', 'hseq', 'persona'], false],
    '🔒 otra cédula: la sesión propia de la anterior se cierra en el servidor y se borra del teléfono');
  PRUEBAS.igual(await correr('12345678'), [['sup', 'med', 'hseq'], true], 'la misma persona: su sesión propia sigue (control)');
  const src = saveProfile.toString();
  const bloque = 'if (sesP && sesP.token && digP(sesP.cedula) !== digP(cedula)) { sesionAvisarCierre([K_SES_PERSONA]); localStorage.removeItem(K_SES_PERSONA); }';
  PRUEBAS.igual(src.split(bloque).length, 2, 'guarda: el bloque está una vez');
  PRUEBAS.igual(await correr('87654321', (0, eval)('(' + src.replace(bloque, '') + ')')), [['sup', 'med', 'hseq'], true],
    '⚠️ discriminador · sin el bloque, la sesión de la persona anterior quedaba viva y guardada');
});

PRUEBAS.caso('P422 · K08 · D9 · olvidar el panel nombra las empresas que cierra, y dice que la sesión de administrador sigue, cuando la hay', async () => {
  /* P422 H2 · cada botón dice lo que cierra. K08 · D9: la portada ya no cierra la de administrador (`portalOlvidarDispositivo`), así que el
     aviso nombra las cuentas de los paneles guardados (`portalOlvidarEmpresas`) y, si hay sesión de administrador (`admSesionGuardada`),
     dice que sigue y con qué botón se cierra. Cancelado, no se borra nada; aceptado, la de administrador queda guardada. */
  const avisos = async (conAdm, aceptar, otraEmpresa) => {
    p422Sembrar();
    if (!conAdm) localStorage.removeItem(K_DASH_CREDS_ADM);
    if (otraEmpresa) localStorage.setItem(K_DASH_CREDS_MED, JSON.stringify({ usuario: otraEmpresa, token: P422_TOK.med }));
    const e = p422Espiar(), msgs = [];
    window.confirm = m => { msgs.push(String(m)); return !!aceptar; };
    try {
      portalOlvidarDispositivo(null); await new Promise(r => setTimeout(r, 20));
      return [msgs.slice(-1)[0], p422Cuales(e.cerrados), !!localStorage.getItem(K_DASH_CREDS_ADM), !!localStorage.getItem(K_DASH_CREDS)];
    }
    finally { e.restaurar(); p422Limpiar(); }
  };
  const una = t('pg_olvidar_confirmar_emp', { empresas: 'helitec' });
  PRUEBAS.igual(await avisos(true), [una + '\n\n' + t('pg_olvidar_sigue_adm'), [], true, true],
    'con administrador guardado, el aviso nombra la empresa y dice que la de administrador sigue; cancelado, no cierra ni borra nada');
  PRUEBAS.igual(await avisos(false), [una, [], false, true], 'sin administrador, sólo la empresa');
  PRUEBAS.igual(await avisos(true, true), [una + '\n\n' + t('pg_olvidar_sigue_adm'), ['sup', 'med', 'hseq'], true, false],
    '🔒 aceptado: se van los paneles, y la sesión de administrador queda guardada y viva');
  PRUEBAS.igual((await avisos(false, false, 'Aerotaxi Sur'))[0], t('pg_olvidar_confirmar_emp', { empresas: 'helitec' + t('rlj_y') + 'Aerotaxi Sur' }),
    'con paneles de dos empresas, nombra las dos, cada una una vez');
  PRUEBAS.cierto(t('pg_olvidar_sigue_adm').indexOf(t('adm_salir')) >= 0, 'dice con qué botón se cierra la de administrador: «' + t('adm_salir') + '»');
  PRUEBAS.falso(/\b(tenés|podés|querés|vos)\b/i.test(t('pg_olvidar_confirmar_emp') + ' ' + t('pg_olvidar_sigue_adm')), 'R1 · neutro');
});
