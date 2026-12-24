PRUEBAS.grupo('P419 · `tareas_mias` pide la contraseña');

/* ══════════════════════════════════════════════════════════════════════════════════════════════
   P419 · LO PRIVADO DE `tareas_mias` SALE CON LA MISMA PUERTA QUE `empleado` (F123; ADR 023, «Sigue abierto»)

   Franco, panel del 2026-11-26: «Sumar un prompt al plan». Hasta la GS 2026-12-02.1, con el nombre y la cédula de alguien se leían sus
   tareas (texto libre del médico o del supervisor) y la determinación del servicio médico, también las de quien ya creó su contraseña.
   · Quien tiene contraseña: con la SESIÓN de ese teléfono (sólo el token: la app nunca manda la contraseña escrita).
   · Quien no la creó y está en la nómina: hasta `claveExigidaDesde`, como siempre; desde ese día, nada y `crear_clave`.
   · La reiniciada: nada y `clave_reiniciada`.
   · Sin nómina (no puede crearla): como siempre.
   Lo que se retiene son las tareas y la determinación. La respuesta sigue siendo `ok:true` y trae el plan del ciclo, la zona y los roles:
   casi todas las apps instaladas no mandan la sesión (medido el 2026-12-04) y sin eso escribirían mal el plan en `Operacional`.

   Cada caso entra por el `.gs` REAL en el emulador (R17), dice qué función concede o niega (R19) y tiene su discriminador: el mismo
   pedido con el `.gs` parchado.
   AYUDANTES DE OTROS ARCHIVOS (por eso va después de `p394a` en `casos.json` y en `soloConGs`): `p391Hojas`, `p391Parchar`,
   `p394aReg`, `p394aNomina` (funciones: se ven desde acá; los `const` no).
   ⚠️ EL REPO ES PÚBLICO: nombres, cédulas y contraseñas inventados.
   ══════════════════════════════════════════════════════════════════════════════════════════════ */

const P419_REG_CAB = ['Fecha de registro', 'Última actualización', 'Nombre', 'Email', 'Cédula', 'ID Piloto', '¿Piloto?', '¿Supervisor?',
  'Empresa', 'Departamento', 'Cargo', 'Sexo', 'Edad', 'Teléfono', 'Dispositivo', 'Modelo', 'Sistema', 'Navegador', 'App instalada',
  'Idioma', 'Zona horaria', 'Pantalla', 'User-Agent', '¿Servicio médico?'];
const P419 = { rosa: ['Rosa Mena', '12345678'], luis: ['Luis Conclave', '23456789'], ines: ['Ines Otra', '77778888'],
               pepe: ['Pepe Guion', '31313131'] };
const P419_CLAVE = 'ClaveLarga2026';
const P419_PLAN = { traslado: 45, jornada: 480, regreso: 45, descanso: 600 };
/* El reloj: 2026-12-04 a las 11:00 de Caracas. La fecha de la contraseña se pone por caso. */
const P419_RELOJ = '2026-12-04T15:00:00Z';

/* El CH de prueba:
   · Helitec, con nómina: Rosa y Luis, dados de alta, cada uno con una tarea del supervisor y una determinación vigente;
   · «Otra SA», sin nómina: Ines, dada de alta (el padrón de su empresa la reconoce), con su tarea y su determinación;
   · el plan del ciclo de Helitec, para ver que sigue llegando cuando lo privado se retiene. */
