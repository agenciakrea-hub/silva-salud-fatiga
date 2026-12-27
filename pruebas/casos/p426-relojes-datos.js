PRUEBAS.grupo('P426 · relojes: traer los datos');

/* ══════════════════════════════════════════════════════════════════════════════════════════════
   P426 · RELOJES · J2: TRAER LOS DATOS (F129, ADR 027, puntos 1, 4, 5, 8 y 9)

   Un disparador por hora (`relojesTraerPorReloj`) pone al día cada fila de `Relojes` con lo que Junction le lista, le desconecta cada marca
   a quien está de baja y trae 30 días de sueño y de actividad a las hojas `Sueño` y `Actividad`, con upsert por el id de Junction.

   Junction está SIMULADO: el de `p425Junction`, más los dos resúmenes (`/v2/summary/sleep/{id}` y `/v2/summary/activity/{id}`) con la forma
   medida el 2026-12-24 y el 2026-12-26 en el entorno de prueba: { sleep: […] } y { activity: […] }, de la más nueva a la más vieja, filtrados
   por `calendar_date`, con el mismo id de una consulta a la otra. Los ids y los valores son inventados: ⚠️ EL REPO ES PÚBLICO.

   Cada caso entra por el `.gs` REAL (R17): la persona conecta por las acciones de P425 y el disparador corre como lo corre Apps Script,
   `relojesTraerPorReloj()` sin argumentos. Dice qué función concede o niega (R19) y tiene su discriminador: el mismo pedido con el `.gs`
   parchado. AYUDANTES DE OTROS ARCHIVOS (por eso va después de `p425` en `casos.json` y en `soloConGs`): `p425Mundo` y `p425RosaVincula`.
   ══════════════════════════════════════════════════════════════════════════════════════════════ */

/* Los mismos de P425: `p425Mundo` arma la nómina con ellos. Las `const` de otro archivo no se ven desde acá. */
const P426_ROSA = ['Rosa Mena', '12345678'];
const P426_LUIS = ['Luis Conclave', '23456789'];
const P426_INI = '2026-12-25T15:00:00Z';   // las 11:00 de Caracas: la ventana que se pide va del 2026-11-25 al 2026-12-26
const P426_SUENO_HEAD = ['Empresa', 'Cedula', 'Persona', 'Entorno', 'IdSesion', 'Marca', 'Dia', 'Inicio', 'Fin', 'Tipo', 'Dormido', 'Eficiencia',
  'PulsoMin', 'PulsoProm', 'PulsoReposo', 'HRV', 'Vigente', 'Modificada', 'Traida', 'Actualizada'];
const P426_ACTIVIDAD_HEAD = ['Empresa', 'Cedula', 'Persona', 'Entorno', 'IdDia', 'Marca', 'Dia', 'Pasos', 'CaloriasActivas', 'PulsoReposo',
  'PulsoMin', 'PulsoProm', 'PulsoMax', 'Vigente', 'Modificada', 'Traida', 'Actualizada'];

/* Un reloj que el caso mueve (`c.ms`). El de P425 está fijo, y acá hace falta ver que `Traida` se conserva y que la pasada corta por tiempo. */
function p426Reloj(iso) {
  const Real = Date, c = { ms: Date.parse(iso) };
  class Movil extends Real {
    constructor(...a) { if (a.length) super(...a); else super(c.ms); }
    static now() { return c.ms; }
    static [Symbol.hasInstance](x) { return x instanceof Real; }
  }
  return { Date: Movil, c };
}
function p426Id(letra, n) { return letra + '0000000-0000-4000-8000-' + String(n).padStart(12, '0'); }

/* El mundo de P425 con los resúmenes de Junction:
   · `m.datos[usuario] = { sleep: […], activity: […] }`: lo que Junction tiene de esa persona;
   · `m.proveedores[usuario]`: las conexiones a medida (con su estado y su permiso del sueño); sin eso, las de P425 (todas bien);
   · `m.resumen[tipo](usuario, consulta, r)`: contesta en lugar de los datos (otra forma, una falla); null sigue lo de siempre;
   · `m.paso`: cuánto avanza el reloj con cada pregunta por las conexiones (una persona), para probar el corte por tiempo. */
