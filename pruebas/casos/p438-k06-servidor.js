PRUEBAS.grupo('P438 · K06 · el freno que avisa, el contador del administrador y el consentimiento del atajo');

/* ══════════════════════════════════════════════════════════════════════════════════════════════
   P438 · K06 · LO QUE CAMBIA EN EL SERVIDOR (P441, paquete K06)

   (1) D7 · el freno de la contraseña AVISA en las dos puertas de entrada, `login` (la persona) y `supervisor` (el panel y el administrador):
       «Demasiados intentos seguidos. Espera unos minutos.», con `motivo:"frenado"` (`accTope_`). Decisión de Franco. No es un oráculo: se
       decide antes de mirar la contraseña, el contador sube igual exista o no la cuenta, y el token no se frena.
   (2) H8 · el contador de la cuenta del administrador («*») no se mezcla con el de «-» (`accClaveCuenta`).
   (3) «Entrar como…» y la baja: la sesión del atajo ve y maneja el reloj (p427-relojes-servidor), y la baja se le sigue mirando: de baja,
       sólo desconecta. Verificador de K06: vale mientras la persona siga en `atajos_admin` (`atajoAdminDe_`, en cada pedido), y cambiar la
       clave del administrador con la tarea la cierra (`sesCerrarDeAdmin_`). 2ª pasada: con el atajo y de baja, desconectar no le devuelve
       nada de ella (2V2, `accionRelojDesvincular`), y el DELETE va aunque la fila no tenga la marca; si `Sesiones` falla, la tarea lo dice
       y se puede volver a correr (2V3); y la emisión y el reloj eligen la misma fila de `atajos_admin`, la primera (2V4).
   (4) N5 · lo que acepta el administrador en el atajo queda en `Consentimientos` como aceptado en el atajo (`consentOrigen_`), y el login de la
       persona no se lo devuelve como firmado por ella (`consentimientosDe`).

   Cada caso entra por el `.gs` REAL, por `doPost` como la app (R17), dice qué función concede o niega (R19) y tiene su discriminador: el mismo
   pedido con el `.gs` parchado (`p425Mundo` con `cambios`). AYUDANTES DE OTROS ARCHIVOS (por eso va después de `p391`, `p394a`, `p425`, `p426` y
   `p427-relojes-servidor` en `casos.json` y en `soloConGs`): `p425Mundo`, `p426Mundo`, `p426Conecta` y `p391Token`. Las `const` de otro archivo NO se ven desde éste en
   el navegador (`pruebas/LEEME.md`): las personas y la contraseña de prueba van repetidas acá, y las del panel se leen de la hoja `Accesos`
   del mismo mundo. Ids y valores inventados: ⚠️ EL REPO ES PÚBLICO.
   ══════════════════════════════════════════════════════════════════════════════════════════════ */

const K06_ROSA = ['Rosa Mena', '12345678'];          // = P425.rosa
const K06_CLAVE_PERSONA = 'ClaveLarga2026';          // = P425_CLAVE_PERSONA, la que usa `m.entrar`
const K06_TOPE = 'Demasiados intentos seguidos. Espera unos minutos.';   // D7 · el texto de `accTope_`
const K06_RESP_TOPE = JSON.stringify({ ok: false, motivo: 'frenado', error: K06_TOPE });
const K06_CONSENT_7 = ['Fecha', 'IdConsentimiento', 'Persona', 'Empresa', 'Cedula', 'Versiones', 'AppVersion'];   // la hoja de antes de K06
const K06_F = 1767000000000;   // la hora de una aceptación, en milisegundos, como la manda `consentSync`

/* El mundo de P425 con Rosa entre los atajos del administrador y `doPost` a mano. `opc.consentViejo`: la hoja `Consentimientos` como la
   tiene producción, con el encabezado de siete columnas (y sus filas). */
function k06Mundo(cambios, opc) {
  opc = opc || {};
  return p425Mundo({ cambios, exportar: ['accionAdminEntrarComo', 'doPost'], antesDeCargar: env => {
    env.__libro.getSheetByName('Config Empresa').appendRow(['', 'atajos_admin',
      JSON.stringify([{ empresa: 'Helitec', nombre: K06_ROSA[0], cedula: K06_ROSA[1] }])]);
    if (opc.consentViejo) {
      const sh = env.__libro.insertSheet('Consentimientos');
      sh.appendRow(K06_CONSENT_7);
      (opc.consentViejo.filas || []).forEach(f => sh.appendRow(f));
    }
  } });
}
/* La contraseña de una fila de `Accesos` del mismo mundo (la escribe `p391Hojas`). */
function k06Clave(m, usuario) { return String((m.hoja('Accesos').filter(f => String(f[0]) === usuario)[0] || [])[1] || ''); }
/* Un pedido por `doPost`, como lo manda la app: devuelve el TEXTO de la respuesta, para comparar byte por byte. */
function k06Post(m, p) { return m.a.doPost({ postData: { contents: JSON.stringify(p) }, parameter: {} }).getContent(); }
function k06J(t) { try { return JSON.parse(t); } catch (e) { return { crudo: String(t) }; } }
function k06Login(m, cedula, pass, tel) { return k06Post(m, { action: 'login', empresa: 'Helitec', cedula, pass, dispositivoId: tel, recordar: '1' }); }
function k06Panel(m, usuario, pass, tel, recordar) {
  return k06Post(m, Object.assign({ action: 'supervisor', usuario, empresa: usuario, pass, dispositivoId: tel }, recordar ? { recordar: '1' } : {}));
}
/* El administrador entra «como» Rosa desde ese teléfono (`accionAdminEntrarComo`). */
function k06EntraComo(m, tel) {
  return k06J(k06Post(m, { action: 'admin_entrar_como', usuario: '*', pass: k06Clave(m, '*'), cedula: K06_ROSA[1], dispositivoId: tel, recordar: '1' }));
}
/* Lo que manda la app 7.87 al aceptar el consentimiento (`consentSync`, index.html:14234 → `empEncolar` → `empFlush`): sin sesión, con el
   `dispositivoId` del teléfono, `versiones` como texto JSON y la hora en milisegundos. */
function k06Aceptar(m, tel, items, fecha) {
  return k06J(k06Post(m, { action: 'consentimiento_guardar', dispositivoId: tel,
    idPrevio: 'consent_rosa mena_' + Object.keys(items).map(k => k + items[k]).join('-'),
    persona: K06_ROSA[0], empresa: 'Helitec', cedula: K06_ROSA[1], versiones: JSON.stringify(items), fecha, app: '7.87' }));
}
function k06Falta(r) { return r && r.faltan ? 'el mundo no se armó o el parche no encontró su texto: ' + r.faltan.join(' · ') : ''; }
/* Cuántas líneas del reloj hay en la bitácora. */
function k06LineasReloj(m) { return m.hoja('Bitácora').filter(f => /^reloj_/.test(String(f[2]))).length; }

/* ── (1) D7 · el freno avisa, y no es un oráculo ── */

PRUEBAS.caso('🔒 K06 · D7 · el freno contesta lo mismo con la contraseña buena y con la mala: la persona, el panel y el administrador', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Niega un oráculo. El freno se mira ANTES que la contraseña: en `accionLogin`, `accFrenado(frenoKey, …)` va antes de `credVerificar`; en
     `accionSupervisor`, antes de `accesoPanel_` (y de `validarAcceso`). Los dos contestan `accTope_`, el aviso de D7. Seis fallos desde un
     teléfono lo frenan (`ACC_MAX_DISPOSITIVO`). */
  const correr = cambios => {
    const m = k06Mundo(cambios);
    if (m.faltan) return { faltan: m.faltan };
    if (m.entrar(K06_ROSA, 'tel-rosa').error) return { faltan: ['Rosa no entró'] };
    const helitec = k06Clave(m, 'helitec'), adm = k06Clave(m, '*');
    for (let i = 0; i < 6; i++) {
      k06Login(m, K06_ROSA[1], 'mala-' + i, 'tel-f1'); k06Panel(m, 'helitec', 'mala-' + i, 'tel-p1'); k06Panel(m, '*', 'mala-' + i, 'tel-a1');
    }
    return {
      /* [la mala, la buena]: en ese orden, porque la buena que entra limpia el contador (`accLimpiar`). */
      login: [k06Login(m, K06_ROSA[1], 'otra-mala', 'tel-f1'), k06Login(m, K06_ROSA[1], K06_CLAVE_PERSONA, 'tel-f1')],
      panel: [k06Panel(m, 'helitec', 'otra-mala', 'tel-p1', true), k06Panel(m, 'helitec', helitec, 'tel-p1', true)],
      adm: [k06Panel(m, '*', 'otra-mala', 'tel-a1', true), k06Panel(m, '*', adm, 'tel-a1', true)],
      otroTel: [k06J(k06Login(m, K06_ROSA[1], K06_CLAVE_PERSONA, 'tel-f2')).ok, k06J(k06Panel(m, 'helitec', helitec, 'tel-p2')).ok,
                k06J(k06Panel(m, '*', adm, 'tel-a2')).ok]
    };
  };
  const r = correr();
  if (r.faltan) { PRUEBAS.cierto(false, k06Falta(r)); return; }
  [['la persona (`login`)', r.login], ['el panel (`supervisor`)', r.panel], ['el administrador (`supervisor` con «*»)', r.adm]].forEach(([q, par]) => {
    PRUEBAS.igual(par[0], par[1], '🔴 ' + q + ': con la buena y con la mala, la MISMA respuesta, byte por byte');
    PRUEBAS.igual(par[0], K06_RESP_TOPE, '🔴 ' + q + ': y es el aviso del freno (D7)');
  });
  PRUEBAS.falso(/\b(vos|tenés|podés|esperá|querés)\b/i.test(K06_TOPE), 'el aviso, en español neutro (R1)');
  PRUEBAS.igual(r.otroTel, [true, true, true], 'CONTROL · el freno es de ese teléfono: desde otro, las tres entran con la buena');
  /* Discriminador 1: el login que mira la contraseña antes que el freno. Así el freno le dice a quien prueba cuál es la buena. */
  const d1 = correr([['  if (accFrenado(frenoKey, p.dispositivoId)) return accTope_();\n  var c = credVerificar(empresa, cedula, clave);\n',
                      '  var c = credVerificar(empresa, cedula, clave);\n  if (!c && accFrenado(frenoKey, p.dispositivoId)) return accTope_();\n']]);
  if (d1.faltan) PRUEBAS.cierto(false, k06Falta(d1));
  else PRUEBAS.igual([d1.login[0], k06J(d1.login[1]).ok], [K06_RESP_TOPE, true],
    'discriminador: con el freno después de la contraseña, la mala recibe el aviso y la buena entra: el freno dice cuál es la buena');
  /* Discriminador 2: sin el aviso de `accionSupervisor`, el panel frenado contesta «incorrecta», como antes de K06. */
  const d2 = correr([['  if (kFreno && pFreno && !sesEsToken(String(pFreno).trim()) && accFrenado(String(kFreno).trim(), p.dispositivoId)) return accTope_();\n', '']]);
  if (d2.faltan) PRUEBAS.cierto(false, k06Falta(d2));
  else PRUEBAS.igual([k06J(d2.panel[1]).error, k06J(d2.adm[1]).error], ['Usuario o contraseña incorrecta', 'Usuario o contraseña incorrecta'],
    'discriminador: sin el aviso, el panel y el administrador frenados contestan «incorrecta»');
});

