PRUEBAS.grupo('P420 · lo que sólo dice el nombre es de quien el servidor se lo asigna');

/* ══════════════════════════════════════════════════════════════════════════════════════════════
   P420 · DOS PERSONAS CON EL MISMO NOMBRE EN UNA EMPRESA NO SE VEN LO SUYO (F124, H1 del verificador de P419; ADR 024)

   Franco, panel del 2026-12-22: «De quien el servidor ya lo asigna (Recomendado)». Lo que sólo dice el nombre —un test, un PVT, un evento
   del ciclo, una tarea sin cédula, la determinación del médico— es de la persona a la que el servidor le asigna ese nombre en esa empresa
   (el resolutor: `Identidades` de esa empresa, las afirmaciones humanas sin empresa y el índice de la empresa, que ya viene sin los
   nombres con dos cédulas). Si no se lo asigna a nadie, no es de nadie.
   Hasta la GS 2026-12-24.2, con dos cédulas para el mismo nombre dentro de la empresa, `empleado` y `tareas_mias` se lo daban por el
   nombre a las dos. Y servía para atacar: quien edita la nómina de su empresa agregaba el nombre de un compañero con su propia cédula.

   Cada caso entra por el `.gs` REAL en el emulador (R17), dice qué función concede o niega (R19) y tiene su discriminador: el mismo
   pedido con el `.gs` parchado. Los parches deshacen UNA cosa cada uno (MISTAKES 2026-12-04).
   AYUDANTES DE OTROS ARCHIVOS (por eso va después de `p394a` y `p419` en `casos.json` y en `soloConGs`): `p391Hojas`, `p391Fila`,
   `p391Parchar`, `p394aReg`, `p394aNomina` (funciones: se ven desde acá; los `const` no).
   ⚠️ EL REPO ES PÚBLICO: nombres y cédulas inventados.
   ══════════════════════════════════════════════════════════════════════════════════════════════ */

const P420_REG_CAB = ['Fecha de registro', 'Última actualización', 'Nombre', 'Email', 'Cédula', 'ID Piloto', '¿Piloto?', '¿Supervisor?',
  'Empresa', 'Departamento', 'Cargo', 'Sexo', 'Edad', 'Teléfono', 'Dispositivo', 'Modelo', 'Sistema', 'Navegador', 'App instalada',
  'Idioma', 'Zona horaria', 'Pantalla', 'User-Agent', '¿Servicio médico?'];
const P420 = { ana1: ['Ana Doble', '11111111'], ana2: ['Ana Doble', '22222222'], rosa: ['Rosa Mena', '12345678'],
               atac: ['Atacante Uno', '22223333'], beto: ['Beto Tipeo', '33333333'], carla: ['Carla Var', '44444444'] };
const P420_RELOJ = '2026-12-24T15:00:00Z';
const P420_IDENT_CAB = ['Variante', 'Empresa', 'Cedula', 'ResueltoPor', 'Como', 'Registros', 'PrimeraVez', 'UltimaVez'];
/* Filas de `Identidades`. Las dos primeras están siempre (el caso medido y la regla entera); las otras, por caso. */
const P420_IDENT = {
  beto:  ['Beto Tipeo', 'Helitec', '33333333', 'exacto', 'exacto', 2, '', ''],   // la deduce el sistema: 33333333 es de la nómina de Helitec
  carla: ['Carla Var', 'Helitec', '44444444', 'manual', 'manual', 1, '', ''],    // un administrador: Carla, de Otra SA, en Helitec
  ana1:  ['Ana Doble', 'Helitec', '11111111', 'manual', 'manual', 1, '', ''],    // un administrador le asigna el nombre a la primera Ana
  rosa:  ['Rosa Mena', 'Helitec', '12345678', 'exacto', 'exacto', 2, '', '']     // la que deja cualquier panel que la vio sola
};
const P420_EP = k => 'https://fcm.googleapis.com/fcm/send/p420-' + k;

/* El CH de prueba (Helitec, con nómina; los tests distinguen a cada uno por su KSS):
   · Ana Doble ×2 (11111111 y 22222222): dos personas de la nómina con el mismo nombre. Tests KSS 2 y 3, un PVT, un evento del ciclo,
     una tarea sin cédula, una con la cédula de la primera y una determinación.
   · Rosa Mena (12345678), sola con su nombre: tests 6 y 7, PVT, ciclo, una tarea sin cédula, una con cédula y una determinación.
   · Atacante Uno (22223333): test 1. Con `plantada`, agrega a la nómina «Rosa Mena» con SU cédula, después de su propia fila.
   · Beto Tipeo (33333333) en la nómina, y en `Registrados` otra cédula con su nombre (33333338): el nombre queda con dos cédulas y lo
     resuelve `Identidades` (el caso medido de HELITEC). Test 5, una tarea sin cédula y una determinación.
   · Carla Varela (44444444), de la nómina de Otra SA; en Helitec la reconoce una fila manual de `Identidades` como «Carla Var». Tests
     en Helitec: «Carla Varela» (8) y «Carla Var» (9).
   · Suscripciones de las dos Anas y de Rosa, con su cédula. */
