
PRUEBAS.grupo('P101 · la nómina puede quitar el rol, y la celda vacía nunca quita');

/* El ADR 002 lo dejó escrito: la nómina PROPONE el rol —nunca da acceso por sí sola— pero SÍ
   puede sacarlo. Si RRHH se lo quita a alguien en la hoja, esa persona tiene que perder el panel.
   Hasta hoy no lo perdía nunca: nada volvía a leer su fila después del alta.

   ⚠️ LA TRAMPA QUE ESTO EVITA, y por la que Franco tuvo que decidir: `leerNomina` normaliza la
   celda vacía a "empleado", así que después de esa línea "RRHH decidió que es empleado" y "RRHH no
   llenó la columna" son indistinguibles. Un refresco que no las separe le saca el panel a TODOS
   los supervisores que hoy funcionan por casilla, en el próximo arranque y sin aviso.
   Decisión del 2026-09-06: **la celda vacía NUNCA quita nada.** */

function p101Env(filaNomina){
  return GS.crearEntorno({
    'Nómina': [["Empresa","Nombre y apellido","Cédula","Departamento","Cargo","Sexo","Edad",
                "Teléfono","Email","¿Es piloto?","ID de piloto","Rol en la app","Nivel de riesgo"]]
              .concat(filaNomina ? [filaNomina] : []),
    'Tareas': [["Empresa","ID","Cedula","Persona","Origen","Titulo","Detalle","Vence","Estado",
                "Creada","Actualizada","CreadaPor"]],
    'Gestiones': [["Empresa","ID","Datos","Actualizada"]],
    'Config Empresa': [["Empresa","Clave","Valor"]],
    'Accesos': [["Usuario","Contraseña","Rol","Empresas"]],
    'Identidades': [["Variante","Empresa","Cedula","ResueltoPor","Como","Registros","PrimeraVez","UltimaVez"]],
  });
}
function p101Pedir(env){
  return JSON.parse(GS.cargarGs(CTX.gs, env, ['accionTareasMias'])
    .accionTareasMias({ persona:'Ana Suárez', empresa:'Helitec', cedula:'V-111',
                        dispositivoId:'d1' }).getContent());
}

PRUEBAS.caso('⚠️ la celda VACÍA no manda nada — no puede quitar', () => {
  /* EL CASO QUE MÁS IMPORTA. Si esto falla, todos los supervisores que hoy funcionan por casilla
     pierden el panel en su próximo arranque. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'sin el .gs servido se saltea'); return; }
  const r = p101Pedir(p101Env(['Helitec','Ana Suárez','V-111','Op','Piloto','F','34','','','Sí','','','4']));
  PRUEBAS.cierto(r.ok, 'la consulta funciona igual');
  PRUEBAS.igual(r.rolNomina, null, '⚠️ con la celda vacía NO viaja el rol: el cliente no toca nada');
});

PRUEBAS.caso('con "Empleado" escrito, sí manda que es empleado', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const r = p101Pedir(p101Env(['Helitec','Ana Suárez','V-111','Op','Piloto','F','34','','','Sí','','Empleado','4']));
  PRUEBAS.igual(r.rolNomina, 'empleado', '⚠️ escrito explícitamente, sí quita');
});

PRUEBAS.caso('el DISCRIMINADOR: vacío y "Empleado" dan DISTINTO', () => {
  /* Sin esto, los dos casos de arriba podrían estar pasando porque `rolNomina` es siempre null.
     Es la distinción entera de P101 en una comprobación. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const vacio = p101Pedir(p101Env(['Helitec','Ana Suárez','V-111','Op','P','F','34','','','Sí','','','4'])).rolNomina;
  const escrito = p101Pedir(p101Env(['Helitec','Ana Suárez','V-111','Op','P','F','34','','','Sí','','Empleado','4'])).rolNomina;
  PRUEBAS.cierto(vacio !== escrito,
    '⚠️ la celda vacía y "Empleado" NO pueden dar lo mismo — es toda la decisión de P101');
});

PRUEBAS.caso('un rol que no es empleado también viaja, y no quita nada', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const r = p101Pedir(p101Env(['Helitec','Ana Suárez','V-111','Op','P','F','34','','','Sí','','Supervisor','4']));
  PRUEBAS.igual(r.rolNomina, 'supervisor', 'llega normalizado');
});

PRUEBAS.caso('⚠️ sin nómina cargada NO se manda rol', () => {
  /* `accionTareasMias` degrada cuando la empresa no tiene nómina. Ahí "no encontré la fila" no es
     lo mismo que "le sacaron el rol": quitar en ese caso sería sacárselo a gente al azar. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const r = p101Pedir(p101Env(null));
  PRUEBAS.cierto(r.ok, 'la consulta sigue funcionando (la app vieja no se rompe)');
  PRUEBAS.igual(r.rolNomina, null, '⚠️ sin fila que leer, no se afirma nada');
});

PRUEBAS.caso('el cliente avisa al servidor ANTES de borrar el token', () => {
  /* Si se borra primero, la sesión queda viva del otro lado y nadie puede cerrarla. Es el mismo
     orden que ya usa `saveProfile`. */
  const f = [...document.querySelectorAll('script')].map(s => s.textContent).join('\n')
    .replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');
  const i = f.indexOf("d.rolNomina === 'empleado'");
  PRUEBAS.alMenos(i, 0, 'existe la rama que quita el rol');
  if (i < 0) return;
  const bloque = f.slice(i, i + 900);
  const iAviso = bloque.indexOf('sesionAvisarCierre');
  const iBorra = bloque.indexOf('K_DASH_CREDS');
  PRUEBAS.alMenos(iAviso, 0, 'se avisa al servidor');
  PRUEBAS.cierto(iAviso >= 0 && iBorra > iAviso, '⚠️ y el aviso va ANTES de borrar el token');
});