PRUEBAS.caso('🔒 K06 · D7 · el freno contesta lo mismo con una cuenta que existe y con una que no', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Niega un oráculo de cuentas. El fallo se anota exista o no la cuenta: `accionLogin` llama a `accAnotarFallo` cuando `credVerificar` da
     null, que es lo que da también sin credencial; `validarAcceso` lo anota al final para cualquier usuario. Y el freno se mira antes. */
  const correr = cambios => {
    const m = k06Mundo(cambios);
    if (m.faltan) return { faltan: m.faltan };
    if (m.entrar(K06_ROSA, 'tel-rosa').error) return { faltan: ['Rosa no entró'] };
    const r = { primera: [k06Login(m, K06_ROSA[1], 'mala', 'tel-e1'), k06Login(m, '99999999', 'mala', 'tel-e2')],
                primeraPanel: [k06Panel(m, 'helitec', 'mala', 'tel-e3'), k06Panel(m, 'noexiste', 'mala', 'tel-e4')] };
    for (let i = 0; i < 6; i++) {
      k06Login(m, K06_ROSA[1], 'mala', 'tel-e1'); k06Login(m, '99999999', 'mala', 'tel-e2');
      k06Panel(m, 'helitec', 'mala', 'tel-e3'); k06Panel(m, 'noexiste', 'mala', 'tel-e4');
    }
    r.login = [k06Login(m, K06_ROSA[1], 'mala', 'tel-e1'), k06Login(m, '99999999', 'mala', 'tel-e2')];
    r.panel = [k06Panel(m, 'helitec', 'mala', 'tel-e3'), k06Panel(m, 'noexiste', 'mala', 'tel-e4')];
    return r;
  };
  const r = correr();
  if (r.faltan) { PRUEBAS.cierto(false, k06Falta(r)); return; }
  PRUEBAS.igual(r.primera[0], r.primera[1], 'guarda · antes del freno, la persona que existe y la que no reciben lo mismo («credenciales»)');
  PRUEBAS.igual(r.primeraPanel[0], r.primeraPanel[1], 'guarda · y la cuenta del panel que existe y la que no, también');
  PRUEBAS.igual(r.login, [K06_RESP_TOPE, K06_RESP_TOPE], '🔴 frenadas, la persona que existe y la que no reciben el MISMO aviso');
  PRUEBAS.igual(r.panel, [K06_RESP_TOPE, K06_RESP_TOPE], '🔴 y la cuenta del panel que existe y la que no, también');
  /* Discriminadores: el fallo que se anota sólo si la cuenta existe (en `accionLogin` y en `validarAcceso`). Entonces el freno lo dice. */
  const d1 = correr([['  var c = credVerificar(empresa, cedula, clave);\n  if (!c) {\n    accAnotarFallo(frenoKey, p.dispositivoId);\n',
                      '  var c = credVerificar(empresa, cedula, clave);\n  if (!c) {\n    if (credR) accAnotarFallo(frenoKey, p.dispositivoId);\n']]);
  const d2 = correr([['  accAnotarFallo(key, disp);\n  return null;\n}\n', '  if (norm(key) === "helitec") accAnotarFallo(key, disp);\n  return null;\n}\n']]);
  if (d1.faltan || d2.faltan) { PRUEBAS.cierto(false, k06Falta(d1.faltan ? d1 : d2)); return; }
  PRUEBAS.igual([d1.login[0] === K06_RESP_TOPE, k06J(d1.login[1]).motivo], [true, 'credenciales'],
    'discriminador: si sólo cuenta la que existe, la persona inventada nunca se frena y el freno dice quién existe');
  PRUEBAS.igual([d2.panel[0] === K06_RESP_TOPE, k06J(d2.panel[1]).error], [true, 'Usuario o contraseña incorrecta'],
    'discriminador: lo mismo con la cuenta del panel');
});

PRUEBAS.caso('🔒 K06 · D7 · el token no se frena: con el teléfono frenado, la sesión guardada del panel y la del administrador entran', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Concede: `validarAcceso`, que resuelve el token ANTES que el freno (S4: un token que no resuelve no anota fallo), y el aviso nuevo de
     `accionSupervisor`, que no se mira cuando lo que llega es un token (`sesEsToken`). Es lo que usa la app al abrir (`portalAutoLoginSupervisor`). */
  const correr = cambios => {
    const m = k06Mundo(cambios);
    if (m.faltan) return { faltan: m.faltan };
    const helitec = k06Clave(m, 'helitec'), adm = k06Clave(m, '*');
    const tokH = k06J(k06Panel(m, 'helitec', helitec, 'tel-t1', true)).sesion, tokA = k06J(k06Panel(m, '*', adm, 'tel-t2', true)).sesion;
    for (let i = 0; i < 6; i++) { k06Panel(m, 'helitec', 'mala-' + i, 'tel-t1'); k06Panel(m, '*', 'mala-' + i, 'tel-t2'); }
    return { tokens: [!!tokH, !!tokA],
             conClave: [k06J(k06Panel(m, 'helitec', helitec, 'tel-t1')).motivo, k06J(k06Panel(m, '*', adm, 'tel-t2')).motivo],
             conToken: [k06J(k06Panel(m, 'helitec', tokH, 'tel-t1')).ok, k06J(k06Panel(m, '*', tokA, 'tel-t2')).ok] };
  };
  const r = correr();
  if (r.faltan) { PRUEBAS.cierto(false, k06Falta(r)); return; }
  PRUEBAS.igual(r.tokens, [true, true], 'guarda · el panel y el administrador recibieron su sesión');
  PRUEBAS.igual(r.conClave, ['frenado', 'frenado'], 'CONTROL · después de seis malas, esos teléfonos están frenados para la contraseña, aun la buena');
  PRUEBAS.igual(r.conToken, [true, true], '🔴 y con la sesión guardada entran igual');
  /* Discriminador: el aviso nuevo sin mirar si llega un token. */
  const d = correr([['!sesEsToken(String(pFreno).trim()) && ', '']]);
  if (d.faltan) { PRUEBAS.cierto(false, k06Falta(d)); return; }
  PRUEBAS.igual(d.conToken, [false, false], 'discriminador: si el aviso no mira el token, la sesión guardada queda frenada');
});

/* ── (2) H8 · el contador de la cuenta del administrador ── */

PRUEBAS.caso('🔒 K06 · H8 · sesenta fallos con el usuario «-» no frenan al administrador «*»; sesenta con «*», sí', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Concede: `accClaveCuenta`, que cuenta al centinela «*» aparte (`accint_k__adm`), mirado literal y recortado como en el bloque del
     administrador de `validarAcceso`. `norm` vuelve «*» y «-» la misma cadena vacía: con la clave armada sólo por `norm`, sesenta fallos con
     «-» desde sesenta teléfonos (el tope por cuenta, `ACC_MAX_CUENTA`) dejaban afuera la contraseña buena del administrador en un teléfono
     nuevo (auditoría de P438, H8). */
  const correr = (usuario, cambios) => {
    const m = k06Mundo(cambios);
    if (m.faltan) return { faltan: m.faltan };
    for (let i = 0; i < 60; i++) k06Panel(m, usuario, 'mala-' + i, 'tel-x' + i);
    const a = k06J(k06Panel(m, '*', k06Clave(m, '*'), 'tel-nuevo')), h = k06J(k06Panel(m, 'helitec', k06Clave(m, 'helitec'), 'tel-nuevo-2'));
    return { adm: a.ok ? 'entra' : String(a.motivo || a.error), helitec: h.ok ? 'entra' : String(h.motivo || h.error) };
  };
  const guion = correr('-'), estrella = correr('*');
  if (guion.faltan || estrella.faltan) { PRUEBAS.cierto(false, k06Falta(guion.faltan ? guion : estrella)); return; }
  PRUEBAS.igual(guion.adm, 'entra', '🔴 sesenta fallos con «-» desde sesenta teléfonos: el administrador entra con la buena desde uno nuevo');
  PRUEBAS.igual(estrella.adm, 'frenado', 'CONTROL · sesenta fallos con «*»: el administrador queda frenado, y lo dice (D7)');
  PRUEBAS.igual([guion.helitec, estrella.helitec], ['entra', 'entra'], 'CONTROL · y ninguno de los dos frena a otra cuenta');
  /* Discriminador: sin contar aparte al «*». */
  const d = correr('-', [['  if (String(key == null ? "" : key).trim() === "*") return "accint_k__adm";\n', '']]);
  if (d.faltan) { PRUEBAS.cierto(false, k06Falta(d)); return; }
  PRUEBAS.igual(d.adm, 'frenado', 'discriminador: sin la clave propia del «*», los fallos de «-» lo frenan');
});