function p419Mundo(fecha, cambios, mas) {
  mas = mas || {};   // { nomina, registrados, tareas, dets: [[empresa, id, [persona, cédula]]] }: filas extra para un caso
  const g = cambios ? p391Parchar(CTX.gs, cambios) : { gs: CTX.gs, faltan: [] };
  if (g.faltan.length) return { faltan: g.faltan };
  const tarea = (emp, id, [persona, ced], titulo) => [emp, id, ced, persona, 'supervisor', titulo, 'Texto libre sobre esta persona', '',
    'sin_leer', '2026-12-01T10:00:00Z', '', 'supervisor'];
  const vence = Date.parse('2026-12-31T00:00:00Z');
  const det = (emp, id, [persona]) => [emp, id, JSON.stringify({ id, tipo: 'anotacion_aptitud', persona, nivel: 'medio', medico: 'Dra. Prueba',
    creada: Date.parse('2026-12-01T10:00:00Z'), vigenciaHasta: vence, nota: 'Nota clínica que nunca sale' }), ''];
  const config = [['Empresa', 'Clave', 'Valor'], ['Helitec', 'cicloPlan', JSON.stringify(P419_PLAN)]];
  if (fecha !== undefined) config.push(['', 'claveExigidaDesde', fecha]);
  const hojas = Object.assign(p391Hojas({ nomina: [p394aNomina('Helitec', ...P419.rosa), p394aNomina('Helitec', ...P419.luis)]
                                                   .concat(mas.nomina || []) }), {
    'Registrados Fatiga': [P419_REG_CAB, p394aReg(...P419.rosa, 'Helitec'), p394aReg(...P419.luis, 'Helitec'), p394aReg(...P419.ines, 'Otra SA')]
                           .concat(mas.registrados || []),
    'Config Empresa': config,
    'Credenciales': [['Empresa', 'Cedula', 'Usuario', 'Hash', 'Sal', 'Iteraciones', 'Algoritmo', 'Rol', 'Estado', 'Creada', 'UltimoAcceso']],
    'Tareas': [['Empresa', 'ID', 'Cedula', 'Persona', 'Origen', 'Titulo', 'Detalle', 'Vence', 'Estado', 'Creada', 'Actualizada', 'CreadaPor'],
               tarea('Helitec', 't-rosa', P419.rosa, 'Tarea de Rosa'), tarea('Helitec', 't-luis', P419.luis, 'Tarea de Luis'),
               tarea('Otra SA', 't-ines', P419.ines, 'Tarea de Ines')].concat(mas.tareas || []),
    'Gestiones': [['Empresa', 'ID', 'Datos (JSON)', 'Última actualización'],
                  det('Helitec', 'g-rosa', P419.rosa), det('Helitec', 'g-luis', P419.luis), det('Otra SA', 'g-ines', P419.ines)]
                  .concat((mas.dets || []).map(d => det(...d)))
  });
  const env = GS.crearEntorno(hojas);
  env.Date = GS.relojFijo(P419_RELOJ);
  const a = GS.cargarGs(g.gs, env, ['accionTareasMias', 'accionEmpleado', 'accionCredencialCrear', 'accionLogin', 'accionCredencialReiniciar']);
  let n = 0;
  /* Un dispositivo por pedido, salvo que el caso diga cuál (la sesión está atada al suyo). */
  const pedir = (fn, x) => JSON.parse(a[fn](Object.assign({ dispositivoId: 'p419-' + (++n) }, x)).getContent());
  return {
    faltan: undefined,
    tareas: ([persona, cedula], x) => pedir('accionTareasMias', Object.assign({ persona, cedula, empresa: 'Helitec' }, x || {})),
    emp: ([persona, cedula], x) => pedir('accionEmpleado', Object.assign({ persona, cedula, empresa: 'Helitec' }, x || {})),
    /* Crea la contraseña y entra desde ese teléfono, por las acciones reales: devuelve el token de la sesión. */
    entrar: ([persona, cedula], tel) => {
      const c = pedir('accionCredencialCrear', { empresa: 'Helitec', cedula, usuario: persona, pass: P419_CLAVE });
      if (!c.ok) return { error: 'credencial_crear: ' + (c.motivo || c.error) };
      const lg = pedir('accionLogin', { empresa: 'Helitec', cedula, pass: P419_CLAVE, _post: true, dispositivoId: tel, recordar: '1' });
      return lg.sesion ? { token: lg.sesion } : { error: 'login: ' + (lg.motivo || lg.error) };
    },
    /* El supervisor de Helitec le reinicia la contraseña, por la acción real. */
    reiniciar: ([, cedula]) => pedir('accionCredencialReiniciar', { _post: true, usuario: 'helitec', pass: 'sup-h391', empresa: 'Helitec', cedula }),
    /* Cualquier acción cargada, con los parámetros tal cual: los casos de la app (`p419-app-…`) le mandan acá lo que la app pide. */
    llamar: (fn, x) => pedir(fn, x)
  };
}
const p419Privado = r => [(r.tareas || []).map(t => t.titulo), !!(r.determinacion && r.determinacion.nivel)];
const P419_NADA = [[], false];

