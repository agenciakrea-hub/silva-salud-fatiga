PRUEBAS.grupo('P427 · relojes: lo que la app le pide al servidor');

/* ══════════════════════════════════════════════════════════════════════════════════════════════
   P427 · RELOJES · J3: LA APP (F129, F144a) · LA PARTE DEL SERVIDOR

   (1) «Entrar como…» (`admin_entrar_como`, P166) le da al administrador la MISMA sesión que el login de la persona (`loginEmitirSesion_`,
       compartida desde P432). La sesión del atajo queda marcada (columna `Origen` de `Sesiones`, «atajo»). Hasta K06 el reloj la rechazaba
       con `reloj_atajo`. Desde K06 (P438, decisión de Franco del 2026-12-28: «que no pida nada») la ve y la maneja, sin la contraseña de la
       persona, y lo que hace queda en la bitácora con origen «atajo» (`relojesQuien_`), no «app».
   (2) `wearable_mis_datos` trae `dias`: un día por fecha, con la noche principal y la actividad de más pasos (`relojesDiasDe_`), que es lo que
       pinta la pantalla de la persona y lo que el panel de P428 tiene que contar igual (R21).

   Junction está SIMULADO (`p425Junction`, con los resúmenes de `p426Mundo`). Ids y valores inventados: ⚠️ EL REPO ES PÚBLICO.
   Cada caso entra por el `.gs` REAL (R17), dice qué función concede o niega (R19) y tiene su discriminador: el mismo pedido con el `.gs`
   parchado. AYUDANTES DE OTROS ARCHIVOS (por eso va después de `p425` y `p426` en `casos.json` y en `soloConGs`): `p425Mundo`, `p426Mundo`,
   `p426Conecta`, `p426Noche`, `p426Dia` y `p426Id`. Las `const` de otro archivo NO se ven desde éste en el navegador (`pruebas/LEEME.md`):
   las personas y la contraseña de prueba van repetidas acá, y la del administrador se lee de la hoja `Accesos` del mismo mundo (`p427Admin`).
   ══════════════════════════════════════════════════════════════════════════════════════════════ */

const P427_ROSA = ['Rosa Mena', '12345678'];          // = P425.rosa
const P427_LUIS = ['Luis Conclave', '23456789'];      // = P425.luis
const P427_CLAVE_PERSONA = 'ClaveLarga2026';          // = P425_CLAVE_PERSONA, la que usa `m.entrar`
/* La contraseña del administrador maestro de este mundo, de su hoja `Accesos` (la escribe `p391Hojas`). */
function p427Admin(m) { return String((m.hoja('Accesos').filter(f => String(f[0]) === '*')[0] || [])[1] || ''); }
const P427_ATAJO_ROSA = { empresa: 'Helitec', nombre: 'Rosa Mena', cedula: '12345678' };
/* Lo que se escribe en `Config Empresa` para que Rosa esté entre los atajos del administrador (`atajosAdminLeer_`: la fila general). */
const P427_CON_ATAJO = env => {
  env.__libro.getSheetByName('Config Empresa').appendRow(['', 'atajos_admin', JSON.stringify([P427_ATAJO_ROSA])]);
};

/* El mundo de P425 con Rosa en los atajos. `cambios`: los parches del discriminador. */
function p427Mundo(cambios) {
  return p425Mundo({ cambios, antesDeCargar: P427_CON_ATAJO, exportar: ['accionAdminEntrarComo'] });
}
/* El administrador entra «como» Rosa desde su teléfono, por el router: devuelve la respuesta (con `sesion`). */
function p427EntraComo(m, tel) {
  return JSON.parse(m.a.manejar({ action: 'admin_entrar_como', _post: true, usuario: '*', pass: p427Admin(m), cedula: P427_ROSA[1],
    dispositivoId: tel, recordar: '1' }).getContent());
}
/* La columna `Origen` (la 15) de la fila de `Sesiones` de ese teléfono. */
function p427Origen(m, tel) {
  const f = m.hoja('Sesiones').filter(x => String(x[3]) === tel)[0];
  return f ? String(f[14] == null ? '' : f[14]) : '(sin fila)';
}

/* K06 · las líneas del reloj en la bitácora: [acción, sujeto, actor, rol, Origen (la columna G), el `origen` del JSON, el `origen` del detalle]. */
function p427Lineas(m) {
  return m.hoja('Bitácora').filter(f => /^reloj_/.test(String(f[2]))).map(f => {
    const ev = JSON.parse(f[12]);
    return [String(f[2]), String(f[3]), String(f[4]), String(f[5]), String(f[6]), String(ev.origen), String((ev.detalle || {}).origen || '')];
  });
}