function p420Mundo(o) {
  o = o || {};   // { cambios, ident: [filas extra de `Identidades`], plantada, sinBeto, y filas extra: nominaExtra, regExtra, testsExtra,
                 //   opExtra, tareasExtra, detsExtra, susExtra (verificador de P420) }
  const g = o.cambios ? p391Parchar(CTX.gs, o.cambios) : { gs: CTX.gs, faltan: [] };
  if (g.faltan.length) return { faltan: g.faltan };
  const nomina = [p394aNomina('Helitec', ...P420.ana1), p394aNomina('Helitec', ...P420.ana2), p394aNomina('Helitec', ...P420.rosa),
                  p394aNomina('Helitec', ...P420.atac), p394aNomina('Helitec', ...P420.beto), p394aNomina('Otra SA', 'Carla Varela', '44444444')];
  /* H1 de P419: DESPUÉS de la suya, así la nómina le cambia también su nombre canónico (`porCedulaEmp` se queda con la última). */
  if (o.plantada) nomina.push(p394aNomina('Helitec', 'Rosa Mena', P420.atac[1]));
  nomina.push(...(o.nominaExtra || []));
  const tests = [['2026-12-01', '09:00', 'Ana Doble', 2, 2, '', 'Helitec'], ['2026-12-02', '09:00', 'Ana Doble', 3, 2, '', 'Helitec'],
                 ['2026-12-03', '09:00', 'Rosa Mena', 6, 2, '', 'Helitec'], ['2026-12-04', '09:00', 'Rosa Mena', 7, 2, '', 'Helitec'],
                 ['2026-12-05', '09:00', 'Atacante Uno', 1, 2, '', 'Helitec'], ['2026-12-06', '09:00', 'Beto Tipeo', 5, 2, '', 'Helitec'],
                 ['2026-12-07', '09:00', 'Carla Varela', 8, 2, '', 'Helitec'], ['2026-12-08', '09:00', 'Carla Var', 9, 2, '', 'Helitec']]
                 .concat(o.testsExtra || []);
  const pvt = (d, persona) => [GS.fechaDeCelda(d + 'T09:30:00'), persona, 'Helitec', 'Operaciones', 50, 280, 210, 420, 1, 270, 0];
  const op = (d, id, persona, ev) => [d, '08:00', GS.fechaDeCelda(d + 'T08:00:00').toISOString(), id, persona, 'Helitec', 'Operaciones', '',
                                      ev || 'inicio', '', '', ''];
  const tarea = (id, ced, persona, titulo, emp) => [emp || 'Helitec', id, ced, persona, 'supervisor', titulo, 'Texto libre sobre esta persona', '',
                                               'sin_leer', '2026-12-10T10:00:00Z', '', 'supervisor'];
  const det = (id, persona, emp) => [emp || 'Helitec', id, JSON.stringify({ id, tipo: 'anotacion_aptitud', persona, nivel: 'medio', medico: 'Dra. Prueba',
    creada: Date.parse('2026-12-10T10:00:00Z'), vigenciaHasta: Date.parse('2027-01-31T00:00:00Z'), nota: 'Nota clínica que nunca sale' }), ''];
  const sus = (k, [persona, ced]) => [P420_EP(k), 'd-' + k, 'Helitec', persona, ced, 'x', 'y', 'es', '', '', 0];
  const hojas = Object.assign(p391Hojas({ tests, nomina }), {
    'Registrados Fatiga': [P420_REG_CAB, p394aReg(...P420.ana1, 'Helitec'), p394aReg(...P420.ana2, 'Helitec'), p394aReg(...P420.rosa, 'Helitec'),
                           p394aReg(...P420.atac, 'Helitec'), p394aReg(...P420.beto, 'Helitec'), p394aReg('Beto Tipeo', '33333338', 'Helitec'),
                           p394aReg('Carla Varela', '44444444', 'Otra SA')].concat((o.regExtra || []).map(x => p394aReg(...x))),
    'PVT': [['Fecha', 'Persona', 'Empresa', 'Departamento', 'Validas', 'RT prom', 'RT min', 'RT max', 'Lapsos', 'RT mediana', 'Falsos'],
            pvt('2026-12-01', 'Ana Doble'), pvt('2026-12-03', 'Rosa Mena')],
    'Operacional': [['Fecha', 'Hora', 'ISO', 'IdEvento', 'Persona', 'Empresa', 'Departamento', 'Cargo', 'Evento', 'Test', 'Resultado', 'Plan'],
                    op('2026-12-20', 'ev-420-ana', 'Ana Doble'), op('2026-12-21', 'ev-420-rosa', 'Rosa Mena')].concat((o.opExtra || []).map(x => op(...x))),
    /* La fecha de la contraseña, lejos: quien no la creó todavía recibe lo suyo (lo que se prueba acá es a quién, no con qué). */
    'Config Empresa': [['Empresa', 'Clave', 'Valor'], ['', 'claveExigidaDesde', '2027-01-31']],
    'Credenciales': [['Empresa', 'Cedula', 'Usuario', 'Hash', 'Sal', 'Iteraciones', 'Algoritmo', 'Rol', 'Estado', 'Creada', 'UltimoAcceso']],
    'Tareas': [['Empresa', 'ID', 'Cedula', 'Persona', 'Origen', 'Titulo', 'Detalle', 'Vence', 'Estado', 'Creada', 'Actualizada', 'CreadaPor'],
               tarea('t-ana-sin', '', 'Ana Doble', 'Ana sin cédula'), tarea('t-ana-1', '11111111', 'Ana Doble', 'Ana 1 con cédula'),
               tarea('t-rosa-sin', '', 'Rosa Mena', 'Rosa sin cédula'), tarea('t-rosa-ced', '12345678', 'Rosa Mena', 'Rosa con cédula'),
               tarea('t-beto-sin', '', 'Beto Tipeo', 'Beto sin cédula')].concat((o.tareasExtra || []).map(x => tarea(...x))),
    'Gestiones': [['Empresa', 'ID', 'Datos (JSON)', 'Última actualización'], det('g-ana', 'Ana Doble'), det('g-rosa', 'Rosa Mena'),
                  det('g-beto', 'Beto Tipeo')].concat((o.detsExtra || []).map(x => det(...x))),
    'Identidades': [P420_IDENT_CAB].concat(o.sinBeto ? [] : [P420_IDENT.beto], [P420_IDENT.carla], o.ident || []),
    'Suscripciones': [['Endpoint', 'DispositivoId', 'Empresa', 'Persona', 'Cedula', 'P256dh', 'Auth', 'Idioma', 'Creada', 'UltimaOk', 'Fallos'],
                      sus('ana1', P420.ana1), sus('ana2', P420.ana2), sus('rosa', P420.rosa)].concat((o.susExtra || []).map(([k, par]) => sus(k, par)))
  });
  const fetches = [];
  const env = GS.crearEntorno(hojas, { responderFetch: url => { fetches.push(String(url)); return { getResponseCode: () => 201, getContentText: () => '' }; } });
  env.Date = GS.relojFijo(P420_RELOJ);
  const a = GS.cargarGs(g.gs, env, ['accionEmpleado', 'accionTareasMias', 'accionTareaEstado', 'accionTareaGuardar', 'accionAvisos',
                                     'accionSupervisor']);
  let n = 0;
  /* Un dispositivo por pedido: los frenos por dispositivo no son lo que se prueba acá. */
  const pedir = (fn, x) => JSON.parse(a[fn](Object.assign({ dispositivoId: 'p420-' + (++n) }, x)).getContent());
  const filas = nombre => env.SpreadsheetApp.openById('maestro').getSheetByName(nombre).getDataRange().getValues().slice(1);
  return {
    faltan: undefined, fetches,
    emp: ([persona, cedula], x) => pedir('accionEmpleado', Object.assign({ persona, cedula, empresa: 'Helitec' }, x || {})),
    tareas: ([persona, cedula], x) => pedir('accionTareasMias', Object.assign({ persona, cedula, empresa: 'Helitec' }, x || {})),
    estado: ([persona, cedula], id) => pedir('accionTareaEstado', { persona, cedula, empresa: 'Helitec', id, estado: 'hecha' }),
    /* Como lo manda la app hoy (`tareaMarcarHecha`, index.html): SIN `dispositivoId`, así que todos los teléfonos comparten la clave del
       freno (`accClaveDispositivo` → «sin-id»). */
    estadoComoLaApp: ([persona, cedula], id, empresa) => JSON.parse(a.accionTareaEstado({ _post: true, persona, cedula,
      empresa: empresa || 'Helitec', id, estado: 'hecha' }).getContent()),
    /* El panel del supervisor de Helitec, por la acción real: es el que anota las variantes nuevas en `Identidades` (`anotarVariantes`). */
    panel: () => pedir('accionSupervisor', { _post: true, usuario: 'helitec', pass: 'sup-h391', empresa: 'Helitec' }),
    identidades: () => filas('Identidades').map(f => [f[0], f[1], String(f[2]), f[3]]),
    /* El supervisor de Helitec crea una tarea por la acción real; la app manda el nombre solo (`tareaCrear`, sin cédula). */
    crear: (persona, id) => pedir('accionTareaGuardar', { _post: true, usuario: 'helitec', pass: 'sup-h391', empresa: 'Helitec',
      tarea: JSON.stringify({ id, persona, titulo: 'Tarea ' + id, detalle: 'Texto libre del supervisor' }) }),
    avisos: k => pedir('accionAvisos', { dispositivoId: 'd-' + k }),
    cedulaDe: id => { const f = filas('Tareas').find(r => r[1] === id); return f ? String(f[2]) : null; },
    estadoDe: id => { const f = filas('Tareas').find(r => r[1] === id); return f ? String(f[8]) : null; }
  };
}
/* Lo que se mira de cada respuesta: los KSS de los tests, cuántos PVT y eventos del ciclo, los títulos de las tareas y si viene la
   determinación. */
const p420Datos = r => [(r.registros || []).map(x => x.kss).sort((x, y) => x - y), (r.pvt || []).length, (r.operacional || []).length];
const p420Privado = r => [(r.tareas || []).map(t => t.titulo).sort(), !!(r.determinacion && r.determinacion.nivel)];
const p420Avisos = r => { const t = (r.avisos || []).find(x => x.tipo === 'tareas'); return t ? t.n : 0; };
const p420Lanza = f => { try { f(); return ''; } catch (e) { return String(e && e.message || e); } };