/* Los parches que deshacen cada cosa de este prompt. Cada texto tiene que aparecer UNA vez (`p391Parchar` lo dice si no). */
const P419_SIN_PUERTA = [['    motivoClave = puertaT.motivo; claveDesde = puertaT.desde;', '    claveDesde = puertaT.desde;']];
const P419_SESION_DE_CUALQUIERA = [['      entra = !!(ses && norm(ses.usuario) === norm(sesClavePersona(empCanon, ced)));', '      entra = !!ses;']];
const P419_SIN_FECHA = [['    if (desde && hoyFijo_() >= desde) {', '    if (false) {']];
const P419_SIN_REINICIADA = [['  if (Z2_EXIGIR_CLAVE_PROPIA && cred && cred.estado === "activo" && !String(cred.hash || "").trim()) return { motivo: "clave_reiniciada", desde: "" };\n', '']];
/* P430 · desde la GS 2026-12-23.2 la puerta mira la nómina ANTES que la fecha (la fecha se lee sólo si importa); los dos parches de abajo
   siguen deshaciendo lo mismo: pedirla sin mirar la nómina, y no mirar las otras nóminas. */
const P419_CREAR_SIN_NOMINA = [['    var podriaCrearla = !!(enNom && enNom.persona);', '    var podriaCrearla = true;']];
const P419_SIN_EMPRESA = [['  if (!norm(empCanon)) verificada = false;\n', '']];
/* Verificador de P419 · H4 (la cédula vacía empareja una fila sin cédula) y H6 (una empresa fuera de `Accesos` no mira las otras nóminas). */
const P419_CEDULA_VACIA_VERIFICA = [['  if (!ced) verificada = false;\n', '']];
/* ⚠️ P420 (2026-12-24) · desde la GS 2026-12-24.4, lo que sólo dice el nombre (una tarea sin cédula, la determinación) sale sólo para quien
   el servidor tiene asignado ese nombre, y sin cédula no se le asigna nada (`nombreAsignadoA_`): una segunda defensa para H4. Para medir
   la de P419 sola, se sacan también esas dos líneas. */
const P419_SIN_P420 = [['    if (tareaPorNombre_(v[i], ced) && !nombreEsSuyo()) continue;', ''], ['  if (vig && !nombreEsSuyo()) vig = null;\n', '']];
const P419_SIN_OTRAS_NOMINAS = [['    if (!podriaCrearla && !construirAlias()[norm(p.empresa || "")] && credNominaDeCedula_(empCanon, ced).empresa) podriaCrearla = true;\n', '']];
/* La contraseña escrita, como la acepta `empleado`: lo que este prompt decidió NO aceptar. */
const P419_CON_CONTRASENA_ESCRITA = [['    var token = String(p.pass || ""), entra = false;',
  '    var token = String(p.pass || ""), entra = !!token && !sesEsToken(token) && !!credVerificar(empCanon, ced, token);']];

