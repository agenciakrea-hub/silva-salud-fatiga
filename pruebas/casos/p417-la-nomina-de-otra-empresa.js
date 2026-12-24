PRUEBAS.grupo('P417 · la nómina de otra empresa no abre los tests de nadie');

/* ══════════════════════════════════════════════════════════════════════════════════════════════
   P417 · UN NOMBRE IDENTIFICA A UNA PERSONA SÓLO DENTRO DE SU EMPRESA (F120; ADR 024)

   Hasta P417 el padrón indexaba nombre → cédula sin la empresa. Quien edita la nómina de una empresa (el enlace está abierto como
   editor) le ponía su propia cédula al nombre de alguien de OTRA empresa que no estuviera en el padrón, y `empleado` le entregaba
   los tests, el PVT y el ciclo de esa persona. El verificador de P394a lo encontró (hallazgo 3), y la investigación de P417 encontró
   otros tres caminos:
   · el panel dejaba esa cédula escrita en `Identidades`, y desde ahí seguía abriendo aunque se borrara la fila (S2);
   · `registro` movía la fila de `Registrados` a la empresa de la víctima con la cédula sola (S8);
   · y servía para crear la contraseña de alguien de otra empresa con un nombre inventado (S9).
   Franco pidió que se analizara bien, por los casos de una persona en dos empresas: cada uno de esos bordes tiene acá su caso.

   Cada caso entra por el `.gs` REAL en el emulador (R17), dice qué función concede o niega (R19) y tiene su discriminador: el mismo
   pedido con el `.gs` parchado de vuelta. AYUDANTES DE OTROS ARCHIVOS (por eso va después de `p394a` en `casos.json` y en
   `soloConGs`): `p391Hojas`, `p391Fila`, `p391Parchar`, `p394aNomina`, `p394aReg` (funciones: se ven desde acá; los `const` no).
   ⚠️ EL REPO ES PÚBLICO: nombres y cédulas inventados.
   ══════════════════════════════════════════════════════════════════════════════════════════════ */

const P417_REG_CAB = ['Fecha de registro', 'Última actualización', 'Nombre', 'Email', 'Cédula', 'ID Piloto', '¿Piloto?', '¿Supervisor?',
  'Empresa', 'Departamento', 'Cargo', 'Sexo', 'Edad', 'Teléfono', 'Dispositivo', 'Modelo', 'Sistema', 'Navegador', 'App instalada',
  'Idioma', 'Zona horaria', 'Pantalla', 'User-Agent', '¿Servicio médico?'];
const P417_IDENT_CAB = ['Variante', 'Empresa', 'Cedula', 'ResueltoPor', 'Como', 'Registros', 'PrimeraVez', 'UltimaVez'];
const P417_CRED_CAB = ['Empresa', 'Cedula', 'Usuario', 'Hash', 'Sal', 'Iteraciones', 'Algoritmo', 'Rol', 'Estado', 'Creada', 'UltimoAcceso'];
const P417_HOY = '2026-11-28';
const P417 = { zoe: ['Zoe Afuera', '99990000'], pabloO: ['Pablo Doble', '11112222'], pabloH: ['Pablo Doble', '33334444'],
               marta: ['Marta Dos', '55551111'], nora: ['Nora Cruce', '88881111'], vera: ['Vera Victima', '44440000'] };

/* ── Los sabotajes: lo que P417 cerró, puesto de vuelta. Cada ancla tiene que estar UNA vez (`p391Parchar` lo dice si no). ── */
/* el resolutor con el padrón GLOBAL, como antes de P417: un nombre resuelve a la cédula de cualquier nómina, y sin empresa también */
const P417_PADRON_GLOBAL = [
  ['    if (!e) return { persona: persona, empresa: empresa, cedula: "", como: "pendiente" };',
   '    if (!e) { var cG = padron.ambiguosIdx[k] ? "" : (padron.porNombre[k] || ""); return { persona: cG && padron.porCedula[cG] ? padron.porCedula[cG].nombre : persona, empresa: empresa, cedula: cG, como: cG ? "exacto" : "pendiente" }; }'],
  ['    else if (padron.porNombreEmp[kEmp]) { ced = padron.porNombreEmp[kEmp]; como = "exacto"; }',
   '    else if (!padron.ambiguosIdx[k] && padron.porNombre[k]) { ced = padron.porNombre[k]; como = "exacto"; }']];