PRUEBAS.caso('🔒 K06 · con «Entrar como…» el reloj de la persona se ve y se maneja sin pedir nada, y lo que hace queda en la bitácora con origen «atajo»', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Concede: `relojesPersona_`, por donde pasan las cuatro acciones del reloj, a la sesión del atajo. La emite `accionAdminEntrarComo` (la
     credencial del ADMINISTRADOR, la persona en `atajos_admin` y en la nómina) por `loginArmarRespuesta_` → `loginEmitirSesion_`, con origen
     «atajo» en la columna `Origen` de `Sesiones`, que lee `sesResolver`. Decisión de Franco del 2026-12-28: «Sí, que no pida nada». El origen
     de cada línea lo pone `relojesQuien_`, con el `origen` que le devuelve `relojesPersona_`. Y `relojesPersona_` vuelve a mirar en cada
     pedido que la persona siga en `atajos_admin` (`atajoAdminDe_`; verificador de K06, V1, que mide p438-k06-servidor): acá sigue. */
  const correr = cambios => {
    const m = p427Mundo(cambios);
    if (m.faltan) return { faltan: m.faltan };
    const propia = m.entrar(P427_ROSA, 'tel-rosa');
    if (propia.error) return { faltan: ['Rosa no entró: ' + propia.error] };
    /* Rosa conecta Garmin con su sesión y termina en la página del fabricante. */
    const suya = m.reloj('wearable_vincular', P427_ROSA, 'tel-rosa', propia.token, { marca: 'garmin', consiento: true });
    m.junction.conectar(String((m.hoja('Relojes')[0] || [])[4] || ''), 'garmin');
    const como = p427EntraComo(m, 'tel-admin');
    if (!como.ok || !como.sesion) return { faltan: ['el atajo no dio sesión: ' + (como.motivo || '')] };
    const n0 = p427Lineas(m).length;
    const est = m.reloj('wearable_estado', P427_ROSA, 'tel-admin', como.sesion);
    const ver = m.reloj('wearable_mis_datos', P427_ROSA, 'tel-admin', como.sesion);
    const con = m.reloj('wearable_vincular', P427_ROSA, 'tel-admin', como.sesion, { marca: 'oura', consiento: true });
    const des = m.reloj('wearable_desvincular', P427_ROSA, 'tel-admin', como.sesion, { marca: 'garmin' });
    return { suya, origenes: [p427Origen(m, 'tel-admin'), p427Origen(m, 'tel-rosa')], r: [est, ver, con, des],
             antes: p427Lineas(m).slice(0, n0), nuevas: p427Lineas(m).slice(n0) };
  };
  const r = correr();
  if (r.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + r.faltan.join(' · ')); return; }
  PRUEBAS.cierto(r.suya.ok && /^https:\/\//.test(String(r.suya.enlace || '')), 'CONTROL · con su propia sesión, Rosa recibe su enlace');
  PRUEBAS.igual(r.origenes, ['atajo', ''], 'guarda · la sesión del atajo queda marcada; la propia, no');
  const [est, ver, con, des] = r.r;
  PRUEBAS.igual(r.r.map(x => [x.ok, x.motivo || '']), [[true, ''], [true, ''], [true, ''], [true, '']],
    '🔴 con el atajo, las cuatro contestan: preguntar, ver, conectar y desconectar');
  PRUEBAS.igual([est.conectadas, ver.conectadas, Array.isArray(ver.dias), /^https:\/\//.test(String(con.enlace || '')), des.desvinculado],
    [['garmin'], ['garmin'], true, true, true], '🔴 y traen lo de Rosa: Garmin conectado, sus días, el enlace de Oura y la desconexión');
  PRUEBAS.igual(r.nuevas, [
    ['reloj_conectado', 'Rosa Mena', 'Rosa Mena', 'persona', 'atajo', 'atajo', ''],
    ['reloj_vinculo_pedido', 'Rosa Mena', 'Rosa Mena', 'persona', 'atajo', 'atajo', ''],
    ['reloj_desvinculado', 'Rosa Mena', 'Rosa Mena', 'persona', 'atajo', 'atajo', 'persona']],
    '🔴 cada línea del atajo dice «atajo», en la columna Origen y en el JSON; la actora sigue siendo Rosa, porque la sesión es la suya');
  PRUEBAS.igual(r.antes.map(l => [l[0], l[4], l[5]]), [['reloj_vinculo_pedido', 'app', 'app']], 'CONTROL · lo que hizo Rosa con su sesión dice «app»');
  /* Discriminador 1: con el corte de P427 de vuelta, el atajo no ve nada. */
  const d1 = correr([['  var delAtajo = sesR.origen === "atajo";\n',
    '  var delAtajo = sesR.origen === "atajo";\n  if (delAtajo) return { error: json({ ok:false, motivo:"reloj_atajo", error:"corte" }) };\n']]);
  if (d1.faltan) PRUEBAS.cierto(false, 'el parche 1 no encontró su texto: ' + d1.faltan.join(' · '));
  else PRUEBAS.igual(d1.r.map(x => x.motivo || ''), ['reloj_atajo', 'reloj_atajo', 'reloj_atajo', 'reloj_atajo'], 'discriminador: con el corte, las cuatro contestan `reloj_atajo`');
  /* Discriminador 2: sin el origen en `relojesQuien_`, las líneas del atajo dicen «app», como si las hubiera hecho Rosa en su teléfono. */
  const d2 = correr([['origen: q.origen === "atajo" ? "atajo" : "app" }; }', 'origen: "app" }; }']]);
  if (d2.faltan) PRUEBAS.cierto(false, 'el parche 2 no encontró su texto: ' + d2.faltan.join(' · '));
  else PRUEBAS.igual(d2.nuevas.map(l => l[4]), ['app', 'app', 'app'], 'discriminador: sin el origen, las líneas del atajo dicen «app»');
  /* Discriminador 3: sin la marca al emitir (`accionAdminEntrarComo`), la sesión es igual a la propia y sus líneas también. */
  const d3 = correr([['(c && c.rol) || "empleado", p, "atajo"));   // P427', '(c && c.rol) || "empleado", p));   // P427']]);
  if (d3.faltan) PRUEBAS.cierto(false, 'el parche 3 no encontró su texto: ' + d3.faltan.join(' · '));
  else PRUEBAS.igual([d3.origenes[0], d3.nuevas.map(l => l[4])], ['', ['app', 'app', 'app']], 'discriminador: sin la marca, la sesión y sus líneas son «propias»');
});