PRUEBAS.caso('🔒 P419 · con contraseña: sin la sesión de ese teléfono no salen sus tareas ni su determinación; con ella, sí', () => {
  /* R19 · lo que lo CONCEDE: `tareasMotivoClave_` devuelve "" sólo si `sesResolver` acepta el token CON ESE dispositivo y la sesión es
     de esta persona en esta empresa (`sesClavePersona`). Lo que lo NIEGA: `entregaPrivado` en `accionTareasMias`. La fecha está lejos
     (2026-12-10): para quien la tiene no hay fecha, se pide siempre (como en `empleado`). */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const w = p419Mundo('2026-12-10');
  const s = w.entrar(P419.rosa, 'tel-rosa');
  PRUEBAS.cierto(!!s.token, 'precondición · Rosa creó la suya y entró desde su teléfono (' + (s.error || 'ok') + ')');
  const sin = w.tareas(P419.rosa);
  PRUEBAS.igual(p419Privado(sin), P419_NADA, '🔒 sin la sesión (una app vieja no la manda), ni su tarea ni su determinación');
  PRUEBAS.igual([sin.ok, sin.motivoClave], [true, 'necesita_clave'], 'y dice por qué, sin dejar de ser `ok`');
  PRUEBAS.igual(sin.cicloPlan, P419_PLAN, 'el plan del ciclo de su empresa sigue llegando (lo usa al marcar el ciclo)');
  PRUEBAS.cierto('zonaOp' in sin && 'rolNomina' in sin, 'y la zona y el rol también');
  const con = w.tareas(P419.rosa, { pass: s.token, dispositivoId: 'tel-rosa' });
  PRUEBAS.igual(p419Privado(con), [['Tarea de Rosa'], true], 'con la sesión de su teléfono, lo suyo');
  PRUEBAS.igual('motivoClave' in con, false, 'y sin marca');
  PRUEBAS.igual('nota' in (con.determinacion || {}), false, 'la nota clínica no sale nunca (I5)');
  PRUEBAS.igual(p419Privado(w.tareas(P419.rosa, { pass: s.token, dispositivoId: 'otro-tel' })), P419_NADA,
    '🔒 su token desde OTRO teléfono no abre nada (la sesión está atada al dispositivo)');
  const d = p419Mundo('2026-12-10', P419_SIN_PUERTA);
  if (d.faltan) { PRUEBAS.cierto(false, 'guarda: el sabotaje entró · ' + d.faltan.join(' | ')); return; }
  d.entrar(P419.rosa, 'tel-rosa');
  PRUEBAS.igual(p419Privado(d.tareas(P419.rosa)), [['Tarea de Rosa'], true],
    '⚠️ discriminador · sin la puerta, con su nombre y su cédula salían su tarea y su determinación (la GS 2026-12-02.1)');
});