/* Los parches que deshacen cada cosa de este prompt. Cada texto tiene que aparecer UNA vez (`p391Parchar` lo dice si no). */
const P420_SIN_ESMIO = [['    if (miCed) return false;\n', '']];
const P420_SIN_TAREAS = [['    if (tareaPorNombre_(v[i], ced) && !nombreEsSuyo()) continue;', '']];
const P420_SIN_DET = [['  if (vig && !nombreEsSuyo()) vig = null;\n', '']];
const P420_SIN_ESTADO = [['    if (tareaPorNombre_(v[i], ced)) {', '    if (false) {']];
const P420_SIN_AVISOS = [['        if (tareaPorNombre_(v[i], ced) && !nombreEsSuyoAv()) continue;', '']];
const P420_SIN_PUSH = [['  if (_pushNueva && ced) {', '  if (_pushNueva) {']];
/* `cedulaDePersona` como era hasta la GS 2026-12-24.2: la primera fila de la nómina con ese nombre en esa empresa. */
const P420_CEDULA_VIEJA = [['function cedulaDePersona(empresaCanon, persona) {\n  var R = construirResolutor();',
  'function cedulaDePersona(empresaCanon, persona) {\n  var alias = construirAlias();\n  var emp = norm(empresaCanon), nom = norm(limpiarPersona(persona || ""));\n' +
  '  var filas = leerNomina();\n  for (var i = 0; i < filas.length; i++) {\n    var r = filas[i];\n' +
  '    if (norm(nominaEmpresaCanon(alias, r.empresa)) !== emp) continue;\n    if (norm(r.nombre) !== nom) continue;\n' +
  '    return String(r.cedula || "");\n  }\n  return "";\n  var R = construirResolutor();']];
/* Lo que simula a Google fallando al leer `Identidades` (no es un sabotaje del arreglo: es el mundo). */
const P420_IDENT_FALLA = [['    var v = obtenerHojaIdentidades().getDataRange().getValues();', '    throw new Error("Servicio de hojas de cálculo: falla simulada");']];
const P420_SIN_MARCA = [['    out.fallo = true;\n', '']];

PRUEBAS.caso('🔒 P420 · dos personas de la nómina con el mismo nombre: ninguna recibe lo que sólo dice el nombre; la sola con el suyo, todo', () => {
  /* R19 · lo que lo NIEGA: `esMio` (`accionEmpleado`), `if (miCed) return false;` — con cédula, una fila que el resolutor no le asigna a
     nadie no es de nadie; en `tareas_mias`, `nombreAsignadoA_` (vía `nombreEsSuyo`) para la tarea sin cédula y para la determinación.
     Lo que lo CONCEDE a Rosa: el resolutor le asigna «Rosa Mena» a 12345678 (`resolverEnEmpresa`, índice de la empresa sin ambiguos). */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const w = p420Mundo();
  const e1 = w.emp(P420.ana1), e2 = w.emp(P420.ana2);
  PRUEBAS.igual([e1.ok, e2.ok], [true, true], 'precondición · las dos pasan la puerta de `empleado` con su cédula (`nominaParExacto_`)');
  PRUEBAS.igual(p420Datos(e1), [[], 0, 0], '🔒 a la primera Ana no le llegan los tests, el PVT ni el ciclo que sólo dicen «Ana Doble»');
  PRUEBAS.igual(p420Datos(e2), [[], 0, 0], '🔒 y a la segunda tampoco');
  PRUEBAS.igual(p420Privado(w.tareas(P420.ana1)), [['Ana 1 con cédula'], false],
    '🔒 `tareas_mias`: la tarea con SU cédula sí; la sin cédula y la determinación, no');
  PRUEBAS.igual(p420Privado(w.tareas(P420.ana2)), [[], false], '🔒 a la segunda, nada');
  /* CONTROL: sola con su nombre, todo sigue llegando. */
  PRUEBAS.igual(p420Datos(w.emp(P420.rosa)), [[6, 7], 1, 1], 'control · Rosa, sola con su nombre, recibe sus tests, su PVT y su ciclo');
  PRUEBAS.igual(p420Privado(w.tareas(P420.rosa)), [['Rosa con cédula', 'Rosa sin cédula'], true], 'control · y sus dos tareas y su determinación');
  const d1 = p420Mundo({ cambios: P420_SIN_ESMIO });
  if (d1.faltan) { PRUEBAS.cierto(false, 'guarda: el sabotaje entró · ' + d1.faltan.join(' | ')); return; }
  PRUEBAS.igual([p420Datos(d1.emp(P420.ana1)), p420Datos(d1.emp(P420.ana2))], [[[2, 3], 1, 1], [[2, 3], 1, 1]],
    '⚠️ discriminador · sin la línea de `esMio`, las dos recibían los de las dos (la GS 2026-12-24.2)');
  const d2 = p420Mundo({ cambios: P420_SIN_TAREAS });
  PRUEBAS.igual(p420Privado(d2.tareas(P420.ana2))[0], ['Ana sin cédula'], '⚠️ discriminador · sin la línea de las tareas, la sin cédula le llegaba a la otra');
  const d3 = p420Mundo({ cambios: P420_SIN_DET });
  PRUEBAS.igual(p420Privado(d3.tareas(P420.ana2))[1], true, '⚠️ discriminador · sin la línea de la determinación, también');
});

PRUEBAS.caso('🔒 P420 · cuando un administrador le asigna el nombre a una en `Identidades`, ésa recibe lo suyo y la otra nada de eso', () => {
  /* R19 · lo que lo CONCEDE a la primera: `resolverEnEmpresa`, 1º la fila de `Identidades` de esa empresa (manual) → 11111111; `esMio`
     compara `res.cedula === miCed`, y `nombreAsignadoA_` contesta sí para ella y no para la otra. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const w = p420Mundo({ ident: [P420_IDENT.ana1] });
  PRUEBAS.igual(p420Datos(w.emp(P420.ana1)), [[2, 3], 1, 1], 'la asignada recibe los tests, el PVT y el ciclo de «Ana Doble»');
  PRUEBAS.igual(p420Privado(w.tareas(P420.ana1)), [['Ana 1 con cédula', 'Ana sin cédula'], true], 'y la tarea sin cédula y la determinación');
  PRUEBAS.igual(p420Privado(w.tareas(P420.ana2)), [[], false], '🔒 la otra, ni la tarea sin cédula ni la determinación');
  const d = p420Mundo({ ident: [P420_IDENT.ana1], cambios: [['  if (resolutorFallo_(R)) throw resolutorError_();\n  var q = R.resolver(persona, empresa || "");',
                                                           '  return true;\n  var q = R.resolver(persona, empresa || "");']] });
  if (d.faltan) { PRUEBAS.cierto(false, 'guarda: el sabotaje entró · ' + d.faltan.join(' | ')); return; }
  PRUEBAS.igual(p420Privado(d.tareas(P420.ana2)), [['Ana sin cédula'], true],
    '⚠️ discriminador · si `nombreAsignadoA_` no comparara la cédula, la otra recibía la tarea y la determinación');
});

PRUEBAS.caso('🔒 P420 · H1 de P419: quien planta en la nómina el nombre de un compañero con su cédula no recibe nada de ese compañero', () => {
  /* R19 · lo que lo NIEGA: con la fila plantada, «Rosa Mena» tiene dos cédulas en Helitec y el resolutor no se lo asigna a nadie
     (`construirPadron` lo saca de `porNombreEmp`); `esMio` (`if (miCed) return false;`) y `nombreAsignadoA_` no entregan lo que nadie
     tiene asignado. Lo que le CONCEDE al atacante su propio test: `res.cedula === miCed` («Atacante Uno» sigue siendo suyo).
     Pidiendo con su propio nombre también: la fila plantada le cambia su nombre canónico a «Rosa Mena» (`porCedulaEmp`, la última de
     la nómina), y el respaldo por nombre comparaba contra ése. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const w = p420Mundo({ plantada: true });
  const comoRosa = ['Rosa Mena', P420.atac[1]];
  const e = w.emp(comoRosa);
  PRUEBAS.igual(e.ok, true, 'precondición · con el nombre de Rosa y su cédula pasa la puerta (el par exacto de la nómina)');
  PRUEBAS.igual(p420Datos(e), [[1], 0, 0], '🔒 pidiendo como «Rosa Mena»: sólo su propio test, nada de Rosa');
  PRUEBAS.igual(p420Datos(w.emp(P420.atac)), [[1], 0, 0], '🔒 pidiendo con su propio nombre, tampoco');
  PRUEBAS.igual(p420Privado(w.tareas(comoRosa)), [[], false], '🔒 ni la tarea sin cédula ni la determinación de Rosa');
  /* El costo de la regla, decidido por Franco: mientras el nombre tenga dos cédulas y nadie lo asigne, Rosa tampoco ve lo que sólo dice
     el nombre. Lo suyo con cédula sí. */
  PRUEBAS.igual(p420Datos(w.emp(P420.rosa)), [[], 0, 0], 'la regla · sin asignar, Rosa tampoco recibe lo que sólo dice «Rosa Mena»');
  PRUEBAS.igual(p420Privado(w.tareas(P420.rosa)), [['Rosa con cédula'], false], 'la regla · su tarea con cédula sí');
  /* Con la fila de `Identidades` que deja cualquier panel que la vio sola (la deducción del sistema, 12345678 es de esta nómina). */
  const c = p420Mundo({ plantada: true, ident: [P420_IDENT.rosa] });
  PRUEBAS.igual([p420Datos(c.emp(P420.rosa)), p420Privado(c.tareas(P420.rosa))], [[[6, 7], 1, 1], [['Rosa con cédula', 'Rosa sin cédula'], true]],
    'control · con su fila de `Identidades`, Rosa recibe todo lo suyo aunque la planten');
  PRUEBAS.igual(p420Privado(c.tareas(comoRosa)), [[], false], '🔒 y el atacante sigue sin nada');
  const d1 = p420Mundo({ plantada: true, cambios: P420_SIN_ESMIO });
  if (d1.faltan) { PRUEBAS.cierto(false, 'guarda: el sabotaje entró · ' + d1.faltan.join(' | ')); return; }
  PRUEBAS.igual([p420Datos(d1.emp(comoRosa))[0], p420Datos(d1.emp(P420.atac))[0]], [[1, 6, 7], [1, 6, 7]],
    '⚠️ discriminador · sin la línea de `esMio`, los tests de Rosa le llegaban de las dos formas (H1)');
  const d2 = p420Mundo({ plantada: true, cambios: P420_SIN_TAREAS.concat(P420_SIN_DET) });
  PRUEBAS.igual(p420Privado(d2.tareas(comoRosa)), [['Rosa sin cédula'], true],
    '⚠️ discriminador · sin las dos de `tareas_mias`, le llegaban la tarea y la determinación de Rosa');
});