PRUEBAS.caso('P427 · si la persona entra con su contraseña en el teléfono donde estuvo el atajo, la sesión deja de ser del atajo', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Concede: `sesEmitir`, que es upsert por (usuario, dispositivo) y reescribe la fila entera, `Origen` incluida. */
  const m = p427Mundo();
  if (m.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + m.faltan.join(' · ')); return; }
  PRUEBAS.cierto(!m.entrar(P427_ROSA, 'tel-rosa').error, 'Rosa tiene su contraseña');
  p427EntraComo(m, 'tel-compartido');
  PRUEBAS.igual(p427Origen(m, 'tel-compartido'), 'atajo', 'guarda · primero, el atajo');
  const lg = JSON.parse(m.a.accionLogin({ empresa: 'Helitec', cedula: P427_ROSA[1], pass: P427_CLAVE_PERSONA, _post: true, dispositivoId: 'tel-compartido',
    recordar: '1' }).getContent());
  PRUEBAS.cierto(lg.ok && !!lg.sesion, 'Rosa entra con su contraseña en ese mismo teléfono');
  PRUEBAS.igual([p427Origen(m, 'tel-compartido'), m.hoja('Sesiones').filter(x => String(x[3]) === 'tel-compartido').length], ['', 1],
    '🔴 una sola fila para ese teléfono, y ya no dice «atajo»');
  const r = m.reloj('wearable_vincular', P427_ROSA, 'tel-compartido', lg.sesion, { marca: 'oura', consiento: true });
  PRUEBAS.cierto(r.ok, '🔴 con su sesión, conecta · ' + (r.motivo || ''));
  PRUEBAS.igual(p427Lineas(m).filter(l => l[0] === 'reloj_vinculo_pedido').map(l => l[4]), ['app'], 'K06 · y su línea dice «app»: la sesión ya no es la del atajo');
  /* Y la vieja del atajo ya no sirve: el upsert la reemplazó (volver a entrar invalida el token anterior del mismo teléfono). */
  PRUEBAS.igual(m.hoja('Sesiones').filter(x => String(x[14]) === 'atajo').length, 0, 'no queda ninguna fila «atajo»');
});

PRUEBAS.caso('P427 · `wearable_mis_datos` trae un día por fecha: la noche principal y la actividad de más pasos', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Concede: `accionRelojMisDatos` → `relojesDiasDe_(relojesNochesDe_(…), relojesActividadDe_(…))`. Entra por el camino real: Rosa conecta
     Oura y Garmin (P425) y la pasada del disparador trae lo de Junction a `Sueño` y `Actividad` (P426). */
  const m = p426Mundo();
  if (m.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + m.faltan.join(' · ')); return; }
  const c = p426Conecta(m, P427_ROSA, 'tel-rosa', ['oura', 'garmin']);
  PRUEBAS.cierto(!c.error, 'Rosa conecta Oura y Garmin · ' + (c.error || ''));
  /* 25: dos noches largas (Garmin durmió más) y una siesta más larga todavía. 24: sólo actividad, de las dos marcas (Garmin con más pasos). */
  m.datos[c.idJ] = {
    sleep: [p426Noche(p426Id('d', 1), c.idJ, 'oura', '2026-12-25T11:00:00Z', { stage_asleep_second: 24000 }),
            p426Noche(p426Id('d', 2), c.idJ, 'garmin', '2026-12-25T11:10:00Z', { stage_asleep_second: 25200, average_hrv: 61 }),
            p426Noche(p426Id('d', 3), c.idJ, 'garmin', '2026-12-25T20:00:00Z', { type: 'short_sleep', stage_asleep_second: 27000 })],
    activity: [p426Dia(p426Id('e', 1), c.idJ, 'oura', '2026-12-24', { steps: 7000 }),
               p426Dia(p426Id('e', 2), c.idJ, 'garmin', '2026-12-24', { steps: 9100 })]
  };
  const p = m.pasada();
  PRUEBAS.igual([p.sueno.nuevas, p.actividad.nuevas], [3, 2], 'guarda · la pasada trae tres sesiones y dos días');
  const md = m.reloj('wearable_mis_datos', P427_ROSA, 'tel-rosa', c.token);
  PRUEBAS.cierto(md.ok && Array.isArray(md.dias), 'responde con `dias`');
  PRUEBAS.igual(md.dias.map(d => d.dia), ['2026-12-25', '2026-12-24'], '🔴 un día por fecha, del más nuevo al más viejo');
  const d25 = md.dias[0], d24 = md.dias[1];
  PRUEBAS.igual([d25.sueno.marca, d25.sueno.tipo, d25.sueno.dormido, d25.sueno.hrv], ['garmin', 'long_sleep', 25200, 61],
    '🔴 la noche principal: la larga de más sueño; la siesta no gana aunque dure más');
  PRUEBAS.igual(d25.actividad, null, 'el 25 sin actividad: null, no un cero');
  PRUEBAS.igual([d24.sueno, d24.actividad.marca, d24.actividad.pasos], [null, 'garmin', 9100], '🔴 el 24: sin noche, y la actividad de más pasos');
  PRUEBAS.igual(md.noches.length, 3, 'CONTROL · `noches` sigue trayendo todas las sesiones, como en P426');
  /* Discriminador: si el tipo no cuenta, la siesta (27.000 s) gana la noche del 25. */
  const d = p426Parche([['    if (la !== lb) return la;\n', '    if (false && la !== lb) return la;\n']]);
  if (d) {
    const dc = p426Conecta(d, P427_ROSA, 'tel-rosa', ['oura', 'garmin']);
    d.datos[dc.idJ] = { sleep: m.datos[c.idJ].sleep.map(x => Object.assign({}, x, { user_id: dc.idJ })), activity: [] };
    d.pasada();
    const dd = d.reloj('wearable_mis_datos', P427_ROSA, 'tel-rosa', dc.token);
    PRUEBAS.igual(dd.dias[0].sueno.tipo, 'short_sleep', 'discriminador: sin mirar el tipo, gana la siesta');
  }
});