function p426Mundo(opc) {
  opc = opc || {};
  const reloj = p426Reloj(opc.reloj || P426_INI);
  const m = p425Mundo({ cambios: opc.cambios, sinClave: opc.sinClave, propiedades: opc.propiedades,
    exportar: ['relojesTraerPorReloj', 'relojesTraer_'].concat(opc.exportar || []),
    antesDeCargar: env => { env.Date = reloj.Date; if (opc.antesDeCargar) opc.antesDeCargar(env); } });
  if (m.faltan) return m;
  m.hora = reloj.c;
  m.datos = {}; m.proveedores = {}; m.resumen = {}; m.paso = 0;
  m.junction.extra = (metodo, ruta, cuerpo, eq, r) => {
    let x;
    if (metodo === 'get' && (x = /^\/v2\/summary\/(sleep|activity)\/([^/?]+)\?(.*)$/.exec(ruta))) {
      const tipo = x[1], id = decodeURIComponent(x[2]), q = {};
      x[3].split('&').forEach(kv => { const i = kv.indexOf('='); q[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); });
      if (m.resumen[tipo]) { const y = m.resumen[tipo](id, q, r); if (y) return y; }
      if (!eq.usuarios[id]) return r(404, { detail: 'The user does not or no longer exists in this team' });
      const lista = ((m.datos[id] || {})[tipo] || []).filter(s => s.calendar_date >= q.start_date && s.calendar_date <= q.end_date)
        .sort((a, b) => (a.calendar_date < b.calendar_date ? 1 : a.calendar_date > b.calendar_date ? -1 : 0));
      return r(200, { [tipo]: lista });
    }
    if (metodo === 'get' && (x = /^\/v2\/user\/providers\/([^/]+)$/.exec(ruta))) {
      if (m.paso) m.hora.ms += m.paso;
      const id = decodeURIComponent(x[1]);
      if (m.proveedores[id] && eq.usuarios[id]) return r(200, { providers: m.proveedores[id] });
    }
    return null;
  };
  m.pasada = () => m.a.relojesTraerPorReloj();
  m.sueno = () => m.hoja('Sueño');
  m.actividad = () => m.hoja('Actividad');
  m.filaDe = ced => m.hoja('Relojes').filter(x => String(x[1]) === ced)[0];
  m.resumenes = () => m.junction.de('get', /^\/v2\/summary\//).map(x => x.ruta);
  m.bit = accion => m.hoja('Bitácora').filter(f => String(f[2]) === accion).map(f => [String(f[3]), String(f[4]), String(f[5]), String(f[6]),
    JSON.parse(f[12]).detalle]);
  m.nomina = (ced, estado) => {
    const sh = m.env.__libro.getSheetByName('Nómina'), v = sh.getDataRange().getValues();
    for (let i = 1; i < v.length; i++) if (String(v[i][2]) === ced) sh.getRange(i + 1, 14).setValue(estado);
  };
  m.tarea = (tarea, x) => JSON.parse(m.a.accionMantenimiento(Object.assign({ token: p391Token(), tarea, _post: true }, x || {})).getContent());
  return m;
}
function p426Parche(cambios, opc) {
  const m = p426Mundo(Object.assign({}, opc || {}, { cambios }));
  if (m.faltan) PRUEBAS.cierto(false, 'el parche del discriminador no encontró su texto: ' + m.faltan.join(' · '));
  return m.faltan ? null : m;
}
/* La persona entra, pide el enlace (P425) y conecta en Junction las marcas que se le pasen. Devuelve su token y su usuario de Junction. */
function p426Conecta(m, persona, tel, marcas) {
  const s = m.entrar(persona, tel);
  if (s.error) return { error: s.error };
  const r = m.reloj('wearable_vincular', persona, tel, s.token, { marca: 'garmin', consiento: true });
  if (!r.ok) return { error: 'vincular: ' + (r.motivo || r.error) };
  const idJ = String(m.filaDe(persona[1])[4]);
  (marcas || ['oura']).forEach(slug => m.junction.conectar(idJ, slug));
  return { token: s.token, idJ };
}
/* Una noche con la forma de las medidas (Oura simulado: 8 h en la cama). `fin` en UTC; `o` pisa campos. */
function p426Noche(id, idJ, marca, fin, o) {
  const f = Date.parse(fin), ini = new Date(f - 8 * 3600e3).toISOString(), fi = new Date(f).toISOString();
  return Object.assign({ id, user_id: idJ, date: fi.slice(0, 10) + 'T00:00:00+00:00', calendar_date: fi.slice(0, 10), bedtime_start: ini,
    bedtime_stop: fi, type: 'long_sleep', timezone_offset: 0, duration: 28800, total: 26000, stage_asleep_second: 26000, efficiency: 88,
    hr_lowest: 45, hr_average: 55, hr_resting: 52, average_hrv: 86.4, respiratory_rate: 14.2, state: null, sleep_stream: null,
    source: { provider: marca, type: 'ring', app_id: null, name: marca, slug: marca, logo: null }, created_at: fi, updated_at: fi }, o || {});
}
/* Un día de actividad (WHOOP simulado: trae el pulso del día). */
function p426Dia(id, idJ, marca, dia, o) {
  return Object.assign({ id, user_id: idJ, date: dia + 'T00:00:00+00:00', calendar_date: dia, calories_total: 2210, calories_active: 480,
    steps: 8120, daily_movement: 6100, distance: 6100, low: 3600, medium: 1800, high: 600, floors_climbed: null, time_zone: null, timezone_offset: 0,
    heart_rate: { avg_bpm: 72, min_bpm: 48, max_bpm: 151, resting_bpm: 55, avg_walking_bpm: null },
    source: { provider: marca, type: 'watch', app_id: null, name: marca, slug: marca, logo: null },
    created_at: dia + 'T23:00:00+00:00', updated_at: dia + 'T23:00:00+00:00' }, o || {});
}
function p426Marca(slug, status, sueno, error) {
  return { name: slug, slug, logo: 'https://storage.googleapis.com/logo.png', created_on: '2026-12-25T15:05:00+00:00', status: status || 'connected',
    external_user_id: 'c0000000-0000-4000-8000-000000000001', resource_availability: { sleep: { status: sueno || 'available', scope_requirements: null } },
    error_details: error || null };
}
/* La fila de `Sueño` de una sesión, por su id. */
function p426Noche_(m, id) { return m.sueno().filter(x => String(x[4]) === id)[0]; }

PRUEBAS.caso('P426 · la pasada trae el sueño y la actividad a sus hojas, y la segunda no duplica', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Concede: `relojesTraer_` → `relojesTraerPersona_` (sus marcas, por `relojesPonerAlDia_`, el núcleo de `wearable_estado`) →
     `relojesGuardarDatos_` (upsert por entorno + id). */
  const m = p426Mundo();
  const c = p426Conecta(m, P426_ROSA, 'tel-rosa');
  PRUEBAS.cierto(!c.error, 'Rosa conecta Oura · ' + (c.error || ''));
  m.datos[c.idJ] = { sleep: [p426Noche(p426Id('d', 1), c.idJ, 'oura', '2026-12-24T11:00:00Z'), p426Noche(p426Id('d', 2), c.idJ, 'oura', '2026-12-25T11:30:00Z')],
                     activity: [p426Dia(p426Id('e', 1), c.idJ, 'oura', '2026-12-24')] };
  const r1 = m.pasada();
  PRUEBAS.igual([r1.ok, r1.personas, r1.conReloj, r1.sueno.nuevas, r1.actividad.nuevas, r1.fallas, r1.pendientes], [true, 1, 1, 2, 1, 0, 0],
    '🔴 la primera pasada: dos noches y un día');
  PRUEBAS.igual(m.sueno().map(x => [x[0], x[1], x[2], x[3], x[4], x[5], x[6], x[9], x[10], x[11], x[12], x[13], x[14], x[15], x[16]]).sort(), [
    ['Helitec', '12345678', 'Rosa Mena', 'sandbox', p426Id('d', 1), 'oura', '2026-12-24', 'long_sleep', '26000', '88', '45', '55', '52', '86.4', 'sí'],
    ['Helitec', '12345678', 'Rosa Mena', 'sandbox', p426Id('d', 2), 'oura', '2026-12-25', 'long_sleep', '26000', '88', '45', '55', '52', '86.4', 'sí']],
    '🔴 cada noche con su persona, su día de Caracas y sus valores, vigente');
  PRUEBAS.igual(m.actividad().map(x => x.slice(0, 14)), [['Helitec', '12345678', 'Rosa Mena', 'sandbox', p426Id('e', 1), 'oura', '2026-12-24', '8120', '480',
    '55', '48', '72', '151', 'sí']], '🔴 el día, con sus pasos y su pulso');
  PRUEBAS.igual(m.resumenes().map(x => x.replace(c.idJ, '{id}')), ['/v2/summary/sleep/{id}?start_date=2026-11-25&end_date=2026-12-26',
    '/v2/summary/activity/{id}?start_date=2026-11-25&end_date=2026-12-26'], 'pide los dos resúmenes, del 2026-11-25 (su Desde) a mañana');
  /* La fila de `Relojes` quedó al día por el mismo núcleo que `wearable_estado`, y la línea la firma el sistema, no la persona. */
  PRUEBAS.igual([m.filaDe(P426_ROSA[1])[6], m.filaDe(P426_ROSA[1])[7], m.bit('reloj_conectado').map(x => x.slice(0, 4))],
    ['oura', 'conectado', [['Rosa Mena', 'relojes', 'sistema', 'disparador']]], '🔴 Relojes al día, y «Reloj conectado» con actor «relojes»');
  /* La segunda, una hora después, con lo mismo: no agrega ni reescribe. */
  const t1 = m.sueno().map(x => x[18] + '|' + x[19]).sort();
  m.hora.ms += 3600e3;
  const r2 = m.pasada();
  PRUEBAS.igual([r2.sueno.nuevas, r2.sueno.actualizadas, r2.sueno.anuladas, r2.actividad.nuevas, m.sueno().length, m.actividad().length],
    [0, 0, 0, 0, 2, 1], '🔴 la segunda: nada nuevo, nada reescrito, las mismas filas');
  PRUEBAS.igual(m.sueno().map(x => x[18] + '|' + x[19]).sort(), t1, 'y ni Traida ni Actualizada se movieron');
  /* La tercera, con la HRV de una noche cambiada por Junction: se reescribe esa, y `Traida` se conserva. */
  m.datos[c.idJ].sleep[0] = p426Noche(p426Id('d', 1), c.idJ, 'oura', '2026-12-24T11:00:00Z', { average_hrv: 90.1, updated_at: '2026-12-25T16:00:00Z' });
  m.hora.ms += 3600e3;
  const r3 = m.pasada(), f1 = p426Noche_(m, p426Id('d', 1));
  PRUEBAS.igual([r3.sueno.nuevas, r3.sueno.actualizadas, m.sueno().length, f1[15], f1[17], f1[18], f1[19]],
    [0, 1, 2, '90.1', '2026-12-25T16:00:00.000Z', '2026-12-25T15:00:00.000Z', '2026-12-25T17:00:00.000Z'], '🔴 se reescribe la que cambió, con su Traida');
  /* Discriminador: sin buscar el id, la segunda pasada vuelve a agregar las dos noches. */
  const d = p426Parche([['        var at = porId[k];', '        var at = undefined;']]);
  if (d) {
    const dc = p426Conecta(d, P426_ROSA, 'tel-rosa');
    d.datos[dc.idJ] = { sleep: [p426Noche(p426Id('d', 1), dc.idJ, 'oura', '2026-12-24T11:00:00Z'), p426Noche(p426Id('d', 2), dc.idJ, 'oura', '2026-12-25T11:30:00Z')] };
    d.pasada(); d.pasada();
    PRUEBAS.igual(d.sueno().length, 4, 'discriminador: sin el upsert por id, cada pasada duplica');
  }
});

PRUEBAS.caso('🔒 P426 · sólo valores posibles: lo imposible deja la celda vacía, nunca en cero', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Niega: `relojesPosible_`, con los rangos de `relojesSesionSueno_` y `relojesDiaActividad_`. Medido en el Apple simulado el 2026-12-26: pulso
     dormido de 8.028 y 4.154, HRV de −88,57, `stage_asleep_second` nulo con `total` en 0. */
  const m = p426Mundo();
  const c = p426Conecta(m, P426_ROSA, 'tel-rosa');
  m.datos[c.idJ] = {
    sleep: [p426Noche(p426Id('d', 1), c.idJ, 'oura', '2026-12-24T11:00:00Z', { hr_lowest: 8028, hr_average: 4154, hr_resting: 64, average_hrv: -88.57,
              stage_asleep_second: null, total: 0, efficiency: 0 }),
            p426Noche(p426Id('d', 2), c.idJ, 'oura', '2026-12-23T11:00:00Z', { stage_asleep_second: 8 * 3600 + 301, efficiency: 0.913, average_hrv: 170.42 })],
    activity: [p426Dia(p426Id('e', 1), c.idJ, 'oura', '2026-12-24', { steps: -5, calories_active: 25000,
                 heart_rate: { avg_bpm: 250, min_bpm: 10, max_bpm: 400, resting_bpm: null } })] };
  const r = m.pasada();
  PRUEBAS.igual(m.sueno().map(x => [x[4], x[10], x[11], x[12], x[13], x[14], x[15]]).sort(), [
    [p426Id('d', 1), '', '', '', '', '64', ''],
    [p426Id('d', 2), '', '91.3', '45', '55', '52', '170.4']],
    '🔴 pulso de 8.028, HRV negativa, eficiencia 0 y dormido más largo que la cama: vacíos; la eficiencia en fracción, en por ciento');
  PRUEBAS.igual(m.actividad().map(x => x.slice(7, 13)), [['', '', '', '', '', '']], '🔴 pasos negativos y pulsos imposibles: vacíos');
  PRUEBAS.igual(r.descartes, { sueno_pulso_min: 1, sueno_pulso_prom: 1, sueno_hrv: 1, sueno_eficiencia: 1, sueno_dormido: 1, actividad_pasos: 1,
    actividad_calorias: 1, actividad_pulso_prom: 1, actividad_pulso_min: 1, actividad_pulso_max: 1 }, 'cada descarte contado; un nulo no es un descarte');
  const d = p426Parche([['relojesPosible_(x.average_hrv, 1, 300, 1, D, "sueno_hrv")', 'relojesPosible_(x.average_hrv, -1000, 1000, 1, D, "sueno_hrv")']]);
  if (d) {
    const dc = p426Conecta(d, P426_ROSA, 'tel-rosa');
    d.datos[dc.idJ] = { sleep: [p426Noche(p426Id('d', 1), dc.idJ, 'oura', '2026-12-24T11:00:00Z', { average_hrv: -88.57 })] };
    d.pasada();
    PRUEBAS.igual(d.sueno()[0][15], '-88.6', 'discriminador: sin el rango, la HRV negativa llega a la hoja');
  }
  const d2 = p426Parche([['relojesPosible_(x.stage_asleep_second, 0, tope, 0, D, "sueno_dormido")', 'relojesPosible_(x.stage_asleep_second, 0, 86400, 0, D, "sueno_dormido")']]);
  if (d2) {
    const dc = p426Conecta(d2, P426_ROSA, 'tel-rosa');
    d2.datos[dc.idJ] = { sleep: [p426Noche(p426Id('d', 2), dc.idJ, 'oura', '2026-12-23T11:00:00Z', { stage_asleep_second: 8 * 3600 + 301 })] };
    d2.pasada();
    PRUEBAS.igual(d2.sueno()[0][10], '29101', 'discriminador: sin el tope de la cama, duerme más de lo que estuvo acostada');
  }
});