/* ── (3) «Entrar como…» y la baja ── */

PRUEBAS.caso('🔒 K06 · con «Entrar como…» la baja se sigue mirando: conectar, preguntar y ver, no; desconectar, sí', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Niega: `relojesPersona_` → `nominaPersonaDeBaja_` (la columna Estado de `Nómina`, la 14), también para la sesión del atajo, como para la
     propia. La sesión del atajo se emitió antes de la baja: después `accionAdminEntrarComo` ya no la daría (`registroEnNomina_` no ve las
     bajas). Desconectar sigue abierto (`relojesPersona_(p, true)`): sólo achica lo que se trae. VER lo suyo estando de baja es sólo de la
     persona (`relojesPersona_(p, "persona")`; verificador de K06, V2): con el atajo, ver le mostraba al administrador el sueño de alguien que
     ya no está en la empresa. La baja se escribe a mano en la `Nómina`, como la del verificador: la sincronización, que cierra las sesiones
     (`sesCerrarDePersona_`), no la vio. */
  const correr = cambios => {
    const m = k06Mundo(cambios);
    if (m.faltan) return { faltan: m.faltan };
    const como = k06EntraComo(m, 'tel-admin');
    if (!como.ok || !como.sesion) return { faltan: ['el atajo no dio sesión: ' + (como.motivo || '')] };
    const nom = m.env.__libro.getSheetByName('Nómina'), v = nom.getDataRange().getValues();
    for (let i = 1; i < v.length; i++) if (String(v[i][2]) === K06_ROSA[1]) nom.getRange(i + 1, 14).setValue('Baja');
    const pedir = (a, x) => m.reloj(a, K06_ROSA, 'tel-admin', como.sesion, x);
    const r = [pedir('wearable_vincular', { marca: 'garmin', consiento: true }), pedir('wearable_estado'), pedir('wearable_mis_datos'),
               pedir('wearable_desvincular', { marca: 'garmin' })];
    return { motivos: r.map(x => x.ok ? 'ok' : String(x.motivo || x.error)), ver: r[2], junction: m.junction.pedidos.length,
             relojes: m.hoja('Relojes').length, otraVez: k06EntraComo(m, 'tel-admin-2').motivo || '' };
  };
  const r = correr();
  if (r.faltan) { PRUEBAS.cierto(false, k06Falta(r)); return; }
  PRUEBAS.igual(r.motivos, ['baja', 'baja', 'baja', 'ok'], '🔴 con el atajo y la persona de baja: conectar, preguntar y ver, no; desconectar, sí');
  PRUEBAS.igual([Object.keys(r.ver).sort(), r.junction, r.relojes], [['error', 'motivo', 'ok'], 0, 0],
    '🔴 ver no trae nada de ella (ni marcas ni días), y nadie llamó a Junction ni escribió la fila');
  PRUEBAS.igual(r.otraVez, 'no_en_nomina', 'CONTROL · de baja, el atajo ya no da una sesión nueva');
  /* CONTROL · la persona, con su propia sesión y de baja, sigue viendo lo suyo (`relojesPersona_(p, "persona")`). */
  const m2 = k06Mundo();
  const s2 = m2.entrar(K06_ROSA, 'tel-rosa');
  if (s2.error) { PRUEBAS.cierto(false, 'Rosa no entró: ' + s2.error); return; }
  const nom2 = m2.env.__libro.getSheetByName('Nómina'), v2 = nom2.getDataRange().getValues();
  for (let i = 1; i < v2.length; i++) if (String(v2[i][2]) === K06_ROSA[1]) nom2.getRange(i + 1, 14).setValue('Baja');
  const suya = m2.reloj('wearable_mis_datos', K06_ROSA, 'tel-rosa', s2.token);
  PRUEBAS.igual([suya.ok, suya.deBaja, Array.isArray(suya.dias)], [true, true, true], 'CONTROL · con su propia sesión y de baja, Rosa ve lo suyo y que está de baja');
  /* Discriminador 1: una excepción de la baja para el atajo. */
  const d = correr([['  if (deBaja && !aunDeBaja) return', '  if (deBaja && !aunDeBaja && !delAtajo) return']]);
  if (d.faltan) { PRUEBAS.cierto(false, k06Falta(d)); return; }
  PRUEBAS.igual(d.motivos[0], 'ok', 'discriminador: con la baja salteada para el atajo, conecta');
  /* Discriminador 2 (V2): sin la línea que le saca al atajo la excepción de ver, el atajo ve el reloj de alguien de baja. */
  const d2 = correr([['  if (aunDeBaja === "persona" && delAtajo) aunDeBaja = false;\n', '']]);
  if (d2.faltan) { PRUEBAS.cierto(false, k06Falta(d2)); return; }
  PRUEBAS.igual([d2.motivos[2], !!d2.ver.deBaja], ['ok', true], 'discriminador: sin la línea de V2, el atajo ve lo de Rosa de baja');
  /* Discriminador 3 (V2): `mis_datos` con la excepción de antes (`true`), que vale también para el atajo. */
  const d3 = correr([['  var q = relojesPersona_(p, "persona");', '  var q = relojesPersona_(p, true);']]);
  if (d3.faltan) { PRUEBAS.cierto(false, k06Falta(d3)); return; }
  PRUEBAS.igual(d3.motivos[2], 'ok', 'discriminador: con `relojesPersona_(p, true)` en `mis_datos`, el atajo ve lo de Rosa de baja');
});

/* ── Lo que encontró el verificador de K06: la sesión del atajo después de que se le revoca al administrador (V1) ── */

PRUEBAS.caso('🔒 K06 · verificador V1 · cambiar la clave del administrador con la tarea cierra también las sesiones de «Entrar como…»: el reloj deja de contestarles', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Niega: `sesCerrarDeAdmin_`, que llama `accesos_admin_set` (la forma de «sacar a todos»): además de las del «*», cierra las filas de
     `Sesiones` que dicen «atajo» en `Origen`, leída como la lee `sesResolver`. Una sesión cerrada no resuelve, y `relojesPersona_` contesta
     `necesita_clave`, como a cualquier sesión que terminó. La sesión propia de la persona no se toca. La tarea entra por `doPost`, como la
     corre quien la usa (R17). */
  const correr = cambios => {
    const m = k06Mundo(cambios);
    if (m.faltan) return { faltan: m.faltan };
    const s = m.entrar(K06_ROSA, 'tel-rosa');
    if (s.error) return { faltan: ['Rosa no entró: ' + s.error] };
    m.reloj('wearable_vincular', K06_ROSA, 'tel-rosa', s.token, { marca: 'garmin', consiento: true });
    m.junction.conectar(String((m.hoja('Relojes')[0] || [])[4] || ''), 'garmin');
    m.reloj('wearable_estado', K06_ROSA, 'tel-rosa', s.token);                  // y la fila se entera de que Garmin quedó conectado
    const panel = k06J(k06Panel(m, '*', k06Clave(m, '*'), 'tel-admin', true));   // el panel del administrador, recordado en su teléfono
    const como = k06EntraComo(m, 'tel-admin');                                     // y «Entrar como Rosa» en ese mismo teléfono
    if (!panel.sesion || !como.sesion) return { faltan: ['sin la sesión del panel o la del atajo'] };
    const antes = m.reloj('wearable_mis_datos', K06_ROSA, 'tel-admin', como.sesion);
    const tarea = k06J(k06Post(m, { action: 'mantenimiento', token: p391Token(), tarea: 'accesos_admin_set', nueva: 'OtraClaveAdmin2027' }));
    const n0 = k06LineasReloj(m);
    const pedir = (a, x) => m.reloj(a, K06_ROSA, 'tel-admin', como.sesion, x);
    const r = [pedir('wearable_estado'), pedir('wearable_mis_datos'), pedir('wearable_vincular', { marca: 'oura', consiento: true }),
               pedir('wearable_desvincular', { marca: 'garmin' })];
    const emp = k06J(k06Post(m, { action: 'empleado', persona: K06_ROSA[0], empresa: 'Helitec', cedula: K06_ROSA[1], pass: como.sesion,
      dispositivoId: 'tel-admin' }));
    const propia = m.reloj('wearable_mis_datos', K06_ROSA, 'tel-rosa', s.token);
    const filas = tel => m.hoja('Sesiones').filter(f => String(f[3]) === tel).map(f => [String(f[14] == null ? '' : f[14]), String(f[11])]).sort();
    return { antes: [antes.ok, (antes.conectadas || []).join(',')], tarea: [tarea.ok, tarea.r && tarea.r.sesionesCerradas],
             motivos: r.map(x => x.ok ? 'ok' : String(x.motivo || x.error)), nuevas: k06LineasReloj(m) - n0,
             empleado: emp.ok ? 'ok' : String(emp.motivo || emp.error), propia: [propia.ok, (propia.conectadas || []).join(',')],
             admin: filas('tel-admin'), rosa: filas('tel-rosa') };
  };
  const r = correr();
  if (r.faltan) { PRUEBAS.cierto(false, k06Falta(r)); return; }
  PRUEBAS.igual(r.antes, [true, 'garmin'], 'guarda · antes de la tarea, el atajo ve el Garmin de Rosa');
  PRUEBAS.igual(r.tarea, [true, 2], '🔴 la tarea cierra dos: la del panel del administrador y la del atajo');
  PRUEBAS.igual(r.admin, [['', 'cerrada'], ['atajo', 'cerrada']], '🔴 en el teléfono del administrador no queda ninguna sesión activa');
  PRUEBAS.igual(r.motivos, ['necesita_clave', 'necesita_clave', 'necesita_clave', 'necesita_clave'],
    '🔴 con la sesión del atajo cerrada, las cuatro acciones contestan como a una sesión que terminó');
  PRUEBAS.igual(r.nuevas, 0, '🔴 y no queda ninguna línea del reloj: no se hizo nada');
  PRUEBAS.igual(r.empleado, 'necesita_clave', '🔴 tampoco lee ya sus resultados (`empleado`), que el atajo alcanzaba desde antes de K06');
  PRUEBAS.igual([r.rosa, r.propia], [[['', 'activa']], [true, 'garmin']], 'CONTROL · la sesión propia de Rosa sigue activa y ve su Garmin');
  /* Discriminador: la tarea cerrando sólo las del «*», como antes de la corrección. */
  const d = correr([['      if (!delAdminS && !delAtajoS) continue;\n', '      if (!delAdminS) continue;\n']]);
  if (d.faltan) { PRUEBAS.cierto(false, k06Falta(d)); return; }
  PRUEBAS.igual([d.tarea, d.admin, d.motivos[1]], [[true, 1], [['', 'cerrada'], ['atajo', 'activa']], 'ok'],
    'discriminador: cerrando sólo las del «*», la del atajo queda activa y sigue viendo el reloj');
});