PRUEBAS.caso('🔒 P419 · la sesión de OTRA persona no abre las tareas de nadie', () => {
  /* R19 · lo que lo NIEGA: `tareasMotivoClave_` compara el usuario de la sesión con `sesClavePersona(empresa, cédula)` del PEDIDO. Sin
     eso, cualquiera con su propia sesión leía las de un compañero con su nombre y su cédula. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const armar = cambios => {
    const w = p419Mundo('2026-12-10', cambios);
    if (w.faltan) return null;
    w.entrar(P419.rosa, 'tel-rosa');
    return { w, luis: w.entrar(P419.luis, 'tel-luis') };
  };
  const a = armar(null);
  PRUEBAS.cierto(!!(a && a.luis.token), 'precondición · Luis también tiene la suya y entró');
  const r = a.w.tareas(P419.rosa, { pass: a.luis.token, dispositivoId: 'tel-luis' });
  PRUEBAS.igual([p419Privado(r), r.motivoClave], [P419_NADA, 'necesita_clave'], '🔒 con la sesión de Luis, nada de Rosa');
  PRUEBAS.igual(p419Privado(a.w.tareas(P419.luis, { pass: a.luis.token, dispositivoId: 'tel-luis' })), [['Tarea de Luis'], true],
    'y con la suya, Luis ve lo suyo');
  const s = armar(P419_SESION_DE_CUALQUIERA);
  if (s) PRUEBAS.igual(p419Privado(s.w.tareas(P419.rosa, { pass: s.luis.token, dispositivoId: 'tel-luis' })), [['Tarea de Rosa'], true],
    '⚠️ discriminador · sin comparar de quién es la sesión, la de Luis abría las de Rosa');
  else PRUEBAS.cierto(false, 'guarda: el sabotaje entró');
});

PRUEBAS.caso('🔒 P419 · la contraseña escrita no sirve acá, sólo la sesión', () => {
  /* R19 · lo que lo NIEGA: `tareasMotivoClave_` sólo mira `sesEsToken`/`sesResolver`. Diferencia buscada con `empleado`: la app nunca
     manda la contraseña escrita, y aceptarla abría otro lugar donde probar contraseñas, en un GET y detrás de un freno que las apps
     viejas comparten. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const w = p419Mundo('2026-12-10');
  PRUEBAS.cierto(!!w.entrar(P419.rosa, 'tel-rosa').token, 'precondición · Rosa tiene la suya');
  const r = w.tareas(P419.rosa, { pass: P419_CLAVE });
  PRUEBAS.igual([p419Privado(r), r.motivoClave], [P419_NADA, 'necesita_clave'], '🔒 con su contraseña correcta escrita, nada: hace falta entrar');
  const s = p419Mundo('2026-12-10', P419_CON_CONTRASENA_ESCRITA);
  if (s.faltan) { PRUEBAS.cierto(false, 'guarda: el sabotaje entró'); return; }
  s.entrar(P419.rosa, 'tel-rosa');
  PRUEBAS.igual(p419Privado(s.tareas(P419.rosa, { pass: P419_CLAVE })), [['Tarea de Rosa'], true],
    '⚠️ discriminador · aceptando la escrita, como `empleado`, abría (el caso mide eso y no otra cosa)');
});

PRUEBAS.caso('🔒 P419 · quien no la creó y está en la nómina: hasta la fecha, lo suyo; desde la fecha, nada y `crear_clave`', () => {
  /* R19 · lo que lo NIEGA desde la fecha: `tareasMotivoClave_` con `claveExigidaDesde_()` (fila GENERAL de `Config Empresa`, día de
     Caracas) y `credEnNomina` (activo en la nómina de la empresa del pedido, que es donde podría crearla). Antes de la fecha lo CONCEDE
     igual que antes de P419: `verificada` (el par exacto de la nómina). Es lo que decidió Franco el 2026-11-25 para `empleado`. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const antes = p419Mundo('2026-12-10').tareas(P419.luis);
  PRUEBAS.igual([p419Privado(antes), 'motivoClave' in antes], [[['Tarea de Luis'], true], false], 'antes de la fecha, como siempre');
  PRUEBAS.igual(p419Privado(p419Mundo(undefined).tareas(P419.luis)), [['Tarea de Luis'], true], 'sin fecha cargada, también');
  const desde = p419Mundo('2026-12-04').tareas(P419.luis);
  PRUEBAS.igual(p419Privado(desde), P419_NADA, '🔒 desde la fecha (hoy), ni su tarea ni su determinación');
  PRUEBAS.igual([desde.ok, desde.motivoClave, desde.exigidaDesde], [true, 'crear_clave', '2026-12-04'], 'y le dice que la cree, con la fecha');
  PRUEBAS.igual(desde.cicloPlan, P419_PLAN, 'el plan del ciclo sigue llegando');
  const s = p419Mundo('2026-12-04', P419_SIN_FECHA);
  if (!s.faltan) PRUEBAS.igual(p419Privado(s.tareas(P419.luis)), [['Tarea de Luis'], true],
    '⚠️ discriminador · sin la fecha, pasada la fecha seguía saliendo con el nombre y la cédula');
  else PRUEBAS.cierto(false, 'guarda: el sabotaje entró');
});

PRUEBAS.caso('🔒 P419 · con la contraseña reiniciada, nada privado y `clave_reiniciada`', () => {
  /* R19 · lo que lo NIEGA: la primera rama de `tareasMotivoClave_` (fila activa sin hash, que deja `credencial_reiniciar`). Sin ella, la
     fila sin hash no pasaba por la segunda (pide hash) ni por la tercera (pide que no haya fila): se entregaba con el nombre y la cédula,
     justo en la ventana en que se reinicia por sospecha (P174). */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const armar = cambios => {
    const w = p419Mundo('2026-12-10', cambios);
    if (w.faltan) return null;
    const s = w.entrar(P419.rosa, 'tel-rosa');
    return { w, s, r: w.reiniciar(P419.rosa) };
  };
  const a = armar(null);
  PRUEBAS.cierto(!!(a.s.token && a.r.ok), 'precondición · tenía la suya y el supervisor se la reinició (' + (a.r.motivo || a.r.error || 'ok') + ')');
  const r = a.w.tareas(P419.rosa, { pass: a.s.token, dispositivoId: 'tel-rosa' });
  PRUEBAS.igual([p419Privado(r), r.motivoClave], [P419_NADA, 'clave_reiniciada'], '🔒 ni con la sesión de antes: elige una nueva');
  PRUEBAS.igual(a.w.tareas(P419.rosa).motivoClave, 'clave_reiniciada', 'ni sin ella');
  const s = armar(P419_SIN_REINICIADA);
  if (s) PRUEBAS.igual(p419Privado(s.w.tareas(P419.rosa)), [['Tarea de Rosa'], true],
    '⚠️ discriminador · sin esa rama, la contraseña reiniciada dejaba todo abierto con el nombre y la cédula');
  else PRUEBAS.cierto(false, 'guarda: el sabotaje entró');
});