PRUEBAS.caso('⚠️ sólo se le quita a quien tenía el rol', () => {
  /* P183 · antes buscaba `esSupervisor || _p.esServicioMedico` cerca de la rama. Ahora un empleado
     común recibe `rolNomina:'empleado'` (lo que pasa en cada arranque) y no puede haber aviso, ni
     escritura del perfil, ni cierre de sesión; quien SÍ tenía el rol, sí. */
  /* Entra por `tareasCargar()` con el servidor espiado, que es lo que corre en cada arranque. Se
     restaura en el `.finally()` de la promesa (R18). */
  const oFetch = window.fetchConReloj, oPintar = window.miRolPintar, oAviso = window.sesionAvisarCierre, oToast = window.showToast, prevPerfil = getProfile(), prevDash = DASH;
  const prevLS = Object.assign({}, localStorage);
  let repintes = 0, avisos = 0; const toasts = [];
  window.miRolPintar = () => { repintes++; }; window.sesionAvisarCierre = () => { avisos++; }; window.showToast = m => { toasts.push(String(m)); };
  const correr = (perfil, respuesta) => {
    setProfile(perfil);
    TAREAS.cargando = false; TAREAS._enVuelo = null;
    window.fetchConReloj = () => Promise.resolve({ json: () => Promise.resolve(respuesta) });
    return tareasCargar() || Promise.resolve();
  };
  const comun = { nombre: 'Beto Prueba', cedula: '87654321', empresa: 'Consorcio HELITEC', departamento: 'Operaciones', cargo: 'Piloto' };
  return correr(comun, { ok: true, tareas: [], pendientes: 0, rolNomina: 'empleado' }).then(() => {
    PRUEBAS.igual(toasts.filter(x => x === t('rol_quitado')).length, 0, '⚠️ a un empleado común no se le avisa que «le quitaron» un rol que nunca tuvo');
    PRUEBAS.igual(avisos, 0, 'ni se le cierra ninguna sesión');
    PRUEBAS.igual(repintes, 0, 'ni se repinta nada');
    const conRol = { nombre: 'Ana Prueba', cedula: '12345678', empresa: 'Consorcio HELITEC', departamento: 'Operaciones', cargo: 'Piloto', esSupervisor: true, rolesActivados: ['supervisor'] };
    return correr(conRol, { ok: true, tareas: [], pendientes: 0, rolNomina: 'empleado' });
  }).then(() => {
    PRUEBAS.igual(toasts.filter(x => x === t('rol_quitado')).length, 1, 'DISCRIMINADOR · a quien tenía el rol, sí se le avisa');
    PRUEBAS.igual(avisos, 1, 'y se le avisa al servidor para cerrar la sesión');
  }).finally(() => {
    window.fetchConReloj = oFetch; window.miRolPintar = oPintar; window.sesionAvisarCierre = oAviso; window.showToast = oToast; DASH = prevDash;
    TAREAS.cargando = false; TAREAS._enVuelo = null;
    try { localStorage.clear(); Object.keys(prevLS).forEach(k => localStorage.setItem(k, prevLS[k])); } catch(e){}
  });
});