PRUEBAS.caso('🔒 P427 · `dias` es sólo de quien pregunta: otra persona de la misma empresa no aparece', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Niega: `relojesActividadDe_` y `relojesNochesDe_`, que filtran por la empresa y la cédula de la SESIÓN (`relojesPersona_`), no por lo que
     mande el cliente. */
  const m = p426Mundo();
  if (m.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + m.faltan.join(' · ')); return; }
  const rosa = p426Conecta(m, P427_ROSA, 'tel-rosa', ['oura']);
  const luis = p426Conecta(m, P427_LUIS, 'tel-luis', ['oura']);
  m.datos[rosa.idJ] = { sleep: [p426Noche(p426Id('d', 1), rosa.idJ, 'oura', '2026-12-25T11:00:00Z')], activity: [p426Dia(p426Id('e', 1), rosa.idJ, 'oura', '2026-12-24')] };
  m.datos[luis.idJ] = { sleep: [p426Noche(p426Id('d', 9), luis.idJ, 'oura', '2026-12-23T11:00:00Z')], activity: [p426Dia(p426Id('e', 9), luis.idJ, 'oura', '2026-12-22')] };
  m.pasada();
  const md = m.reloj('wearable_mis_datos', P427_ROSA, 'tel-rosa', rosa.token, { cedula: P427_ROSA[1] });
  PRUEBAS.igual(md.dias.map(d => d.dia), ['2026-12-25', '2026-12-24'], '🔴 Rosa ve sus dos días y ninguno de Luis');
  /* Con la sesión de Rosa y la cédula de Luis: la sesión no es de esa cédula, así que no entra (`relojesPersona_`). */
  const ajena = m.reloj('wearable_mis_datos', P427_ROSA, 'tel-rosa', rosa.token, { cedula: P427_LUIS[1] });
  PRUEBAS.igual([ajena.ok, ajena.motivo], [false, 'necesita_clave'], '🔴 con la cédula de Luis y la sesión de Rosa: necesita_clave');
  /* Discriminador: si la actividad no filtrara por la cédula, Rosa vería los días de Luis. */
  const d = p426Parche([['    if (x[3] !== entorno || x[1] !== c || norm(x[0]) !== e || norm(x[L - 4]) !== "si" || !(x[6] >= corte)) return;\n    out.push({ dia: x[6], marca: x[5], pasos',
                         '    if (x[3] !== entorno || norm(x[0]) !== e || norm(x[L - 4]) !== "si" || !(x[6] >= corte)) return;\n    out.push({ dia: x[6], marca: x[5], pasos']]);
  if (d) {
    const dr = p426Conecta(d, P427_ROSA, 'tel-rosa', ['oura']);
    const dl = p426Conecta(d, P427_LUIS, 'tel-luis', ['oura']);
    d.datos[dr.idJ] = { sleep: [], activity: [p426Dia(p426Id('e', 1), dr.idJ, 'oura', '2026-12-24')] };
    d.datos[dl.idJ] = { sleep: [], activity: [p426Dia(p426Id('e', 9), dl.idJ, 'oura', '2026-12-22')] };
    d.pasada();
    const dd = d.reloj('wearable_mis_datos', P427_ROSA, 'tel-rosa', dr.token);
    PRUEBAS.igual(dd.dias.map(x => x.dia), ['2026-12-24', '2026-12-22'], 'discriminador: sin el filtro de la cédula, aparece el día de Luis');
  }
});

/* ── Lo que encontró el verificador de P427 (H1, H2 y H4) ── */

/* K06 · la guarda de la contraseña de la persona en `relojesPersona_`: como queda (sólo fuera del atajo) y como estaba en P427 (para todos). */
const P427_CLAVE_FUERA_DEL_ATAJO = '  if (!delAtajo && (!credR || credR.estado !== "activo" || !String(credR.hash || "").trim())) return NECESITA;\n';
const P427_CLAVE_PARA_TODOS = '  if (!credR || credR.estado !== "activo" || !String(credR.hash || "").trim()) return NECESITA;\n';

