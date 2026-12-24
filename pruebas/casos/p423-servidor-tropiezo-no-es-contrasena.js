PRUEBAS.grupo('P423 · servidor · un tropiezo al leer las sesiones no es una contraseña incorrecta');

/* El hallazgo 2 de la segunda vuelta del verificador de P423 (2026-12-22). Con token, `validarAcceso` hacía
   `try { ses = sesResolver(...) } catch (e) { ses = null; }`: una excepción al leer `Sesiones` —el primer acceso a la planilla de
   cada pedido con token— salía como un token que no resuelve, `accionSupervisor` contestaba «Usuario o contraseña incorrecta», y
   la app borraba la sesión guardada y pedía la contraseña. Desde P423 el teléfono del administrador entra solo en cada apertura:
   un límite de Google en ese momento lo sacaba de su sesión.

   CÓMO SE PRUEBA: el `.gs` DE VERDAD en el emulador, con el mundo de `p185` (`p185Hojas`, una cuenta `*` y dos empresas), entrando
   por `doPost` y `doGet`, que es lo que contesta al cliente. La respuesta se lee con la función de la app que decide
   (`errEsCredencial`): el contrato entre los dos lados (R17).
   R19 · lo que se afirma, «la sesión no se borra», lo concede `portalAutoLoginSupervisor`, que la borra sólo si `errEsCredencial` da
   verdadero; y «no se frena el dispositivo», que la rama del token de `validarAcceso` no llama a `accAnotarFallo`. */

const P423S_FALLA = 'Service Spreadsheets failed while accessing document with id 0000-p423s.';

function p423sMundo(fuente) {
  if (typeof p185Hojas !== 'function') return null;
  const env = GS.crearEntorno(p185Hojas());
  const api = GS.cargarGs(fuente || CTX.gs, env, ['doPost', 'doGet']);
  api.__env = env;
  return api;
}
/* La contraseña de la cuenta `*`, leída de `Accesos` como la escribió el mundo (la constante de p185 no es global). */
function p423sClaveAdmin(api) {
  const v = api.__env.__libro.getSheetByName('Accesos').getDataRange().getValues();
  const f = v.find(r => String(r[0]).trim() === '*');
  return f ? String(f[1]) : '';
}
const p423sPost = (api, p) => JSON.parse(api.doPost({ postData: { contents: JSON.stringify(p) }, parameter: {} }).getContent());
const p423sGet = (api, p) => JSON.parse(api.doGet({ parameter: Object.assign({}, p) }).getContent());
/* La lectura de una hoja (`Sesiones`, si no se dice otra) lanza, como lanza Sheets en un mal momento. Devuelve con qué volver. */
function p423sRomper(api, hoja, msj) {
  const h = api.__env.__libro.getSheetByName(hoja || 'Sesiones');
  const orig = h.getDataRange;
  h.getDataRange = function () { throw new Error(msj || P423S_FALLA); };
  return () => { h.getDataRange = orig; };
}
/* Lo que contesta el servidor al pedido con token cuando `Sesiones` no se puede leer, por POST y por GET. */
function p423sTropiezo(api, base, tok) {
  const volver = p423sRomper(api);
  try {
    return { post: p423sPost(api, Object.assign({}, base, { pass: tok })), get: p423sGet(api, Object.assign({}, base, { pass: tok })) };
  } finally { volver(); }
}