PRUEBAS.caso('P420 · el caso medido de HELITEC: la persona de la nómina con otro registro con su nombre sigue recibiendo todo', () => {
  /* R19 · lo que lo CONCEDE: `resolverEnEmpresa`, 1º la fila `exacto` de `Identidades` de Helitec, aceptada porque 33333333 es de esa
     nómina (`histEmp`). Sin esa fila el nombre tiene dos cédulas (nómina y `Registrados`) y, con la regla, no es de nadie. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const w = p420Mundo();
  PRUEBAS.igual(p420Datos(w.emp(P420.beto)), [[5], 0, 0], 'Beto recibe su test');
  PRUEBAS.igual(p420Privado(w.tareas(P420.beto)), [['Beto sin cédula'], true], 'y su tarea sin cédula y su determinación');
  /* ⚠️ discriminador · el mismo CH sin su fila de `Identidades`: el nombre queda con dos cédulas y no es de nadie. Con esto se ve que
     lo que lo sostiene es esa fila, y no que el arreglo deje pasar algo por el nombre. */
  const s = p420Mundo({ sinBeto: true });
  PRUEBAS.igual([p420Datos(s.emp(P420.beto))[0], p420Privado(s.tareas(P420.beto))], [[], [[], false]],
    '⚠️ discriminador · sin esa fila, la regla se lo sacaba: lo que lo sostiene es `Identidades`');
});

PRUEBAS.caso('🔒 P420 · la regla entera: un nombre que nadie declara en esa empresa no le llega a quien tiene ese nombre canónico en otra', () => {
  /* R19 · lo que lo CONCEDE: la fila manual de `Identidades` «Carla Var | Helitec» → 44444444 (`resolverEnEmpresa`, 1º). Lo que NIEGA el
     test escrito «Carla Varela» en Helitec: nadie declara ese nombre en Helitec (Carla es de la nómina de Otra SA), el resolutor no se
     lo asigna a nadie, y `esMio` ya no lo entrega por el nombre canónico (que viene de la nómina de Otra SA, `porCedula`). Medido el
     2026-12-24 (`p420_regla`, «otro»): 0 filas así en producción. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const w = p420Mundo();
  const e = w.emp(P420.carla);
  PRUEBAS.igual(e.ok, true, 'precondición · Carla pasa la puerta de Helitec con la fila de `Identidades`');
  PRUEBAS.igual(p420Datos(e)[0], [9], '🔒 recibe el test que el servidor le asigna («Carla Var»), no el de «Carla Varela»');
  const d = p420Mundo({ cambios: P420_SIN_ESMIO });
  if (d.faltan) { PRUEBAS.cierto(false, 'guarda: el sabotaje entró · ' + d.faltan.join(' | ')); return; }
  PRUEBAS.igual(p420Datos(d.emp(P420.carla))[0], [8, 9], '⚠️ discriminador · sin la línea de `esMio`, le llegaba también por el nombre canónico');
});

PRUEBAS.caso('🔒 P420 · una tarea nueva para un nombre de dos personas va sin cédula y no despierta a nadie; asignado, a la asignada', () => {
  /* R19 · lo que la escribe: `accionTareaGuardar` → `cedulaDePersona`, que es la cédula que el resolutor le asigna a ese nombre (antes,
     la primera fila de la nómina). Lo que la entrega: `tareas_mias` por cédula si la tarea la tiene; si no, por nombre con
     `nombreAsignadoA_`. El aviso: `pushEnviarCanon`, sólo con cédula. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const w = p420Mundo();
  const r = w.crear('Ana Doble', 't-nueva');
  PRUEBAS.igual([r.ok, r.nuevo], [true, true], 'precondición · el supervisor la crea');
  PRUEBAS.igual(w.cedulaDe('t-nueva'), '', '🔒 sin cédula: el servidor no le asigna «Ana Doble» a nadie');
  PRUEBAS.igual([p420Privado(w.tareas(P420.ana1))[0].indexOf('Tarea t-nueva'), p420Privado(w.tareas(P420.ana2))[0].indexOf('Tarea t-nueva')], [-1, -1],
    '🔒 no le llega a ninguna de las dos');
  PRUEBAS.igual(w.fetches.length, 0, '🔒 y no despierta ningún teléfono (sin cédula, el aviso iba por nombre a los dos)');
  const c = p420Mundo({ ident: [P420_IDENT.ana1] });
  c.crear('Ana Doble', 't-nueva');
  PRUEBAS.igual(c.cedulaDe('t-nueva'), '11111111', 'asignado en `Identidades`, va con la cédula de la asignada');
  PRUEBAS.igual([p420Privado(c.tareas(P420.ana1))[0].indexOf('Tarea t-nueva') >= 0, p420Privado(c.tareas(P420.ana2))[0].indexOf('Tarea t-nueva') >= 0],
    [true, false], 'le llega a ella, no a la otra');
  PRUEBAS.igual(c.fetches, [P420_EP('ana1')], 'y despierta sólo su teléfono');
  /* CONTROL: sola con su nombre, como siempre (con sólo los dígitos: R15, nadie la muestra). */
  const k = p420Mundo();
  k.crear('Rosa Mena', 't-rosa-nueva');
  PRUEBAS.igual([k.cedulaDe('t-rosa-nueva'), k.fetches], ['12345678', [P420_EP('rosa')]], 'control · la de Rosa lleva su cédula y la despierta a ella');
  const d1 = p420Mundo({ cambios: P420_CEDULA_VIEJA });
  if (d1.faltan) { PRUEBAS.cierto(false, 'guarda: el sabotaje entró · ' + d1.faltan.join(' | ')); return; }
  d1.crear('Ana Doble', 't-nueva');
  PRUEBAS.igual([d1.cedulaDe('t-nueva'), p420Privado(d1.tareas(P420.ana1))[0].indexOf('Tarea t-nueva') >= 0], ['11111111', true],
    '⚠️ discriminador · con la `cedulaDePersona` de antes, la tarea quedaba con la cédula de la primera de la nómina y le llegaba a ella');
  const d2 = p420Mundo({ cambios: P420_SIN_PUSH });
  d2.crear('Ana Doble', 't-nueva');
  PRUEBAS.igual(d2.fetches.slice().sort(), [P420_EP('ana1'), P420_EP('ana2')],
    '⚠️ discriminador · sin la guarda del aviso, despertaba por nombre a las dos');
});