PRUEBAS.caso('P426 · el día del sueño es el de Caracas cuando se levantó, no el que manda Junction', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `relojesSesionSueno_`: `diaFijo_(bedtime_stop)` (ADR 016 y ADR 027, punto 5). `timezone_offset` llega en 0 para alguien de Caracas (medido):
     el `calendar_date` de Junction es el de UTC. Se levantó a las 22:30 del 23 en Caracas, que en UTC ya es el 24. */
  const m = p426Mundo();
  const c = p426Conecta(m, P426_ROSA, 'tel-rosa');
  m.datos[c.idJ] = { sleep: [p426Noche(p426Id('d', 1), c.idJ, 'oura', '2026-12-24T02:30:00Z')] };
  m.pasada();
  PRUEBAS.igual([m.sueno()[0][6], m.sueno()[0][8]], ['2026-12-23', '2026-12-24T02:30:00.000Z'], '🔴 el día es el 23 (Caracas); el Fin, en UTC');
  const d = p426Parche([['  var dia = diaFijo_(new Date(fin));', '  var dia = String(x.calendar_date);']]);
  if (d) {
    const dc = p426Conecta(d, P426_ROSA, 'tel-rosa');
    d.datos[dc.idJ] = { sleep: [p426Noche(p426Id('d', 1), dc.idJ, 'oura', '2026-12-24T02:30:00Z')] };
    d.pasada();
    PRUEBAS.igual(d.sueno()[0][6], '2026-12-24', 'discriminador: con el día de Junction, la noche cae en el 24');
  }
});

PRUEBAS.caso('🔒 P426 · nada de antes del mes que se trae, aunque Junction lo mande', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Niega: el piso de `relojesSesionSueno_` y `relojesDiaActividad_`, que es el `Desde` de su fila (ADR 027, punto 4: un mes antes de la primera
     conexión). Junction filtra por `calendar_date`; acá contesta de más, como si no filtrara. */
  const m = p426Mundo();
  const c = p426Conecta(m, P426_ROSA, 'tel-rosa');
  const todo = { sleep: [p426Noche(p426Id('d', 1), c.idJ, 'oura', '2026-12-24T11:00:00Z'), p426Noche(p426Id('d', 2), c.idJ, 'oura', '2026-11-20T11:00:00Z')],
                 activity: [p426Dia(p426Id('e', 1), c.idJ, 'oura', '2026-11-24'), p426Dia(p426Id('e', 2), c.idJ, 'oura', '2026-11-25')] };
  m.resumen.sleep = (id, q, r) => r(200, { sleep: todo.sleep });
  m.resumen.activity = (id, q, r) => r(200, { activity: todo.activity });
  const r1 = m.pasada();
  PRUEBAS.igual([m.filaDe(P426_ROSA[1])[9], m.sueno().map(x => x[6]), m.actividad().map(x => x[6]), r1.descartes.sueno_antes, r1.descartes.actividad_antes],
    ['2026-11-25', ['2026-12-24'], ['2026-11-25'], 1, 1], '🔴 lo de antes del 2026-11-25 (su Desde) no se guarda');
  /* Un mes y medio después, la ventana empieza 30 días antes de hoy, no en el Desde. */
  m.hora.ms = Date.parse('2027-01-10T15:00:00Z');
  m.junction.pedidos.length = 0;
  m.pasada();
  PRUEBAS.igual(m.resumenes()[0].replace(c.idJ, '{id}'), '/v2/summary/sleep/{id}?start_date=2026-12-11&end_date=2027-01-11', 'después, los últimos 30 días');
  const d = p426Parche([['  if (dia < piso) { relojesContar_(D, "sueno_antes"); return null; }', '']]);
  if (d) {
    const dc = p426Conecta(d, P426_ROSA, 'tel-rosa');
    d.resumen.sleep = (id, q, r) => r(200, { sleep: [p426Noche(p426Id('d', 2), dc.idJ, 'oura', '2026-11-20T11:00:00Z')] });
    d.pasada();
    PRUEBAS.igual(d.sueno().map(x => x[6]), ['2026-11-20'], 'discriminador: sin el piso, entra una noche de antes del consentimiento');
  }
});

PRUEBAS.caso('P426 · lo que dejó de venir queda «no» y no se muestra; si vuelve, «sí»; los bordes, lo desconectado y lo caído no se anulan', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `relojesGuardarDatos_`: una vigente de esa persona, de una marca CONECTADA, con el día adentro de la ventana y sin sus bordes, que no vino.
     Cubre el cambio de cuenta de Junction (ADR 027, punto 9) y la sesión que el fabricante rehízo con otro id. Nunca se borra (R3). */
  const m = p426Mundo();
  const c = p426Conecta(m, P426_ROSA, 'tel-rosa', ['oura', 'garmin']);
  const n1 = p426Noche(p426Id('d', 1), c.idJ, 'oura', '2026-12-24T11:00:00Z'), n2 = p426Noche(p426Id('d', 2), c.idJ, 'oura', '2026-12-23T11:00:00Z');
  const borde = p426Noche(p426Id('d', 3), c.idJ, 'oura', '2026-11-25T11:00:00Z'), g1 = p426Noche(p426Id('d', 4), c.idJ, 'garmin', '2026-12-24T10:00:00Z');
  m.datos[c.idJ] = { sleep: [n1, n2, borde, g1] };
  m.pasada();
  /* Segunda: Junction ya no manda n2 ni el borde, y Rosa desconectó Garmin desde la app del fabricante. */
  m.datos[c.idJ] = { sleep: [n1] };
  m.junction.conexiones[c.idJ] = ['oura'];
  m.hora.ms += 3600e3;
  const r2 = m.pasada();
  const vig = () => m.sueno().map(x => [x[4], x[16]]).sort();
  PRUEBAS.igual([r2.sueno.anuladas, vig()], [1, [[p426Id('d', 1), 'sí'], [p426Id('d', 2), 'no'], [p426Id('d', 3), 'sí'], [p426Id('d', 4), 'sí']]],
    '🔴 n2 pasa a «no»; el borde (su Desde) y lo de Garmin, desconectado, quedan');
  const mis = m.reloj('wearable_mis_datos', P426_ROSA, 'tel-rosa', c.token);
  PRUEBAS.igual(mis.noches.map(n => n.dia), ['2026-12-24', '2026-12-24', '2026-11-25'], '🔴 la persona no ve la anulada');
  /* Tercera: vuelve. */
  m.datos[c.idJ] = { sleep: [n1, n2] };
  m.hora.ms += 3600e3;
  const r3 = m.pasada();
  PRUEBAS.igual([r3.sueno.actualizadas, p426Noche_(m, p426Id('d', 2))[16], m.sueno().length], [1, 'sí', 4], 'si vuelve, «sí» otra vez, sin fila nueva');
  /* Cuarta: la conexión de Oura se cae y Junction no manda nada: de una caída no se sabe si sigue mandando lo de antes, así que no se anula. */
  m.proveedores[c.idJ] = [p426Marca('oura', 'error')];
  m.datos[c.idJ] = { sleep: [] };
  m.hora.ms += 3600e3;
  const r4 = m.pasada();
  PRUEBAS.igual([r4.sueno.anuladas, p426Noche_(m, p426Id('d', 1))[16]], [0, 'sí'], '🔴 con la conexión caída, nada se anula');
  /* Discriminadores, uno por excepción. */
  const conQue = (cambios, paso) => {
    const d = p426Parche(cambios);
    if (!d) return null;
    const dc = p426Conecta(d, P426_ROSA, 'tel-rosa', ['oura', 'garmin']);
    d.datos[dc.idJ] = { sleep: [p426Noche(p426Id('d', 1), dc.idJ, 'oura', '2026-12-24T11:00:00Z'), p426Noche(p426Id('d', 3), dc.idJ, 'oura', '2026-11-25T11:00:00Z'),
                                p426Noche(p426Id('d', 4), dc.idJ, 'garmin', '2026-12-24T10:00:00Z')] };
    d.pasada();
    paso(d, dc);
    d.pasada();
    return d.sueno().map(x => [x[4], x[16]]).sort();
  };
  const sinBordes = conQue([['        if (!(z[6] > lote.desde && z[6] < lote.hasta)) return;', '']], (d, dc) => { d.datos[dc.idJ].sleep = d.datos[dc.idJ].sleep.slice(0, 1).concat(d.datos[dc.idJ].sleep.slice(2)); });
  if (sinBordes) PRUEBAS.igual(sinBordes[1], [p426Id('d', 3), 'no'], 'discriminador: sin respetar los bordes, se anula la del día del Desde');
  const sinListadas = conQue([[' || vino[lote.entorno + "|" + z[4]] || !listadas[z[5]]) return;', ' || vino[lote.entorno + "|" + z[4]]) return;']],
    (d, dc) => { d.datos[dc.idJ].sleep = d.datos[dc.idJ].sleep.slice(0, 2); d.junction.conexiones[dc.idJ] = ['oura']; });
  if (sinListadas) PRUEBAS.igual(sinListadas[2], [p426Id('d', 4), 'no'], 'discriminador: sin mirar las marcas conectadas, se anula lo de Garmin');
  const conCaidas = conQue([['  var marcas = e.conectadas;', '  var marcas = e.marcas.map(function (x) { return x.marca; });']],
    (d, dc) => { d.proveedores[dc.idJ] = [p426Marca('oura', 'error'), p426Marca('garmin')]; d.datos[dc.idJ].sleep = d.datos[dc.idJ].sleep.slice(2); });
  if (conCaidas) PRUEBAS.igual(conCaidas[0], [p426Id('d', 1), 'no'], 'discriminador: contando las caídas, una conexión rota esconde las noches');
});