PRUEBAS.caso('🔴 P423 · servidor · si leer `Sesiones` falla, la respuesta no es un rechazo de la credencial: la app no borra la sesión', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  const api = p423sMundo();
  if (!api) { PRUEBAS.cierto(false, 'SIN MEDIR · falta `p185Hojas`: este archivo usa el mundo de p185-visor-servidor.js'); return; }
  const clave = p423sClaveAdmin(api);
  PRUEBAS.cierto(clave.length > 0, 'guarda: el mundo tiene la cuenta `*` con contraseña');
  const base = { action: 'supervisor', usuario: '*', empresa: '*', dispositivoId: 'p423s' };
  const r = p423sPost(api, Object.assign({}, base, { pass: clave, recordar: '1' }));
  PRUEBAS.cierto(r.ok && !!r.sesion, 'guarda: con la contraseña entra y se emite la sesión (S4)');
  const tok = r.sesion;
  PRUEBAS.cierto(p423sPost(api, Object.assign({}, base, { pass: tok })).ok, 'CONTROL · con la hoja sana, el token entra');

  const x = p423sTropiezo(api, base, tok);
  [['POST', x.post], ['GET', x.get]].forEach(([via, d]) => {
    PRUEBAS.falso(d.ok, 'guarda · ' + via + ': con `Sesiones` sin poder leerse, no entra');
    PRUEBAS.igual(d.motivo, 'sesion_no_leida', '🔴 ' + via + ': dice qué pasó (`sesion_no_leida`), no «Usuario o contraseña incorrecta»');
    PRUEBAS.falso(/usuario o contrase/i.test(String(d.error || '')), '🔴 ' + via + ': y su texto no es el del rechazo');
    PRUEBAS.falso(String(d.error || '').indexOf('0000-p423s') >= 0 || /Service Spreadsheets/i.test(String(d.error || '')),
      '🔒 ' + via + ': ni el texto crudo de la excepción, en inglés y con el id de la planilla (`tError` muestra tal cual lo que no reconoce)');
    if (typeof errEsCredencial === 'function')
      PRUEBAS.falso(errEsCredencial(d), '🔴 ' + via + ': la app no lo toma por un rechazo (`errEsCredencial`), así que la sesión queda');
    else PRUEBAS.cierto(false, 'SIN MEDIR · ' + via + ': sin la app no está `errEsCredencial` (en node, esta mitad no se mide)');
  });

  PRUEBAS.cierto(p423sPost(api, Object.assign({}, base, { pass: tok })).ok, 'con la hoja de vuelta, el mismo token entra: no se cerró nada');
  PRUEBAS.cierto(p423sPost(api, Object.assign({}, base, { pass: clave })).ok, 'ni se frenó el dispositivo: la contraseña sigue entrando');
  const ajeno = p423sPost(api, Object.assign({}, base, { pass: 'sst_p423snoexiste.abc' }));
  PRUEBAS.cierto(!ajeno.ok && /usuario o contrase/i.test(String(ajeno.error || '')) && !ajeno.motivo,
    'CONTROL · un token que no resuelve sigue siendo un rechazo de la credencial: la app pide la contraseña, como siempre');

  /* DISCRIMINADOR · el `catch` de antes, en una copia de la fuente: el mismo tropiezo sale como «Usuario o contraseña incorrecta» */
  const NUEVO = 'try { ses = sesResolver(pass, disp); } catch (e) { throw sesErrorLectura_(e); }';
  const n = CTX.gs.split(NUEVO).length - 1;
  PRUEBAS.igual(n, 1, 'guarda del discriminador: la línea nueva está una sola vez en el .gs');
  if (n !== 1) return;
  const viejo = p423sMundo(CTX.gs.replace(NUEVO, 'try { ses = sesResolver(pass, disp); } catch (e) { ses = null; }'));
  const r2 = p423sPost(viejo, Object.assign({}, base, { pass: p423sClaveAdmin(viejo), recordar: '1' }));
  const y = p423sTropiezo(viejo, base, r2.sesion);
  PRUEBAS.cierto(!!r2.sesion && /usuario o contrase/i.test(String(y.post.error || '')) && !y.post.motivo,
    'DISCRIMINADOR · con el `catch` de antes, el tropiezo salía como «Usuario o contraseña incorrecta» (' + JSON.stringify(y.post).slice(0, 90) + ')');
  if (typeof errEsCredencial === 'function')
    PRUEBAS.cierto(errEsCredencial(y.post), 'DISCRIMINADOR · y la app lo tomaba por un rechazo: borraba la sesión');
});

/* ═══ LA TERCERA PASADA DEL VERIFICADOR (2026-12-23) ═════════════════════════════════════════════════════════════════════════ */

/* Un id con la forma de los de Drive: 44 letras y cifras, como el del CH. El de `P423S_FALLA` es corto a propósito, y `sinIds_` no lo
   tapa: con él, el caso del enmascarado no mediría nada. */
const P423S_ID = '1p423sIdFalsoDeLaPlanillaConLaFormaDeDrive00';
const P423S_FALLA_LARGA = 'Service Spreadsheets failed while accessing document with id ' + P423S_ID + '.';