PRUEBAS.caso('🔒 P420 · `tarea_estado`: una tarea sin cédula la marca sólo quien tiene asignado el nombre', () => {
  /* R19 · lo que lo NIEGA: `accionTareaEstado`, el bloque de P420 (`tareaPorNombre_` y `nombreAsignadoA_`), la misma regla que
     `tareas_mias` (R24). Sin cédula, `falta_cedula`. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const w = p420Mundo();
  const r1 = w.estado(P420.ana1, 't-ana-sin'), r2 = w.estado(P420.ana2, 't-ana-sin');
  PRUEBAS.igual([r1.ok, r1.error, r2.ok, r2.error], [false, 'No autorizado', false, 'No autorizado'], '🔒 sin asignar, ninguna de las dos la marca');
  PRUEBAS.igual(w.estadoDe('t-ana-sin'), 'sin_leer', 'y la tarea queda como estaba');
  PRUEBAS.igual(w.estado(['Ana Doble', ''], 't-ana-sin').motivo, 'falta_cedula', '🔒 sin cédula, la pide');
  PRUEBAS.igual(w.estado(P420.rosa, 't-rosa-sin').ok, true, 'control · Rosa marca la suya');
  const c = p420Mundo({ ident: [P420_IDENT.ana1] });
  PRUEBAS.igual([c.estado(P420.ana2, 't-ana-sin').ok, c.estado(P420.ana1, 't-ana-sin').ok, c.estadoDe('t-ana-sin')], [false, true, 'hecha'],
    'asignada, la marca ella y no la otra');
  const d = p420Mundo({ cambios: P420_SIN_ESTADO });
  if (d.faltan) { PRUEBAS.cierto(false, 'guarda: el sabotaje entró · ' + d.faltan.join(' | ')); return; }
  PRUEBAS.igual(d.estado(P420.ana2, 't-ana-sin').ok, true, '⚠️ discriminador · sin el bloque de P420, cualquiera de las dos le cambiaba el estado');
});

PRUEBAS.caso('🔒 P420 · `avisos` cuenta la tarea sin cédula sólo para quien tiene asignado el nombre (como `tareas_mias`)', () => {
  /* R19 · lo que lo NIEGA: `accionAvisos`, `nombreAsignadoPerezoso_` con la cédula de la suscripción (R21 con `tareas_mias`: si no, el
     aviso dice «tienes una tarea» y la lista no la trae). */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const w = p420Mundo();
  PRUEBAS.igual([p420Avisos(w.avisos('ana1')), p420Avisos(w.avisos('ana2'))], [1, 0], '🔒 sin asignar: a la primera, sólo la de su cédula; a la otra, nada');
  PRUEBAS.igual(p420Avisos(w.avisos('rosa')), 2, 'control · a Rosa, sus dos');
  const c = p420Mundo({ ident: [P420_IDENT.ana1] });
  PRUEBAS.igual([p420Avisos(c.avisos('ana1')), p420Avisos(c.avisos('ana2'))], [2, 0], 'asignada: las dos a ella, nada a la otra');
  const d = p420Mundo({ cambios: P420_SIN_AVISOS });
  if (d.faltan) { PRUEBAS.cierto(false, 'guarda: el sabotaje entró · ' + d.faltan.join(' | ')); return; }
  PRUEBAS.igual(p420Avisos(d.avisos('ana2')), 1, '⚠️ discriminador · sin la línea, la otra recibía «tienes una tarea» por el nombre');
});

PRUEBAS.caso('🔒 P420 · R25 · lo que `avisos` publica de una falla de Google va sin el id del documento (se lee sin contraseña)', () => {
  /* R19 · lo que lo NIEGA: el `catch` de `accionAvisos`, con `sinIds_` (P423). El service worker pide esta acción con el dispositivoId
     solo, y desde P420 el `try` también cubre las lecturas del resolutor. El mundo: Google falla al armar el resolutor, con su mensaje de
     siempre («… document with id …»). El id es inventado: no es el del CH. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const ID = '1FalsoIdDePruebaNoEsElDelCH_0123456789abcd';
  const FALLA = [['function construirResolutor() {\n', 'function construirResolutor() {\n  throw new Error("Exception: Service Spreadsheets failed while accessing document with id ' + ID + '.");\n']];
  const w = p420Mundo({ cambios: FALLA });
  if (w.faltan) { PRUEBAS.cierto(false, 'guarda: la falla simulada entró · ' + w.faltan.join(' | ')); return; }
  const r = w.avisos('ana1');
  PRUEBAS.cierto(r.ok === true && /Service Spreadsheets failed/.test(String(r.error || '')), 'guarda: la falla llegó al `catch` (la primera Ana tiene una tarea sin cédula)');
  PRUEBAS.igual(JSON.stringify(r).indexOf(ID), -1, '🔒 la respuesta no trae el id');
  PRUEBAS.igual(p420Avisos(r), 0, 'y no cuenta tareas que no pudo comprobar (el service worker muestra el aviso genérico)');
  const d = p420Mundo({ cambios: FALLA.concat([['error: sinIds_(String(errTareas))', 'error: String(errTareas)']]) });
  if (d.faltan) { PRUEBAS.cierto(false, 'guarda: el sabotaje entró · ' + d.faltan.join(' | ')); return; }
  PRUEBAS.cierto(JSON.stringify(d.avisos('ana1')).indexOf(ID) >= 0, '⚠️ discriminador · sin `sinIds_`, el id salía en la respuesta');
  /* La otra salida: una falla fuera de las tareas (al leer el ciclo) cae en el `catch` de afuera, con el mismo cuidado. */
  const FALLA2 = [['function leerOperacional(dias, desdeISO, hastaISO) {\n', 'function leerOperacional(dias, desdeISO, hastaISO) {\n  throw new Error("Exception: Service Spreadsheets failed while accessing document with id ' + ID + '.");\n']];
  const w2 = p420Mundo({ cambios: FALLA2 });
  if (w2.faltan) { PRUEBAS.cierto(false, 'guarda: la falla simulada entró · ' + w2.faltan.join(' | ')); return; }
  const r2 = w2.avisos('ana1');
  PRUEBAS.igual([r2.ok, /Service Spreadsheets failed/.test(String(r2.error || '')), JSON.stringify(r2).indexOf(ID)], [true, true, -1],
    '🔒 la falla de afuera tampoco trae el id');
  const d2 = p420Mundo({ cambios: FALLA2.concat([['error: sinIds_(String(e))', 'error: String(e)']]) });
  if (d2.faltan) { PRUEBAS.cierto(false, 'guarda: el sabotaje entró · ' + d2.faltan.join(' | ')); return; }
  PRUEBAS.cierto(JSON.stringify(d2.avisos('ana1')).indexOf(ID) >= 0, '⚠️ discriminador · sin `sinIds_` en el `catch` de afuera, el id salía');
});