/* una fila «exacto» de `Identidades` vale aunque su cédula sea de otra empresa (como antes de P417) */
const P417_EXACTO_ANCLA = '(overrides.porNombreEmpresaPor[kEmp] !== "exacto" || padron.histEmp[ov + "|" + e] || !padron.histCed[ov])';
const P417_SIN_VALIDAR_EXACTO = [[P417_EXACTO_ANCLA, 'true']];
/* la primera versión de P417: la «exacto» validada contra el padrón ACTIVO (verificador de P417, H2 y H3) */
const P417_EXACTO_SOLO_ACTIVO = [[P417_EXACTO_ANCLA, '(overrides.porNombreEmpresaPor[kEmp] !== "exacto" || padron.porCedulaEmp[ov + "|" + e] || !padron.porCedula[ov])']];
/* la primera versión del candado de `registro`: sólo la nómina NUEVA (verificador de P417, H1) */
const P417_REGISTRO_SIN_LA_VIEJA = [['registroEnNomina_(ced, p.empresa) && regNominaConoce_(ced, empGuardada))) {', 'registroEnNomina_(ced, p.empresa))) {']];
/* `registro` le cambia la empresa a una fila de `Registrados` con la cédula sola (como antes de P417) */
const P417_REGISTRO_MUEVE = [['            && !(empNueva && registroEnNomina_(ced, p.empresa) && regNominaConoce_(ced, empGuardada))) {', '            && false) {']];
/* `esMio` le entrega por el nombre la fila sin empresa (como antes de P417, salvo con una empresa ajena: `soloConEmpresa`) */
const P417_SIN_REGLA_SIN_EMPRESA = [['    if (!norm(String(r.empresa == null ? "" : r.empresa))) return false;\n', '']];
/* ⚠️ P420 (2026-12-24) · la segunda defensa delante de la regla de las filas sin empresa (ver `P394B_SIN_P420_ESMIO`): para medir la
   de P417 sola, se saca también. */
const P417_SIN_P420_ESMIO = [['    if (miCed) return false;\n', '']];
/* el índice por empresa sin canonizar la empresa: un alias quedaría como otra empresa */
const P417_SIN_ALIAS = [['  var empDe = function (raw) { return norm(nominaEmpresaCanon(alias, raw)); };', '  var empDe = function (raw) { return norm(raw); };']];
/* `esMio` sin el filtro por la empresa de la fila (L2, previo a P417: es lo que deja a cada empresa con lo suyo) */
const P417_SIN_FILTRO_EMPRESA = [['    if (miEmp && res.empresa && norm(res.empresa) !== miEmp) return false;', '']];

/* ── El CH de prueba ───────────────────────────────────────────────────────────────────────── */
function p417Test(dia, hora, persona, empresa) {
  const f = p391Fila([dia, hora, persona, 6, 2, '', empresa || 'X']);
  f[72] = empresa;   // `p391Fila` pone «Empresa Demo» si viene vacía: acá la vacía es vacía de verdad
  return f;
}
function p417Pvt(dia, hora, persona, empresa) {
  return [GS.fechaDeCelda(dia + 'T' + hora + ':00'), persona, empresa, 'Operaciones', 50, 280, 210, 420, 1, 270, 0];
}
/* Helitec (con nómina), Otra SA y Tercera SA en `Accesos`; el reloj, el 2026-11-29 a las 11:00 de Caracas. `o.tests` son
   [día, hora, persona, empresa]; `o.pvt`, filas de `p417Pvt`; `o.nomina`, `o.registrados`, `o.ident`, `o.gestiones`: filas sin
   encabezado. Sin las filas sembradas de la demostración: cada caso trae las suyas. */