PRUEBAS.caso('🔒 K06 · verificador V1 · sacar a la persona de `atajos_admin` le corta el reloj a la sesión del atajo que ya estaba abierta', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Niega: `relojesPersona_`, que con la sesión del atajo vuelve a mirar `atajos_admin` en cada pedido con `atajoAdminDe_` —la misma elección
     que hace `accionAdminEntrarComo` al emitirla: la primera fila con esa cédula— y exige que sea de la empresa de la sesión. Si no está,
     contesta `necesita_clave`, como a una sesión cerrada. Si `Config Empresa` no se puede leer, `sesion_no_leida` (`atajosAdminLeer_(true)`
     relanza y `relojesPersona_` lo sube como `sesErrorLectura_`): no es «salió de la lista». La sesión propia no pasa por ahí. Los pedidos van
     por `doPost`, como la app: una lectura que falla la contesta el router (`respuestaDeError_`). */
  const ATAJO_EN = empresa => JSON.stringify([{ empresa, nombre: K06_ROSA[0], cedula: K06_ROSA[1] }]);
  const correr = (cambios, valor, ilegible) => {
    const m = k06Mundo(cambios);
    if (m.faltan) return { faltan: m.faltan };
    const s = m.entrar(K06_ROSA, 'tel-rosa');
    if (s.error) return { faltan: ['Rosa no entró: ' + s.error] };
    const como = k06EntraComo(m, 'tel-admin');
    if (!como.ok || !como.sesion) return { faltan: ['el atajo no dio sesión: ' + (como.motivo || '')] };
    const pedir = (tel, tok, a, x) => k06J(k06Post(m, Object.assign({ action: a, empresa: 'Helitec', persona: K06_ROSA[0], cedula: K06_ROSA[1],
      dispositivoId: tel, pass: tok }, x || {})));
    const cuatro = (tel, tok) => [pedir(tel, tok, 'wearable_estado'), pedir(tel, tok, 'wearable_mis_datos'),
      pedir(tel, tok, 'wearable_vincular', { marca: 'garmin', consiento: true }), pedir(tel, tok, 'wearable_desvincular', { marca: 'garmin' })]
      .map(x => x.ok ? 'ok' : String(x.motivo || x.error));
    const antes = pedir('tel-admin', como.sesion, 'wearable_mis_datos').ok;
    const cfg = m.env.__libro.getSheetByName('Config Empresa');
    if (valor != null) {
      const v = cfg.getDataRange().getValues();
      for (let i = 0; i < v.length; i++) if (String(v[i][1]) === 'atajos_admin') cfg.getRange(i + 1, 3).setValue(valor);
    }
    const leer = cfg.getDataRange;
    if (ilegible) cfg.getDataRange = () => { throw new Error('falla simulada al leer la planilla'); };
    const n0 = k06LineasReloj(m);
    const atajo = cuatro('tel-admin', como.sesion), nuevas = k06LineasReloj(m) - n0, propia = cuatro('tel-rosa', s.token);
    cfg.getDataRange = leer;
    return { antes, atajo, nuevas, propia };
  };
  const NECESITA4 = ['necesita_clave', 'necesita_clave', 'necesita_clave', 'necesita_clave'], OK4 = ['ok', 'ok', 'ok', 'ok'];
  const sigue = correr(null, null), sacada = correr(null, '[]'), movida = correr(null, ATAJO_EN('Aerotaxi Sur')), ilegible = correr(null, null, true);
  const f = [sigue, sacada, movida, ilegible].filter(x => x.faltan)[0];
  if (f) { PRUEBAS.cierto(false, k06Falta(f)); return; }
  PRUEBAS.igual([sigue.antes, sigue.atajo], [true, OK4], 'CONTROL · con Rosa en la lista, el atajo maneja su reloj');
  PRUEBAS.igual([sacada.antes, sacada.atajo, sacada.nuevas], [true, NECESITA4, 0],
    '🔴 sacada de `atajos_admin`, la sesión del atajo que ya estaba abierta deja de ver y de manejar su reloj, y no deja líneas');
  PRUEBAS.igual(sacada.propia, OK4, 'CONTROL · la sesión propia de Rosa no depende de la lista');
  PRUEBAS.igual(movida.atajo, NECESITA4, '🔴 con su atajo en otra empresa, la sesión de Helitec tampoco vale');
  PRUEBAS.igual([ilegible.atajo, ilegible.propia], [['sesion_no_leida', 'sesion_no_leida', 'sesion_no_leida', 'sesion_no_leida'], OK4],
    '🔴 con `Config Empresa` ilegible, el atajo recibe `sesion_no_leida` (no «salió de la lista»), y la sesión propia ni se entera');
  /* Discriminadores, uno por cada parte del arreglo. */
  const LINEA = '    if (!atajoR || norm(nominaEmpresaCanon(alias, atajoR.empresa)) !== norm(empCanon)) return NECESITA;\n';
  const d1 = correr([[LINEA, '']], '[]');
  if (d1.faltan) { PRUEBAS.cierto(false, k06Falta(d1)); return; }
  PRUEBAS.igual(d1.atajo, OK4, 'discriminador: sin volver a mirar la lista, la sesión del atajo sigue manejando el reloj de Rosa sacada');
  const d2 = correr([[LINEA, '    if (!atajoR) return NECESITA;\n']], ATAJO_EN('Aerotaxi Sur'));
  if (d2.faltan) { PRUEBAS.cierto(false, k06Falta(d2)); return; }
  PRUEBAS.igual(d2.atajo, OK4, 'discriminador: sin mirar la empresa, la sesión de Helitec vale con el atajo en otra');
  const d3 = correr([['    try { atajoR = atajoAdminDe_(ced, true); } catch (eA) { throw sesErrorLectura_(eA); }\n', '    atajoR = atajoAdminDe_(ced);\n']], null, true);
  if (d3.faltan) { PRUEBAS.cierto(false, k06Falta(d3)); return; }
  PRUEBAS.igual(d3.atajo, NECESITA4, 'discriminador: leyendo la lista sin `lanzar`, la planilla ilegible se toma por «no está»');
  const d4 = correr([['  } catch (e) { if (lanzar) throw e; }\n  return [];\n}', '  } catch (e) {}\n  return [];\n}']], null, true);
  if (d4.faltan) { PRUEBAS.cierto(false, k06Falta(d4)); return; }
  PRUEBAS.igual(d4.atajo, NECESITA4, 'discriminador: con `atajosAdminLeer_` tragándose la falla, también');
});