PRUEBAS.caso('🔒 P426 · una sesión de otra persona no se escribe a nombre de nadie', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Niega dos veces: `relojesSesionSueno_` (un `user_id` que no es el de la persona) y `relojesGuardarDatos_` (un id que ya es de otra fila:
     no cambia de dueño). Ninguna de las dos pasa si Junction contesta bien; si alguna vez no, es dato de salud de otro. */
  const m = p426Mundo();
  const cr = p426Conecta(m, P426_ROSA, 'tel-rosa'), cl = p426Conecta(m, P426_LUIS, 'tel-luis');
  PRUEBAS.cierto(!cr.error && !cl.error, 'los dos conectan · ' + (cr.error || cl.error || ''));
  m.datos[cr.idJ] = { sleep: [p426Noche(p426Id('d', 1), cr.idJ, 'oura', '2026-12-24T11:00:00Z'), p426Noche(p426Id('d', 9), cl.idJ, 'oura', '2026-12-23T11:00:00Z')] };
  m.datos[cl.idJ] = { sleep: [p426Noche(p426Id('d', 1), cl.idJ, 'oura', '2026-12-24T11:00:00Z', { average_hrv: 20 })] };
  const r = m.pasada();
  PRUEBAS.igual([m.sueno().map(x => [x[4], x[1], x[15]]), r.sueno.ajenas, r.descartes.sueno_ajena],
    [[[p426Id('d', 1), P426_ROSA[1], '86.4']], 1, 1], '🔴 la de otro usuario de Junction no entra; la de Luis con el id de Rosa no la pisa');
  const d = p426Parche([['        if (!suya(x)) { cuenta.ajenas++; return; }', '']]);
  if (d) {
    const dr = p426Conecta(d, P426_ROSA, 'tel-rosa'), dl = p426Conecta(d, P426_LUIS, 'tel-luis');
    d.datos[dr.idJ] = { sleep: [p426Noche(p426Id('d', 1), dr.idJ, 'oura', '2026-12-24T11:00:00Z')] };
    d.datos[dl.idJ] = { sleep: [p426Noche(p426Id('d', 1), dl.idJ, 'oura', '2026-12-24T11:00:00Z', { average_hrv: 20 })] };
    d.pasada();
    PRUEBAS.igual(d.sueno().map(x => x[1]), [P426_LUIS[1]], 'discriminador: sin mirar el dueño, la noche de Rosa pasa a ser de Luis');
  }
  const d2 = p426Parche([['  if (x.user_id && String(x.user_id) !== idJ) { relojesContar_(D, "sueno_ajena"); return null; }', '']]);
  if (d2) {
    const dr = p426Conecta(d2, P426_ROSA, 'tel-rosa');
    d2.datos[dr.idJ] = { sleep: [p426Noche(p426Id('d', 9), 'otro-usuario-de-junction', 'oura', '2026-12-23T11:00:00Z')] };
    d2.pasada();
    PRUEBAS.igual(d2.sueno().map(x => x[2]), ['Rosa Mena'], 'discriminador: sin mirar el usuario, la noche de otro queda a nombre de Rosa');
  }
});

PRUEBAS.caso('P426 · una versión más vieja de Junction no pisa la guardada', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `relojesGuardarDatos_`: gana la versión más nueva según `Modificada` (ADR 027, punto 5). */
  const m = p426Mundo();
  const c = p426Conecta(m, P426_ROSA, 'tel-rosa');
  m.datos[c.idJ] = { sleep: [p426Noche(p426Id('d', 1), c.idJ, 'oura', '2026-12-24T11:00:00Z', { updated_at: '2026-12-24T12:00:00Z' })] };
  m.pasada();
  m.datos[c.idJ] = { sleep: [p426Noche(p426Id('d', 1), c.idJ, 'oura', '2026-12-24T11:00:00Z', { updated_at: '2026-12-24T11:59:00Z', average_hrv: 20 })] };
  const r = m.pasada();
  PRUEBAS.igual([r.sueno.viejas, r.sueno.actualizadas, m.sueno()[0][15]], [1, 0, '86.4'], '🔴 la más vieja no se escribe');
  const d = p426Parche([['        if (isFinite(guardada) && isFinite(llega) && llega < guardada) { cuenta.viejas++; return; }', '']]);
  if (d) {
    const dc = p426Conecta(d, P426_ROSA, 'tel-rosa');
    d.datos[dc.idJ] = { sleep: [p426Noche(p426Id('d', 1), dc.idJ, 'oura', '2026-12-24T11:00:00Z', { updated_at: '2026-12-24T12:00:00Z' })] };
    d.pasada();
    d.datos[dc.idJ] = { sleep: [p426Noche(p426Id('d', 1), dc.idJ, 'oura', '2026-12-24T11:00:00Z', { updated_at: '2026-12-24T11:59:00Z', average_hrv: 20 })] };
    d.pasada();
    PRUEBAS.igual(d.sueno()[0][15], '20', 'discriminador: sin comparar la versión, la vieja pisa a la nueva');
  }
});