PRUEBAS.caso('P419 · sin nómina no hay cómo crearla: como antes, aun pasada la fecha', () => {
  /* R19 · lo que lo CONCEDE: `verificada` por el padrón de su empresa (P311) y `tareasMotivoClave_` en "" porque `credEnNomina` no la
     encuentra en una nómina (`credencial_crear` la exige: pedírsela la dejaría sin sus tareas para siempre, ADR 023). */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const r = p419Mundo('2026-12-04').tareas(P419.ines, { empresa: 'Otra SA' });
  PRUEBAS.igual([p419Privado(r), 'motivoClave' in r], [[['Tarea de Ines'], true], false], 'Ines, de una empresa sin nómina, recibe lo suyo');
  const s = p419Mundo('2026-12-04', P419_CREAR_SIN_NOMINA);
  if (!s.faltan) PRUEBAS.igual(s.tareas(P419.ines, { empresa: 'Otra SA' }).motivoClave, 'crear_clave',
    '⚠️ discriminador · sin mirar la nómina, se le pedía crear una contraseña que no puede crear');
  else PRUEBAS.cierto(false, 'guarda: el sabotaje entró');
});

PRUEBAS.caso('🔒 P419 · con la empresa «-», nada privado', () => {
  /* R19 · lo que lo NIEGA: `if (!norm(empCanon)) verificada = false` (ADR 023 y 024, como `empleado`). `leerNomina` descarta las filas sin
     empresa, pero no las que dicen «-», y `norm("-")` es "": el par se emparejaba con esa fila y la contraseña se habría buscado sin
     filtro de empresa. La fila «-» y su tarea van a mano: es un CH editado a mano, que es justo lo que esto cubre. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const tareaGuion = ['-', 't-pepe', P419.pepe[1], P419.pepe[0], 'supervisor', 'Tarea de Pepe', 'Texto', '', 'sin_leer', '2026-12-01T10:00:00Z', '', 'supervisor'];
  const mas = { nomina: [p394aNomina('-', ...P419.pepe)], tareas: [tareaGuion] };
  const r = p419Mundo('2026-12-10', null, mas).tareas(P419.pepe, { empresa: '-' });
  PRUEBAS.igual(p419Privado(r), P419_NADA, '🔒 con «-», ninguna tarea');
  const s = p419Mundo('2026-12-10', P419_SIN_EMPRESA, mas);
  if (!s.faltan) PRUEBAS.igual(p419Privado(s.tareas(P419.pepe, { empresa: '-' }))[0], ['Tarea de Pepe'],
    '⚠️ discriminador · sin el corte, la fila «-» de la nómina abría su tarea con el nombre y la cédula');
  else PRUEBAS.cierto(false, 'guarda: el sabotaje entró');
});

PRUEBAS.caso('R21 · P419 · `empleado` y `tareas_mias` deciden lo mismo en cada estado de la contraseña', () => {
  /* Dos lectores de la misma pregunta («¿esta persona puede leer lo suyo sin más?»): la puerta de `accionEmpleado` (P394b) y
     `tareasMotivoClave_`. Si derivan distinto, la app le pide la contraseña en una pantalla y le muestra lo privado en otra. Se comparan
     los cinco estados con la sesión de verdad (la contraseña escrita es la diferencia buscada, va en su caso). */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const vE = r => r.ok ? 'abre' : String(r.motivo || r.error);
  const vT = r => !r.ok ? 'error: ' + r.error : String(r.motivoClave || 'abre');
  const estados = (cambios) => {
    const out = {};
    const w1 = p419Mundo('2026-12-10', cambios); if (w1.faltan) return null;
    out.sinClaveAntes = [vE(w1.emp(P419.luis)), vT(w1.tareas(P419.luis))];
    const w2 = p419Mundo('2026-12-04', cambios);
    out.sinClaveDesde = [vE(w2.emp(P419.luis)), vT(w2.tareas(P419.luis))];
    const w3 = p419Mundo('2026-12-10', cambios); const s3 = w3.entrar(P419.rosa, 'tel-rosa');
    out.conClaveSinSesion = [vE(w3.emp(P419.rosa)), vT(w3.tareas(P419.rosa))];
    const ses = { pass: s3.token, dispositivoId: 'tel-rosa' };
    out.conClaveConSesion = [vE(w3.emp(P419.rosa, ses)), vT(w3.tareas(P419.rosa, ses))];
    w3.reiniciar(P419.rosa);
    out.reiniciada = [vE(w3.emp(P419.rosa)), vT(w3.tareas(P419.rosa))];
    return out;
  };
  const e = estados(null);
  PRUEBAS.igual(e, { sinClaveAntes: ['abre', 'abre'], sinClaveDesde: ['crear_clave', 'crear_clave'],
                     conClaveSinSesion: ['necesita_clave', 'necesita_clave'], conClaveConSesion: ['abre', 'abre'],
                     reiniciada: ['clave_reiniciada', 'clave_reiniciada'] }, 'los dos lectores, estado por estado');
  const s = estados(P419_SIN_PUERTA.concat(P419_SIN_REINICIADA));
  PRUEBAS.cierto(!!s && Object.keys(s).some(k => s[k][0] !== s[k][1]),
    '⚠️ discriminador · con la puerta de `tareas_mias` deshecha, los dos lectores dejan de coincidir');
});