PRUEBAS.caso('🔒 K06 · con el candado ocupado, la desconexión que hace el atajo también queda en la bitácora con origen «atajo»', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* R24 · las líneas del reloj se escriben por DOS caminos. Uno, las que devuelve el candado (`r.lineas`), lo mide p427-relojes-servidor. El
     otro es `accionRelojDesvincular` con el candado ocupado: la desconexión ya pasó en Junction y la línea va igual (R3), con una llamada
     propia a `bitacoraServidor`. Concede el origen: `relojesLinea_` → `relojesQuien_`, que esa rama también usa (`lineaPersona.quien`).
     Que corrió esa rama lo dice la fila: con el candado ocupado no se escribe, y sigue con Garmin. */
  const CANDADO = [['    if (!tomado) return { ocupado: true };\n    var v = sh.getDataRange().getValues(), n = 0, actual = null;',
                    '    if (!tomado || (P426_FALLA.candado && P426_FALLA.candado())) return { ocupado: true };\n    var v = sh.getDataRange().getValues(), n = 0, actual = null;']];
  const correr = (conAtajo, cambios) => {
    const m = p426Mundo({ cambios: CANDADO.concat(cambios || []), exportar: ['accionAdminEntrarComo', 'doPost'], antesDeCargar: env => {
      env.P426_FALLA = { candado: null };
      env.__libro.getSheetByName('Config Empresa').appendRow(['', 'atajos_admin',
        JSON.stringify([{ empresa: 'Helitec', nombre: K06_ROSA[0], cedula: K06_ROSA[1] }])]);
    } });
    if (m.faltan) return { faltan: m.faltan };
    const c = p426Conecta(m, K06_ROSA, 'tel-rosa', ['garmin']);
    if (c.error) return { faltan: [c.error] };
    m.reloj('wearable_estado', K06_ROSA, 'tel-rosa', c.token);   // la fila pasa a tener Garmin
    let tel = 'tel-rosa', tok = c.token;
    if (conAtajo) {
      const como = k06EntraComo(m, 'tel-admin');
      if (!como.ok || !como.sesion) return { faltan: ['el atajo no dio sesión: ' + (como.motivo || '')] };
      tel = 'tel-admin'; tok = como.sesion;
    }
    const n0 = m.hoja('Bitácora').length;
    m.env.P426_FALLA.candado = () => true;
    let d;
    try { d = m.reloj('wearable_desvincular', K06_ROSA, tel, tok, { marca: 'garmin' }); } finally { m.env.P426_FALLA.candado = null; }
    return { ok: [d.ok, d.desvinculado], marcas: String((m.filaDe(K06_ROSA[1]) || [])[6] || ''),
             nuevas: m.hoja('Bitácora').slice(n0).filter(f => String(f[2]) === 'reloj_desvinculado')
               .map(f => [String(f[4]), String(f[6]), String(JSON.parse(f[12]).origen)]) };
  };
  const atajo = correr(true), propia = correr(false);
  if (atajo.faltan || propia.faltan) { PRUEBAS.cierto(false, k06Falta(atajo.faltan ? atajo : propia)); return; }
  PRUEBAS.igual([atajo.ok, atajo.marcas], [[true, true], 'garmin'], 'guarda · desconecta, y la fila no se escribió: corrió la rama del candado ocupado');
  PRUEBAS.igual(atajo.nuevas, [['Rosa Mena', 'atajo', 'atajo']], '🔴 la línea de esa rama, del atajo, dice «atajo» en la columna Origen y en el JSON');
  PRUEBAS.igual(propia.nuevas, [['Rosa Mena', 'app', 'app']], 'CONTROL · la misma rama con la sesión de Rosa dice «app»');
  /* Discriminador: esa rama con un `quien` propio, armado a mano como antes de que pasara por `relojesLinea_`. */
  const d = correr(true, [['lineaPersona.detalle,\n      lineaPersona.quien);', 'lineaPersona.detalle,\n      { actor: q.persona, rol: "persona", origen: "app" });']]);
  if (d.faltan) { PRUEBAS.cierto(false, k06Falta(d)); return; }
  PRUEBAS.igual(d.nuevas.map(l => l[1]), ['app'], 'discriminador: con un `quien` armado en esa rama, la línea del atajo dice «app»');
});

/* ── Lo que encontró la 2ª pasada del verificador de K06 (2V2, 2V3 y 2V4) ── */

/* El texto de `accesos_admin_set` cuando no puede cerrar las sesiones (2V3). */
const K06_SESIONES_NO = 'La contraseña del administrador ya cambió, pero no se pudieron cerrar las sesiones que estaban abiertas (las del ' +
  'administrador y las de «Entrar como…»). Vuelve a correr esta tarea con la misma contraseña nueva.';
/* El candado de `relojesCambiar_` ocupado a pedido (`P425_FALLA.candado`, que arma `p425Mundo`): el mismo parche de p425. */
const K06_FALLA_CANDADO = [['    if (!tomado) return { ocupado: true };\n    var v = sh.getDataRange().getValues(), n = 0, actual = null;\n',
                            '    if (!tomado || P425_FALLA.candado) return { ocupado: true };\n    var v = sh.getDataRange().getValues(), n = 0, actual = null;\n']];
/* Rosa de baja, escrita a mano en la `Nómina` (la columna Estado, la 14), como en el caso de la baja de arriba. */
function k06Baja(m) {
  const nom = m.env.__libro.getSheetByName('Nómina'), v = nom.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (String(v[i][2]) === K06_ROSA[1]) nom.getRange(i + 1, 14).setValue('Baja');
}
/* Lo que Junction tiene conectado para ese usuario. */
function k06EnJunction(m, idJ) { return (m.junction.conexiones[idJ] || []).slice().sort().join(','); }

PRUEBAS.caso('🔒 K06 · 2ª pasada, 2V2 · con el atajo y la persona de baja, desconectar no le devuelve al administrador nada de ella: ni lo conectado ni si tenía reloj', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Niega: `accionRelojDesvincular`, que con la sesión del atajo (`q.origen`, de `relojesPersona_`) y la persona de baja (`q.deBaja`, de
     `nominaPersonaDeBaja_`) contesta lo mismo por sus tres salidas que salen bien (`responder`): sin fila, con la fila escrita y con el
     candado ocupado. Ver lo suyo estando de baja es sólo de la persona (V2), y esta respuesta le devolvía `conectadas` al administrador.
     Concede (los CONTROL): la persona con su propia sesión y de baja, y el atajo sin baja, siguen recibiendo la lista, como con
     `wearable_mis_datos`. Lo que se HACE no cambia: los mismos DELETE y las mismas líneas, con y sin la corrección. */
  const UNA = marca => ({ ok: true, desvinculado: true, marca });
  const conFila = cambios => {
    const m = k06Mundo(K06_FALLA_CANDADO.concat(cambios || []));
    if (m.faltan) return { faltan: m.faltan };
    const s = m.entrar(K06_ROSA, 'tel-rosa');
    if (s.error) return { faltan: ['Rosa no entró: ' + s.error] };
    ['garmin', 'oura'].forEach(x => m.reloj('wearable_vincular', K06_ROSA, 'tel-rosa', s.token, { marca: x, consiento: true }));
    const idJ = String((m.hoja('Relojes')[0] || [])[4] || '');
    ['garmin', 'oura'].forEach(x => m.junction.conectar(idJ, x));
    m.reloj('wearable_estado', K06_ROSA, 'tel-rosa', s.token);                    // la fila se entera: Garmin y Oura
    const como = k06EntraComo(m, 'tel-admin');
    if (!como.ok || !como.sesion) return { faltan: ['el atajo no dio sesión: ' + (como.motivo || '')] };
    const pedir = (marca, tel, tok) => m.reloj('wearable_desvincular', K06_ROSA, tel || 'tel-admin', tok || como.sesion, { marca });
    const sinBaja = pedir('polar');                                                // CONTROL · el atajo, antes de la baja
    k06Baja(m);
    const n0 = m.hoja('Bitácora').length, j0 = m.junction.pedidos.length;
    const polar = pedir('polar'), garmin = pedir('garmin');                        // no la tenía · la tenía (la fila se escribe)
    m.env.P425_FALLA.candado = true;
    let oura;
    try { oura = pedir('oura'); } finally { m.env.P425_FALLA.candado = false; }    // la salida del candado ocupado
    const propia = pedir('withings', 'tel-rosa', s.token);                         // CONTROL · su propia sesión, de baja
    return { sinBaja, polar, garmin, oura, propia, junction: k06EnJunction(m, idJ),
             deletes: m.junction.pedidos.slice(j0).filter(x => x.metodo === 'delete').length,
             lineas: m.hoja('Bitácora').slice(n0).filter(f => String(f[2]) === 'reloj_desvinculado')   // el origen lo miden p427 y el caso del candado
               .map(f => String(JSON.parse(f[12]).detalle.marca)) };
  };
  const sinFila = cambios => {
    const m = k06Mundo(cambios);
    if (m.faltan) return { faltan: m.faltan };
    const como = k06EntraComo(m, 'tel-admin');
    if (!como.ok || !como.sesion) return { faltan: ['el atajo no dio sesión: ' + (como.motivo || '')] };
    k06Baja(m);
    return { r: m.reloj('wearable_desvincular', K06_ROSA, 'tel-admin', como.sesion, { marca: 'garmin' }), relojes: m.hoja('Relojes').length,
             junction: m.junction.pedidos.length };
  };
  const r = conFila(), f = sinFila();
  if (r.faltan || f.faltan) { PRUEBAS.cierto(false, k06Falta(r.faltan ? r : f)); return; }
  PRUEBAS.igual(r.sinBaja.conectadas, ['garmin', 'oura'], 'CONTROL · el atajo, antes de la baja, recibe lo conectado (como con `mis_datos`)');
  PRUEBAS.igual(r.polar, UNA('polar'), '🔴 de baja, desconectar una marca que no tenía contesta «hecho» y nada más: no dice cuáles sí tiene');
  PRUEBAS.igual(r.garmin, UNA('garmin'), '🔴 una que tenía, con la fila escrita: lo mismo');
  PRUEBAS.igual(r.oura, UNA('oura'), '🔴 y por la otra salida, con el candado ocupado: lo mismo');
  PRUEBAS.igual([f.r, f.relojes, f.junction], [UNA('garmin'), 0, 0],
    '🔴 sin fila (nunca conectó nada), lo mismo: la respuesta no dice si alguna vez tuvo reloj; y nadie llamó a Junction');
  PRUEBAS.igual([r.junction, r.deletes, r.lineas], ['', 4, ['garmin', 'oura']],
    'guarda · lo que se hace es lo de siempre: salen los cuatro DELETE, Junction las corta, y las dos que tenía quedan en la bitácora');
  PRUEBAS.cierto(Array.isArray(r.propia.conectadas), 'CONTROL · con su propia sesión y de baja, Rosa sigue recibiendo lo suyo');
  /* Discriminador 1: sin la condición, como antes de la corrección. Las tres salidas vuelven a traer la lista, y lo que se hace es lo mismo. */
  const COND = '  var sinLoSuyo = q.origen === "atajo" && !!q.deBaja;\n';
  const d1 = conFila([[COND, '  var sinLoSuyo = false;\n']]);
  if (d1.faltan) { PRUEBAS.cierto(false, k06Falta(d1)); return; }
  PRUEBAS.igual([d1.polar.conectadas, d1.garmin.conectadas, d1.oura.conectadas], [['garmin', 'oura'], ['oura'], []],
    'discriminador: sin la condición, las tres salidas traen lo conectado');
  PRUEBAS.igual([d1.junction, d1.deletes, d1.lineas], [r.junction, r.deletes, r.lineas], 'y se hace lo mismo con la corrección y sin ella');
  /* Discriminadores 2, 3 y 4: cada salida por su lado, contestando como antes. */
  const d2 = conFila([['    return responder({ ok:true, desvinculado:true, marca: marca, conectadas: ahoraHay.filter(',
                       '    return json({ ok:true, desvinculado:true, marca: marca, conectadas: ahoraHay.filter(']]);
  if (d2.faltan) { PRUEBAS.cierto(false, k06Falta(d2)); return; }
  PRUEBAS.igual([d2.polar, Array.isArray(d2.oura.conectadas)], [UNA('polar'), true], 'discriminador: sin `responder` en la salida del candado ocupado, sólo esa trae la lista');
  const d3 = conFila([['  return responder({ ok:true, desvinculado:true, marca: marca, conectadas: relojesListaMarcas_(g.fila ? g.fila.marcas : "") });',
                       '  return json({ ok:true, desvinculado:true, marca: marca, conectadas: relojesListaMarcas_(g.fila ? g.fila.marcas : "") });']]);
  if (d3.faltan) { PRUEBAS.cierto(false, k06Falta(d3)); return; }
  PRUEBAS.igual([d3.polar.conectadas, d3.oura], [['garmin', 'oura'], UNA('oura')], 'discriminador: sin `responder` en la salida de la fila escrita, la marca que no tenía devuelve las que sí');
  const d4 = sinFila([['  if (!fila) return responder({ ok:true, desvinculado:false });\n', '  if (!fila) return json({ ok:true, desvinculado:false });\n']]);
  if (d4.faltan) { PRUEBAS.cierto(false, k06Falta(d4)); return; }
  PRUEBAS.igual(d4.r, { ok: true, desvinculado: false }, 'discriminador: sin `responder` en la salida sin fila, la respuesta dice que no tenía nada');
  /* Discriminadores de los CONTROL: una condición que no mirara la baja, o que no mirara el atajo. */
  const d5 = conFila([[COND, '  var sinLoSuyo = q.origen === "atajo";\n']]);
  if (d5.faltan) { PRUEBAS.cierto(false, k06Falta(d5)); return; }
  PRUEBAS.igual(d5.sinBaja, UNA('polar'), 'discriminador del CONTROL: sin mirar la baja, el atajo sin baja tampoco recibiría la lista');
  const d6 = conFila([[COND, '  var sinLoSuyo = !!q.deBaja;\n']]);
  if (d6.faltan) { PRUEBAS.cierto(false, k06Falta(d6)); return; }
  PRUEBAS.falso(Array.isArray(d6.propia.conectadas), 'discriminador del CONTROL: sin mirar el atajo, Rosa de baja dejaría de recibir lo suyo');
});