PRUEBAS.caso('🔴 P423 · servidor · tercera pasada, H1 · «Ver como…» con la sesión guardada y `Sesiones` sin poder leerse: `sesion_no_leida`, no «Clave incorrecta», y sin fallo en el freno', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  /* R19 · «la sesión no se borra» lo concede `simEntrar`, que llama a `admCredencialVencida` sólo con `demo_pass` o `demo_pass_mal`
     (el caso de la app, en p423-telefono, mide la cadena entera); «no se frena el dispositivo», que `accionDemo` anota
     `accAnotarFallo("__demo__")` sólo después de que `validarAcceso` contestó. */
  const mundo = fuente => {
    if (typeof p185Hojas !== 'function') return null;
    const h = p185Hojas();
    h['Config Empresa'].push(['', 'demo_pass', 'clave-demo-p423s']);   // como en producción: la demostración pública pide clave
    const env = GS.crearEntorno(h);
    const api = GS.cargarGs(fuente || CTX.gs, env, ['doPost', 'doGet']);
    api.__env = env;
    return api;
  };
  const medir = fuente => {
    const api = mundo(fuente);
    if (!api) return null;
    const disp = 'p423s-demo', r = {};
    r.tok = p423sPost(api, { action: 'supervisor', usuario: '*', empresa: '*', pass: p423sClaveAdmin(api), dispositivoId: disp, recordar: '1' }).sesion;
    const base = { action: 'demo', usuario: '*', empresa: '*', dispositivoId: disp, lang: 'es', pass: r.tok };
    r.sano = p423sPost(api, base);
    const volver = p423sRomper(api);
    try { r.post = p423sPost(api, base); r.get = p423sGet(api, base); } finally { volver(); }
    r.frenos = Object.keys(api.__env.__cache || {}).filter(k => /^accint_/.test(k) && k.indexOf(disp) >= 0);
    r.despues = p423sPost(api, base);
    r.pubSinClave = p423sPost(api, { action: 'demo', dispositivoId: 'p423s-pub', lang: 'es' });
    r.pubMal = p423sPost(api, { action: 'demo', dispositivoId: 'p423s-pub', lang: 'es', pass: 'otra-clave' });
    r.pubBien = p423sPost(api, { action: 'demo', dispositivoId: 'p423s-pub2', lang: 'es', pass: 'clave-demo-p423s' });
    return r;
  };
  const ok = medir(null);
  if (!ok) { PRUEBAS.cierto(false, 'SIN MEDIR · falta `p185Hojas`: este archivo usa el mundo de p185-visor-servidor.js'); return; }
  PRUEBAS.cierto(!!ok.tok, 'guarda · con la contraseña se emitió la sesión del administrador');
  PRUEBAS.cierto(ok.sano.ok === true, 'CONTROL · con la hoja sana, su token abre la demostración sin la clave de la demostración');
  [['POST', ok.post], ['GET', ok.get]].forEach(([via, d]) => {
    PRUEBAS.falso(d.ok, 'guarda · ' + via + ': con `Sesiones` sin poder leerse, no abre');
    PRUEBAS.igual(d.motivo, 'sesion_no_leida', '🔴 ' + via + ': dice qué pasó, y no `demo_pass_mal` (con ése, `simEntrar` borra la sesión y pide la contraseña)');
    PRUEBAS.falso(/clave incorrecta/i.test(String(d.error || '')), '🔴 ' + via + ': ni su texto es «Clave incorrecta.»');
  });
  PRUEBAS.igual(ok.frenos, [], '🔒 no se anotó ningún fallo en el freno del dispositivo: no es alguien probando claves');
  PRUEBAS.cierto(ok.despues.ok === true, 'con la hoja de vuelta, el mismo token abre: no se cerró nada');
  PRUEBAS.igual([ok.pubSinClave.motivo, ok.pubMal.motivo, ok.pubBien.ok], ['demo_pass', 'demo_pass_mal', true],
    'CONTROL · la demostración pública sigue igual: sin clave la pide, con otra la rechaza y con la suya abre');
  /* DISCRIMINADOR · el `catch` vacío de antes, en una copia de la fuente */
  const NUEVO = '      if (e && e.sesLectura) throw e;\n';
  const n = CTX.gs.split(NUEVO).length - 1;
  PRUEBAS.igual(n, 1, 'guarda del discriminador: la línea nueva de `accionDemo` está una sola vez en el .gs');
  if (n !== 1) return;
  const mal = medir(CTX.gs.replace(NUEVO, ''));
  PRUEBAS.igual(mal.post.motivo, 'demo_pass_mal', 'DISCRIMINADOR · con el `catch` vacío, el tropiezo salía como «Clave incorrecta.» (' + JSON.stringify(mal.post).slice(0, 80) + ')');
  PRUEBAS.alMenos(mal.frenos.length, 1, 'DISCRIMINADOR · y le anotaba un fallo al freno del dispositivo');
});