PRUEBAS.caso('🔒 P426 · a quien está de baja se le desconecta cada marca, y no se le trae nada; si Junction no deja, se reintenta', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Niega y corta: `relojesTraerPersona_` → `nominaPersonaDeBaja_` (por la cédula sola, como `relojesPersona_`) → `relojesCortarBaja_` (ADR 027,
     punto 8). Lo ya traído queda: nunca se borra. */
  const m = p426Mundo();
  const c = p426Conecta(m, P426_ROSA, 'tel-rosa');
  m.datos[c.idJ] = { sleep: [p426Noche(p426Id('d', 1), c.idJ, 'oura', '2026-12-24T11:00:00Z')] };
  m.pasada();
  m.nomina(P426_ROSA[1], 'Baja');
  m.junction.pedidos.length = 0;
  m.datos[c.idJ].sleep.push(p426Noche(p426Id('d', 2), c.idJ, 'oura', '2026-12-25T11:00:00Z'));
  const r = m.pasada();
  const f = m.filaDe(P426_ROSA[1]);
  PRUEBAS.igual([r.bajas, r.cortes, r.fallas, m.junction.de('delete', /^\/v2\/user\//).map(x => x.ruta.replace(c.idJ, '{id}')), m.resumenes().length],
    [1, 1, 0, ['/v2/user/{id}/oura'], 0], '🔴 de baja: un DELETE por marca, y ni un resumen');
  PRUEBAS.igual([f[6], f[7], m.junction.conexiones[c.idJ], m.sueno().map(x => [x[4], x[16]])], ['', 'baja', [], [[p426Id('d', 1), 'sí']]],
    '🔴 la fila queda «baja», sin marcas; lo de antes, intacto; lo nuevo no se trae');
  PRUEBAS.igual(m.bit('reloj_desvinculado').map(x => [x[0], x[1], x[2], x[3], x[4].marca, x[4].origen, x[4].cedula]),
    [['Rosa Mena', 'relojes', 'sistema', 'disparador', 'oura', 'baja', P426_ROSA[1]]], '🔴 «Reloj desconectado» con origen «baja», firmado por el sistema');
  const r2 = m.pasada();
  PRUEBAS.igual([r2.cortes, m.bit('reloj_desvinculado').length, m.junction.de('delete', /^\/v2\/user\//).length], [0, 1, 1], 'la siguiente no repite nada');
  /* Si Junction no deja desconectar, la fila queda como estaba y la pasada siguiente reintenta. */
  const mr = p426Mundo();
  const cr = p426Conecta(mr, P426_ROSA, 'tel-rosa');
  mr.pasada();
  mr.nomina(P426_ROSA[1], 'Baja');
  mr.junction.caido = (ruta, metodo) => metodo === 'delete';
  const rr = mr.pasada();
  PRUEBAS.igual([rr.fallas, mr.filaDe(P426_ROSA[1])[6], mr.filaDe(P426_ROSA[1])[7], mr.bit('reloj_desvinculado').length], [1, 'oura', 'conectado', 0],
    '🔴 con el DELETE caído: la falla se cuenta, la fila sigue con Oura y no hay línea');
  mr.junction.caido = null;
  mr.pasada();
  PRUEBAS.igual([mr.filaDe(P426_ROSA[1])[7], mr.junction.conexiones[cr.idJ], mr.bit('reloj_desvinculado').length], ['baja', [], 1], 'y la siguiente la corta');
  const d = p426Parche([['  if (nominaPersonaDeBaja_(f.empresa, f.cedula)) { res.bajas++; relojesCortarBaja_(q, cfg, f, res); return; }', '']]);
  if (d) {
    const dc = p426Conecta(d, P426_ROSA, 'tel-rosa');
    d.datos[dc.idJ] = { sleep: [p426Noche(p426Id('d', 1), dc.idJ, 'oura', '2026-12-24T11:00:00Z')] };
    d.nomina(P426_ROSA[1], 'Baja');
    d.pasada();
    PRUEBAS.igual([d.sueno().length, d.junction.de('delete', /^\/v2\/user\//).length], [1, 0], 'discriminador: sin mirar la baja, se le sigue trayendo el sueño');
  }
});

PRUEBAS.caso('P426 · los avisos: la conexión caída y el sueño sin permiso, iguales en la hoja, en estado y en mis_datos', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `relojesAvisos_` (una sola derivación, R21): la escribe la pasada en `Avisos` por `relojesPonerAlDia_`, la devuelve `wearable_estado` del
     mismo núcleo y `wearable_mis_datos` de la celda. Junction: `status` es «connected» o «error», y ante un error hay que volver a conectar. */
  const m = p426Mundo();
  const c = p426Conecta(m, P426_ROSA, 'tel-rosa', ['oura', 'garmin']);
  m.proveedores[c.idJ] = [p426Marca('oura', 'error'), p426Marca('garmin', 'connected', 'unavailable')];
  m.pasada();
  const f = m.filaDe(P426_ROSA[1]);
  const esperado = [{ marca: 'garmin', aviso: 'sin_sueno' }, { marca: 'oura', aviso: 'caida' }];
  const e = m.reloj('wearable_estado', P426_ROSA, 'tel-rosa', c.token), mis = m.reloj('wearable_mis_datos', P426_ROSA, 'tel-rosa', c.token);
  PRUEBAS.igual([f[6], f[7], f[13]], ['garmin', 'conectado', 'garmin:sin_sueno,oura:caida'], '🔴 la hoja: Garmin conectado sin permiso del sueño, Oura caído');
  PRUEBAS.igual([e.avisos, mis.avisos, e.marcas.map(x => [x.marca, x.sinSueno])], [esperado, esperado, [['oura', false], ['garmin', true]]],
    '🔴 estado y mis_datos dicen lo mismo que la hoja');
  /* Las dos caídas: «error»; y cuando todo vuelve, sin avisos. */
  m.proveedores[c.idJ] = [p426Marca('oura', 'error'), p426Marca('garmin', 'error', 'available', { error_type: 'token_refresh_failed' })];
  m.pasada();
  PRUEBAS.igual([m.filaDe(P426_ROSA[1])[7], m.filaDe(P426_ROSA[1])[13]], ['error', 'garmin:caida,oura:caida'], '🔴 las dos caídas: «error»');
  delete m.proveedores[c.idJ];
  m.pasada();
  PRUEBAS.igual([m.filaDe(P426_ROSA[1])[7], m.filaDe(P426_ROSA[1])[13], m.reloj('wearable_mis_datos', P426_ROSA, 'tel-rosa', c.token).avisos],
    ['conectado', '', []], 'todo bien: sin avisos');
  const d = p426Parche([['    if (m.estado !== "connected" || m.conError) out.push({ marca: m.marca, aviso: "caida" });',
                         '    if (m.conError) out.push({ marca: m.marca, aviso: "caida" });']]);
  if (d) {
    const dc = p426Conecta(d, P426_ROSA, 'tel-rosa');
    d.proveedores[dc.idJ] = [p426Marca('oura', 'error')];
    d.pasada();
    PRUEBAS.igual([d.filaDe(P426_ROSA[1])[7], d.filaDe(P426_ROSA[1])[13]], ['sin_conectar', ''], 'discriminador: mirando sólo `error_details`, la caída no se ve');
  }
});

PRUEBAS.caso('🔒 P426 · mis_datos devuelve las noches vigentes de la persona, de los últimos 30 días, y nada de otra', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Concede: `accionRelojMisDatos` → `relojesNochesDe_`, con la empresa y la cédula de la SESIÓN (`relojesPersona_`). Sólo lee. */
  const m = p426Mundo();
  const cr = p426Conecta(m, P426_ROSA, 'tel-rosa'), cl = p426Conecta(m, P426_LUIS, 'tel-luis');
  m.datos[cr.idJ] = { sleep: [p426Noche(p426Id('d', 1), cr.idJ, 'oura', '2026-12-24T11:00:00Z'), p426Noche(p426Id('d', 2), cr.idJ, 'oura', '2026-12-25T11:30:00Z')] };
  m.datos[cl.idJ] = { sleep: [p426Noche(p426Id('d', 7), cl.idJ, 'oura', '2026-12-24T10:00:00Z', { average_hrv: 33.3 })] };
  m.pasada();
  const misR = m.reloj('wearable_mis_datos', P426_ROSA, 'tel-rosa', cr.token), misL = m.reloj('wearable_mis_datos', P426_LUIS, 'tel-luis', cl.token);
  PRUEBAS.igual(misR.noches, [
    { dia: '2026-12-25', inicio: '2026-12-25T03:30:00.000Z', fin: '2026-12-25T11:30:00.000Z', marca: 'oura', tipo: 'long_sleep', dormido: 26000, eficiencia: 88,
      pulsoMin: 45, pulsoProm: 55, pulsoReposo: 52, hrv: 86.4 },
    { dia: '2026-12-24', inicio: '2026-12-24T03:00:00.000Z', fin: '2026-12-24T11:00:00.000Z', marca: 'oura', tipo: 'long_sleep', dormido: 26000, eficiencia: 88,
      pulsoMin: 45, pulsoProm: 55, pulsoReposo: 52, hrv: 86.4 }], '🔴 las dos de Rosa, la más nueva primero, con números');
  PRUEBAS.igual(misL.noches.map(n => n.hrv), [33.3], '🔴 Luis ve sólo la suya');
  const largo = JSON.stringify(misR);
  PRUEBAS.igual([largo.indexOf(p426Id('d', 1)), largo.indexOf(cr.idJ), largo.indexOf('apto')], [-1, -1, -1], 'sin ids de Junction, y nada de «apto» (R2)');
  /* Un mes después, sin pasadas: nada de hace más de 30 días. */
  m.hora.ms = Date.parse('2027-01-30T15:00:00Z');
  PRUEBAS.igual(m.reloj('wearable_mis_datos', P426_ROSA, 'tel-rosa', cr.token).noches, [], 'lo de hace más de 30 días no viaja');
  /* Sin fila en `Relojes`: lista vacía, y sin crear la hoja. */
  const m0 = p426Mundo();
  const s0 = m0.entrar(P426_ROSA, 'tel-rosa');
  PRUEBAS.igual([m0.reloj('wearable_mis_datos', P426_ROSA, 'tel-rosa', s0.token).noches, !!m0.env.__libro.getSheetByName('Sueño')], [[], false], 'sin reloj: nada, y no crea la hoja');
  /* P427 · `relojesActividadDe_` copia la línea del filtro: el parche se ata a la de las noches por el renglón que sigue. */
  const d = p426Parche([['    if (x[3] !== entorno || x[1] !== c || norm(x[0]) !== e || norm(x[L - 4]) !== "si" || !(x[6] >= corte)) return;\n    out.push({ dia: x[6], inicio: x[7]',
                         '    if (x[3] !== entorno || norm(x[0]) !== e || norm(x[L - 4]) !== "si" || !(x[6] >= corte)) return;\n    out.push({ dia: x[6], inicio: x[7]']]);
  if (d) {
    const dr = p426Conecta(d, P426_ROSA, 'tel-rosa'), dl = p426Conecta(d, P426_LUIS, 'tel-luis');
    d.datos[dl.idJ] = { sleep: [p426Noche(p426Id('d', 7), dl.idJ, 'oura', '2026-12-24T10:00:00Z', { average_hrv: 33.3 })] };
    d.pasada();
    PRUEBAS.igual(d.reloj('wearable_mis_datos', P426_ROSA, 'tel-rosa', dr.token).noches.map(n => n.hrv), [33.3], 'discriminador: sin la cédula, Rosa ve la noche de Luis');
  }
});

PRUEBAS.caso('🔒 P426 · la salud sin token dice sólo cuándo pasó y cómo terminó; las tareas piden el token, y el disparador es uno', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `mantSalud` (sin token: viaja en el rechazo) publica `relojesUltimaPasada`, que escribe `relojesTraer_` con la hora y «ok», «con fallas»,
     «incompleta» o «sin clave»: nada de cantidades ni de personas. `relojes_triggers` y `relojes_traer` van por `accionMantenimiento`, con token. */
  const m = p426Mundo();
  PRUEBAS.igual(m.salud().relojesUltimaPasada, null, 'antes de la primera pasada, nada');
  const c = p426Conecta(m, P426_ROSA, 'tel-rosa');
  m.datos[c.idJ] = { sleep: [p426Noche(p426Id('d', 1), c.idJ, 'oura', '2026-12-24T11:00:00Z')] };
  m.pasada();
  const s = m.salud();
  PRUEBAS.cierto(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2} · ok$/.test(String(s.relojesUltimaPasada)), '🔴 la hora y «ok», nada más · ' + s.relojesUltimaPasada);
  PRUEBAS.igual([JSON.stringify(s).indexOf(P426_ROSA[1]), JSON.stringify(s).indexOf(c.idJ)], [-1, -1], 'sin la cédula ni el usuario de Junction');
  const triggers = () => m.env.ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'relojesTraerPorReloj').map(t => t.__cadaMin);
  const sinToken = JSON.parse(m.a.accionMantenimiento({ token: 'malo', tarea: 'relojes_triggers', accion: 'activar', _post: true }).getContent());
  const sinToken2 = JSON.parse(m.a.accionMantenimiento({ token: 'malo', tarea: 'relojes_traer', _post: true }).getContent());
  PRUEBAS.igual([sinToken.ok, sinToken2.ok, triggers(), !!sinToken.r, !!sinToken2.r], [false, false, [], false, false], '🔴 sin token: ni disparador ni pasada');
  const a1 = m.tarea('relojes_triggers', { accion: 'activar' }), a2 = m.tarea('relojes_triggers', { accion: 'activar' });
  PRUEBAS.igual([a1.ok, a1.r.hecho, a1.r.hojas, a2.r.hecho, triggers()], [true, 'reloj cada hora', ['Relojes', 'Sueño', 'Actividad'], 'ya estaba', [60]],
    '🔴 activar dos veces: un solo disparador, por hora');
  const cab = n => { const sh = m.env.__libro.getSheetByName(n); return sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]; };
  PRUEBAS.igual([cab('Sueño'), cab('Actividad')], [P426_SUENO_HEAD, P426_ACTIVIDAD_HEAD], 'las hojas, con su encabezado');
  const t = m.tarea('relojes_traer');
  PRUEBAS.igual([t.ok, t.r.personas, t.r.sueno.nuevas], [true, 1, 0], 'relojes_traer corre una pasada');
  const q = m.tarea('relojes_triggers', { accion: 'desactivar' });
  PRUEBAS.igual([q.r.quitados, triggers()], [1, []], 'desactivar lo quita');
  /* `documentar_ch` encuentra las tres hojas y les pone nota a cada columna (R15: quién lee lo que se escribe). */
  const doc = m.tarea('documentar_ch').r;
  const deEstas = x => /^(Relojes|Sueño|Actividad) /.test(x);
  PRUEBAS.igual([doc.sinHoja.filter(n => ['Relojes', 'Sueño', 'Actividad'].indexOf(n) >= 0), doc.sinColumna.filter(deEstas)], [[], []], '🔴 cada columna documentada');
  const nota = m.env.__libro.getSheetByName('Sueño').getRange(1, 1).getNote();
  PRUEBAS.cierto(/No dice si alguien está apto/.test(nota) && !/\b(vos|tenés|podés|querés)\b/.test(nota), 'la nota de la hoja: sin «apto» (R2) y sin voseo (R1)');
  const d = p426Parche([['    anotar(!terminada || res.fallas ? "con fallas" : res.pendientes ? "incompleta" : "ok");', '    anotar("ok · " + res.personas + " personas");']]);
  if (d) { d.pasada(); PRUEBAS.cierto(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2} · ok$/.test(String(d.salud().relojesUltimaPasada)), 'discriminador: con cantidades, la salud ya no es sólo la hora'); }
  const d2 = p426Parche([['  if (relojesTriggersEstado_().length) return "ya estaba";', '']]);
  if (d2) {
    d2.tarea('relojes_triggers', { accion: 'activar' }); d2.tarea('relojes_triggers', { accion: 'activar' });
    PRUEBAS.igual(d2.env.ScriptApp.getProjectTriggers().filter(x => x.getHandlerFunction() === 'relojesTraerPorReloj').length, 2, 'discriminador: sin mirar, dos disparadores');
  }
});