PRUEBAS.caso('K06 · 2ª pasada, 2V2 · desconectar corta en Junction aunque la fila no sepa de esa marca: el DELETE va igual', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Concede el corte: `accionRelojDesvincular` manda el DELETE al usuario de la fila (`fila.idJunction`) sin mirar si la marca está en
     `fila.marcas`. La fila puede estar atrasada respecto de Junction por dos caminos, y los dos están acá: la conexión se hace en Junction,
     con el enlace de `wearable_vincular`, y la fila recién se entera en el próximo `estado`; y un `estado` con el candado ocupado le contesta a
     la app lo que ve en Junction sin escribirlo. La propuesta de la 2ª pasada (no llamar a Junction si la marca no está en la fila ni caída)
     dejaba esas conexiones mandando datos: no se aplica, y este caso la fija como discriminador. */
  const PROPUESTA = [['  var r = fila.idJunction ? relojesPedir_(cfg, "delete", ruta(fila.idJunction)) : null;\n',
    '  if (relojesListaMarcas_(fila.marcas).indexOf(marca) < 0 && !relojesAvisosDe_(fila.avisos).some(function (a) { return a.marca === marca && ' +
    'a.aviso === "caida"; })) return json({ ok:true, desvinculado:true, marca: marca });\n' +
    '  var r = fila.idJunction ? relojesPedir_(cfg, "delete", ruta(fila.idJunction)) : null;\n']];
  const correr = (conAtajo, cambios) => {
    const m = k06Mundo(K06_FALLA_CANDADO.concat(cambios || []));
    if (m.faltan) return { faltan: m.faltan };
    const s = m.entrar(K06_ROSA, 'tel-rosa');
    if (s.error) return { faltan: ['Rosa no entró: ' + s.error] };
    m.reloj('wearable_vincular', K06_ROSA, 'tel-rosa', s.token, { marca: 'garmin', consiento: true });
    const idJ = String((m.hoja('Relojes')[0] || [])[4] || '');
    m.junction.conectar(idJ, 'garmin');                                            // la conexión se hizo en Junction, con el enlace
    let estado = null;
    if (!conAtajo) {                                                                // el otro camino: `estado` con el candado ocupado
      m.env.P425_FALLA.candado = true;
      try { estado = m.reloj('wearable_estado', K06_ROSA, 'tel-rosa', s.token); } finally { m.env.P425_FALLA.candado = false; }
    }
    const guarda = [String((m.hoja('Relojes')[0] || [])[6] || ''), k06EnJunction(m, idJ), estado ? [estado.ok, estado.conectadas] : null];
    let tel = 'tel-rosa', tok = s.token;
    if (conAtajo) {
      const como = k06EntraComo(m, 'tel-admin');
      if (!como.ok || !como.sesion) return { faltan: ['el atajo no dio sesión: ' + (como.motivo || '')] };
      k06Baja(m); tel = 'tel-admin'; tok = como.sesion;
    }
    const d = m.reloj('wearable_desvincular', K06_ROSA, tel, tok, { marca: 'garmin' });
    return { guarda, d, despues: k06EnJunction(m, idJ) };
  };
  const a = correr(true), b = correr(false);
  if (a.faltan || b.faltan) { PRUEBAS.cierto(false, k06Falta(a.faltan ? a : b)); return; }
  PRUEBAS.igual(a.guarda, ['', 'garmin', null], 'guarda · la fila no sabe de Garmin y Junction sí: la conexión se hizo con el enlace');
  PRUEBAS.igual([a.d.ok, a.despues], [true, ''], '🔴 con el atajo y de baja, desconectar la corta en Junction');   // lo que contesta lo mide el caso de arriba
  PRUEBAS.igual(b.guarda, ['', 'garmin', [true, ['garmin']]], 'guarda · `estado` le contestó Garmin a la app con el candado ocupado, y la fila sigue sin saberlo');
  PRUEBAS.igual([b.d.ok, b.despues], [true, ''], '🔴 con su propia sesión, desconectar lo que la app le mostró también lo corta');
  const da = correr(true, PROPUESTA), db = correr(false, PROPUESTA);
  if (da.faltan || db.faltan) { PRUEBAS.cierto(false, k06Falta(da.faltan ? da : db)); return; }
  PRUEBAS.igual([da.despues, db.despues], ['garmin', 'garmin'],
    'discriminador: sin llamar a Junction cuando la fila no tiene la marca (la propuesta), Garmin sigue conectado por los dos caminos');
});