PRUEBAS.caso('🔒 P420 · si `Identidades` no se puede leer, no es un «no»: `tareas_mias` no contesta, y la tarea nueva no se escribe', () => {
  /* R25 · `leerOverridesIdentidad` se traga la falla y devuelve vacío; desde P420 además marca `fallo`, y `nombreAsignadoA_` lanza (el
     router contesta `motivo:"servidor"` y la app conserva su lista: con `ok:true` y la lista sin la tarea, la app la borraba). Sólo si
     hace falta preguntar: a quien no tiene nada que sólo diga su nombre, la falla no le cambia nada (`nombreAsignadoPerezoso_`). */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const w = p420Mundo({ ident: [P420_IDENT.ana1], cambios: P420_IDENT_FALLA });
  if (w.faltan) { PRUEBAS.cierto(false, 'guarda: la falla simulada entró · ' + w.faltan.join(' | ')); return; }
  PRUEBAS.cierto(/No se pudo comprobar a quién corresponde este nombre/.test(p420Lanza(() => w.tareas(P420.ana1))),
    '🔒 a la asignada no le contesta «no tienes»: lanza, con un texto sin la causa');
  PRUEBAS.igual(w.tareas(P420.atac).ok, true, 'control · a quien no tiene nada que sólo diga su nombre, le contesta como siempre');
  /* Verificador de P420, hallazgo 8: hasta acá iba sin cédula y sin aviso, y el panel decía «Guardado» con el nombre asignado. */
  PRUEBAS.cierto(/No se pudo comprobar a quién corresponde este nombre/.test(p420Lanza(() => w.crear('Rosa Mena', 't-x'))),
    '🔒 la tarea nueva no se guarda: lanza (el router contesta `motivo:"servidor"` y el panel muestra el error)');
  PRUEBAS.igual(w.cedulaDe('t-x'), null, '🔒 y no queda escrita');
  const ed = w.crear('Rosa Mena', 't-rosa-ced');
  PRUEBAS.igual([ed.ok, ed.actualizado, w.cedulaDe('t-rosa-ced')], [true, true, '12345678'],
    'control · editar una tarea que ya existe no usa la cédula: anda, y la cédula queda como estaba');
  const dT = p420Mundo({ ident: [P420_IDENT.ana1], cambios: P420_IDENT_FALLA.concat([['    if (cedFallo) throw cedFallo;', '']]) });
  if (dT.faltan) { PRUEBAS.cierto(false, 'guarda: el sabotaje entró · ' + dT.faltan.join(' | ')); return; }
  dT.crear('Rosa Mena', 't-x');
  PRUEBAS.igual([dT.cedulaDe('t-x'), dT.fetches.length], ['', 0], '⚠️ discriminador · sin la guarda, se escribía sin cédula y sin aviso');
  const d = p420Mundo({ ident: [P420_IDENT.ana1], cambios: P420_IDENT_FALLA.concat(P420_SIN_MARCA) });
  if (d.faltan) { PRUEBAS.cierto(false, 'guarda: el sabotaje entró · ' + d.faltan.join(' | ')); return; }
  const r = d.tareas(P420.ana1);
  PRUEBAS.igual([r.ok, p420Privado(r)], [true, [['Ana 1 con cédula'], false]],
    '⚠️ discriminador · sin la marca, contestaba `ok` sin la tarea ni la determinación: la app se las borraba del teléfono');
});

/* ══════════════════════════════════════════════════════════════════════════════════════════════
   VERIFICADOR DE P420 (2026-12-24) · UNA LECTURA QUE NO SE PUDO HACER NO ES UN «NO TIENES NADA»

   `Identidades` y `Registrados` se leen para armar el resolutor, y las dos lecturas se tragan la falla. Con el resolutor a medias, cada
   acción que entrega o escribe según lo que diga de un nombre contestaba `ok:true` con menos de lo que hay, y la app lo tomaba como
   verdad: reemplazaba su copia del ciclo, borraba tareas, sumaba al freno de todos. Desde acá, `resolutorFallo_` las dos marcas, y esas
   acciones lanzan (el router contesta `motivo:"servidor"` y la app conserva lo que tenía). Los mundos simulan a Google fallando al leer
   una hoja: no son sabotajes del arreglo. Con un contador de lecturas, cada mundo atiende UN pedido.
   ══════════════════════════════════════════════════════════════════════════════════════════════ */
const P420_LANZA = /No se pudo comprobar a quién corresponde este nombre/;
const P420_FALLA_TXT = 'throw new Error("Servicio de hojas de cálculo: falla simulada");';
/* Google falla en la N.ª lectura de `Identidades` del pedido (las otras, bien). */
const p420IdentFallaEn = n => [['function leerOverridesIdentidad(alias) {', 'var __p420IdN = 0;\nfunction leerOverridesIdentidad(alias) {'],
  ['    var v = obtenerHojaIdentidades().getDataRange().getValues();', '    if (++__p420IdN === ' + n + ') ' + P420_FALLA_TXT + '\n    var v = obtenerHojaIdentidades().getDataRange().getValues();']];
/* Google falla al leer `Registrados` para el padrón: en la N.ª lectura, o en todas (n = 0). */
const p420RegFallaEn = n => [['function construirPadron(alias) {', 'var __p420PadN = 0;\nfunction construirPadron(alias) {'],
  ['      filasReg = regLeerFilasTira_(shR);', '      if (++__p420PadN === ' + n + ' || ' + (n === 0) + ') ' + P420_FALLA_TXT + '\n      filasReg = regLeerFilasTira_(shR);']];
const P420_SIN_MARCA_REG = [['  } catch (e) { falloReg = true; }', '  } catch (e) { }']];
const P420_SIN_GUARDA_RESV = [['    if (resolutorFallo_(RESv)) throw resolutorError_();\n', '']];
const P420_SIN_GUARDA_RES = [['  if (resolutorFallo_(RES)) throw resolutorError_();\n', '']];
/* Lia sólo está en `Registrados` de Helitec (un alta sin la nómina); Pedro, en una empresa sin nómina. */
const P420_LIA = ['Lia Registro', '55550001'], P420_PEDRO = ['Pedro Suelto', '55550000'], P420_SIN_NOM = 'Sin Nomina SA';
const P420_MUNDO_LIA = { regExtra: [['Lia Registro', '55550001', 'Helitec']], testsExtra: [['2026-12-10', '09:00', 'Lia Registro', 4, 2, '', 'Helitec']],
                         opExtra: [['2026-12-22', 'ev-420-lia', 'Lia Registro']] };
const P420_MUNDO_PEDRO = { regExtra: [['Pedro Suelto', '55550000', P420_SIN_NOM]],
                           tareasExtra: [['t-pedro-sin', '', 'Pedro Suelto', 'Pedro sin cédula', P420_SIN_NOM]], detsExtra: [['g-pedro', 'Pedro Suelto', P420_SIN_NOM]] };
const p420Con = (base, o) => Object.assign({}, base, o);