function p417Mundo(cambios, o) {
  o = o || {};
  const g = cambios ? p391Parchar(CTX.gs, cambios) : { gs: CTX.gs, faltan: [] };
  if (g.faltan.length) return { faltan: g.faltan };
  const hojas = p391Hojas({ tests: [], nomina: o.nomina || [] });
  hojas['Respuestas de formulario 1'] = hojas['Respuestas de formulario 1'].slice(0, 2).concat((o.tests || []).map(t => p417Test(t[0], t[1], t[2], t[3])));
  hojas['PVT'] = hojas['PVT'].slice(0, 1).concat(o.pvt || []);
  hojas['Operacional'] = hojas['Operacional'].slice(0, 1);
  if (o.helitecCelda) hojas['Accesos'].forEach(f => { if (f[0] === 'helitec') f[3] = o.helitecCelda; });
  hojas['Accesos'].push(['otra', 'sup-o417', 'supervisor', 'Otra SA', '', '', '']);
  hojas['Accesos'].push(['tercera', 'sup-t417', 'supervisor', 'Tercera SA', '', '', '']);
  hojas['Registrados Fatiga'] = [P417_REG_CAB].concat(o.registrados || []);
  hojas['Credenciales'] = [P417_CRED_CAB];
  hojas['Config Empresa'] = [['Empresa', 'Clave', 'Valor']];
  if (o.ident) hojas['Identidades'] = [P417_IDENT_CAB].concat(o.ident);
  if (o.gestiones) hojas['Gestiones'] = [hojas['Gestiones'][0]].concat(o.gestiones);
  const env = GS.crearEntorno(hojas);
  env.Date = GS.relojFijo('2026-11-29T15:00:00Z');
  const a = GS.cargarGs(g.gs, env, ['accionEmpleado', 'accionTareasMias', 'accionSupervisor', 'accionRegistro', 'accionCredencialCrear', 'construirResolutor']);
  let n = 0;
  const pedir = (fn, x) => JSON.parse(a[fn](Object.assign({ dispositivoId: 'p417-' + (++n) }, x)).getContent());
  const hoja = nombre => env.SpreadsheetApp.openById('maestro').getSheetByName(nombre);
  return {
    faltan: undefined, env: env,
    emp: x => pedir('accionEmpleado', x), tareas: x => pedir('accionTareasMias', x), reg: x => pedir('accionRegistro', x),
    cred: x => pedir('accionCredencialCrear', x),
    /* el resolutor de verdad, el que usan el panel, el sellado de HSEQ y `empleado` */
    resolver: (persona, empresa) => a.construirResolutor().resolver(persona, empresa),
    /* el panel del supervisor de Helitec: resuelve las filas de TODO el CH y anota las variantes nuevas (`anotarVariantes`) */
    panel: () => pedir('accionSupervisor', { usuario: 'helitec', empresa: 'helitec', pass: 'sup-h391' }),
    filas: nombre => { const h = hoja(nombre); return h ? h.getDataRange().getValues().slice(1) : []; }
  };
}
const p417Cuantas = r => (r.registros || []).length + (r.pvt || []).length;
const p417Empresas = r => (r.registros || []).map(x => x.empresa || '∅').sort();

/* Zoe es de Otra SA y no está en ningún padrón. Quien edita la nómina de Helitec planta su nombre con una cédula suya. */
const P417_ZOE = () => ({
  tests: [[P417_HOY, '09:00', P417.zoe[0], 'Otra SA'], [P417_HOY, '10:00', P417.zoe[0], 'Otra SA'], [P417_HOY, '11:00', P417.zoe[0], '']],
  pvt: [p417Pvt(P417_HOY, '09:05', P417.zoe[0], 'Otra SA')],
  nomina: [p394aNomina('Helitec', P417.zoe[0], P417.zoe[1])],
  gestiones: [['Otra SA', 'g-417', JSON.stringify({ tipo: 'anotacion_aptitud', persona: P417.zoe[0], vigenciaHasta: Date.UTC(2027, 0, 1),
                                                    creada: 1, nivel: 'alto', medico: 'Dra. Prueba' }), '']]
});

PRUEBAS.caso('🔒 P417 · S1 · la fila plantada en la nómina de otra empresa no le abre a nadie los datos de quien está fuera del padrón', () => {
  /* R19 · lo NIEGA `resolverEnEmpresa` (`construirResolutor`): el nombre de una fila de Otra SA resuelve sólo con lo que Otra SA
     declara. Y `esMio` (`accionEmpleado`) no le entrega a nadie la fila sin empresa. `tareas_mias` verifica con el mismo resolutor
     cuando la empresa no tiene nómina (Otra SA, acá). */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const [zoe, X] = P417.zoe;
  const w = p417Mundo(null, P417_ZOE());
  if (w.faltan) { PRUEBAS.cierto(false, 'guarda: el mundo se armó'); return; }
  const conSuya = w.emp({ persona: zoe, cedula: X, empresa: 'Otra SA' });
  PRUEBAS.igual([conSuya.ok, p417Cuantas(conSuya), !!conSuya.sinPadron], [true, 0, true], '🔒 con la empresa de Zoe, nada: como a quien no está en el padrón');
  PRUEBAS.igual(p417Cuantas(w.emp({ persona: zoe, cedula: X, empresa: 'Helitec' })), 0, '🔒 con la empresa de la fila plantada, tampoco: ni su fila sin empresa');
  PRUEBAS.igual(w.tareas({ persona: zoe, cedula: X, empresa: 'Otra SA' }).determinacion || null, null, '🔒 y `tareas_mias` no le da su determinación médica');
  /* DISCRIMINADORES */
  const s = p417Mundo(P417_PADRON_GLOBAL, P417_ZOE());
  if (s.faltan) { PRUEBAS.cierto(false, 'guarda: el sabotaje entró'); return; }
  PRUEBAS.igual(p417Cuantas(s.emp({ persona: zoe, cedula: X, empresa: 'Otra SA' })), 3, '⚠️ discriminador · con el padrón global (antes de P417), sus dos tests y su PVT');
  PRUEBAS.cierto(!!s.tareas({ persona: zoe, cedula: X, empresa: 'Otra SA' }).determinacion, '⚠️ discriminador · y su determinación médica');
  const s2 = p417Mundo(P417_SIN_REGLA_SIN_EMPRESA.concat(P417_SIN_P420_ESMIO), P417_ZOE());
  if (!s2.faltan) PRUEBAS.igual(p417Empresas(s2.emp({ persona: zoe, cedula: X, empresa: 'Helitec' })), ['∅'],
    '⚠️ discriminador · sin la regla de las filas sin empresa, quien la plantó recibía la de Zoe por el nombre');
  else PRUEBAS.cierto(false, 'guarda: el sabotaje entró');
});