PRUEBAS.caso('🔒 K06 · 2ª pasada, 2V3 · si `Sesiones` falla al cambiar la clave del administrador, la tarea lo dice: la clave cambió, las sesiones no se cerraron, y volver a correrla las cierra', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Niega el «hecho» mudo: `sesCerrarDeAdmin_` lanza si no puede leer `Sesiones` o falla a mitad de la escritura (`sesionesNoCerradas`, con
     las que sí cerró en `cerradas`), y `accesos_admin_set` lo atrapa y contesta `ok:false`, `motivo:"sesiones_no_cerradas"`, con
     `r.claveCambiada` y las cerradas. La línea de la bitácora es la misma acción, con `falla` en el detalle. Concede: la clave nueva ya vale
     (`validarAcceso`, por `supervisor`), y volver a correr la tarea con la hoja sana cierra lo que quedó, porque `sesCerrarDeAdmin_` sólo
     toca las activas. La falla se simula en la hoja `Sesiones` del mundo con el texto que trae Google y un id inventado, para ver que no se
     publica. La tarea entra por `doPost`, como la corre quien la usa (R17). */
  const ID_FALSO = '1' + 'a'.repeat(40);
  const correr = (modo, cambios) => {
    const m = k06Mundo(cambios);
    if (m.faltan) return { faltan: m.faltan };
    const s = m.entrar(K06_ROSA, 'tel-rosa');
    if (s.error) return { faltan: ['Rosa no entró: ' + s.error] };
    const panel = k06J(k06Panel(m, '*', k06Clave(m, '*'), 'tel-admin', true));
    const c1 = k06EntraComo(m, 'tel-admin'), c2 = k06EntraComo(m, 'tel-admin-2');
    if (!panel.sesion || !c1.sesion || !c2.sesion) return { faltan: ['sin la sesión del panel o las del atajo'] };
    const sh = m.env.__libro.getSheetByName('Sesiones'), dr = sh.getDataRange, gr = sh.getRange;
    const falla = () => { throw new Error('Service Spreadsheets failed while accessing document with id ' + ID_FALSO + '.'); };
    if (modo === 'leer') sh.getDataRange = falla;
    if (modo === 'escribir') {                                   // las dos primeras escrituras pasan (la fila del «*»), la tercera falla
      let k = 0;
      sh.getRange = function () {
        const rg = gr.apply(sh, arguments), sv = rg.setValue;
        rg.setValue = function () { if (++k > 2) falla(); return sv.apply(rg, arguments); };
        return rg;
      };
    }
    const tarea = () => k06Post(m, { action: 'mantenimiento', token: p391Token(), tarea: 'accesos_admin_set', nueva: 'OtraClaveAdmin2027' });
    let t;
    try { t = tarea(); } finally { sh.getDataRange = dr; sh.getRange = gr; }
    const bit = () => m.hoja('Bitácora').filter(f => String(f[2]) === 'accesos_admin_set').map(f => JSON.parse(f[12]).detalle);
    const activas = () => m.hoja('Sesiones').filter(f => String(f[11]) === 'activa')
      .map(f => (String(f[2]) === '*' ? '*' : String(f[14] || 'propia')) + '@' + f[3]).sort();
    const ver = (c, tel) => (x => x.ok ? 'ok' : String(x.motivo))(m.reloj('wearable_mis_datos', K06_ROSA, tel, c.sesion));
    const uno = { crudo: t, t: k06J(t), bit: bit(), activas: activas(), atajos: [ver(c1, 'tel-admin'), ver(c2, 'tel-admin-2')],
                  claveNueva: !!k06J(k06Panel(m, '*', 'OtraClaveAdmin2027', 'tel-x')).ok };
    const t2 = k06J(tarea());
    return Object.assign(uno, { otraVez: [t2.ok, t2.r && t2.r.sesionesCerradas], activasDespues: activas() });
  };
  const sana = correr(''), leer = correr('leer'), esc = correr('escribir');
  for (const x of [sana, leer, esc]) if (x.faltan) { PRUEBAS.cierto(false, k06Falta(x)); return; }
  PRUEBAS.igual([sana.t.ok, sana.t.r, sana.bit, sana.atajos],
    [true, { fila: 2, sesionesCerradas: 3 }, [{ origen: 'mantenimiento', sesionesCerradas: 3 }], ['necesita_clave', 'necesita_clave']],
    'CONTROL · con la hoja sana, cierra las tres (la del panel y las dos del atajo), y la línea no trae ninguna falla');
  PRUEBAS.igual([leer.t.ok, leer.t.motivo, leer.t.error, leer.t.r],
    [false, 'sesiones_no_cerradas', K06_SESIONES_NO, { fila: 2, claveCambiada: true, sesionesCerradas: 0 }],
    '🔴 sin poder leer `Sesiones`, la tarea no dice «0 cerradas, ok»: dice que la clave cambió, que no se cerraron y que hay que volver a correrla');
  PRUEBAS.igual(leer.bit, [{ origen: 'mantenimiento', sesionesCerradas: 0, falla: 'sesiones_no_cerradas' }],
    '🔴 y la línea de la bitácora es la misma acción, con la falla en el detalle');
  PRUEBAS.igual([leer.claveNueva, leer.atajos, leer.activas], [true, ['ok', 'ok'], ['*@tel-admin', 'atajo@tel-admin', 'atajo@tel-admin-2', 'propia@tel-rosa']],
    'guarda · la clave nueva ya vale, y las sesiones de verdad quedaron abiertas: es lo que dice la respuesta');
  PRUEBAS.igual([leer.otraVez, leer.activasDespues], [[true, 3], ['propia@tel-rosa']], '🔴 volver a correrla con la hoja sana cierra las tres; la de Rosa no se toca');
  PRUEBAS.igual([esc.t.ok, esc.t.motivo, esc.t.r, esc.bit], [false, 'sesiones_no_cerradas', { fila: 2, claveCambiada: true, sesionesCerradas: 1 },
    [{ origen: 'mantenimiento', sesionesCerradas: 1, falla: 'sesiones_no_cerradas' }]], '🔴 si falla a mitad de la escritura, dice cuántas alcanzó a cerrar (la del «*»)');
  PRUEBAS.igual([esc.otraVez, esc.activasDespues], [[true, 2], ['propia@tel-rosa']], '🔴 y volver a correrla cierra las dos que quedaron');
  PRUEBAS.falso([leer, esc].some(x => x.crudo.indexOf(ID_FALSO) >= 0 || JSON.stringify(x.bit).indexOf(ID_FALSO) >= 0),
    '🔒 la causa de Google, con el id de la planilla, no va ni a la respuesta ni a la bitácora');
  /* Discriminador 1: `sesCerrarDeAdmin_` con el `catch` mudo de antes (devolvía las que llevaba). */
  const d1 = correr('leer', [['    throw errS;\n', '    return n;\n']]);
  if (d1.faltan) { PRUEBAS.cierto(false, k06Falta(d1)); return; }
  PRUEBAS.igual([d1.t.ok, d1.t.r], [true, { fila: 2, sesionesCerradas: 0 }], 'discriminador: con el `catch` mudo, la tarea dice «0 cerradas, ok» con todo abierto');
  /* Discriminador 2: la tarea ignorando la falla que le sube. */
  const d2 = correr('leer', [['catch (e) { sinCerrarAdm = true; ', 'catch (e) { sinCerrarAdm = false; ']]);
  if (d2.faltan) { PRUEBAS.cierto(false, k06Falta(d2)); return; }
  PRUEBAS.igual(d2.t.ok, true, 'discriminador: con la tarea ignorando la falla, también');
  /* Discriminador 3: la falla sin las que alcanzó a cerrar. */
  const d3 = correr('escribir', [['    errS.cerradas = n;\n', '    errS.cerradas = 0;\n']]);
  if (d3.faltan) { PRUEBAS.cierto(false, k06Falta(d3)); return; }
  PRUEBAS.igual(d3.t.r && d3.t.r.sesionesCerradas, 0, 'discriminador: sin `cerradas`, la falla a mitad dice 0 aunque cerró la del «*»');
  /* Discriminador 4: la línea sin la falla, igual a la de un cierre sin ninguna abierta. */
  const d4 = correr('leer', [[', falla: "sesiones_no_cerradas" }', ' }']]);
  if (d4.faltan) { PRUEBAS.cierto(false, k06Falta(d4)); return; }
  PRUEBAS.igual(d4.bit, [{ origen: 'mantenimiento', sesionesCerradas: 0 }], 'discriminador: sin `falla`, la línea de la falla es igual a la de un cierre sin ninguna abierta');
});

PRUEBAS.caso('🔒 K06 · 2ª pasada, 2V4 · la misma cédula dos veces en `atajos_admin`: la sesión vieja del atajo y una emisión nueva siguen la misma fila, la primera', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Concede y niega con la MISMA función: `atajoAdminDe_`, la primera fila con esa cédula. La usan la emisión (`accionAdminEntrarComo`) y el
     reloj, que la vuelve a mirar en cada pedido (`relojesPersona_`, verificador de K06, V1). Así, una sesión del atajo vale mientras una
     emisión nueva también saldría. Si la primera fila con la cédula de Rosa es de otra empresa, donde no está en la nómina, la emisión
     contesta `no_en_nomina` (`registroEnNomina_`) y la sesión vieja `necesita_clave`. Antes de este caso, nada fijaba que gana la primera. */
  const correr = (orden, cambios) => {
    const m = k06Mundo(cambios);
    if (m.faltan) return { faltan: m.faltan };
    const como = k06EntraComo(m, 'tel-admin');
    if (!como.ok || !como.sesion) return { faltan: ['el atajo no dio sesión: ' + (como.motivo || '')] };
    const cfg = m.env.__libro.getSheetByName('Config Empresa'), v = cfg.getDataRange().getValues();
    const lista = orden.map(e => ({ empresa: e, nombre: K06_ROSA[0], cedula: K06_ROSA[1] }));
    for (let i = 0; i < v.length; i++) if (String(v[i][1]) === 'atajos_admin') cfg.getRange(i + 1, 3).setValue(JSON.stringify(lista));
    const vieja = m.reloj('wearable_mis_datos', K06_ROSA, 'tel-admin', como.sesion), nueva = k06EntraComo(m, 'tel-admin-2');
    return { vieja: vieja.ok ? 'ok' : String(vieja.motivo), nueva: nueva.ok ? 'ok' : String(nueva.motivo) };
  };
  const HELITEC = ['Helitec', 'Aerotaxi Sur'], OTRA = ['Aerotaxi Sur', 'Helitec'];
  const h = correr(HELITEC), o = correr(OTRA);
  if (h.faltan || o.faltan) { PRUEBAS.cierto(false, k06Falta(h.faltan ? h : o)); return; }
  PRUEBAS.igual(h, { vieja: 'ok', nueva: 'ok' }, 'CONTROL · con Helitec primero, la sesión vieja ve el reloj y una emisión nueva sale');
  PRUEBAS.igual(o, { vieja: 'necesita_clave', nueva: 'no_en_nomina' },
    '🔴 con otra empresa primero, las dos siguen esa fila: la sesión vieja ya no contesta y una emisión nueva tampoco sale');
  /* Discriminador 1 (el parche de la 2ª pasada): el reloj busca la fila de la empresa de la sesión, y la emisión sigue con la primera. */
  const d1 = correr(OTRA, [['    try { atajoR = atajoAdminDe_(ced, true); } catch (eA) { throw sesErrorLectura_(eA); }\n',
    '    try { atajoR = atajosAdminLeer_(true).filter(function (a) { return cedulaNorm(a.cedula) === ced && ' +
    'norm(nominaEmpresaCanon(alias, a.empresa)) === norm(empCanon); })[0] || null; } catch (eA) { throw sesErrorLectura_(eA); }\n']]);
  if (d1.faltan) { PRUEBAS.cierto(false, k06Falta(d1)); return; }
  PRUEBAS.igual(d1, { vieja: 'ok', nueva: 'no_en_nomina' }, 'discriminador: con el reloj buscando la fila de su empresa, la sesión vieja sigue viendo lo que una emisión nueva ya no daría');
  /* Discriminador 2 (el espejo): la emisión elige la última fila, y el reloj sigue con la primera. */
  const d2 = correr(OTRA, [['  var atajo = atajoAdminDe_(ced);   // K06 · V1 · la misma elección que vuelve a mirar `relojesPersona_`\n',
    '  var atajo = atajosAdminLeer_().filter(function (a) { return cedulaNorm(a.cedula) === ced; }).pop() || null;\n']]);
  if (d2.faltan) { PRUEBAS.cierto(false, k06Falta(d2)); return; }
  PRUEBAS.igual(d2, { vieja: 'necesita_clave', nueva: 'ok' }, 'discriminador: con la emisión eligiendo la última fila, sale una sesión que el reloj no reconoce');
});