/* ── P141 · «ESCRITO» NO ALCANZA: TIENE QUE ESTAR RECONOCIDO ───────────────────────────────── */

PRUEBAS.caso('🔴 un rol MAL ESCRITO no le quita el panel a nadie', () => {
  /* ⚠️ EL COMENTARIO DEL CÓDIGO LO DECÍA Y EL CÓDIGO NO LO HACÍA: «sólo quita una celda con un rol
     escrito Y RECONOCIDO». La guarda sólo miraba que la celda no estuviera vacía, y
     `normalizarRolNomina` devuelve "empleado" para CUALQUIER valor que no esté en la tabla. Así
     que «Superviosr» —o un teléfono que quedó en esa columna por un pegado corrido— viajaba como
     una degradación deliberada.
     Y la quita no es cosmética: el cliente apaga `esSupervisor`, borra las DOS credenciales
     guardadas y `sesionAvisarCierre()` invalida en el servidor los tokens del panel (desde P422, sólo
     los que borra: la sesión personal sigue). Llega solo, porque `tareasCargar()` corre en cada apertura de la app. */
  const r = p101Pedir(p101Env(['Helitec','Ana Suárez','V-111','Op','P','F','34','','','Sí','','Superviosr','4']));
  PRUEBAS.igual(r.rolNomina, null,
    '🔴 un valor que el sistema no entiende NO viaja · antes salía como "empleado" y le sacaba el panel');
});

PRUEBAS.caso('🔴 ni un teléfono que quedó en la columna del rol por un pegado corrido', () => {
  /* El caso que el propio comentario de `ROL_NOMINA` describe: en el Excel que se le manda a cada
     empresa la columna del ID va vacía y la del rol tiene el valor, así que un pegado que saltee
     la celda vacía corre todo una posición y mete el teléfono donde va el rol. */
  const r = p101Pedir(p101Env(['Helitec','Ana Suárez','V-111','Op','P','F','34','','','Sí','','04121112233','4']));
  PRUEBAS.igual(r.rolNomina, null, '🔴 tampoco · eso no es una decisión de RRHH, es un accidente');
});

PRUEBAS.caso('⚠️ pero «Empleado» escrito a propósito SIGUE quitando — el discriminador', () => {
  /* Sin esto, el arreglo de arriba podría estar apagando la función entera: si nada quitara nunca,
     los dos casos anteriores pasarían por la razón equivocada y P101 dejaría de existir. */
  const r = p101Pedir(p101Env(['Helitec','Ana Suárez','V-111','Op','P','F','34','','','Sí','','Empleado','4']));
  PRUEBAS.igual(r.rolNomina, 'empleado',
    '⚠️ una decisión escrita y entendida sí quita · es para lo que P101 existe');
});

PRUEBAS.caso('⚠️ y los sinónimos que RRHH escribe de verdad se siguen entendiendo', () => {
  /* `ROL_NOMINA` acepta sinónimos porque RRHH escribe en su idioma, no en el nuestro. Si el
     reconocimiento fuera más estricto de la cuenta, un «Jefe de turno» legítimo pasaría a ser
     «no entendido» y dejaría de proponer nada. */
  const jefe = p101Pedir(p101Env(['Helitec','Ana Suárez','V-111','Op','P','F','34','','','Sí','','Jefe de turno','4']));
  PRUEBAS.igual(jefe.rolNomina, 'supervisor', '«Jefe de turno» se entiende como supervisor');
  const medico = p101Pedir(p101Env(['Helitec','Ana Suárez','V-111','Op','P','F','34','','','Sí','','Médico','4']));
  PRUEBAS.igual(medico.rolNomina, 'medico', 'y «Médico» con acento también · RRHH lo escribe de las dos formas');
});