/* Una tarea escrita a mano en la hoja, para los casos que necesitan una empresa o una persona fuera del mundo base. */
const p419Tarea = (emp, id, [persona, ced], titulo) => [emp, id, ced, persona, 'supervisor', titulo, 'Texto', '', 'sin_leer', '2026-12-01T10:00:00Z', '', 'supervisor'];

PRUEBAS.caso('🔒 P419 · una fila de la nómina sin cédula no deja leer lo privado con la cédula vacía (verificador, H4)', () => {
  /* R19 · lo que lo NIEGA: `if (!ced) verificada = false` en `accionTareasMias`. Sin eso, la cédula vacía emparejaba la celda vacía de
     la nómina y `verificada` daba la identidad por buena con el nombre solo, antes de la fecha o sin fecha. `empleado` contesta
     `sinPadron` al mismo pedido (R21). */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const SARA = ['Sara Sinced', ''];
  const mas = { nomina: [p394aNomina('Helitec', ...SARA)], tareas: [p419Tarea('Helitec', 't-sara', SARA, 'Tarea de Sara')], dets: [['Helitec', 'g-sara', SARA]] };
  const w = p419Mundo('2026-12-10', null, mas);
  const r = w.tareas(SARA);
  PRUEBAS.igual(p419Privado(r), P419_NADA, '🔒 con su nombre y la cédula vacía, ni su tarea ni su determinación');
  PRUEBAS.cierto(r.ok && r.cicloPlan && r.cicloPlan.jornada === 480, 'la configuración sigue llegando');
  PRUEBAS.igual(w.emp(SARA).sinPadron, true, 'y `empleado` tampoco le entrega nada (R21)');
  const s = p419Mundo('2026-12-10', P419_CEDULA_VACIA_VERIFICA.concat(P419_SIN_P420), mas);
  if (!s.faltan) PRUEBAS.igual(p419Privado(s.tareas(SARA)), [['Tarea de Sara'], true],
    '⚠️ discriminador · sin la línea, el nombre solo abría su tarea y su determinación');
  else PRUEBAS.cierto(false, 'guarda: el sabotaje entró');
});