PRUEBAS.caso('P426 · si no alcanza el tiempo, lo que falta queda para la pasada siguiente, que arranca por ahí', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `relojesTraer_`: el presupuesto (`RELOJES_PASADA_MS`, tres minutos) y `relojes_siguiente`, el número opaco de la primera persona que no entró. */
  const m = p426Mundo();
  const cr = p426Conecta(m, P426_ROSA, 'tel-rosa'), cl = p426Conecta(m, P426_LUIS, 'tel-luis');
  const idsCliente = [m.filaDe(P426_ROSA[1])[5], m.filaDe(P426_LUIS[1])[5]];
  m.paso = 5 * 60e3;   // cada persona tarda cinco minutos: entra una por pasada
  m.junction.pedidos.length = 0;
  const r1 = m.pasada();
  const quien = () => m.resumenes().map(x => (x.indexOf(cr.idJ) >= 0 ? 'rosa' : x.indexOf(cl.idJ) >= 0 ? 'luis' : '?'));
  PRUEBAS.igual([r1.personas, r1.pendientes, quien(), m.propiedades.relojes_siguiente === idsCliente[1], r1.ms], [1, 1, ['rosa', 'rosa'], true, 5 * 60e3],
    '🔴 la primera: Rosa entra, Luis queda anotado');
  PRUEBAS.cierto(/ · incompleta$/.test(String(m.salud().relojesUltimaPasada)), 'la salud dice «incompleta»');
  m.junction.pedidos.length = 0;
  const r2 = m.pasada();
  PRUEBAS.igual([r2.personas, r2.pendientes, quien(), m.propiedades.relojes_siguiente === idsCliente[0]], [1, 1, ['luis', 'luis'], true],
    '🔴 la segunda arranca por Luis');
  m.paso = 0;
  const r3 = m.pasada();
  PRUEBAS.igual([r3.personas, r3.pendientes, m.propiedades.relojes_siguiente], [2, 0, undefined], 'con tiempo, entran los dos y se borra la marca');
  const d = p426Parche([['    if (corte >= 0 && filas[corte].idCliente) pr.setProperty("relojes_siguiente", filas[corte].idCliente);', '    if (false) {}']]);
  if (d) {
    const dr = p426Conecta(d, P426_ROSA, 'tel-rosa'); p426Conecta(d, P426_LUIS, 'tel-luis');
    d.paso = 5 * 60e3; d.pasada(); d.junction.pedidos.length = 0; d.pasada();
    PRUEBAS.cierto(d.resumenes().every(x => x.indexOf(dr.idJ) >= 0), 'discriminador: sin anotar dónde cortó, Luis no entra nunca');
  }
});

PRUEBAS.caso('P426 · dos pasadas a la vez: la segunda se saltea; sin la hoja no crea nada; sin clave no sale; y el disparador no lanza', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `relojesTraer_`: el cerrojo `relojes_pasada` del caché, la hoja `Relojes` leída sin crearla, y `relojesTraerPorReloj`, que atrapa todo (un
     disparador que lanza le manda un correo de error al dueño del proyecto). */
  const m = p426Mundo();
  const c = p426Conecta(m, P426_ROSA, 'tel-rosa');
  m.env.CacheService.getScriptCache().put('relojes_pasada', '1', 420);
  m.junction.pedidos.length = 0;
  const r1 = m.pasada();
  PRUEBAS.igual([r1.saltada, m.junction.pedidos.length, m.env.CacheService.getScriptCache().get('relojes_pasada')], ['en_curso', 0, '1'],
    '🔴 con otra en curso: no hace nada, y no le saca el cerrojo');
  m.env.CacheService.getScriptCache().remove('relojes_pasada');
  const r2 = m.pasada();
  PRUEBAS.igual([r2.personas, m.env.CacheService.getScriptCache().get('relojes_pasada')], [1, null], 'sola: corre, y suelta el cerrojo al terminar');
  const m0 = p426Mundo();
  const r0 = m0.pasada();
  PRUEBAS.igual([r0.sinHoja, ['Relojes', 'Sueño', 'Actividad'].map(n => !!m0.env.__libro.getSheetByName(n)), m0.junction.pedidos.length],
    [true, [false, false, false], 0], '🔴 sin la hoja Relojes: no crea ninguna hoja ni llama a Junction');
  const ms = p426Mundo({ sinClave: true });
  const rs = ms.pasada();
  PRUEBAS.igual([rs.ok, rs.causa, / · sin clave$/.test(String(ms.salud().relojesUltimaPasada))], [false, 'sin_clave', true], 'sin clave: no sale, y la salud lo dice');
  const ROTO = [['function relojesTraer_() {\n  var t0 = Date.now()', 'function relojesTraer_() {\n  throw new TypeError("roto");\n  var t0 = Date.now()']];
  const dl = p426Parche(ROTO);
  if (dl) {
    let lanzo = false, rr = null;
    try { rr = dl.pasada(); } catch (e) { lanzo = true; }
    PRUEBAS.igual([lanzo, rr && rr.causa, /PASADA relojesTraer_ · TypeError · http 0$/.test(String(dl.salud().relojesUltimoError))], [false, 'excepcion', true],
      '🔴 con una excepción adentro: no lanza, y la falla queda anotada');
  }
  const dl2 = p426Parche(ROTO.concat([['function relojesTraerPorReloj() {\n  try { return relojesTraer_(); }', 'function relojesTraerPorReloj() {\n  return relojesTraer_();\n  try {}']]));
  if (dl2) { let lanzo = false; try { dl2.pasada(); } catch (e) { lanzo = true; } PRUEBAS.cierto(lanzo, 'discriminador: sin el try, el disparador lanza'); }
  /* Una excepción ADENTRO de la pasada, ya con el cerrojo puesto: el `finally` lo suelta, y la salud dice «con fallas», no «ok». */
  const ADENTRO = [['    var alias = construirAlias(), lotes = { sueno: [], actividad: [] };',
                    '    var alias = construirAlias(), lotes = { sueno: [], actividad: [] };\n    throw new TypeError("roto adentro");']];
  const da = p426Parche(ADENTRO);
  if (da) {
    p426Conecta(da, P426_ROSA, 'tel-rosa');
    const ra = da.pasada();
    PRUEBAS.igual([ra && ra.causa, / · con fallas$/.test(String(da.salud().relojesUltimaPasada)), da.env.CacheService.getScriptCache().get('relojes_pasada')],
      ['excepcion', true, null], '🔴 con una excepción adentro: «con fallas», y el cerrojo suelto');
  }
  const da2 = p426Parche(ADENTRO.concat([['    anotar(!terminada || res.fallas ? "con fallas" : res.pendientes ? "incompleta" : "ok");',
                                         '    anotar(res.fallas ? "con fallas" : res.pendientes ? "incompleta" : "ok");']]));
  if (da2) {
    p426Conecta(da2, P426_ROSA, 'tel-rosa'); da2.pasada();
    PRUEBAS.cierto(/ · ok$/.test(String(da2.salud().relojesUltimaPasada)), 'discriminador: sin `terminada`, la salud dice «ok» de una pasada que no terminó');
  }
  PRUEBAS.cierto(c.idJ.length > 0, 'Rosa tenía usuario');
});

PRUEBAS.caso('P426 · si Junction no contesta o contesta otra cosa, no se anula nada y la falla se anota sin el usuario', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `relojesTraerPersona_`: sin una lista en la respuesta no hay lote, así que `relojesGuardarDatos_` no puede anular; con otra clave al lado
     (páginas, un cursor), lo que no vino puede estar en la siguiente y tampoco se anula (`parcial`). */
  const m = p426Mundo();
  const c = p426Conecta(m, P426_ROSA, 'tel-rosa');
  m.datos[c.idJ] = { sleep: [p426Noche(p426Id('d', 1), c.idJ, 'oura', '2026-12-24T11:00:00Z'), p426Noche(p426Id('d', 2), c.idJ, 'oura', '2026-12-23T11:00:00Z')],
                     activity: [p426Dia(p426Id('e', 1), c.idJ, 'oura', '2026-12-24')] };
  m.pasada();
  const vig = () => m.sueno().map(x => x[16]).join(',');
  m.junction.caido = ruta => /^\/v2\/summary\/sleep\//.test(ruta);
  const r1 = m.pasada();
  PRUEBAS.igual([r1.fallas, vig(), r1.actividad.nuevas + r1.actividad.actualizadas, m.actividad().length], [1, 'sí,sí', 0, 1], '🔴 el sueño caído: nada anulado; la actividad, igual');
  const err = String(m.salud().relojesUltimoError);
  PRUEBAS.igual([/GET \/v2\/summary\/sleep\/\{id\} · http 503$/.test(err), err.indexOf(c.idJ), / · con fallas$/.test(String(m.salud().relojesUltimaPasada))],
    [true, -1, true], 'la falla, con la plantilla y sin el usuario; la pasada, «con fallas»');
  m.junction.caido = null;
  m.resumen.sleep = (id, q, r) => r(200, { sleep: null });
  const r2 = m.pasada();
  PRUEBAS.igual([r2.fallas, vig()], [1, 'sí,sí'], 'una respuesta sin lista: falla, nada anulado');
  m.resumen.sleep = (id, q, r) => r(200, { sleep: [m.datos[c.idJ].sleep[0]], next_cursor: 'pagina-2' });
  const r3 = m.pasada();
  PRUEBAS.igual([r3.fallas, r3.sueno.anuladas, vig()], [0, 0, 'sí,sí'], '🔴 con un cursor al lado: lo que no vino no se anula');
  m.junction.caido = ruta => /^\/v2\/user\/providers\//.test(ruta);
  m.junction.pedidos.length = 0;
  const r4 = m.pasada();
  PRUEBAS.igual([r4.fallas, m.resumenes().length], [1, 0], 'sin las conexiones, ni se preguntan los resúmenes');
  const d = p426Parche([['marcas: parcial ? [] : marcas,', 'marcas: marcas,']]);
  if (d) {
    const dc = p426Conecta(d, P426_ROSA, 'tel-rosa');
    d.datos[dc.idJ] = { sleep: [p426Noche(p426Id('d', 1), dc.idJ, 'oura', '2026-12-24T11:00:00Z'), p426Noche(p426Id('d', 2), dc.idJ, 'oura', '2026-12-23T11:00:00Z')] };
    d.pasada();
    d.resumen.sleep = (id, q, r) => r(200, { sleep: [d.datos[dc.idJ].sleep[0]], next_cursor: 'pagina-2' });
    d.pasada();
    PRUEBAS.igual(d.sueno().map(x => x[16]).sort(), ['no', 'sí'], 'discriminador: sin mirar el cursor, la de la página siguiente queda anulada');
  }
});