PRUEBAS.caso('🔒 P420 · verificador, hallazgo 3 · si no se pudo leer `Identidades` o `Registrados`, `empleado` lanza en vez de contestar vacío', () => {
  /* R19 · lo que lo NIEGA: `accionEmpleado`, `if (resolutorFallo_(RESv)) throw` (la puerta) y `if (resolutorFallo_(RES)) throw` (lo que
     entrega); las marcas son `out.fallo` (`leerOverridesIdentidad`) y `falloReg` (`construirPadron`). Lo que se rompía: con `ok:true` y el
     ciclo como lista vacía, `misSincronizar` reemplaza `K_CICLO_SRV` (index.html) y el calendario decía «sin jornada registrada». */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const guarda = (m, q) => { if (m.faltan) { PRUEBAS.cierto(false, 'guarda: ' + q + ' entró · ' + m.faltan.join(' | ')); return false; } return true; };
  // 1 · `Identidades` falla en la 2.ª lectura (la puerta pasó con la 1.ª): Beto depende de su fila `exacto` (el caso medido de HELITEC).
  PRUEBAS.igual(p420Datos(p420Mundo().emp(P420.beto)), [[5], 0, 0], 'control · sin falla, Beto recibe su test');
  const w1 = p420Mundo({ cambios: p420IdentFallaEn(2) });
  if (!guarda(w1, 'la falla simulada')) return;
  PRUEBAS.cierto(P420_LANZA.test(p420Lanza(() => w1.emp(P420.beto))), '🔒 `Identidades` ilegible en la 2.ª lectura: lanza');
  const d1 = p420Mundo({ cambios: p420IdentFallaEn(2).concat(P420_SIN_GUARDA_RES) });
  if (!guarda(d1, 'el sabotaje')) return;
  const r1 = d1.emp(P420.beto);
  PRUEBAS.igual([r1.ok, p420Datos(r1), Array.isArray(r1.operacional)], [true, [[], 0, 0], true],
    '⚠️ discriminador · sin la guarda de `RES`, `ok:true` con el ciclo como lista vacía (la app reemplazaba su copia)');
  // 2 · `Identidades` falla en la 1.ª (la puerta): Carla, que en Helitec sólo la reconoce una fila manual («Carla Var»).
  const carla = ['Carla Var', '44444444'];
  PRUEBAS.cierto(p420Datos(p420Mundo().emp(carla))[0].indexOf(9) >= 0, 'control · sin falla, Carla recibe su test de Helitec');
  const w2 = p420Mundo({ cambios: p420IdentFallaEn(1) });
  if (!guarda(w2, 'la falla simulada')) return;
  PRUEBAS.cierto(P420_LANZA.test(p420Lanza(() => w2.emp(carla))), '🔒 `Identidades` ilegible en la puerta: lanza, sin contar nada en el freno');
  const d2 = p420Mundo({ cambios: p420IdentFallaEn(1).concat(P420_SIN_GUARDA_RESV) });
  if (!guarda(d2, 'el sabotaje')) return;
  const r2 = d2.emp(carla);
  PRUEBAS.igual([r2.ok, !!r2.sinPadron], [true, true], '⚠️ discriminador · sin la guarda de la puerta, `sinPadron`: «Mis estadísticas» le decía que no está en el padrón');
  // 3 · `Registrados` falla en la 2.ª: Lia, que sólo está ahí.
  PRUEBAS.igual(p420Datos(p420Mundo(P420_MUNDO_LIA).emp(P420_LIA)), [[4], 0, 1], 'control · sin falla, Lia recibe su test y su ciclo');
  const w3 = p420Mundo(p420Con(P420_MUNDO_LIA, { cambios: p420RegFallaEn(2) }));
  if (!guarda(w3, 'la falla simulada')) return;
  PRUEBAS.cierto(P420_LANZA.test(p420Lanza(() => w3.emp(P420_LIA))), '🔒 `Registrados` ilegible en la 2.ª lectura: lanza');
  const d3 = p420Mundo(p420Con(P420_MUNDO_LIA, { cambios: p420RegFallaEn(2).concat(P420_SIN_MARCA_REG) }));
  if (!guarda(d3, 'el sabotaje')) return;
  const r3 = d3.emp(P420_LIA);
  PRUEBAS.igual([r3.ok, p420Datos(r3)], [true, [[], 0, 0]], '⚠️ discriminador · sin la marca de `Registrados`, `ok:true` sin su test ni su ciclo');
});

PRUEBAS.caso('🔒 P420 · verificador, hallazgo 5 · en una empresa sin nómina, `Registrados` ilegible no le borra a la app sus tareas', () => {
  /* R19 · lo que lo NIEGA: la puerta de `accionTareasMias` (`if (!verificada && resolutorFallo_(Rdet)) throw`: la identidad sale de
     `Registrados`) y `nombreAsignadoA_` (`resolutorFallo_`). Con `ok:true` y la lista vacía, la app la reemplaza (index.html, `tareas_mias`). */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const pide = m => m.tareas(P420_PEDRO, { empresa: P420_SIN_NOM });
  PRUEBAS.igual(p420Privado(pide(p420Mundo(P420_MUNDO_PEDRO))), [['Pedro sin cédula'], true], 'control · sin falla, Pedro recibe su tarea y su determinación');
  const w1 = p420Mundo(p420Con(P420_MUNDO_PEDRO, { cambios: p420RegFallaEn(0) }));
  if (w1.faltan) { PRUEBAS.cierto(false, 'guarda: la falla simulada entró · ' + w1.faltan.join(' | ')); return; }
  PRUEBAS.cierto(P420_LANZA.test(p420Lanza(() => pide(w1))), '🔒 ilegible en todas las lecturas: la puerta lanza');
  const d1 = p420Mundo(p420Con(P420_MUNDO_PEDRO, { cambios: p420RegFallaEn(0).concat([['    if (!verificada && resolutorFallo_(Rdet)) throw resolutorError_();\n', '']]) }));
  if (d1.faltan) { PRUEBAS.cierto(false, 'guarda: el sabotaje entró · ' + d1.faltan.join(' | ')); return; }
  const r1 = pide(d1);
  PRUEBAS.igual([r1.ok, p420Privado(r1)], [true, [[], false]], '⚠️ discriminador · sin la guarda de la puerta, `ok:true` sin nada');
  const w2 = p420Mundo(p420Con(P420_MUNDO_PEDRO, { cambios: p420RegFallaEn(2) }));
  if (w2.faltan) { PRUEBAS.cierto(false, 'guarda: la falla simulada entró · ' + w2.faltan.join(' | ')); return; }
  PRUEBAS.cierto(P420_LANZA.test(p420Lanza(() => pide(w2))), '🔒 ilegible sólo en la 2.ª (la puerta pasó): lanza `nombreAsignadoA_`');
  const d2 = p420Mundo(p420Con(P420_MUNDO_PEDRO, { cambios: p420RegFallaEn(2).concat(P420_SIN_MARCA_REG) }));
  if (d2.faltan) { PRUEBAS.cierto(false, 'guarda: el sabotaje entró · ' + d2.faltan.join(' | ')); return; }
  const r2 = pide(d2);
  PRUEBAS.igual([r2.ok, p420Privado(r2)], [true, [[], false]], '⚠️ discriminador · sin la marca de `Registrados`, `ok:true` sin la tarea ni la determinación');
});

PRUEBAS.caso('🔒 P420 · verificador, hallazgo 4 · una lectura que falla no llena el freno que comparten todos los teléfonos', () => {
  /* R19 · lo que lo NIEGA: `nombreAsignadoA_` lanza con el resolutor a medias, antes del `accAnotarFallo` de `accionTareaEstado`. El freno
     de `__tareas__` es global (`accClaveGlobal_`) y la app no manda `dispositivoId` al marcar (`tareaMarcarHecha`): seis fallos de
     cualquiera frenan a todos diez minutos. Esa clave compartida es de Z0b, no de P420 (queda afuera, por nombre). */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const corrida = m => {
    const pedro = [];
    for (let i = 0; i < 6; i++) pedro.push(p420Lanza(() => { const r = m.estadoComoLaApp(P420_PEDRO, 't-pedro-sin', P420_SIN_NOM); if (!r.ok) throw new Error(r.error); }));
    return { pedro, rosa: m.estadoComoLaApp(P420.rosa, 't-rosa-ced') };
  };
  const w = p420Mundo(p420Con(P420_MUNDO_PEDRO, { cambios: p420RegFallaEn(0) }));
  if (w.faltan) { PRUEBAS.cierto(false, 'guarda: la falla simulada entró · ' + w.faltan.join(' | ')); return; }
  const c = corrida(w);
  PRUEBAS.cierto(c.pedro.every(x => P420_LANZA.test(x)), '🔒 con `Registrados` ilegible, a Pedro le lanza (no es «No autorizado»)');
  PRUEBAS.igual(c.rosa.ok, true, '🔒 y Rosa, de otra empresa y con su tarea con cédula, la marca después');
  const d = p420Mundo(p420Con(P420_MUNDO_PEDRO, { cambios: p420RegFallaEn(0).concat(P420_SIN_MARCA_REG) }));
  if (d.faltan) { PRUEBAS.cierto(false, 'guarda: el sabotaje entró · ' + d.faltan.join(' | ')); return; }
  const k = corrida(d);
  PRUEBAS.igual([k.pedro.every(x => x === 'No autorizado'), k.rosa.ok, k.rosa.error], [true, false, 'No se pudo verificar tu identidad.'],
    '⚠️ discriminador · sin la marca, seis «No autorizado» de Pedro frenaban a Rosa');
});