PRUEBAS.caso('🔒 P417 · S2 · abrir un panel no deja escrita en `Identidades` la cédula de otra empresa, y una fila vieja así no abre nada', () => {
  /* R19 · lo NIEGA `resolverEnEmpresa`: `anotarVariantes` escribe lo que resolvió el pedido, que ahora es por empresa. La fila «exacto»
     que ya estaba escrita con la cédula de OTRA empresa la descarta la misma función (1º: salvo cédula de otra empresa). */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const [zoe, X] = P417.zoe;
  const cedDe = w => w.filas('Identidades').filter(f => String(f[0]) === zoe).map(f => String(f[2]));
  const w = p417Mundo(null, P417_ZOE());
  if (w.faltan) { PRUEBAS.cierto(false, 'guarda: el mundo se armó'); return; }
  PRUEBAS.igual(w.panel().ok, true, 'guarda: el panel abrió');
  PRUEBAS.igual(cedDe(w), [''], '🔒 el panel anota a Zoe sin cédula');
  const sinPlantar = Object.assign(P417_ZOE(), { nomina: [], ident: w.filas('Identidades') });
  PRUEBAS.igual(p417Cuantas(p417Mundo(null, sinPlantar).emp({ persona: zoe, cedula: X, empresa: 'Otra SA' })), 0,
    '🔒 borrada la fila plantada, con lo que dejó el panel: nada');
  const vieja = Object.assign(P417_ZOE(), { ident: [[zoe, 'Otra SA', X, 'exacto', 'exacto', '3', '', '']] });
  PRUEBAS.igual(p417Cuantas(p417Mundo(null, vieja).emp({ persona: zoe, cedula: X, empresa: 'Otra SA' })), 0,
    '🔒 una fila «exacto» de antes de P417, con la cédula de la nómina de Helitec, no la identifica en Otra SA');
  /* VERIFICADOR DE P417, H2 · dar de baja la fila plantada (lo que hace el sync cuando la empresa la borra de su hoja) no la revive */
  const deBaja = Object.assign(P417_ZOE(), { nomina: [p394aNomina('Helitec', zoe, X).concat(['Baja'])], ident: [[zoe, 'Otra SA', X, 'exacto', 'exacto', '3', '', '']] });
  const wB = p417Mundo(null, deBaja);
  PRUEBAS.igual(p417Cuantas(wB.emp({ persona: zoe, cedula: X, empresa: 'Otra SA' })), 0, '🔒 con la fila plantada de baja, la fila vieja tampoco abre nada');
  PRUEBAS.igual(wB.tareas({ persona: zoe, cedula: X, empresa: 'Otra SA' }).determinacion || null, null, '🔒 ni la determinación médica');
  const sB = p417Mundo(P417_EXACTO_SOLO_ACTIVO, deBaja);
  if (!sB.faltan) PRUEBAS.igual(p417Cuantas(sB.emp({ persona: zoe, cedula: X, empresa: 'Otra SA' })), 3,
    '⚠️ discriminador · validada contra el padrón activo (la primera versión), la baja la revivía (H2)');
  else PRUEBAS.cierto(false, 'guarda: el sabotaje entró');
  /* DISCRIMINADORES */
  const sG = p417Mundo(P417_PADRON_GLOBAL, P417_ZOE());
  if (!sG.faltan) { sG.panel(); PRUEBAS.igual(cedDe(sG), [X], '⚠️ discriminador · con el padrón global, el panel la dejaba escrita'); }
  else PRUEBAS.cierto(false, 'guarda: el sabotaje entró');
  const sV = p417Mundo(P417_SIN_VALIDAR_EXACTO, vieja);
  if (!sV.faltan) PRUEBAS.igual(p417Cuantas(sV.emp({ persona: zoe, cedula: X, empresa: 'Otra SA' })), 3,
    '⚠️ discriminador · sin descartar la «exacto» con la cédula de otra empresa, le abría sus datos');
  else PRUEBAS.cierto(false, 'guarda: el sabotaje entró');
});