PRUEBAS.caso('P426 · con el candado ocupado no se escribe, y si otra pasada agregó filas en el medio, se vuelve a leer', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `relojesGuardarDatos_`: lee afuera del candado y, adentro, si la hoja creció, lee de nuevo. Sin candado no escribe: dos pasadas a la vez
     agregarían la misma noche dos veces. El emulador toma el candado siempre: un parche lo hace fallar con `P425_FALLA.candado`, y otro mete
     una escritura en el medio con `P426_ENTRE`. */
  const OCUPADO = [['    if (!tomado) return { ocupado: true };\n    if (sh.getLastRow() !== leido.ultima) leido = leer();',
                    '    if (!tomado || P425_FALLA.candado) return { ocupado: true };\n    if (sh.getLastRow() !== leido.ultima) leido = leer();']];
  const m = p426Parche(OCUPADO);
  if (m) {
    const c = p426Conecta(m, P426_ROSA, 'tel-rosa');
    m.datos[c.idJ] = { sleep: [p426Noche(p426Id('d', 1), c.idJ, 'oura', '2026-12-24T11:00:00Z')] };
    m.env.P425_FALLA.candado = true;
    const r = m.pasada();
    /* Las dos hojas: la actividad vino vacía, pero una lista vacía también puede anular, así que también necesita el candado. */
    PRUEBAS.igual([r.sueno.ocupado, r.actividad.ocupado, r.fallas, m.sueno().length], [true, true, 2, 0], '🔴 ocupado: no escribe y lo cuenta como falla, en cada hoja');
    m.env.P425_FALLA.candado = false;
    m.pasada();
    PRUEBAS.igual(m.sueno().length, 1, 'libre: escribe');
  }
  const ENTRE = [['  var leido = leer();', '  var leido = leer();\n  if (P426_ENTRE.f) { P426_ENTRE.f(sh); P426_ENTRE.f = null; }']];
  const otra = (mm, idJ) => sh => {
    const f = new Array(20).fill('');
    f[0] = 'Helitec'; f[1] = P426_ROSA[1]; f[2] = 'Rosa Mena'; f[3] = 'sandbox'; f[4] = p426Id('d', 1); f[5] = 'oura'; f[6] = '2026-12-24';
    f[16] = 'sí'; f[17] = '2026-12-24T11:00:00.000Z'; f[18] = '2026-12-25T14:00:00.000Z'; f[19] = '2026-12-25T14:00:00.000Z';
    sh.appendRow(f);
  };
  const conEntre = cambios => {
    const mm = p426Parche(cambios, { antesDeCargar: env => { env.P426_ENTRE = { f: null }; } });
    if (!mm) return null;
    const c = p426Conecta(mm, P426_ROSA, 'tel-rosa');
    mm.datos[c.idJ] = { sleep: [p426Noche(p426Id('d', 1), c.idJ, 'oura', '2026-12-24T11:00:00Z')] };
    mm.tarea('relojes_triggers', { accion: 'activar' });   // la hoja existe antes de la pasada
    mm.env.P426_ENTRE.f = otra(mm, c.idJ);
    mm.pasada();
    return mm.sueno().filter(x => String(x[4]) === p426Id('d', 1)).length;
  };
  const conRelectura = conEntre(ENTRE);
  if (conRelectura !== null) PRUEBAS.igual(conRelectura, 1, '🔴 la otra pasada la agregó en el medio: se ve al releer, y no se duplica');
  const sinRelectura = conEntre(ENTRE.concat([['    if (sh.getLastRow() !== leido.ultima) leido = leer();', '']]));
  if (sinRelectura !== null) PRUEBAS.igual(sinRelectura, 2, 'discriminador: sin releer adentro del candado, la misma noche queda dos veces');
});

/* ── Los hallazgos del verificador de P426 (2026-12-26) ── */
/* Las líneas `reloj_*` de la bitácora: [acción, marca, origen, rol]; con `sujeto`, sólo las de esa persona. */
function p426Lineas(m, sujeto) {
  return m.hoja('Bitácora').filter(f => /^reloj_/.test(String(f[2])) && (!sujeto || String(f[3]) === sujeto)).map(f => {
    const d = JSON.parse(f[12]).detalle; return [String(f[2]), d.marca, d.origen || '', String(f[5])];
  });
}
/* Hace fallar el candado de `relojesCambiar_` en la llamada que diga `P426_FALLA.candado` (el emulador lo toma siempre). */
const P426_CANDADO = [['    if (!tomado) return { ocupado: true };\n    var v = sh.getDataRange().getValues(), n = 0, actual = null;',
                       '    if (!tomado || (P426_FALLA.candado && P426_FALLA.candado())) return { ocupado: true };\n    var v = sh.getDataRange().getValues(), n = 0, actual = null;']];
const P426_CON_FALLA = { antesDeCargar: env => { env.P426_FALLA = { candado: null }; } };
const P426_REGLA_VIEJA = [['      if (tiene.indexOf(m) < 0) {\n        if (e.conectadas.indexOf(m) < 0 || vistas.indexOf(m) >= 0) return;',
                           '      if (tiene.indexOf(m) < 0) {\n        return;']];