PRUEBAS.caso('🔒 R21 · P419 · con una empresa fuera de `Accesos`, `tareas_mias` decide lo mismo que `empleado` (verificador, H6)', () => {
  /* R19 · lo que lo NIEGA pasada la fecha: la línea de `tareasMotivoClave_` que, con una empresa fuera de `Accesos`, mira si la cédula
     está activa en otra nómina (`credNominaDeCedula_`), como la puerta de `empleado`. Rosa tiene además una fila de `Registrados` con
     «Helitec Viejo» (un alta a mano, P134): el padrón la reconoce con esa empresa, así que `verificada` es true. Lo guardado con esa
     empresa (una tarea y una determinación) lo podría escribir el administrador maestro. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea (sin .gs)'); return; }
  const VIEJA = { empresa: 'Helitec Viejo' };
  const mas = { registrados: [p394aReg(...P419.rosa, 'Helitec Viejo')], tareas: [p419Tarea('Helitec Viejo', 't-vieja', P419.rosa, 'Tarea con la empresa vieja')],
                dets: [['Helitec Viejo', 'g-vieja', P419.rosa]] };
  const desde = p419Mundo('2026-12-04', null, mas);
  const r = desde.tareas(P419.rosa, VIEJA);
  PRUEBAS.igual([p419Privado(r), r.motivoClave], [P419_NADA, 'crear_clave'], '🔒 pasada la fecha, nada, y se le pide crearla');
  PRUEBAS.igual(desde.emp(P419.rosa, VIEJA).motivo, 'crear_clave', 'lo mismo que `empleado` (R21)');
  const antes = p419Mundo('2026-12-10', null, mas);
  PRUEBAS.igual(p419Privado(antes.tareas(P419.rosa, VIEJA)), [['Tarea con la empresa vieja'], true], 'antes de la fecha, como siempre');
  PRUEBAS.igual(antes.emp(P419.rosa, VIEJA).ok, true, 'como `empleado`');
  const s = p419Mundo('2026-12-04', P419_SIN_OTRAS_NOMINAS, mas);
  if (!s.faltan) PRUEBAS.igual(p419Privado(s.tareas(P419.rosa, VIEJA)), [['Tarea con la empresa vieja'], true],
    '⚠️ discriminador · sin mirar las otras nóminas, pasada la fecha la entregaba con el nombre y la cédula');
  else PRUEBAS.cierto(false, 'guarda: el sabotaje entró');
});