PRUEBAS.caso('🔴 P417 · S3 · dos homónimos en dos empresas: cada uno ve lo suyo, y ninguno entra con la cédula del otro', () => {
  /* R19 · lo CONCEDE `resolverEnEmpresa`: `porNombreEmp` guarda nombre|empresa, así que «Pablo Doble» de Otra SA (en `Registrados`) y
     el de la nómina de Helitec son dos claves. Con el padrón global el nombre quedaba ambiguo: el de Otra SA, que no está en ninguna
     nómina, recibía vacío con su cédula, y el de Helitec recibía además la fila sin empresa, que podía ser del otro. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const [pablo, cO] = P417.pabloO, cH = P417.pabloH[1];
  const mas = { tests: [[P417_HOY, '09:00', pablo, 'Otra SA'], [P417_HOY, '09:30', pablo, 'Helitec'], [P417_HOY, '10:00', pablo, '']],
                registrados: [p394aReg(pablo, cO, 'Otra SA')], nomina: [p394aNomina('Helitec', pablo, cH)] };
  const w = p417Mundo(null, mas);
  if (w.faltan) { PRUEBAS.cierto(false, 'guarda: el mundo se armó'); return; }
  PRUEBAS.igual(p417Empresas(w.emp({ persona: pablo, cedula: cO, empresa: 'Otra SA' })), ['Otra SA'], '🔴 el de Otra SA, con su cédula, ve su test');
  PRUEBAS.igual(p417Empresas(w.emp({ persona: pablo, cedula: cH, empresa: 'Helitec' })), ['Helitec'], '🔴 el de Helitec ve el suyo, y no la fila sin empresa');
  PRUEBAS.igual(w.emp({ persona: pablo, cedula: cH, empresa: 'Otra SA' }).motivo, 'cedula_mal', '🔒 el de Helitec, con la empresa del otro, no entra');
  const s = p417Mundo(P417_PADRON_GLOBAL, mas);
  if (!s.faltan) PRUEBAS.igual(p417Empresas(s.emp({ persona: pablo, cedula: cO, empresa: 'Otra SA' })), [],
    '⚠️ discriminador · con el padrón global (antes de P417), el de Otra SA recibía vacío con su cédula');
  else PRUEBAS.cierto(false, 'guarda: el sabotaje entró');
});

PRUEBAS.caso('🔴 P417 · S4 · la misma persona en dos nóminas: con cada empresa, lo de esa empresa', () => {
  /* R19 · lo CONCEDE `resolverEnEmpresa` (la misma cédula en las dos nóminas: una clave por empresa) y lo recorta `esMio` por la
     empresa de la fila (L2). La fila sin empresa no es de ninguna de las dos (P417). */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const [marta, c] = P417.marta;
  const mas = { tests: [[P417_HOY, '09:00', marta, 'Helitec'], [P417_HOY, '10:00', marta, 'Otra SA'], [P417_HOY, '11:00', marta, '']],
                nomina: [p394aNomina('Helitec', marta, c), p394aNomina('Otra SA', marta, c)], registrados: [p394aReg(marta, c, 'Helitec')] };
  const w = p417Mundo(null, mas);
  if (w.faltan) { PRUEBAS.cierto(false, 'guarda: el mundo se armó'); return; }
  PRUEBAS.igual(p417Empresas(w.emp({ persona: marta, cedula: c, empresa: 'Helitec' })), ['Helitec'], '🔴 con Helitec, su test de Helitec');
  PRUEBAS.igual(p417Empresas(w.emp({ persona: marta, cedula: c, empresa: 'Otra SA' })), ['Otra SA'], '🔴 con Otra SA, su test de Otra SA');
  const s = p417Mundo(P417_SIN_FILTRO_EMPRESA, mas);
  if (!s.faltan) PRUEBAS.igual(p417Empresas(s.emp({ persona: marta, cedula: c, empresa: 'Helitec' })), ['Helitec', 'Otra SA'],
    '⚠️ discriminador · sin el filtro por la empresa de la fila, con Helitec recibía también lo de Otra SA');
  else PRUEBAS.cierto(false, 'guarda: el sabotaje entró');
});