PRUEBAS.caso('🔒 P420 · verificador, hallazgo 7 · si no se pueden contar las tareas, `avisos` igual avisa que el ciclo se detuvo', () => {
  /* R19 · lo que lo CONCEDE: el `try` propio de las tareas en `accionAvisos` (`errTareas`); el aviso del ciclo se arma después, fuera de él.
     El service worker (sw.js) muestra «Tu ciclo se detuvo…» con `ciclo_detenido`, y el aviso genérico con la lista vacía. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const DET = { opExtra: [['2026-12-24', 'ev-420-det', 'Rosa Mena', 'detenido']] };
  const tipos = r => (r.avisos || []).map(a => a.tipo).sort();
  PRUEBAS.igual(tipos(p420Mundo(DET).avisos('rosa')), ['ciclo_detenido', 'tareas'], 'control · sin falla, las tareas y el ciclo detenido');
  const w = p420Mundo(p420Con(DET, { cambios: P420_IDENT_FALLA }));
  if (w.faltan) { PRUEBAS.cierto(false, 'guarda: la falla simulada entró · ' + w.faltan.join(' | ')); return; }
  const r = w.avisos('rosa');
  PRUEBAS.igual([r.ok, tipos(r), !!r.error], [true, ['ciclo_detenido'], true], '🔒 `Identidades` ilegible: sin las tareas (no se pudieron comprobar), con el ciclo');
  const d = p420Mundo(p420Con(DET, { cambios: P420_IDENT_FALLA.concat([['} catch (eT) { errTareas = eT; }', '} catch (eT) { throw eT; }']]) }));
  if (d.faltan) { PRUEBAS.cierto(false, 'guarda: el sabotaje entró · ' + d.faltan.join(' | ')); return; }
  PRUEBAS.igual(tipos(d.avisos('rosa')), [], '⚠️ discriminador · con un solo `try`, la falla se comía también el aviso del ciclo');
});

PRUEBAS.caso('🔒 P420 · verificador, hallazgo 6 · una tarea nueva no va a quien se dio de baja: va a la persona activa con ese nombre', () => {
  /* R19 · lo que la escribe: `cedulaDePersona`, la línea de `cedulaSoloDeBaja_` → `cedulaActivaUnica_`. El mundo: Juan Perez 30000001
     está de baja y Juan Perez 30000002 activo; una fila `exacto` de `Identidades` le asigna el nombre al primero (el resolutor conoce las
     bajas a propósito: P417, `histEmp`). Lo entrega: `tareas_mias` por la cédula de la tarea; el aviso, `pushEnviarCanon` con esa cédula. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const baja = f => { f[13] = 'Baja'; return f; };
  const J1 = ['Juan Perez', '30000001'], J2 = ['Juan Perez', '30000002'];
  const M = { nominaExtra: [baja(p394aNomina('Helitec', ...J1)), p394aNomina('Helitec', ...J2)],
              regExtra: [[...J1, 'Helitec'], [...J2, 'Helitec']], ident: [['Juan Perez', 'Helitec', '30000001', 'exacto', 'exacto', 1, '', '']],
              susExtra: [['juan-viejo', J1], ['juan-nuevo', J2]] };
  const w = p420Mundo(M);
  PRUEBAS.igual(w.crear('Juan Perez', 't-juan').ok, true, 'precondición · el supervisor la crea');
  PRUEBAS.igual([w.cedulaDe('t-juan'), w.fetches], ['30000002', [P420_EP('juan-nuevo')]], '🔒 con la cédula del que sigue, y despierta sólo su teléfono');
  PRUEBAS.cierto(p420Privado(w.tareas(J2))[0].indexOf('Tarea t-juan') >= 0, 'y le llega a él');
  /* Sin nadie activo con ese nombre, a nadie: no despierta el teléfono de quien se fue. */
  const s = p420Mundo(p420Con(M, { nominaExtra: [baja(p394aNomina('Helitec', ...J1))], regExtra: [[...J1, 'Helitec']], susExtra: [['juan-viejo', J1]] }));
  s.crear('Juan Perez', 't-juan');
  PRUEBAS.igual([s.cedulaDe('t-juan'), s.fetches.length], ['', 0], '🔒 sólo el de baja: sin cédula y sin aviso');
  const d = p420Mundo(p420Con(M, { cambios: [['  if (c && cedulaSoloDeBaja_(R.alias, empresaCanon, c)) c = cedulaActivaUnica_(R.alias, empresaCanon, persona);\n', '']] }));
  if (d.faltan) { PRUEBAS.cierto(false, 'guarda: el sabotaje entró · ' + d.faltan.join(' | ')); return; }
  d.crear('Juan Perez', 't-juan');
  PRUEBAS.igual([d.cedulaDe('t-juan'), d.fetches], ['30000001', [P420_EP('juan-viejo')]], '⚠️ discriminador · sin la línea, iba a quien se fue y despertaba su teléfono');
});

PRUEBAS.caso('🔒 P420 · el panel no anota identidades con `Registrados` ilegible (una fila `exacto` no se vuelve a tocar)', () => {
  /* R19 · lo que lo NIEGA: `if (!resolutorFallo_(RES)) anotarVariantes(RES.vistas);` (el panel). Sin `Registrados`, «Beto Tipeo» parece
     de una sola cédula (la otra está ahí), y `anotarVariantes` le escribía `exacto` a la de la nómina: para siempre, porque una fila que
     ya existe no se vuelve a tocar. Sin su fila de `Identidades` (`sinBeto`), el control deja la variante pendiente, sin cédula. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const beto = m => m.identidades().filter(f => f[0] === 'Beto Tipeo');
  const k = p420Mundo({ sinBeto: true });
  PRUEBAS.igual(k.panel().ok, true, 'precondición · el panel contesta');
  PRUEBAS.igual(beto(k).map(f => f[2]), [''], 'control · sin falla, la anota pendiente (sin cédula): el nombre tiene dos');
  const w = p420Mundo({ sinBeto: true, cambios: p420RegFallaEn(0) });
  if (w.faltan) { PRUEBAS.cierto(false, 'guarda: la falla simulada entró · ' + w.faltan.join(' | ')); return; }
  PRUEBAS.igual(w.panel().ok, true, 'el panel contesta igual');
  PRUEBAS.igual(beto(w), [], '🔒 con `Registrados` ilegible, no anota nada');
  const d = p420Mundo({ sinBeto: true, cambios: p420RegFallaEn(0).concat([['  if (!resolutorFallo_(RES)) anotarVariantes(RES.vistas);', '  anotarVariantes(RES.vistas);']]) });
  if (d.faltan) { PRUEBAS.cierto(false, 'guarda: el sabotaje entró · ' + d.faltan.join(' | ')); return; }
  d.panel();
  PRUEBAS.igual(beto(d), [['Beto Tipeo', 'Helitec', '33333333', 'exacto']], '⚠️ discriminador · sin la guarda, le dejaba el nombre a la de la nómina');
});