/* ── (4) N5 · el consentimiento que acepta el administrador en el atajo ── */

PRUEBAS.caso('🔒 K06 · N5 · lo que acepta el administrador en el atajo queda como aceptado en el atajo, y no se le devuelve a la persona como suyo', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Concede y niega: `accionConsentimientoGuardar` marca la fila con `Origen` «atajo» cuando la sesión de esa persona en ese teléfono es la
     del atajo (`consentOrigen_`, que lee la columna `Origen` de `Sesiones`, escrita por `loginEmitirSesion_` desde `accionAdminEntrarComo`),
     con su propio id (`#atajo`), así que no pisa lo que aceptó la persona. `consentimientosDe` se la devuelve sólo al atajo
     (`loginArmarRespuesta_`, que usa únicamente `accionAdminEntrarComo`), no al login de la persona (`accionLogin`). La hoja es la de
     producción, con el encabezado de siete columnas y una fila de antes: gana la octava, `Origen`, y la fila vieja cuenta como de la persona. */
  const VIEJA = ['01/12/2026 10:00', 'consent_rosa mena_gps1', 'Rosa Mena', 'Helitec', '12345678', '{"gps":1}', '7.80'];
  const correr = cambios => {
    const m = k06Mundo(cambios, { consentViejo: { filas: [VIEJA] } });
    if (m.faltan) return { faltan: m.faltan };
    if (m.entrar(K06_ROSA, 'tel-rosa').error) return { faltan: ['Rosa no entró'] };
    const como = k06EntraComo(m, 'tel-admin');
    if (!como.ok || !como.sesion) return { faltan: ['el atajo no dio sesión: ' + (como.motivo || '')] };
    const r = { alEntrar: como.consentimientos };
    r.propia = k06Aceptar(m, 'tel-rosa', { datos: 2 }, K06_F);                       // Rosa acepta la 2 en su teléfono
    r.atajo = k06Aceptar(m, 'tel-admin', { datos: 3, relojes: 1 }, K06_F);           // el administrador, la 3, en el atajo y a la misma hora
    r.otraVez = k06Aceptar(m, 'tel-admin', { datos: 3, relojes: 1 }, K06_F);         // la cola reintenta
    r.sinSesion = k06Aceptar(m, 'tel-sin-sesion', { fatiga: 1 }, K06_F + 1);         // un teléfono sin sesión: el alta con el código
    r.filas = m.hoja('Consentimientos').map(f => [String(f[1]).indexOf('#atajo') > 0, String(f[5]), String(f[7] == null ? '' : f[7])]);
    r.cab = m.env.__libro.getSheetByName('Consentimientos').getRange(1, 1, 1, 8).getValues()[0].map(String);
    r.login = k06J(k06Login(m, K06_ROSA[1], K06_CLAVE_PERSONA, 'tel-rosa-2')).consentimientos;
    r.deNuevo = k06EntraComo(m, 'tel-admin-2').consentimientos;
    const doc = k06J(m.a.accionMantenimiento({ token: p391Token(), tarea: 'documentar_ch', _post: true }).getContent());
    r.sinDoc = ((doc.r && doc.r.sinColumna) || ['(documentar_ch no contestó)']).filter(x => /^Consentimientos /.test(String(x)));
    return r;
  };
  const r = correr();
  if (r.faltan) { PRUEBAS.cierto(false, k06Falta(r)); return; }
  PRUEBAS.igual(r.alEntrar, { gps: 1 }, 'guarda · al entrar, el atajo recibe lo que Rosa ya había aceptado');
  PRUEBAS.igual([r.propia.ok, r.atajo.ok, r.otraVez.ok, r.sinSesion.ok], [true, true, true, true], 'las cuatro aceptaciones se guardan');
  PRUEBAS.igual(r.filas, [[false, '{"gps":1}', ''], [false, '{"datos":2}', ''], [true, '{"datos":3,"relojes":1}', 'atajo'], [false, '{"fatiga":1}', '']],
    '🔴 la del atajo queda en su fila, marcada «atajo»; la de Rosa a la misma hora, intacta; el reintento no duplica; sin sesión, de la persona');
  PRUEBAS.igual(r.cab, K06_CONSENT_7.concat(['Origen']), '🔴 la hoja de antes gana el encabezado de la octava columna');
  PRUEBAS.igual(r.login, { gps: 1, datos: 2, fatiga: 1 }, '🔴 al entrar con su contraseña, a Rosa se le devuelve sólo lo que aceptó ella: la 3 se la pide la app');
  PRUEBAS.igual(r.deNuevo, { gps: 1, datos: 3, relojes: 1, fatiga: 1 }, 'y al atajo, también lo que se aceptó en el atajo: no se lo vuelve a pedir');
  PRUEBAS.igual(r.sinDoc, [], 'la columna nueva queda documentada (`documentar_ch`, R15)');
  /* Discriminadores: sin mirar la sesión, sin filtrar en el login de la persona, sin devolvérsela al atajo, sin el id propio y sin el encabezado. */
  const sinOrigen = correr([['    origenO = String(vO[i][14] == null ? "" : vO[i][14]).trim() === "atajo" ? "atajo" : "";\n', '    origenO = "";\n']]);
  const sinFiltro = correr([['      if (!conAtajo && String(v[i][7] == null ? "" : v[i][7]).trim() === "atajo") continue;   // K06 · N5\n', '']]);
  const sinAtajo = correr([['consentimientosDe(cedulaNorm(cedula), "", origen === "atajo") };', 'consentimientosDe(cedulaNorm(cedula), "") };']]);
  const sinId = correr([['  if (origen === "atajo") { id = id + "#atajo"; idPrevio = idPrevio ? String(idPrevio) + "#atajo" : ""; }\n', '']]);
  const sinCab = correr([[' sh.getRange(1, 8).setValue("Origen");', ' {}']]);
  const fx = [sinOrigen, sinFiltro, sinAtajo, sinId, sinCab].filter(x => x.faltan)[0];
  if (fx) { PRUEBAS.cierto(false, k06Falta(fx)); return; }
  PRUEBAS.igual([sinOrigen.login.datos, sinOrigen.filas.length], [3, 3], 'discriminador: sin mirar la sesión, lo del atajo pisa lo de Rosa y queda como firmado por ella');
  PRUEBAS.igual(sinFiltro.login.datos, 3, 'discriminador: sin el filtro, el login de Rosa le devuelve lo que aceptó el administrador');
  PRUEBAS.igual(sinAtajo.deNuevo.datos, 2, 'discriminador: sin devolvérselo, al atajo se le vuelve a pedir lo que ya aceptó');
  PRUEBAS.igual([sinId.filas.length, sinId.login.datos], [3, undefined], 'discriminador: sin su propio id, la del atajo pisa la fila de Rosa');
  PRUEBAS.igual(sinCab.cab[7], '', 'discriminador: sin escribirlo, la octava columna queda sin encabezado');
});

PRUEBAS.caso('🔒 K06 · N5 · si `Sesiones` no se puede leer, el consentimiento no se escribe como de la persona: se reintenta', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Niega: `consentOrigen_` lanza `sesErrorLectura_` si no puede leer `Sesiones`, y `respuestaDeError_` (en `doPost`) contesta
     `sesion_no_leida`, sin el texto crudo. La app 7.87 lo reintenta (`empFallo`): escribirlo «de la persona» sin poder mirar sería el defecto
     que N5 cierra. */
  const FALLA = 'Service Spreadsheets failed while accessing document with id 0000-k06.';
  const correr = cambios => {
    const m = k06Mundo(cambios);
    if (m.faltan) return { faltan: m.faltan };
    if (m.entrar(K06_ROSA, 'tel-rosa').error) return { faltan: ['Rosa no entró'] };
    const como = k06EntraComo(m, 'tel-admin');
    if (!como.ok || !como.sesion) return { faltan: ['el atajo no dio sesión: ' + (como.motivo || '')] };
    const h = m.env.__libro.getSheetByName('Sesiones'), orig = h.getDataRange;
    h.getDataRange = function () { throw new Error(FALLA); };
    let roto;
    try { roto = k06Aceptar(m, 'tel-admin', { datos: 3 }, K06_F); } finally { h.getDataRange = orig; }
    const filasRoto = m.hoja('Consentimientos').length;
    const sano = k06Aceptar(m, 'tel-admin', { datos: 3 }, K06_F);
    return { roto, filasRoto, sano, origenes: m.hoja('Consentimientos').map(f => String(f[7] == null ? '' : f[7])) };
  };
  const r = correr();
  if (r.faltan) { PRUEBAS.cierto(false, k06Falta(r)); return; }
  PRUEBAS.igual([r.roto.ok, r.roto.motivo, r.filasRoto], [false, 'sesion_no_leida', 0], '🔴 sin poder leer `Sesiones`: `sesion_no_leida`, y no se escribe nada');
  PRUEBAS.falso(String(r.roto.error || '').indexOf('0000-k06') >= 0 || /Service Spreadsheets/i.test(String(r.roto.error || '')), '🔒 sin el texto crudo de la excepción');
  PRUEBAS.igual([r.sano.ok, r.origenes], [true, ['atajo']], 'CONTROL · con la hoja sana, el reintento se guarda, marcado «atajo»');
  /* Discriminador: tragar la falla y seguir, como si no hubiera sesión. */
  const d = correr([['  } catch (e) { throw sesErrorLectura_(e); }\n  var origenO = "";\n', '  } catch (e) { vO = []; }\n  var origenO = "";\n']]);
  if (d.faltan) { PRUEBAS.cierto(false, k06Falta(d)); return; }
  PRUEBAS.igual([d.roto.ok, d.filasRoto], [true, 1], 'discriminador: si se traga la falla, lo del atajo se escribe como de Rosa');
});