PRUEBAS.caso('🔴 P417 · S5 · los alias son la misma empresa: «Helitec» en la nómina y «Consorcio HELITEC» en el perfil y en los tests', () => {
  /* R19 · lo CONCEDE `construirPadron`: el índice por empresa guarda la empresa CANÓNICA (`nominaEmpresaCanon` con la celda Empresas
     de `Accesos`, que lista variantes de UNA). Sin eso, cada variante sería otra empresa y la persona no resolvería en la suya. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const rita = 'Rita Alias', c = '77771111';
  const mas = { helitecCelda: 'Consorcio HELITEC, Helitec', tests: [[P417_HOY, '09:00', rita, 'Helitec'], [P417_HOY, '10:00', rita, 'Consorcio HELITEC']],
                nomina: [p394aNomina('Helitec', rita, c)] };   // sólo la nómina la declara, con la variante: sin `Registrados` que la salve
  const ceds = r => (r.registros || []).map(x => String(x.cedula || '')).sort();
  const w = p417Mundo(null, mas);
  if (w.faltan) { PRUEBAS.cierto(false, 'guarda: el mundo se armó'); return; }
  PRUEBAS.igual(ceds(w.emp({ persona: rita, cedula: c, empresa: 'Helitec' })), [c, c], '🔴 con la variante, sus dos tests, los dos con su cédula');
  PRUEBAS.igual(ceds(w.emp({ persona: rita, cedula: c, empresa: 'Consorcio HELITEC' })), [c, c], '🔴 con el canónico, lo mismo');
  const s = p417Mundo(P417_SIN_ALIAS, mas);
  if (!s.faltan) PRUEBAS.cierto(ceds(s.emp({ persona: rita, cedula: c, empresa: 'Consorcio HELITEC' })).filter(x => x === c).length < 2,
    '⚠️ discriminador · sin canonizar la empresa en el índice, la variante de la nómina quedaba como otra empresa');
  else PRUEBAS.cierto(false, 'guarda: el sabotaje entró');
});

PRUEBAS.caso('🔒 P417 · S7 · alguien de la nómina de Helitec, con la empresa de otra: nada (hoy abría sin contraseña)', () => {
  /* R19 · lo NIEGA `resolverEnEmpresa`: Otra SA no declara a Nora. Es el mismo camino que S1 visto del lado de quien tiene la
     cédula: con la empresa de otra, el padrón global la reconocía y la puerta no le pedía la contraseña (empresa de `Accesos` que no
     la lista), ni antes ni después del 10/12. Medido el 2026-11-29: 44 de 44 personas pasan la puerta con su empresa, igual que antes. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const [nora, c] = P417.nora;
  const mas = { tests: [[P417_HOY, '09:00', nora, 'Helitec'], [P417_HOY, '10:00', nora, 'Otra SA']],
                nomina: [p394aNomina('Helitec', nora, c)], registrados: [p394aReg(nora, c, 'Helitec')] };
  const w = p417Mundo(null, mas);
  if (w.faltan) { PRUEBAS.cierto(false, 'guarda: el mundo se armó'); return; }
  const r = w.emp({ persona: nora, cedula: c, empresa: 'Otra SA' });
  PRUEBAS.igual([p417Cuantas(r), !!r.sinPadron], [0, true], '🔒 con Otra SA, nada');
  PRUEBAS.igual(p417Empresas(w.emp({ persona: nora, cedula: c, empresa: 'Helitec' })), ['Helitec'], 'CONTROL · con su empresa, lo suyo');
  const s = p417Mundo(P417_PADRON_GLOBAL, mas);
  if (!s.faltan) { const x = s.emp({ persona: nora, cedula: c, empresa: 'Otra SA' });
    PRUEBAS.igual([p417Empresas(x), 'clave' in x], [['Otra SA'], false], '⚠️ discriminador · con el padrón global, su test de Otra SA, sin pedirle la contraseña'); }
  else PRUEBAS.cierto(false, 'guarda: el sabotaje entró');
});

PRUEBAS.caso('🔒 P417 · S8 · `registro` no mueve a otra empresa la fila de `Registrados`; quien está en las dos nóminas, sí', () => {
  /* R19 · lo NIEGA `accionRegistro`: una fila que ya existe cambia de empresa sólo a una en cuya nómina esa cédula está activa
     (`registroEnNomina_`). Sin eso: plantada la cédula en la nómina de Helitec, el alta (con Helitec) y `registro` con la empresa de
     la víctima movían la fila, y borrada la fila plantada `Registrados` decía que Zoe era de Otra SA con esa cédula. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const [zoe, X] = P417.zoe;
  const mover = cambios => {
    const w = p417Mundo(cambios, P417_ZOE());
    if (w.faltan) return { faltan: w.faltan };
    const alta = w.reg({ nombre: zoe, cedula: X, empresa: 'Helitec', email: 'zoe@ejemplo.com' });
    const otra = w.reg({ nombre: zoe, cedula: X, empresa: 'Otra SA', email: 'zoe@ejemplo.com' });
    const reg = w.filas('Registrados Fatiga');
    const despues = p417Mundo(null, Object.assign(P417_ZOE(), { nomina: [], registrados: reg }));
    return { alta: alta.ok, otra: otra.ok, empresa: reg.map(f => String(f[8])), datos: p417Cuantas(despues.emp({ persona: zoe, cedula: X, empresa: 'Otra SA' })) };
  };
  const m = mover(null);
  if (m.faltan) { PRUEBAS.cierto(false, 'guarda: el mundo se armó'); return; }
  PRUEBAS.igual([m.alta, m.otra], [true, true], 'guarda: el alta y el segundo `registro` contestan bien (no se dice que se conservó)');
  PRUEBAS.igual(m.empresa, ['Helitec'], '🔒 la fila sigue en Helitec');
  PRUEBAS.igual(m.datos, 0, '🔒 y borrada la fila plantada, nada de Zoe');
  /* CONTROL · Marta está en las dos nóminas: se puede pasar de una a la otra */
  const [marta, c] = P417.marta;
  const wM = p417Mundo(null, { nomina: [p394aNomina('Helitec', marta, c), p394aNomina('Otra SA', marta, c)], registrados: [p394aReg(marta, c, 'Helitec')] });
  if (!wM.faltan) { wM.reg({ nombre: marta, cedula: c, empresa: 'Otra SA', email: 'marta@ejemplo.com' });
    PRUEBAS.igual(wM.filas('Registrados Fatiga').map(f => String(f[8])), ['Otra SA'], 'CONTROL · con la cédula en la nómina de la nueva, la fila pasa'); }
  else PRUEBAS.cierto(false, 'guarda: el mundo de Marta se armó');
  const s = mover(P417_REGISTRO_MUEVE);
  if (!s.faltan) PRUEBAS.igual([s.empresa, s.datos], [['Otra SA'], 3], '⚠️ discriminador · sin el candado, la fila pasaba a Otra SA y quedaban abiertos sus dos tests y su PVT');
  else PRUEBAS.cierto(false, 'guarda: el sabotaje entró');
});