PRUEBAS.caso('P426 · el corte por baja anota lo que cortó, aunque la fila no esté al día o no se pueda escribir (verificador, hallazgo 1)', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `relojesCortarBaja_`: las líneas salen de `cortadas` (lo que Junction desconectó) mirando la fila del candado; con el candado ocupado van igual,
     con la fila que dejó `relojesPonerAlDia_` (como en `accionRelojDesvincular`), y la falla se cuenta. Una marca que Junction listaba conectada
     y ninguna fila tenía se anota «conectado» y después «baja». El DELETE solo no prueba nada: Junction contesta 200 también por una marca que no
     estaba (medido el 2026-12-26, y así lo hace el Junction falso). */
  const falla = (m, cual) => { let n = 0; m.env.P426_FALLA.candado = () => (++n === cual); };
  const porMarca = (m, marca) => p426Lineas(m, P426_ROSA[0]).filter(x => x[1] === marca && x[0] !== 'reloj_vinculo_pedido');   // Luis también tiene Oura
  // A · el candado ocupado sólo al escribir el corte (2ª llamada de la pasada; la 1ª es la de `relojesPonerAlDia_`)
  const correrA = cambios => {
    const m = p426Parche(P426_CANDADO.concat(cambios || []), P426_CON_FALLA);
    if (!m) return null;
    p426Conecta(m, P426_ROSA, 'tel-rosa');
    m.pasada();
    m.nomina(P426_ROSA[1], 'Baja');
    falla(m, 2);
    const r = m.pasada();
    m.env.P426_FALLA.candado = null;
    return { r, m, oura: porMarca(m, 'oura') };
  };
  const a = correrA();
  if (a) {
    PRUEBAS.igual([a.r.cortes, a.r.fallas, a.oura, / · con fallas$/.test(String(a.m.salud().relojesUltimaPasada))],
      [1, 1, [['reloj_conectado', 'oura', '', 'sistema'], ['reloj_desvinculado', 'oura', 'baja', 'sistema']], true],
      '🔴 A · con el candado ocupado al escribir el corte: la línea «baja» queda igual, la falla se cuenta y la salud lo dice');
    a.m.hora.ms += 3600e3; a.m.pasada();
    PRUEBAS.igual(porMarca(a.m, 'oura').map(x => x[2]), ['', 'baja', 'fabricante'],
      'A · la pasada siguiente encuentra la fila vieja y anota la misma desconexión otra vez, como del fabricante: la línea de más que se acepta');
  }
  const da = correrA([['  if (g.ocupado || otra) {\n    if (g.ocupado)', '  if (false) {\n    if (g.ocupado)']]);
  if (da) PRUEBAS.igual(da.oura.filter(x => x[0] === 'reloj_desvinculado'), [], 'discriminador A: sin escribirlas afuera, el corte no deja ninguna línea');
  // B · el candado ocupado sólo al poner la fila al día, con Garmin conectado en Junction y sin anotar
  const correrB = cambios => {
    const m = p426Parche(P426_CANDADO.concat(cambios || []), P426_CON_FALLA);
    if (!m) return null;
    const c = p426Conecta(m, P426_ROSA, 'tel-rosa');
    m.pasada();
    m.junction.conectar(c.idJ, 'garmin');
    m.nomina(P426_ROSA[1], 'Baja');
    falla(m, 1);
    const r = m.pasada();
    m.env.P426_FALLA.candado = null;
    return { r, m, c };
  };
  const b = correrB();
  if (b) {
    PRUEBAS.igual([b.r.cortes, (b.m.junction.conexiones[b.c.idJ] || []).length, porMarca(b.m, 'garmin'), porMarca(b.m, 'oura')],
      [2, 0, [['reloj_conectado', 'garmin', '', 'sistema'], ['reloj_desvinculado', 'garmin', 'baja', 'sistema']],
       [['reloj_conectado', 'oura', '', 'sistema'], ['reloj_desvinculado', 'oura', 'baja', 'sistema']]],
      '🔴 B · Garmin, que la fila nunca tuvo: «conectado» y «baja»; Oura, «baja»');
  }
  const db = correrB(P426_REGLA_VIEJA);
  if (db) PRUEBAS.igual(porMarca(db.m, 'garmin'), [], 'discriminador B: mirando sólo la fila, Garmin se corta sin ninguna línea');
  // C · sin parches: Rosa, de baja con la sesión abierta, desconecta Oura mientras la pasada atiende a Luis
  const correrC = cambios => {
    const m = cambios ? p426Parche(cambios) : p426Mundo();
    if (!m) return null;
    p426Conecta(m, P426_LUIS, 'tel-luis');
    const c = p426Conecta(m, P426_ROSA, 'tel-rosa');
    m.pasada();
    m.junction.conectar(c.idJ, 'garmin');
    m.nomina(P426_ROSA[1], 'Baja');
    let hecho = null;
    m.junction.alResponder = () => { hecho = m.reloj('wearable_desvincular', P426_ROSA, 'tel-rosa', c.token, { marca: 'oura' }); };
    m.hora.ms += 3600e3;
    const r = m.pasada();
    return { r, m, hecho };
  };
  const cc = correrC();
  PRUEBAS.igual([cc.hecho && cc.hecho.desvinculado, cc.r.cortes, cc.m.filaDe(P426_ROSA[1])[7], porMarca(cc.m, 'oura'), porMarca(cc.m, 'garmin')],
    [true, 1, 'baja', [['reloj_conectado', 'oura', '', 'sistema'], ['reloj_desvinculado', 'oura', 'persona', 'persona']],
     [['reloj_conectado', 'garmin', '', 'sistema'], ['reloj_desvinculado', 'garmin', 'baja', 'sistema']]],
    '🔴 C · Oura, desconectada por ella; Garmin, cortada por la baja con sus dos líneas');
  const dc = correrC(P426_REGLA_VIEJA);
  if (dc) PRUEBAS.igual(porMarca(dc.m, 'garmin'), [], 'discriminador C: mirando sólo la fila, Garmin no aparece');
  // D · Rosa desconecta Oura DESPUÉS de que la pasada le preguntó a Junction por ella y antes del DELETE: ese DELETE es sobre nada
  const correrD = cambios => {
    const m = cambios ? p426Parche(cambios) : p426Mundo();
    if (!m) return null;
    const c = p426Conecta(m, P426_ROSA, 'tel-rosa');
    m.pasada();
    m.junction.conectar(c.idJ, 'garmin');
    m.nomina(P426_ROSA[1], 'Baja');
    m.junction.alResponder = (metodo, ruta) => { if (metodo === 'get') m.reloj('wearable_desvincular', P426_ROSA, 'tel-rosa', c.token, { marca: 'oura' }); };
    m.hora.ms += 3600e3;
    const r = m.pasada();
    return { r, m };
  };
  const dd = correrD();
  PRUEBAS.igual([dd.r.cortes, porMarca(dd.m, 'oura'), porMarca(dd.m, 'garmin')],
    [2, [['reloj_conectado', 'oura', '', 'sistema'], ['reloj_desvinculado', 'oura', 'persona', 'persona']],
     [['reloj_conectado', 'garmin', '', 'sistema'], ['reloj_desvinculado', 'garmin', 'baja', 'sistema']]],
    '🔴 D · la respuesta vieja de Junction no le inventa a Oura un «conectado» y un «baja» después de la desconexión de ella');
  const ddd = correrD([['        if (e.conectadas.indexOf(m) < 0 || vistas.indexOf(m) >= 0) return;', '        if (e.conectadas.indexOf(m) < 0) return;']]);
  if (ddd) PRUEBAS.cierto(porMarca(ddd.m, 'oura').some(x => x[2] === 'baja'), 'discriminador D: sin mirar las filas vistas, Oura queda «cortada por la baja» después de que ella la desconectó');
});

PRUEBAS.caso('🔒 P426 · relojes_fallos, que sale sin token, sube una vez por pasada y no una por persona (verificador, hallazgo 2)', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `relojesAnotarFalla_(…, pasada)`: con el resultado de la pasada, sube `relojes_fallos` la primera vez y nada más. Sin eso, mirarlo antes y después
     de una caída de Junction decía cuántas personas tienen reloj. `m.salud()` lo lee como cualquiera: del rechazo de un token malo. */
  const correr = cambios => {
    const m = cambios ? p426Parche(cambios) : p426Mundo();
    if (!m) return null;
    p426Conecta(m, P426_ROSA, 'tel-rosa'); p426Conecta(m, P426_LUIS, 'tel-luis');
    m.junction.caido = () => true;
    const antes = m.salud().relojesFallos;
    m.pasada();
    const d1 = m.salud().relojesFallos - antes;
    m.hora.ms += 3600e3; m.pasada();
    return [d1, m.salud().relojesFallos - antes];
  };
  PRUEBAS.igual(correr(), [1, 2], '🔴 dos personas y Junction caído: uno por pasada');
  const d = correr([['    if (!pasada || !pasada.falloContado) pr.setProperty(', '    if (true) pr.setProperty(']]);
  if (d) PRUEBAS.igual(d, [2, 4], 'discriminador: contando cada falla, el número dice cuántas personas tienen reloj');
});

PRUEBAS.caso('P426 · desconectar con la pasada en el medio no pierde la línea de la persona (verificador, hallazgo 3)', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `accionRelojDesvincular` anota a la persona si la marca estaba en la fila que leyó ANTES del DELETE, aunque al escribir ya no esté: la pasada
     pudo verla ausente en Junction en el medio y anotarla como del fabricante. Esa línea queda de más; la de la persona no se pierde. */
  const correr = cambios => {
    const m = cambios ? p426Parche(cambios) : p426Mundo();
    if (!m) return null;
    const c = p426Conecta(m, P426_ROSA, 'tel-rosa');
    m.pasada();
    m.hora.ms += 3600e3;
    let r2 = null;
    m.junction.alResponder = metodo => { if (metodo === 'delete') r2 = m.pasada(); };
    const d = m.reloj('wearable_desvincular', P426_ROSA, 'tel-rosa', c.token, { marca: 'oura' });
    return { m, c, d, r2, desv: () => p426Lineas(m).filter(x => x[0] === 'reloj_desvinculado') };
  };
  const x = correr();
  PRUEBAS.igual([x.d.ok, x.d.desvinculado, x.r2 && x.r2.personas], [true, true, 1], 'Rosa desconectó Oura, y la pasada corrió entre su DELETE y su escritura');
  PRUEBAS.igual(x.desv(), [['reloj_desvinculado', 'oura', 'fabricante', 'sistema'], ['reloj_desvinculado', 'oura', 'persona', 'persona']],
    '🔴 queda la línea de la persona (y la de la pasada, de más)');
  const otra = x.m.reloj('wearable_desvincular', P426_ROSA, 'tel-rosa', x.c.token, { marca: 'oura' });
  PRUEBAS.igual([otra.ok, x.desv().length], [true, 2], 'desconectar otra vez no anota nada: lee la fila que ya escribió la primera');
  const d = correr([['      return { lineas: suya ? [lineaPersona] : [], fila:', '      return { lineas: [], fila:']]);
  if (d) PRUEBAS.igual(d.desv().map(l => l[2]), ['fabricante'], 'discriminador: sin mirar la fila de antes del DELETE, la desconexión de ella queda como del fabricante');
});

PRUEBAS.caso('P426 · cada pedido a Junction espera 15 s como mucho, y a los tres minutos no arranca nadie más (verificador, hallazgo 4)', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* `relojesPedir_` le pasa `timeoutSeconds` a `UrlFetchApp.fetch`: sin eso, Apps Script espera 360 s por pedido (su documentación), la ejecución
     entera. `RELOJES_PASADA_MS` deja tres minutos para la cola: la última persona y las dos escrituras. El emulador guarda cada `fetch` con sus
     parámetros (`__registro.fetches`). */
  const pedidos = m => m.env.__registro.fetches.filter(f => /junction\.com/.test(f.url));
  const m = p426Mundo();
  const c = p426Conecta(m, P426_ROSA, 'tel-rosa'); p426Conecta(m, P426_LUIS, 'tel-luis');
  m.reloj('wearable_estado', P426_ROSA, 'tel-rosa', c.token);
  m.pasada();
  const todos = pedidos(m);
  PRUEBAS.cierto(todos.length >= 7 && todos.every(f => f.params && f.params.timeoutSeconds === 15),
    '🔴 los ' + todos.length + ' pedidos a Junction, de la app y de la pasada, esperan 15 s como mucho');
  const d = p426Parche([['followRedirects: true, timeoutSeconds: RELOJES_ESPERA_S,', 'followRedirects: true,']]);
  if (d) {
    p426Conecta(d, P426_ROSA, 'tel-rosa'); d.pasada();
    PRUEBAS.cierto(pedidos(d).every(f => !f.params || f.params.timeoutSeconds === undefined), 'discriminador: sin el parámetro, Apps Script espera lo suyo');
  }
  const presupuesto = cambios => {
    const t = cambios ? p426Parche(cambios) : p426Mundo();
    if (!t) return null;
    p426Conecta(t, P426_ROSA, 'tel-rosa'); p426Conecta(t, P426_LUIS, 'tel-luis');
    t.paso = 3.5 * 60e3;
    const r = t.pasada();
    return [r.personas, r.pendientes, r.ms];
  };
  PRUEBAS.igual(presupuesto(), [1, 1, 3.5 * 60e3], '🔴 3,5 minutos por persona: entra una, y la otra queda para la pasada siguiente');
  const d2 = presupuesto([['var RELOJES_PASADA_MS = 3 * 60 * 1000;', 'var RELOJES_PASADA_MS = 4 * 60 * 1000;']]);
  if (d2) PRUEBAS.igual(d2, [2, 0, 7 * 60e3], 'discriminador: con cuatro minutos entraban las dos, y la pasada llegaba a los siete (Apps Script corta a los seis)');
});