PRUEBAS.caso('🔒 K06 · con «Entrar como…» hacia alguien SIN contraseña, el reloj contesta: no pide la contraseña de la persona ni le ofrece crearla', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Concede: `relojesPersona_`, que exige la contraseña de la persona sólo cuando la sesión NO es del atajo (`delAtajo`), por la decisión de
     Franco del 2026-12-28. El derecho del atajo sale de `accionAdminEntrarComo`: la credencial del administrador, la persona en `atajos_admin`
     y en la nómina. Con la contraseña exigida a todos, como en P427, el atajo hacia alguien sin contraseña contestaba `necesita_clave`, y
     `relojPintar` le ofrecía al administrador crear la contraseña de la persona, que le daría una sesión propia (verificador de P427, H2). */
  const correr = cambios => {
    const m = p427Mundo(cambios);
    if (m.faltan) return { faltan: m.faltan };
    const como = p427EntraComo(m, 'tel-admin');   // en este mundo Rosa nunca creó su contraseña
    if (!como.ok || !como.sesion) return { faltan: ['el atajo no dio sesión: ' + (como.motivo || '')] };
    const pedir = (a, x) => m.reloj(a, P427_ROSA, 'tel-admin', como.sesion, x);
    const r = [pedir('wearable_mis_datos'), pedir('wearable_estado'), pedir('wearable_vincular', { marca: 'garmin', consiento: true }),
               pedir('wearable_desvincular', { marca: 'garmin' })];
    return { ok: r.map(x => !!x.ok), motivos: r.map(x => x.motivo || ''), enlace: /^https:\/\//.test(String(r[2].enlace || '')),
             credencial: m.hoja('Credenciales').length, relojes: m.hoja('Relojes').length, lineas: p427Lineas(m).map(l => [l[0], l[4]]) };
  };
  const r = correr();
  if (r.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + r.faltan.join(' · ')); return; }
  PRUEBAS.igual(r.credencial, 0, 'guarda · Rosa no tiene contraseña');
  PRUEBAS.igual(r.ok, [true, true, true, true], '🔴 las cuatro acciones contestan, sin `necesita_clave` · ' + r.motivos.join(','));
  PRUEBAS.igual([r.enlace, r.relojes, r.lineas], [true, 1, [['reloj_vinculo_pedido', 'atajo']]],
    '🔴 conectar da el enlace y deja la fila, con su línea de origen «atajo»');
  /* CONTROL · fuera del atajo la contraseña se sigue exigiendo: sin sesión, `necesita_clave`; y con la sesión propia de una persona cuya
     contraseña se reinició después (la fila de `Credenciales` sin hash), también. */
  const m2 = p427Mundo();
  PRUEBAS.igual(m2.reloj('wearable_mis_datos', P427_ROSA, 'tel-rosa', '').motivo, 'necesita_clave', 'CONTROL · sin sesión: necesita_clave');
  const s2 = m2.entrar(P427_ROSA, 'tel-rosa');
  PRUEBAS.cierto(!s2.error && m2.reloj('wearable_mis_datos', P427_ROSA, 'tel-rosa', s2.token).ok, 'CONTROL · con su sesión y su contraseña, ve lo suyo');
  const cred = m2.env.__libro.getSheetByName('Credenciales'), vc = cred.getDataRange().getValues();
  for (let i = 1; i < vc.length; i++) if (String(vc[i][1]).replace(/\D/g, '') === P427_ROSA[1]) cred.getRange(i + 1, 4).setValue('');
  PRUEBAS.igual(m2.reloj('wearable_mis_datos', P427_ROSA, 'tel-rosa', s2.token).motivo, 'necesita_clave',
    'CONTROL · con su sesión y la contraseña reiniciada: necesita_clave');
  /* Discriminador: la contraseña exigida a todos, como en P427. */
  const d = correr([[P427_CLAVE_FUERA_DEL_ATAJO, P427_CLAVE_PARA_TODOS]]);
  if (d.faltan) { PRUEBAS.cierto(false, 'el parche no encontró su texto: ' + d.faltan.join(' · ')); return; }
  PRUEBAS.igual(d.motivos, ['necesita_clave', 'necesita_clave', 'necesita_clave', 'necesita_clave'],
    'discriminador: con la contraseña exigida a todos, el atajo contesta `necesita_clave`');
});

PRUEBAS.caso('🔴 P427 · desconectar una marca se lleva su aviso: lo guardado en la fila no la vuelve a dar por caída', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Concede: `accionRelojDesvincular`, que saca de `Avisos` el de esa marca (verificador de P427, H4). Una caída ya no está en `Marcas` (la
     sacó `relojesPonerAlDia_`) pero sí en `Avisos`, y `wearable_mis_datos` lee los avisos de la fila: sin esto, la seguía dando por caída
     después de desconectarla, hasta el próximo `estado`. Se mira con `mis_datos` justo después de cada desconexión, sin `estado` en el medio. */
  const correr = cambios => {
    const m = cambios ? p426Parche(cambios) : p426Mundo();
    if (!m || m.faltan) return { faltan: (m && m.faltan) || ['el parche no encontró su texto'] };
    const c = p426Conecta(m, P427_ROSA, 'tel-rosa', ['oura', 'garmin']);
    if (c.error) return { faltan: [c.error] };
    m.proveedores[c.idJ] = [p426Marca('oura', 'error'), p426Marca('garmin', 'connected', 'unavailable')];
    m.pasada();
    const avisos = () => (m.reloj('wearable_mis_datos', P427_ROSA, 'tel-rosa', c.token).avisos || []).map(a => a.marca + ':' + a.aviso).sort();
    const antes = avisos(), con = String(m.filaDe(P427_ROSA[1])[6]);
    const d1 = m.reloj('wearable_desvincular', P427_ROSA, 'tel-rosa', c.token, { marca: 'oura' });
    const trasOura = avisos();
    const d2 = m.reloj('wearable_desvincular', P427_ROSA, 'tel-rosa', c.token, { marca: 'garmin' });
    return { antes, con, ok: [d1.ok, d2.ok], trasOura, trasGarmin: avisos() };
  };
  const r = correr();
  if (r.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + r.faltan.join(' · ')); return; }
  PRUEBAS.igual([r.antes, r.con], [['garmin:sin_sueno', 'oura:caida'], 'garmin'], 'guarda · la pasada dejó los dos avisos, y Oura fuera de `Marcas`');
  PRUEBAS.igual(r.ok, [true, true], 'las dos desconexiones salen bien');
  PRUEBAS.igual(r.trasOura, ['garmin:sin_sueno'], '🔴 desconectada la caída (que ya no estaba en `Marcas`), su aviso se fue');
  PRUEBAS.igual(r.trasGarmin, [], '🔴 y desconectada la que seguía conectada, el suyo también');
  /* Discriminadores: cada rama sin sacar el aviso. */
  const sinRama1 = correr([['persona: q.persona, estado: est, avisos: sinAviso,', 'persona: q.persona, estado: est,']]);
  const sinRama2 = correr([['estado: quedan.length ? "conectado" : "desvinculado", avisos: sinAviso, actualizada: ahora',
                            'estado: quedan.length ? "conectado" : "desvinculado", actualizada: ahora']]);
  if (sinRama1.faltan || sinRama2.faltan) { PRUEBAS.cierto(false, 'el parche no encontró su texto'); return; }
  PRUEBAS.cierto(sinRama1.trasOura.indexOf('oura:caida') >= 0, 'discriminador: sin sacarlo en la rama de la que no estaba, Oura sigue caída');
  PRUEBAS.cierto(sinRama2.trasGarmin.indexOf('garmin:sin_sueno') >= 0, 'discriminador: sin sacarlo en la rama de la conectada, queda el de Garmin');
});