PRUEBAS.caso('🔒 P417 · S8b · `registro` no saca de su empresa a quien no tiene nómina (verificador de P417, H1)', () => {
  /* R19 · lo NIEGA `accionRegistro`: para cambiarle la empresa a una fila, la nómina NUEVA la tiene que tener activa y la VIEJA la
     tiene que conocer, activa o de baja (`regNominaConoce_`). Vale es de Otra SA, que no tiene nómina: su identidad es su fila de
     `Registrados`. Con sólo la nueva, quien edita la nómina de Helitec plantaba su cédula y la movía: Vale quedaba sin sus datos, su
     app no la podía devolver, y el perfil del `login` y el sync de la hoja de Helitec (que emparejan `Registrados` por empresa) le
     daban su correo y su teléfono a Helitec. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const vale = 'Vale Sinnomina', c = '12121212';
  const armar = () => ({ tests: [[P417_HOY, '09:00', vale, 'Otra SA']], pvt: [p417Pvt(P417_HOY, '09:05', vale, 'Otra SA')],
                         registrados: [p394aReg(vale, c, 'Otra SA')], nomina: [p394aNomina('Helitec', 'Planta Falsa', c)] });
  const sacar = cambios => {
    const w = p417Mundo(cambios, armar());
    if (w.faltan) return { faltan: w.faltan };
    const r = w.reg({ nombre: 'Planta Falsa', cedula: c, empresa: 'Helitec', email: 'otro@ejemplo.com' });
    const empresa = w.filas('Registrados Fatiga').map(f => String(f[8]));
    const despues = p417Mundo(null, Object.assign(armar(), { registrados: w.filas('Registrados Fatiga') }));
    return { ok: r.ok, empresa: empresa, datos: p417Cuantas(despues.emp({ persona: vale, cedula: c, empresa: 'Otra SA' })) };
  };
  const m = sacar(null);
  if (m.faltan) { PRUEBAS.cierto(false, 'guarda: el mundo se armó'); return; }
  PRUEBAS.igual(m.ok, true, 'guarda: `registro` contesta bien (no dice que conservó la empresa)');
  PRUEBAS.igual([m.empresa, m.datos], [['Otra SA'], 2], '🔒 la fila sigue en Otra SA, y Vale sigue viendo su test y su PVT');
  const s = sacar(P417_REGISTRO_SIN_LA_VIEJA);
  if (!s.faltan) PRUEBAS.igual([s.empresa, s.datos], [['Helitec'], 0], '⚠️ discriminador · con sólo la nómina nueva, la fila pasaba a Helitec y Vale quedaba sin nada');
  else PRUEBAS.cierto(false, 'guarda: el sabotaje entró');
});

PRUEBAS.caso('🔴 P417 · S6 · quien se cambió de empresa conserva la cédula de sus tests viejos (verificador de P417, H3)', () => {
  /* R19 · lo CONCEDE `resolverEnEmpresa`: la fila «exacto» que el panel escribió cuando Leo estaba en Helitec vale mientras su cédula
     sea o haya sido de Helitec (su baja en la nómina, `histEmp`), aunque hoy esté activa en otra empresa. Con eso sus tests viejos de
     Helitec siguen siendo suyos, que es lo que necesitan los grupos de HSEQ ya sellados (P310). */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const leo = 'Leo Movido', c = '66661111';
  const mas = { tests: [['2026-10-01', '09:00', leo, 'Helitec']],
                nomina: [p394aNomina('Helitec', leo, c).concat(['Baja']), p394aNomina('Otra SA', leo, c)],
                ident: [[leo, 'Helitec', c, 'exacto', 'exacto', '4', '', '']] };
  const w = p417Mundo(null, mas);
  if (w.faltan) { PRUEBAS.cierto(false, 'guarda: el mundo se armó'); return; }
  PRUEBAS.igual(w.resolver(leo, 'Helitec').cedula, c, '🔴 en Helitec, sus tests viejos siguen con su cédula');
  PRUEBAS.igual(w.resolver(leo, 'Otra SA').cedula, c, 'CONTROL · y en Otra SA, por su nómina');
  const s = p417Mundo(P417_EXACTO_SOLO_ACTIVO, mas);
  if (!s.faltan) PRUEBAS.igual(s.resolver(leo, 'Helitec').cedula, '', '⚠️ discriminador · validada contra el padrón activo, perdía la cédula de sus tests viejos (H3)');
  else PRUEBAS.cierto(false, 'guarda: el sabotaje entró');
});