PRUEBAS.caso('🔒 P423 · servidor · tercera pasada, H2 y H5 · el id de la planilla no se publica: ni en la salud que se lee sin token, ni en el error que recibe la app', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea: no está el .gs'); return; }
  /* R19 · lo publican `mantSalud` (también en el rechazo sin token de `accionMantenimiento`, a11) y `respuestaDeError_` (lo que el
     router le contesta a la app, que `tError` muestra tal cual); los dos pasan por `sinIds_`. */
  const medir = fuente => {
    const api = p423sMundo(fuente);
    if (!api) return null;
    const r = {}, base = { action: 'supervisor', usuario: '*', empresa: '*', dispositivoId: 'p423s-ids' }, clave = p423sClaveAdmin(api);
    const tok = p423sPost(api, Object.assign({}, base, { pass: clave, recordar: '1' })).sesion;
    r.tok = !!tok;
    r.antes = p423sGet(api, { action: 'mantenimiento' });
    /* 1 · el pedido con token, con `Sesiones` sin poder leerse (H2: lo que agregó esta vuelta) */
    let v = p423sRomper(api, 'Sesiones', P423S_FALLA_LARGA);
    try { r.conToken = p423sPost(api, Object.assign({}, base, { pass: tok })); } finally { v(); }
    r.salud1 = (p423sGet(api, { action: 'mantenimiento' }).salud || {}).routerUltimoError;
    /* 2 · la contraseña, con `Accesos` sin poder leerse (H5: la rama genérica del router, que viene de antes) */
    v = p423sRomper(api, 'Accesos', P423S_FALLA_LARGA);
    try { r.conClave = p423sPost(api, Object.assign({}, base, { pass: clave })); } finally { v(); }
    r.salud2 = (p423sGet(api, { action: 'mantenimiento' }).salud || {}).routerUltimoError;
    return r;
  };
  PRUEBAS.igual(P423S_ID.length, 44, 'guarda · el id falso tiene el largo de los de Drive, como el del CH');
  const ok = medir(null);
  if (!ok) { PRUEBAS.cierto(false, 'SIN MEDIR · falta `p185Hojas`: este archivo usa el mundo de p185-visor-servidor.js'); return; }
  PRUEBAS.cierto(ok.tok, 'guarda · se emitió la sesión');
  PRUEBAS.cierto(ok.antes.error === 'No autorizado' && !!ok.antes.salud,
    'guarda · el mantenimiento sin token se rechaza y aun así trae la salud (a11): lo que lleva lo puede leer cualquiera');
  PRUEBAS.igual(ok.conToken.motivo, 'sesion_no_leida', 'guarda · el pedido con token tropezó en `Sesiones`');
  PRUEBAS.cierto(/sesion_no_leida/.test(String(ok.salud1)) && /Service Spreadsheets/.test(String(ok.salud1)),
    'el tropiezo queda en la salud con su causa: sirve para diagnosticar');
  PRUEBAS.falso(String(ok.salud1).indexOf(P423S_ID) >= 0, '🔒 H2 · pero sin el id de la planilla');
  PRUEBAS.cierto(String(ok.salud1).indexOf('‹id›') >= 0, 'en su lugar dice «‹id›»');
  /* P432 · desde la GS 2026-12-24.1 la rama genérica del router no manda el texto de la excepción sino uno propio (`SERVIDOR_TXT`,
     `motivo:"servidor"`): H5 queda cerrado por eso, y la causa sigue en la salud, enmascarada por `sinIds_`. */
  PRUEBAS.cierto(!ok.conClave.ok && ok.conClave.motivo === 'servidor',
    'guarda · con `Accesos` sin poder leerse, la contraseña no entra y la app recibe el error del router (la rama que no es de sesión)');
  PRUEBAS.falso(String(ok.conClave.error || '').indexOf(P423S_ID) >= 0, '🔒 H5 · sin el id de la planilla');
  PRUEBAS.cierto(/Service Spreadsheets/.test(String(ok.salud2)), 'la causa queda en la salud: sirve para diagnosticar');
  PRUEBAS.falso(String(ok.salud2).indexOf(P423S_ID) >= 0, '🔒 ni en la salud');
  /* DISCRIMINADOR · un `sinIds_` que no tapa nada */
  const SIN = '  return s == null ? s : String(s).replace(/[A-Za-z0-9_-]{25,}/g, "‹id›");';
  const n = CTX.gs.split(SIN).length - 1;
  PRUEBAS.igual(n, 1, 'guarda del discriminador: el cuerpo de `sinIds_` está una sola vez en el .gs');
  if (n !== 1) return;
  const mal = medir(CTX.gs.replace(SIN, '  return s;'));
  PRUEBAS.cierto(String(mal.salud1).indexOf(P423S_ID) >= 0, 'DISCRIMINADOR · sin enmascarar, el id quedaba en la salud que se lee sin token');
  /* DISCRIMINADOR · P432 · lo que protege ahora al error que recibe la app es el texto propio: con el de la excepción, sin enmascarar,
     el id llegaba */
  const GEN = '  return json({ ok:false, motivo:"servidor", error:SERVIDOR_TXT });';
  const g = CTX.gs.split(GEN).length - 1;
  PRUEBAS.igual(g, 1, 'guarda del discriminador: la rama genérica de `respuestaDeError_` está una sola vez en el .gs');
  if (g !== 1) return;
  const crudo = medir(CTX.gs.replace(GEN, '  return json({ ok:false, error:String(err) });'));
  PRUEBAS.cierto(String(crudo.conClave.error || '').indexOf(P423S_ID) >= 0, 'DISCRIMINADOR · y con el texto de la excepción, en el error que recibe la app');
});