PRUEBAS.caso('🔴 P427 · desconectar una marca caída desde su aviso queda en la bitácora como de la persona, y si era la última la fila queda «desvinculado»', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Concede: `accionRelojDesvincular` con `caidaAntes` (verificador de P427, 2ª pasada, hallazgo 1). La pasada ya sacó la caída de `Marcas` y
     anotó «fabricante»; el DELETE que manda la persona desde el aviso (el botón de H4) es ella retirando el permiso, y va a la bitácora con su
     nombre (R3), en las dos ramas: la que escribe la fila y la del candado ocupado. Junction deja de listar lo que se desconecta (`alResponder`),
     como en el caso de la app. CONTROL: desconectarla otra vez, cuando ya no está ni caída, no anota nada. */
  const CANDADO = [['    if (!tomado) return { ocupado: true };\n    var v = sh.getDataRange().getValues(), n = 0, actual = null;',
                    '    if (!tomado || (P426_FALLA.candado && P426_FALLA.candado())) return { ocupado: true };\n    var v = sh.getDataRange().getValues(), n = 0, actual = null;']];
  const correr = (marcas, cambios, ocupado) => {
    const m = p426Parche(CANDADO.concat(cambios || []), { antesDeCargar: env => { env.P426_FALLA = { candado: null }; } });
    if (!m) return { faltan: ['el parche no encontró su texto'] };
    const c = p426Conecta(m, P427_ROSA, 'tel-rosa', marcas);
    if (c.error) return { faltan: [c.error] };
    m.pasada();
    m.proveedores[c.idJ] = marcas.map(x => p426Marca(x, x === 'oura' ? 'error' : 'connected'));
    const armar = () => { m.junction.alResponder = (metodo, ruta) => {
      const x = /^\/v2\/user\/([^/]+)\/([^/]+)$/.exec(ruta);
      if (metodo === 'delete' && x) m.proveedores[c.idJ] = m.proveedores[c.idJ].filter(pr => pr.slug !== decodeURIComponent(x[2]));
      armar();
    }; };
    armar();
    m.pasada();
    const lineas = () => p426Lineas(m, P427_ROSA[0]).filter(l => l[0] === 'reloj_desvinculado');
    const fila = () => { const f = m.filaDe(P427_ROSA[1]); return [String(f[6]), String(f[7]), String(f[13])]; };
    const antes = fila(), n0 = lineas().length;
    if (ocupado) m.env.P426_FALLA.candado = () => true;
    const d = m.reloj('wearable_desvincular', P427_ROSA, 'tel-rosa', c.token, { marca: 'oura' });
    m.env.P426_FALLA.candado = null;
    const nuevas = lineas().slice(n0), tras = fila();
    m.reloj('wearable_estado', P427_ROSA, 'tel-rosa', c.token);
    const trasEstado = fila(), n1 = lineas().length;
    m.reloj('wearable_desvincular', P427_ROSA, 'tel-rosa', c.token, { marca: 'oura' });
    return { antes, ok: [d.ok, d.desvinculado], nuevas, tras, trasEstado, otraVez: lineas().slice(n1), lineasAntes: lineas().slice(0, n0) };
  };
  const dos = correr(['oura', 'garmin']), una = correr(['oura']), ocup = correr(['oura'], null, true);
  if (dos.faltan || una.faltan || ocup.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + (dos.faltan || una.faltan || ocup.faltan).join(' · ')); return; }
  const persona = [['reloj_desvinculado', 'oura', 'persona', 'persona']];
  PRUEBAS.igual([dos.antes, una.antes], [['garmin', 'conectado', 'oura:caida'], ['', 'error', 'oura:caida']],
    'guarda · la pasada sacó Oura de `Marcas` y dejó su aviso de caída');
  PRUEBAS.cierto(dos.lineasAntes.some(l => l[1] === 'oura' && l[2] === 'fabricante'), 'guarda · y anotó la caída como del fabricante');
  PRUEBAS.igual(dos.ok, [true, true], 'desconectarla desde el aviso sale bien');
  PRUEBAS.igual(dos.nuevas, persona, '🔴 la bitácora dice que la desconectó la persona');
  PRUEBAS.igual(dos.tras, ['garmin', 'conectado', ''], 'con Garmin conectada la fila sigue «conectado», sin el aviso');
  PRUEBAS.igual(una.nuevas, persona, '🔴 sola, también queda su línea');
  PRUEBAS.igual([una.tras, una.trasEstado], [['', 'desvinculado', ''], ['', 'desvinculado', '']],
    '🔴 y si era la última la fila queda «desvinculado», y la pasada lo conserva');
  PRUEBAS.igual(ocup.nuevas, persona, '🔴 con el candado ocupado (la fila no se escribe), la línea va igual');
  PRUEBAS.igual([dos.otraVez, una.otraVez], [[], []], 'CONTROL · desconectarla otra vez, cuando ya no está ni caída, no anota nada');
  /* Discriminadores: sin `caidaAntes` en cada rama, y sin «desvinculado». */
  const sinFila = correr(['oura'], [['      var suya = relojesListaMarcas_(fila.marcas).indexOf(marca) >= 0 || caidaAntes;\n',
                                     '      var suya = relojesListaMarcas_(fila.marcas).indexOf(marca) >= 0;\n']]);
  const sinOcup = correr(['oura'], [['    if (antes.indexOf(marca) >= 0 || caidaAntes) bitacoraServidor(', '    if (antes.indexOf(marca) >= 0) bitacoraServidor(']], true);
  const sinEst = correr(['oura'], [['      var est = (suya && !viejas.length && !quedaCaida) ? "desvinculado" : actual.estado;\n',
                                    '      var est = actual.estado;\n']]);
  if (sinFila.faltan || sinOcup.faltan || sinEst.faltan) { PRUEBAS.cierto(false, 'el parche no encontró su texto'); return; }
  PRUEBAS.igual([sinFila.nuevas, sinOcup.nuevas], [[], []], 'discriminador: sin `caidaAntes`, ninguna de las dos ramas la anota');
  PRUEBAS.igual(sinEst.tras[1], 'error', 'discriminador: sin «desvinculado», la fila queda «error»');
});