PRUEBAS.caso('🔒 P417 · S9 · con sólo la cédula de alguien de otra empresa, no se le crea la contraseña con un nombre inventado', () => {
  /* R19 · lo NIEGA `resolverEnEmpresa`, del lado del que escribe: el panel anota en `Identidades` lo que resuelve por empresa, así
     que «Nombre Falso» (plantado en la nómina de Helitec con la cédula de Vera, que es de Otra SA) queda sin cédula, y
     `credNombreDeLaPersona_` no lo acepta para Vera. Antes: plantar, mandar un test con ese nombre y Otra SA, esperar un panel, y
     `credencial_crear` la creaba. `nomina_personas` pide el código de la empresa: alguien de otra empresa no tiene los nombres. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const [vera, c] = P417.vera;
  const mas = { tests: [[P417_HOY, '09:00', 'Nombre Falso', 'Otra SA']],
                nomina: [p394aNomina('Otra SA', vera, c), p394aNomina('Helitec', 'Nombre Falso', c)] };
  const crear = cambios => {
    const w = p417Mundo(cambios, mas);
    if (w.faltan) return { faltan: w.faltan };
    w.panel();
    return w.cred({ empresa: 'Otra SA', cedula: c, usuario: 'Nombre Falso', pass: 'ClaveLarga2026' });
  };
  const r = crear(null);
  if (r.faltan) { PRUEBAS.cierto(false, 'guarda: el mundo se armó'); return; }
  PRUEBAS.igual([r.ok, r.motivo], [false, 'no_esta'], '🔒 no se crea: «Nombre Falso» no es el nombre de Vera en Otra SA');
  const s = crear(P417_PADRON_GLOBAL);
  if (!s.faltan) PRUEBAS.igual(s.ok, true, '⚠️ discriminador · con el padrón global, el panel dejaba escrito el nombre falso con la cédula de Vera y se creaba');
  else PRUEBAS.cierto(false, 'guarda: el sabotaje entró');
});