PRUEBAS.caso('🔒 P427 · `sesiones_origen_p427` marca «atajo» las sesiones de antes de la columna `Origen`, y sólo ésas', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* K06 · la marca ya no corta el reloj: decide el origen de sus líneas en la bitácora (`relojesQuien_`, con el `origen` que `relojesPersona_`
     toma de `sesResolver`, que lo lee de la columna `Origen`). Hasta K06: «Niega: `relojesPersona_`…». La escribe la tarea (`accionMantenimiento`,
     `sesiones_origen_p427`, verificador de P427, H1) en las filas activas, sin marca y emitidas antes de `antesDe` de las personas de
     `atajos_admin`. Las filas de antes de la columna se arman como las dejaba el `.gs` anterior: la misma fila, con la columna 15 vacía y emitida
     antes (el respaldo publicado no se sirve en el navegador, así que se vacía lo que el `.gs` nuevo acaba de escribir). */
  const ANTES = '2026-12-20T12:00:00.000Z', CORTE = '2026-12-25T14:00:00.000Z';   // el mundo emite a las 15:00 del 25 (`P425_RELOJ`)
  const correr = cambios => {
    const m = p427Mundo(cambios);
    if (m.faltan) return { faltan: m.faltan };
    const rosa = m.entrar(P427_ROSA, 'tel-rosa'), luis = m.entrar(P427_LUIS, 'tel-luis');
    const viejo = p427EntraComo(m, 'tel-viejo'), nuevo = p427EntraComo(m, 'tel-nuevo');
    const rosa2 = JSON.parse(m.a.accionLogin({ empresa: 'Helitec', cedula: P427_ROSA[1], pass: P427_CLAVE_PERSONA, _post: true,
      dispositivoId: 'tel-rosa-2', recordar: '1' }).getContent());
    if (rosa.error || luis.error || !viejo.sesion || !nuevo.sesion || !rosa2.sesion) return { faltan: ['no entraron todos'] };
    const sh = m.env.__libro.getSheetByName('Sesiones'), v = sh.getDataRange().getValues();
    for (let i = 1; i < v.length; i++) {
      if (['tel-viejo', 'tel-rosa', 'tel-luis'].indexOf(String(v[i][3])) >= 0) { sh.getRange(i + 1, 10).setValue(ANTES); sh.getRange(i + 1, 15).setValue(''); }
    }
    const tels = ['tel-viejo', 'tel-rosa', 'tel-rosa-2', 'tel-nuevo', 'tel-luis'];
    const origenes = () => tels.map(x => p427Origen(m, x));
    const tarea = x => m.a.accionMantenimiento(Object.assign({ token: p391Token(), tarea: 'sesiones_origen_p427', _post: true }, x || {})).getContent();
    /* K06 · lo que hace con el reloj la sesión vieja del atajo: si contesta, y el origen de su línea `reloj_vinculo_pedido` (la columna G). */
    const conViejo = () => {
      const x = m.reloj('wearable_vincular', P427_ROSA, 'tel-viejo', viejo.sesion, { marca: 'garmin', consiento: true });
      const ls = m.hoja('Bitácora').filter(f => String(f[2]) === 'reloj_vinculo_pedido');
      return { ok: !!x.ok, motivo: x.motivo || '', origen: ls.length ? String(ls[ls.length - 1][6]) : '(ninguna)' };
    };
    const antes = conViejo();
    const sinCorte = JSON.parse(tarea({ confirmar: '1' }));
    /* Verificador de P427, 2ª pasada, hallazgo 4 · la hora va con su zona. `CORTE` en Caracas es las 10:00 con «-04:00». */
    const sinZona = JSON.parse(tarea({ antesDe: '2026-12-25T10:00:00' })), soloFecha = JSON.parse(tarea({ antesDe: '2026-12-25' }));
    const conDesfase = JSON.parse(tarea({ antesDe: '2026-12-25T10:00:00-04:00' }));
    const simTxt = tarea({ antesDe: CORTE }), sim = JSON.parse(simTxt), trasSim = origenes();
    const confTxt = tarea({ antesDe: CORTE, confirmar: '1' }), conf = JSON.parse(confTxt), tras = origenes();
    const despues = conViejo();
    const luisVe = m.reloj('wearable_mis_datos', P427_LUIS, 'tel-luis', luis.token);
    const rosa2Ve = m.reloj('wearable_mis_datos', P427_ROSA, 'tel-rosa-2', rosa2.sesion);
    /* Rosa vuelve a entrar con su contraseña en su teléfono: `sesEmitir` reescribe la fila sin marca, y el reloj vuelve. */
    const lg = JSON.parse(m.a.accionLogin({ empresa: 'Helitec', cedula: P427_ROSA[1], pass: P427_CLAVE_PERSONA, _post: true,
      dispositivoId: 'tel-rosa', recordar: '1' }).getContent());
    const suya = m.reloj('wearable_mis_datos', P427_ROSA, 'tel-rosa', lg.sesion);
    const otra = JSON.parse(tarea({ antesDe: CORTE, confirmar: '1' }));
    return { antes, sinCorte, sinZona, soloFecha, conDesfase, sim, trasSim, conf, tras, despues, luisVe, rosa2Ve, suya, otra, final: origenes(),
      textos: simTxt + confTxt };
  };
  const r = correr();
  if (r.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + r.faltan.join(' · ')); return; }
  PRUEBAS.igual([r.antes.ok, r.antes.origen], [true, 'app'],
    'guarda · la sesión de atajo de antes, sin marca, maneja el reloj y su línea dice «app», como si fuera de Rosa (el hueco)');
  PRUEBAS.igual([r.sinCorte.ok, /antesDe/.test(String(r.sinCorte.error || ''))], [false, true], 'sin `antesDe` no corre, y dice qué falta');
  PRUEBAS.igual([r.sinZona.ok, r.soloFecha.ok, /con su zona/.test(String(r.sinZona.error || ''))], [false, false, true],
    '🔴 una hora sin zona, o una fecha sola, no corre: se leería en la zona del proyecto o como la medianoche UTC (hallazgo 4)');
  PRUEBAS.igual(r.conDesfase.r && [r.conDesfase.ok, r.conDesfase.r.simulado, r.conDesfase.r.marcadas], [true, true, 2],
    'CONTROL · con el desfase de Caracas cuenta lo mismo que con «Z»');
  PRUEBAS.igual([r.sim.r && r.sim.r.simulado, r.sim.r && r.sim.r.marcadas, r.trasSim], [true, 2, ['', '', '', 'atajo', '']],
    'sin confirmar cuenta las dos de antes (la del atajo y la propia de Rosa) y no escribe nada');
  PRUEBAS.igual(r.conf.r && [r.conf.r.marcadas, r.conf.r.posteriores, r.conf.r.personas], [2, 2, 1],
    'con confirmar marca dos; las dos de después (el atajo nuevo y Rosa en otro teléfono) no se tocan');
  PRUEBAS.igual(r.tras, ['atajo', 'atajo', '', 'atajo', ''], '🔴 las de antes quedan «atajo»; la propia nueva y la de Luis (que no es atajo), vacías');
  PRUEBAS.igual([r.despues.ok, r.despues.origen], [true, 'atajo'], '🔴 marcada, sigue manejando el reloj (K06), pero su línea dice «atajo»');
  PRUEBAS.cierto(r.luisVe.ok && r.rosa2Ve.ok, 'CONTROL · Luis, y Rosa en su sesión nueva, siguen viendo lo suyo');
  PRUEBAS.cierto(r.suya.ok && r.final[1] === '', 'al entrar con su contraseña en ese teléfono, Rosa ve lo suyo y la fila vuelve a ser propia');
  PRUEBAS.igual(r.otra.r && r.otra.r.marcadas, 0, 'correrla de nuevo no marca la sesión propia nueva');
  PRUEBAS.cierto(r.textos.indexOf(P427_ROSA[1]) < 0 && r.textos.indexOf('sst_') < 0, 'la respuesta no trae cédulas ni tokens');
  /* Discriminadores: sin escribir la marca, y sin el corte. */
  const sinMarca = correr([['        if (confSO) shSO.getRange(iSO + 1, colSO).setValue("atajo");\n', '        if (false) shSO.getRange(iSO + 1, colSO).setValue("atajo");\n']]);
  const sinCorteD = correr([['        if (isFinite(emSO) && emSO >= hastaSO) { nSO.posteriores++; continue; }\n', '']]);
  const sinZonaD = correr([['      var hastaSO = /^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}(:\\d{2}(\\.\\d{1,3})?)?(Z|[+-]\\d{2}:\\d{2})$/.test(antesSO) ? Date.parse(antesSO) : NaN;\n',
    '      var hastaSO = Date.parse(antesSO);\n']]);
  if (sinMarca.faltan || sinCorteD.faltan || sinZonaD.faltan) { PRUEBAS.cierto(false, 'el parche no encontró su texto'); return; }
  PRUEBAS.cierto(sinZonaD.sinZona.ok && sinZonaD.soloFecha.ok, 'discriminador: sin pedir la zona, las dos contestan ok');
  PRUEBAS.igual(sinMarca.despues.origen, 'app', 'discriminador: sin escribir la marca, la línea del atajo de antes sigue diciendo «app»');
  PRUEBAS.igual(sinCorteD.tras[2], 'atajo', 'discriminador: sin el corte, también marca la sesión propia nueva');
});
