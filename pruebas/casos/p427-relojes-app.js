PRUEBAS.grupo('P427 · relojes: la app');

/* ══════════════════════════════════════════════════════════════════════════════════════════════
   P427 · RELOJES · J3: LA APP (F129, F144a) · LA PARTE DEL CLIENTE

   «Sueño y descanso» (la hoja que se abre desde Más) y «Estadísticas del reloj» (el bloque del inicio, cerrado por defecto). R17: los
   pedidos de la app van al `.gs` REAL del mundo de P425/P426 (`p427aEnrutar`), y lo que se pinta sale de su respuesta, nunca de un literal.
   AYUDANTES DE OTROS ARCHIVOS (por eso va después de `p425`, `p426` y `p427-relojes-servidor` en `casos.json` y en `soloConGs`):
   `p426Mundo`, `p426Conecta`, `p426Noche`, `p426Dia`, `p426Id`, `p427Mundo` y `p427EntraComo` (funciones: las `const` de otro archivo no
   se ven desde éste en el navegador, así que las personas van repetidas acá).
   R18: todo lo que se cambia (fetch, localStorage, `todayStr`, `confirm`, `relojIrA`) se repone en el `finally` de la promesa del caso.
   Ids y valores inventados: ⚠️ EL REPO ES PÚBLICO.
   ══════════════════════════════════════════════════════════════════════════════════════════════ */

const P427A_ROSA = ['Rosa Mena', '12345678'];       // = P425.rosa
const P427A_LUIS = ['Luis Conclave', '23456789'];   // = P425.luis
const P427A_HOY = '2026-12-25';   // el «hoy» de Caracas del reloj de P426 (`P426_INI`)
const P427A_CLAVE = 'ClaveLarga2026';   // = P425_CLAVE_PERSONA, la que usa `m.entrar`
/* Rosa entre los atajos del administrador: lo de `P427_CON_ATAJO` (p427-relojes-servidor), repetido por lo mismo que las personas. */
function p427aConAtajo(env){
  env.__libro.getSheetByName('Config Empresa').appendRow(['', 'atajos_admin',
    JSON.stringify([{ empresa: 'Helitec', nombre: P427A_ROSA[0], cedula: P427A_ROSA[1] }])]);
}

/* Cada pedido de la app va al router real del mundo. `retener(accion)` guarda la respuesta de esa acción hasta que el caso la suelte. */
function p427aEnrutar(m){
  const prev = window.fetchConReloj, prevF = window.fetch, pedidos = [], retenidos = [];
  let retener = null;
  const atender = (url, opc) => {
    if (!(opc && opc.body)) return Promise.reject(new Error('p427a: pedido sin cuerpo a ' + String(url).slice(0, 60)));
    const q = JSON.parse(opc.body);
    const r = JSON.parse(m.a.manejar(Object.assign({}, q, { _post: true })).getContent());
    pedidos.push({ action: q.action, marca: q.marca, consiento: q.consiento, conPass: !!q.pass, r });
    const resp = { ok: true, json: () => Promise.resolve(r) };
    if (retener && retener === q.action){ retener = null; return new Promise(res => retenidos.push(() => res(resp))); }
    return Promise.resolve(resp);
  };
  window.fetchConReloj = atender; window.fetch = atender;
  return { pedidos, retener: a => { retener = a; }, soltar: () => { const f = retenidos.shift(); if (f) f(); },
           restaurar: () => { window.fetchConReloj = prev; window.fetch = prevF; } };
}
/* La persona en este teléfono: perfil, sesión propia y el id del teléfono con el que entró en el mundo. Devuelve cómo reponer todo. */
function p427aComo(persona, tel, token, empresa){
  const foto = {};
  for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); foto[k] = localStorage.getItem(k); }
  const prevHoy = window.todayStr;
  localStorage.clear();
  localStorage.setItem(K_PROFILE, JSON.stringify({ nombre: persona[0], cedula: persona[1], empresa: empresa || 'Helitec' }));
  if (token) localStorage.setItem(K_SES_PERSONA, JSON.stringify({ token: token, cedula: persona[1] }));
  localStorage.setItem(K_DISPOSITIVO_ID, tel);
  window.todayStr = () => P427A_HOY;
  RELOJ = undefined;
  relojSt().arrancado = true;
  return () => {
    window.todayStr = prevHoy;
    try { relojCerrar(); } catch(e){}
    RELOJ = undefined;
    const sec = document.getElementById('relojIni'); if (sec){ sec.innerHTML = ''; sec.hidden = true; }
    localStorage.clear(); Object.keys(foto).forEach(k => localStorage.setItem(k, foto[k]));
  };
}
const p427aTic = ms => new Promise(r => setTimeout(r, ms || 40));
async function p427aEsp(cond, ms){ const fin = Date.now() + (ms || 3000); while (!cond() && Date.now() < fin) await p427aTic(20); return cond(); }
/* Rosa con Oura y Garmin, y dos noches del 25 (Garmin durmió más) más dos días de actividad: lo de `p427-relojes-servidor`. */
function p427aMundoConDatos(cambios, conAtajo){
  const m = p426Mundo(conAtajo ? { cambios, exportar: ['accionAdminEntrarComo'], antesDeCargar: p427aConAtajo } : { cambios });
  if (m.faltan) return { faltan: m.faltan };
  const c = p426Conecta(m, P427A_ROSA, 'tel-rosa', ['oura', 'garmin']);
  if (c.error) return { faltan: [c.error] };
  m.datos[c.idJ] = {
    sleep: [p426Noche(p426Id('d', 1), c.idJ, 'oura', '2026-12-25T11:00:00Z', { stage_asleep_second: 24000 }),
            p426Noche(p426Id('d', 2), c.idJ, 'garmin', '2026-12-25T11:10:00Z', { stage_asleep_second: 25200, average_hrv: 61, efficiency: 93 }),
            p426Noche(p426Id('d', 3), c.idJ, 'oura', '2026-12-23T11:00:00Z', { stage_asleep_second: 21600 })],
    activity: [p426Dia(p426Id('e', 1), c.idJ, 'oura', '2026-12-25', { steps: 7000 }),
               p426Dia(p426Id('e', 2), c.idJ, 'garmin', '2026-12-25', { steps: 9100 })]
  };
  m.pasada();
  m.c = c;
  return m;
}
const p427aIni = () => document.getElementById('relojIni');
const p427aTexto = el => (el ? el.textContent : '').replace(/\s+/g, ' ');

PRUEBAS.caso('🔒 P427 · app · contrato: el inicio pinta la noche que eligió el servidor, con su número escrito', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* R17 · la respuesta es la de `wearable_mis_datos` real; el cliente lee `dias` (`relojResumenHtml`, `relojIniHtml`). */
  const m = p427aMundoConDatos();
  if (m.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + m.faltan.join(' · ')); return; }
  const red = p427aEnrutar(m), reponer = p427aComo(P427A_ROSA, 'tel-rosa', m.c.token);
  try {
    /* Lo que quedó en la pantalla no cuenta: la suite abre todos los `details` para medir (`AUDITOR.abrirTodo`), y otra persona pudo
       dejarlo abierto. Así le llegó abierto a este caso en la suite completa del 2026-12-27. Concede: `relojIniPintar`, que abre según
       `st.iniAbierto` y no según el plegable que encuentra. */
    const sec0 = p427aIni(); sec0.hidden = false; sec0.innerHTML = relojIniHtml(null); sec0.querySelector('details.rlj-ini').open = true;
    relojCargar(); await p427aEsp(() => !relojSt().enVuelo);
    relojIniPintar();
    const sec = p427aIni(), det = sec && sec.querySelector('details.rlj-ini');
    PRUEBAS.igual(red.pedidos.map(x => x.action), ['wearable_mis_datos'], 'un solo pedido, y es el que sólo lee las hojas');
    PRUEBAS.cierto(!!det && !sec.hidden, 'el bloque está en el inicio');
    PRUEBAS.falso(det && det.open, '🔴 F144a · cerrado por defecto («guardado, tipo no desplegado»)');
    const tt = p427aTexto(det && det.querySelector('.rlj-ini-tt')), ds = p427aTexto(det && det.querySelector('.rlj-ini-ds'));
    PRUEBAS.igual([tt, ds], ['Anoche · 7 h', 'según tu Garmin'], '🔴 cerrado, ya dice lo importante: anoche, cuánto y de qué reloj');
    const cuerpo = p427aTexto(det && det.querySelector('.rlj-ini-cuerpo'));
    PRUEBAS.cierto(/61 ms/.test(cuerpo) && /93 %/.test(cuerpo), 'adentro: la variabilidad del pulso y la eficiencia de esa noche · ' + cuerpo.slice(0, 160));
    PRUEBAS.cierto(/Pasos de hoy\s*9\.?100/.test(cuerpo), 'y los pasos del día de más pasos (Garmin, 9100)');
    const filas = [...sec.querySelectorAll('.rlj-fila')].map(f => p427aTexto(f));
    PRUEBAS.igual(filas.length, 7, 'los últimos 7 días, cada uno con su fila');
    PRUEBAS.cierto(/7 h$/.test(filas[0]) && /6 h$/.test(filas[2]) && /sin dato$/.test(filas[1]), '🔴 cada fila con su número escrito, y «sin dato» donde no hay · ' + filas.slice(0, 3).join(' | '));
    PRUEBAS.cierto(/Promedio de 2 noches: 6 h 30 min/.test(cuerpo), 'el promedio cuenta sólo las noches medidas');
  } finally { red.restaurar(); reponer(); }
  /* Discriminador: si el servidor nombrara distinto lo dormido, el cliente no lo encuentra (el contrato es el nombre de la clave). */
  const d = p427aMundoConDatos([['    out.push({ dia: x[6], inicio: x[7], fin: x[8], marca: x[5], tipo: x[9], dormido: n(x[10])',
                                  '    out.push({ dia: x[6], inicio: x[7], fin: x[8], marca: x[5], tipo: x[9], dormidoX: n(x[10])']]);
  if (d.faltan) { PRUEBAS.cierto(false, 'el parche no encontró su texto: ' + d.faltan.join(' · ')); return; }
  const red2 = p427aEnrutar(d), rep2 = p427aComo(P427A_ROSA, 'tel-rosa', d.c.token);
  try {
    relojCargar(); await p427aEsp(() => !relojSt().enVuelo);
    relojIniPintar();
    PRUEBAS.igual(p427aTexto(p427aIni().querySelector('.rlj-ini-tt')), 'Anoche · sin dato', 'discriminador: con otra clave en el servidor, el inicio dice «sin dato»');
  } finally { red2.restaurar(); rep2(); }
});

PRUEBAS.caso('P427 · app · el bloque del inicio no se cierra solo cuando se repinta', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const m = p427aMundoConDatos();
  if (m.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + m.faltan.join(' · ')); return; }
  const red = p427aEnrutar(m), reponer = p427aComo(P427A_ROSA, 'tel-rosa', m.c.token);
  try {
    relojCargar(); await p427aEsp(() => !relojSt().enVuelo);
    relojIniPintar();
    const det = p427aIni().querySelector('details.rlj-ini');
    det.open = true; relojIniToggle(det);
    /* Cambia lo que dice (llega otra respuesta) y se repinta: sigue abierto, y es otro HTML. */
    const d = JSON.parse(JSON.stringify(relojSt().datos)); d.ok = true; d.dias[0].actividad.pasos = 12345;
    relojRecibir(d, relojPerfil()); relojIniPintar();
    const det2 = p427aIni().querySelector('details.rlj-ini');
    PRUEBAS.cierto(/12\.?345/.test(p427aTexto(det2)), 'guarda · se repintó con lo nuevo');
    PRUEBAS.cierto(det2.open, '🔴 y sigue abierto');
    localStorage.setItem(K_LANG, 'en'); aplicarIdioma();
    const det3 = p427aIni().querySelector('details.rlj-ini');
    PRUEBAS.cierto(det3.open && /Watch statistics/.test(p427aTexto(p427aIni())), 'cambiar el idioma lo traduce y lo deja abierto');
    /* CONTROL · rehacer el HTML desde cero, como hace `renderInicio` con `#inicio`, sí lo cierra: por eso vive aparte y se rehace sólo
       si cambió lo que dice. (`sec.innerHTML = sec.innerHTML` no sirve de control: el DOM ya refleja `open` como atributo.) */
    const sec = p427aIni(); sec.innerHTML = relojIniHtml(relojSt().datos);
    PRUEBAS.falso(sec.querySelector('details.rlj-ini').open, 'CONTROL · rehecho desde cero, el plegable vuelve cerrado');
  } finally {
    red.restaurar(); reponer();
    try { aplicarIdioma(); } catch(e){}   // `reponer` devolvió el idioma que había: la pantalla vuelve a él
  }
});

PRUEBAS.caso('🔒 P427 · app · lo del reloj es de la persona: otra persona en el teléfono no ve nada, y cerrar sesión lo borra', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Niega: `relojCacheLeer` y `relojDatosDe` (`relojEsSuyo`: cédula y empresa del perfil). Borra: `sesionClavesBorrar`. */
  const m = p427aMundoConDatos();
  if (m.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + m.faltan.join(' · ')); return; }
  const red = p427aEnrutar(m), reponer = p427aComo(P427A_ROSA, 'tel-rosa', m.c.token);
  try {
    relojCargar(); await p427aEsp(() => !relojSt().enVuelo);
    relojIniPintar();
    const deRosa = /según tu Garmin|61 ms|9\.?100|Anoche/;   // el texto para quien no conectó nada también nombra a Garmin
    PRUEBAS.cierto(deRosa.test(p427aTexto(p427aIni())), 'guarda · Rosa ve lo suyo');
    PRUEBAS.cierto(!!localStorage.getItem(relojKCache()), 'guarda · y queda guardado para la próxima vez');
    /* Luis usa el mismo teléfono (su perfil, sin sesión): nada de Rosa, ni en memoria ni de lo guardado. */
    localStorage.setItem(K_PROFILE, JSON.stringify({ nombre: P427A_LUIS[0], cedula: P427A_LUIS[1], empresa: 'Helitec' }));
    localStorage.removeItem(K_SES_PERSONA);
    paintProfile();
    const txt = p427aTexto(p427aIni());
    PRUEBAS.falso(deRosa.test(txt), '🔴 Luis no ve el sueño de Rosa · «' + txt.slice(0, 120) + '»');
    PRUEBAS.cierto(/Conecta tu reloj/.test(txt), 've lo de quien no conectó nada');
    PRUEBAS.igual(relojDatosDe(relojPerfil()), null, '🔴 y no lo tiene en memoria');
    PRUEBAS.cierto(!!relojCacheLeer({ cedula: P427A_ROSA[1], empresa: 'Helitec' }), 'CONTROL · lo guardado de Rosa sigue ahí, y sólo se lo da a Rosa');
    const l = sesionClavesBorrar();
    PRUEBAS.cierto(l.indexOf(relojKCache()) >= 0 && l.indexOf(relojKPend()) >= 0, '🔒 «Cerrar sesión» borra lo guardado del reloj y el enlace a medio conectar');
    PRUEBAS.cierto(sesionClavesPersona().indexOf(relojKCache()) >= 0 && sesionClavesPersona().indexOf(relojKPend()) >= 0, '🔒 K07 · y es de la persona: se va cuando entra otra');
  } finally { red.restaurar(); reponer(); }
});

PRUEBAS.caso('🔴 P427 · app · conectar: la marca, el consentimiento y recién ahí la página del fabricante', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Concede: `accionRelojVincular` con `consiento` de la sesión propia. El cliente sólo lo manda desde el paso del consentimiento (`relojAceptar`). */
  const m = p426Mundo();
  if (m.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + m.faltan.join(' · ')); return; }
  const s = m.entrar(P427A_ROSA, 'tel-rosa');
  const red = p427aEnrutar(m), reponer = p427aComo(P427A_ROSA, 'tel-rosa', s.token);
  const prevIr = window.relojIrA, idas = [], toasts = [], prevToast = window.showToast;
  window.relojIrA = u => idas.push(u);
  window.showToast = function (x) { toasts.push(String(x)); return prevToast.apply(this, arguments); };
  try {
    relojAbrir(); await p427aEsp(() => !relojSt().enVuelo);
    const cuerpo = () => document.getElementById('relojCuerpo');
    const marcas = [...cuerpo().querySelectorAll('.rlj-marca')].map(b => b.textContent.trim());
    PRUEBAS.igual(marcas, ['Garmin', 'Oura', 'Polar', 'Withings', 'Ultrahuman', 'Fitbit o Pixel Watch'],
      'las marcas salen de `marcasPosibles` del servidor, con su nombre en español');
    relojElegir('garmin');
    const c = p427aTexto(cuerpo());
    PRUEBAS.cierto(/Antes de conectar tu Garmin/.test(c) && /no tiene consecuencias para tu trabajo/.test(c), '🔴 R4 · antes de salir, la persona lee que no tiene consecuencias');
    PRUEBAS.cierto(/Tu supervisor no lo ve/.test(c) && /Dirección, sin tu nombre/.test(c) && /El servicio médico, con tu nombre/.test(c),
      'y quién lo ve, como dice la ADR 027 (punto 6)');
    /* Concede: `relojesVeLoMedico_` (servidor), que da lo del reloj a `esAdminMaestro_` y a `vista === "medico"`, que es también la de la
       cuenta combinada (una sola contraseña para supervisión y servicio médico). Lo mismo promete la lámina (`priv_adm_1`, `priv_sup_6`). */
    PRUEBAS.cierto(c.indexOf(t('rlj_c_quien_6')) >= 0, '🔒 nombra a quien guarda los datos y mantiene la aplicación, que lo ve todo');
    PRUEBAS.cierto(/Tu supervisor no lo ve\. Si tu empresa usa una sola contraseña para supervisión y servicio médico, quien entra con ella lo ve/.test(c),
      '🔒 y avisa que con una contraseña combinada el supervisor también lo ve');
    PRUEBAS.cierto(/relojesVeLoMedico_\(acc\) \{ return !!acc && \(acc\.vista === "medico" \|\| esAdminMaestro_\(acc\)\); \}/.test(CTX.gs),
      'guarda · el servidor concede lo que el consentimiento nombra: si cambia `relojesVeLoMedico_`, cambia también el texto');
    PRUEBAS.falso(red.pedidos.some(x => x.action === 'wearable_vincular'), '🔴 elegir la marca no pide nada: el enlace sale recién al aceptar');
    relojAceptar(document.getElementById('relojAceptarBtn'));
    await p427aEsp(() => idas.length > 0);
    const v = red.pedidos.filter(x => x.action === 'wearable_vincular');
    PRUEBAS.igual(v.map(x => [x.marca, x.consiento, x.conPass, x.r.ok]), [['garmin', 1, true, true]], 'al aceptar: la marca, el consentimiento y la sesión propia');
    PRUEBAS.cierto(/^https:\/\//.test(idas[0] || ''), 'y va a la página del fabricante');
    PRUEBAS.cierto(!!relojPendLeer(relojPerfil()), 'con el enlace anotado como pendiente');
    /* La vuelta: la persona terminó en Garmin (el Junction simulado la da por conectada) y la app vuelve con `?relojes=volver`. */
    m.junction.conectar(String(m.filaDe(P427A_ROSA[1])[4]), 'garmin');
    relojTrasVolver({ estado: 'success', marca: 'garmin' }, true);
    await p427aEsp(() => red.pedidos.filter(x => x.action === 'wearable_mis_datos').length >= 2 && !relojSt().enVuelo);
    PRUEBAS.cierto(toasts.some(x => /Listo: tu Garmin quedó conectado/.test(x)), '🔴 al volver, le pregunta al servidor y dice que quedó conectado');
    PRUEBAS.igual(relojPendLeer(relojPerfil()), null, 'el pendiente se borra');
    PRUEBAS.cierto(/Tus relojes\s*Garmin/.test(p427aTexto(cuerpo())), 'y la hoja lo lista entre sus relojes, con «Desconectar»');
  } finally { window.relojIrA = prevIr; window.showToast = prevToast; red.restaurar(); reponer(); }
});

/* K08 · la sesión guardada por su escritor real, `lgnAplicarEntrada`: con `desdeAdmin` («Entrar como…», `admAtajoIr`) la anota
   `origen:'atajo'` (`sesPersonaEsAtajo`); sin él (el login), no. Lo que esa función abre o pide después (el alta, el formulario, la
   sincronización, el aviso) no es de estos casos: se apaga mientras corre y se repone en su `finally`, porque todo eso se llama adentro,
   sin esperar a nada. `d` es la respuesta real del mundo (`admin_entrar_como` o `login`). */
function p427aAplicar(d, desdeAdmin){
  const prev = { avanzarAlta: window.avanzarAlta, openSetup: window.openSetup, misSincronizar: window.misSincronizar, showToast: window.showToast };
  Object.keys(prev).forEach(k => { window[k] = () => {}; });
  try { lgnAplicarEntrada(d, P427A_ROSA[1], 'Helitec', !!desdeAdmin); }
  finally { Object.assign(window, prev); }
}
/* Lo del reloj guardado en el teléfono, crudo: sin el filtro de dueño de `relojCacheLeer`. */
function p427aGuardado(){ try { return JSON.parse(localStorage.getItem(relojKCache())); } catch(e){ return 'ilegible'; } }
/* Rosa sale de los atajos del administrador: el valor de la fila general de `Config Empresa`, como en el V1 de K06 (p438-k06-servidor). */
function p427aSinAtajo(m){
  const cfg = m.env.__libro.getSheetByName('Config Empresa'), v = cfg.getDataRange().getValues();
  for (let i = 0; i < v.length; i++) if (String(v[i][1]) === 'atajos_admin') cfg.getRange(i + 1, 3).setValue('[]');
}

PRUEBAS.caso('🔒 K08 · app · con «Entrar como…» se ve lo del reloj de la persona, y cuando el atajo deja de valer no queda en el teléfono', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Concede (K06): `relojesPersona_`, que a la sesión del atajo le contesta lo mismo que a la propia mientras la persona siga en
     `atajos_admin` (`atajoAdminDe_`, en cada pedido), y `necesita_clave` cuando sale de la lista. En el cliente (K08): `relojRecibir` marca
     lo traído con el atajo (`sesPersonaEsAtajo`) y `relojCacheGuardar` lo guarda con `atajo`; `relojAtajoCortado` lo olvida con
     `necesita_clave` (o `baja`), en memoria y en el teléfono. Hasta K06 el servidor contestaba `reloj_atajo` y la app escondía el bloque.
     Lo que se mide sale del `.gs` real del mundo de P426, por el router (`p427aEnrutar`). */
  const correr = async (sabotaje) => {
    const m = p427aMundoConDatos(null, true);
    if (m.faltan) return { faltan: m.faltan };
    const red = p427aEnrutar(m), reponer = p427aComo(P427A_ROSA, 'tel-rosa', m.c.token);
    const r = {};
    const prevCortado = window.relojAtajoCortado;
    try {
      /* Rosa vio lo suyo con su propia sesión: queda guardado, sin la marca del atajo. */
      relojCargar(); await p427aEsp(() => !relojSt().enVuelo);
      const g0 = p427aGuardado();
      r.propia = [!!(g0 && g0.datos), !!(g0 && g0.atajo)];
      /* El administrador entra como ella en ESE teléfono, por el escritor real de la sesión. */
      const como = p427EntraComo(m, 'tel-rosa');
      r.como = !!(como.ok && como.sesion);
      p427aAplicar(como, true);
      r.esAtajo = sesPersonaEsAtajo(relojPerfil());
      red.pedidos.length = 0;
      relojRecargar(); await p427aEsp(() => !relojSt().enVuelo);
      r.pedidoAtajo = red.pedidos.map(x => [x.action, x.r.ok ? 'ok' : x.r.motivo]);
      const g1 = p427aGuardado();
      r.marcado = [!!(g1 && g1.datos), (g1 || {}).atajo, relojSt().delAtajo];
      relojIniPintar();
      r.ini = p427aTexto(p427aIni().querySelector('.rlj-ini-tt'));
      /* La tarea saca a Rosa de los atajos: el próximo pedido con esa sesión es `necesita_clave`. */
      p427aSinAtajo(m);
      if (sabotaje) window.relojAtajoCortado = () => false;   // discriminador: el cliente de antes de K08 no olvidaba nada
      red.pedidos.length = 0;
      relojRecargar(); await p427aEsp(() => !relojSt().enVuelo);
      r.pedidoCorte = red.pedidos.map(x => [x.action, x.r.ok ? 'ok' : x.r.motivo]);
      window.relojAtajoCortado = prevCortado;
      r.despues = [p427aGuardado(), relojSt().datos === null];
      relojIniPintar();
      r.iniDespues = p427aTexto(p427aIni());
      relojAbrir(); await p427aEsp(() => !relojSt().enVuelo);
      r.hoja = p427aTexto(document.getElementById('relojCuerpo'));
      relojCerrar();
    } finally { window.relojAtajoCortado = prevCortado; red.restaurar(); reponer(); }
    return r;
  };
  const r = await correr(false), d = await correr(true);
  if (r.faltan || d.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + (r.faltan || d.faltan).join(' · ')); return; }
  PRUEBAS.igual(r.propia, [true, false], 'guarda · con su sesión, lo de Rosa quedó guardado, sin la marca del atajo');
  PRUEBAS.cierto(r.como && r.esAtajo, 'guarda · el atajo da una sesión, y la guardada es la del atajo (`sesPersonaEsAtajo`)');
  PRUEBAS.igual(r.pedidoAtajo, [['wearable_mis_datos', 'ok']], '🔴 K06 · con el atajo, el servidor real contesta lo de Rosa');
  PRUEBAS.igual(r.marcado, [true, 1, true], '🔴 y queda guardado con la marca del atajo');
  PRUEBAS.igual(r.ini, 'Anoche · 7 h', '🔴 el inicio muestra su reloj (antes de K06, el bloque se escondía)');
  PRUEBAS.igual(r.pedidoCorte, [['wearable_mis_datos', 'necesita_clave']], 'guarda · fuera de la lista, el servidor real contesta `necesita_clave`');
  PRUEBAS.igual(r.despues, [null, true], '🔴 lo de Rosa se borró del teléfono y de la memoria');
  PRUEBAS.falso(/7 h|61 ms|9\.?100|Tus relojes/.test(r.iniDespues + ' ' + r.hoja), '🔴 y ni el inicio ni la hoja muestran nada de ella · ' + r.hoja.slice(0, 160));
  PRUEBAS.cierto(r.hoja.indexOf(t('rlj_clave_entrar')) >= 0, 'la hoja ofrece entrar con la contraseña (la sesión guardada sigue ahí, muerta)');
  PRUEBAS.cierto(!!(d.despues[0] && d.despues[0].datos) && /7 h/.test(d.iniDespues),
    'discriminador: sin `relojAtajoCortado`, lo de Rosa seguía guardado y en el inicio del teléfono del administrador');
});

PRUEBAS.caso('K08 · app · a la sesión PROPIA un `necesita_clave` no le borra lo del reloj (control del atajo)', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Concede: `relojAtajoCortado`, que sólo olvida si lo guardado o la sesión son del atajo. Una sesión propia que vence no es una
     revocación: lo suyo sigue siendo suyo, y al volver a entrar se ve sin esperar el pedido. */
  const m = p427aMundoConDatos();
  if (m.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + m.faltan.join(' · ')); return; }
  const red = p427aEnrutar(m), reponer = p427aComo(P427A_ROSA, 'tel-rosa', m.c.token);
  try {
    relojCargar(); await p427aEsp(() => !relojSt().enVuelo);
    PRUEBAS.cierto(!!(p427aGuardado() || {}).datos, 'guarda · lo de Rosa quedó guardado');
    /* Su sesión deja de valer en el servidor: el token de otro teléfono (`relojesPersona_` lo ata al dispositivo), escrito por el mismo
       escritor que el login (sin la marca del atajo). */
    const otro = JSON.parse(m.a.accionLogin({ empresa: 'Helitec', cedula: P427A_ROSA[1], pass: P427A_CLAVE, _post: true, dispositivoId: 'tel-otro',
      recordar: '1' }).getContent());
    PRUEBAS.cierto(otro.ok && !!otro.sesion, 'guarda · Rosa tiene otra sesión, en otro teléfono · ' + (otro.motivo || ''));
    p427aAplicar(otro, false);
    red.pedidos.length = 0;
    relojRecargar(); await p427aEsp(() => !relojSt().enVuelo);
    PRUEBAS.igual(red.pedidos.map(x => [x.action, x.r.ok ? 'ok' : x.r.motivo]), [['wearable_mis_datos', 'necesita_clave']], 'guarda · el servidor real contesta `necesita_clave`');
    PRUEBAS.cierto(!!(p427aGuardado() || {}).datos && !!relojSt().datos, '🔴 lo suyo sigue guardado: no es un atajo cortado');
  } finally { red.restaurar(); reponer(); }
});

PRUEBAS.caso('🔴 P427 · app · un `estado` que salió antes de desconectar no vuelve a pintar la marca desconectada', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* P425, candidato de su avance: con un cruce, la respuesta de un `wearable_estado` que salió ANTES de desconectar trae la marca recién
     desconectada. El cliente la descarta (`relojComprobar` compara `desc`, que `relojDesconectar` sube) y pide el estado de nuevo después.
     Lo que se mide es lo que queda pintado JUSTO después de esa respuesta vieja: el `mis_datos` que viene detrás lo corregiría igual, así
     que se lo retiene; si no, el discriminador no discrimina (la pantalla vuelve a estar bien antes de mirarla). */
  const correr = async (sabotaje) => {
    const m = p427aMundoConDatos();
    if (m.faltan) return { faltan: m.faltan };
    const red = p427aEnrutar(m), reponer = p427aComo(P427A_ROSA, 'tel-rosa', m.c.token);
    const prevConf = window.confirm, prevToast = window.showToast, toasts = [];
    window.confirm = () => true;
    window.showToast = function (x) { toasts.push(String(x)); return prevToast.apply(this, arguments); };
    const cuenta = a => red.pedidos.filter(x => x.action === a).length;
    const pintadas = () => [...document.querySelectorAll('#relojCuerpo .rlj-con-tt')].map(e => e.textContent);
    try {
      relojAbrir(); await p427aEsp(() => !relojSt().enVuelo);
      const antes = (relojSt().datos || {}).conectadas || [];
      red.retener('wearable_estado');
      const viejo = relojComprobar(null, '');              // el servidor lo atiende ya; la respuesta queda retenida
      await p427aTic(20);
      const descAntes = relojSt().desc;
      relojDesconectar('garmin', null);
      await p427aEsp(() => cuenta('wearable_estado') >= 2 && cuenta('wearable_mis_datos') >= 2 && !relojSt().enVuelo && !relojSt().ocupado);
      await p427aTic(30);
      if (sabotaje) relojSt().desc = descAntes;           // discriminador: el cliente «olvida» que hubo un desconectar
      red.retener('wearable_mis_datos');                   // el que pide la respuesta vieja al terminar
      red.soltar(); await viejo; await p427aTic(40);
      const tras = { con: ((relojSt().datos || {}).conectadas || []).slice().sort(), lista: pintadas() };
      red.soltar(); await p427aEsp(() => !relojSt().enVuelo); await p427aTic(30);
      const est = red.pedidos.filter(x => x.action === 'wearable_estado');
      return { antes: antes.slice().sort(), viejoTraia: ((est[0] && est[0].r.conectadas) || []).slice().sort(), estados: est.length, tras,
               fin: { con: ((relojSt().datos || {}).conectadas || []).slice().sort(), lista: pintadas() }, toasts };
    } finally { window.confirm = prevConf; window.showToast = prevToast; red.restaurar(); reponer(); }
  };
  const r = await correr(false);
  if (r.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + r.faltan.join(' · ')); return; }
  PRUEBAS.igual(r.antes, ['garmin', 'oura'], 'guarda · antes de desconectar, la hoja pinta Garmin y Oura');
  PRUEBAS.igual(r.viejoTraia, ['garmin', 'oura'], 'guarda · el estado retenido traía Garmin (salió antes de desconectar)');
  PRUEBAS.igual(r.estados, 2, 'después de desconectar se pidió el estado otra vez');
  PRUEBAS.cierto(r.toasts.some(x => /Tu Garmin quedó desconectado/.test(x)), 'con su aviso de desconectado');
  PRUEBAS.igual([r.tras.con, r.tras.lista], [['oura'], ['Oura']], '🔴 justo después de la respuesta vieja, la hoja sigue diciendo sólo Oura');
  PRUEBAS.igual([r.fin.con, r.fin.lista], [['oura'], ['Oura']], 'y al terminar todo, también');
  const d = await correr(true);
  if (d.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + d.faltan.join(' · ')); return; }
  PRUEBAS.cierto(d.tras.con.indexOf('garmin') >= 0 && d.tras.lista.indexOf('Garmin') >= 0,
    'discriminador: sin la guarda, la respuesta vieja vuelve a pintar Garmin · ' + JSON.stringify(d.tras));
});

PRUEBAS.caso('P427 · app · sin sesión propia no pide nada y ofrece entrar; sin relojes o en la demostración, el inicio no muestra el bloque', async () => {
  const red = p427aEnrutar({ a: { manejar: () => ({ getContent: () => '{"ok":false,"motivo":"necesita_clave"}' }) } });
  const reponer = p427aComo(P427A_ROSA, 'tel-rosa', '');
  try {
    relojAbrir(); await p427aTic(30);
    PRUEBAS.igual(red.pedidos.length, 0, '🔴 sin sesión propia no se manda nada: el servidor diría `necesita_clave`');
    const c = p427aTexto(document.getElementById('relojCuerpo'));
    PRUEBAS.cierto(/Para conectar tu reloj necesitas una contraseña propia/.test(c) && /Crear mi contraseña/.test(c), 'y le ofrece crear su contraseña · ' + c.slice(0, 140));
    relojCerrar();
    relojRecibir({ ok: true, disponible: false, marcasPosibles: [], deBaja: false }, relojPerfil());
    relojIniPintar();
    PRUEBAS.cierto(p427aIni().hidden, '🔴 sin relojes en el servidor, el inicio no muestra el bloque');
    relojRecibir({ ok: true, disponible: true, conectadas: [], dias: [], avisos: [], marcasPosibles: ['garmin'] }, relojPerfil());
    relojIniPintar();
    PRUEBAS.falso(p427aIni().hidden, 'CONTROL · con relojes disponibles, sí: «Conecta tu reloj»');
    PRUEBAS.cierto(/Conecta tu reloj/.test(p427aTexto(p427aIni())), '   y dice qué hacer');
    localStorage.setItem(K_PROFILE, JSON.stringify({ nombre: 'Demo', cedula: '99999999', empresa: EMPRESA_DEMO_NOMBRE }));
    relojIniPintar();
    PRUEBAS.cierto(p427aIni().hidden, 'en la demostración, tampoco (el servidor contesta `reloj_demo`)');
  } finally { red.restaurar(); reponer(); }
});

PRUEBAS.caso('P427 · app · la vuelta del fabricante se lee de la dirección y la dirección queda limpia', () => {
  /* `RELOJES_VOLVER` (servidor) + lo que agrega Junction (`state`, `provider`, `isMobile`, `error_type`, `error`). */
  const a = relojLeerVuelta('https://x.test/?relojes=volver&state=success&provider=garmin&isMobile=false');
  PRUEBAS.igual([a.estado, a.marca, a.limpia], ['success', 'garmin', '/'], 'la vuelta buena: el estado, la marca y la dirección sin nada');
  const b = relojLeerVuelta('https://x.test/index.html?suite=1&relojes=volver&state=error&error_type=provider_error&error=x#h');
  PRUEBAS.igual([b.estado, b.limpia], ['error', '/index.html?suite=1#h'], 'la vuelta con error, y lo que no es de la vuelta se conserva');
  PRUEBAS.igual(relojLeerVuelta('https://x.test/?state=success'), null, 'sin `relojes=volver` no es una vuelta');
  PRUEBAS.igual(relojLeerVuelta('https://x.test/?relojes=volver&provider=<b>x</b>').marca, 'bxb', 'la marca de la dirección sólo pasa con la forma de un id');
});

PRUEBAS.caso('P427 · app · todo texto de los relojes existe en los dos idiomas y ninguno vosea (R1)', async () => {
  const src = await (await fetch('/index.html?v=' + Date.now(), { cache: 'no-store' })).text();
  const claves = [...new Set([...src.matchAll(/['"](rlj_[a-z0-9_]+)['"]/g)].map(x => x[1]))];
  PRUEBAS.alMenos(claves.length, 60, 'guarda · se leyeron ' + claves.length + ' claves del archivo real');
  const falta = claves.filter(k => _i18nBuscar('es', sectorActual(), k) == null || _i18nBuscar('en', sectorActual(), k) == null);
  PRUEBAS.igual(falta, [], '🔴 ninguna clave sin texto en español o en inglés');
  const vos = claves.filter(k => /\b(tenés|podés|querés|sabés|vos|elegí|tocá|entrá|conectá|volvé|hacé|mirá)\b/i.test(String(_i18nBuscar('es', sectorActual(), k) || '')));
  PRUEBAS.igual(vos, [], '🔴 R1 · nada de voseo');
  /* K08 · `reloj_atajo` se fue con K06 (el servidor ya no lo contesta): no queda ni el motivo ni su texto. */
  PRUEBAS.cierto(ERR_MOTIVO.reloj_atajo === undefined && _i18nBuscar('es', sectorActual(), 'err_m_reloj_atajo') == null, 'K08 · sin el motivo `reloj_atajo` ni su texto');
});

PRUEBAS.caso('🔴 P427 · app · un reloj que perdió la conexión se ve así: se vuelve a conectar o se desconecta, y no es «otro reloj»', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Concede (verificador de P427, H4): `relojAvisosDe`, que deja pasar «caida» aunque la marca ya no esté en `conectadas` (la saca la
     pasada, `relojesPonerAlDia_`), y `relojPintar`, que le pone «Volver a conectar» y, si ya no está conectada, «Desconectar». Antes se
     descartaba: la hoja ofrecía Oura como un reloj nuevo, sin aviso ni forma de desconectarla, y con las dos caídas el inicio decía «Conecta
     tu reloj». El aviso sale de la pasada REAL (Junction contesta `error`), no de un literal. Los discriminadores son de la app: van en
     `sabotajes.py` del prompt (`caida-*`), sobre una copia. */
  const m = p427aMundoConDatos();
  if (m.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + m.faltan.join(' · ')); return; }
  m.proveedores[m.c.idJ] = [p426Marca('oura', 'error'), p426Marca('garmin', 'connected')];
  m.pasada();
  /* Lo que se desconecta deja de estar en Junction: con `proveedores` puesto, el simulador de P426 no lo saca solo. */
  const armar = () => { m.junction.alResponder = (metodo, ruta) => {
    const x = /^\/v2\/user\/([^/]+)\/([^/]+)$/.exec(ruta);
    if (metodo === 'delete' && x) m.proveedores[m.c.idJ] = m.proveedores[m.c.idJ].filter(pr => pr.slug !== decodeURIComponent(x[2]));
    armar();
  }; };
  armar();
  const red = p427aEnrutar(m), reponer = p427aComo(P427A_ROSA, 'tel-rosa', m.c.token);
  const prevConf = window.confirm;
  window.confirm = () => true;
  const caidaOura = t('rlj_aviso_caida', { marca: relojNombreMarca('oura') });
  try {
    relojAbrir(); await p427aEsp(() => !relojSt().enVuelo);
    const c = document.getElementById('relojCuerpo');
    PRUEBAS.igual(((relojSt().datos || {}).conectadas || []), ['garmin'], 'guarda · el servidor ya no da a Oura por conectada');
    const aviso = [...c.querySelectorAll('.rlj-aviso')].filter(a => a.textContent.indexOf(caidaOura) >= 0)[0];
    PRUEBAS.cierto(!!aviso, '🔴 la hoja dice que Oura perdió la conexión');
    const bots = aviso ? [...aviso.querySelectorAll('button')].map(b => [b.textContent, b.getAttribute('onclick')]) : [];
    PRUEBAS.igual(bots, [[t('rlj_reconectar'), "relojElegir('oura')"], [t('rlj_desconectar'), "relojDesconectar('oura', this)"]],
      '🔴 con «Volver a conectar» y «Desconectar»');
    const marcas = [...c.querySelectorAll('.rlj-marca')].map(b => b.textContent);
    PRUEBAS.cierto(marcas.length > 0 && marcas.indexOf('Oura') < 0 && marcas.indexOf('Garmin') < 0,
      '🔴 y Oura no se ofrece como un reloj nuevo · ' + marcas.join(', '));
    relojIniPintar(); relojMasPintar();
    PRUEBAS.cierto(!!p427aIni().querySelector('.rlj-chip'), 'el inicio avisa que hay que revisar la conexión');
    PRUEBAS.igual(p427aTexto(document.getElementById('relojMasDs')).trim(), t('rlj_mas_ds_con', { marcas: 'Garmin' }),
      '«Más» sigue diciendo lo que está conectado');
    /* Se desconecta la caída desde su aviso, como lo haría la persona. */
    red.pedidos.length = 0;
    aviso.querySelector('[onclick^="relojDesconectar"]').click();
    await p427aEsp(() => !relojSt().ocupado && !relojSt().enVuelo && red.pedidos.some(x => x.action === 'wearable_estado'));
    await p427aTic(60);
    PRUEBAS.igual(red.pedidos.map(x => x.action).slice(0, 2), ['wearable_desvincular', 'wearable_estado'],
      'se desconecta en el servidor y se pide el estado');
    PRUEBAS.igual(red.pedidos.filter(x => x.action === 'wearable_desvincular').map(x => [x.marca, x.r.ok]), [['oura', true]], 'el de Oura, y sale bien');
    PRUEBAS.cierto(p427aTexto(document.getElementById('relojCuerpo')).indexOf(caidaOura) < 0, '🔴 y el aviso de Oura se fue de la hoja');
    relojIniPintar();
    PRUEBAS.falso(!!p427aIni().querySelector('.rlj-chip'), 'y del inicio');
  } finally { window.confirm = prevConf; m.junction.alResponder = null; red.restaurar(); reponer(); }
  /* Las dos caídas, sin datos traídos: el inicio no es «Conecta tu reloj». */
  const m2 = p426Mundo();
  const c2 = p426Conecta(m2, P427A_ROSA, 'tel-rosa', ['oura', 'garmin']);
  if (c2.error) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + c2.error); return; }
  m2.proveedores[c2.idJ] = [p426Marca('oura', 'error'), p426Marca('garmin', 'error')];
  m2.pasada();
  const red2 = p427aEnrutar(m2), rep2 = p427aComo(P427A_ROSA, 'tel-rosa', c2.token);
  try {
    relojCargar(); await p427aEsp(() => !relojSt().enVuelo);
    relojIniPintar(); relojMasPintar();
    const det = p427aIni().querySelector('details.rlj-ini');
    PRUEBAS.igual(((relojSt().datos || {}).conectadas || []).length, 0, 'guarda · ninguna conectada');
    const tt = p427aTexto(det && det.querySelector('.rlj-ini-tt')), pre = t('rlj_ini_caida_tt', { marca: '' });
    PRUEBAS.cierto(tt.indexOf(pre) === 0 && /Oura/.test(tt) && /Garmin/.test(tt), '🔴 el inicio dice que se perdió la conexión, con las dos · ' + tt);
    PRUEBAS.igual(p427aTexto(det && det.querySelector('.rlj-ini-ds')), t('rlj_ini_caida_ds'), 'y qué hacer');
    PRUEBAS.igual(p427aTexto(det && det.querySelector('.rlj-ini-cuerpo .rlj-btn-prim')), t('rlj_ini_abrir'), 'el botón lleva a administrarlos, no a «Conectar»');
    PRUEBAS.cierto(p427aTexto(det).indexOf(t('rlj_ini_sin_cuerpo')) < 0, 'y el cuerpo no dice que no tiene reloj');
    const mas = p427aTexto(document.getElementById('relojMasDs')).trim();
    PRUEBAS.cierto(mas.indexOf(t('rlj_mas_ds_caida', { marcas: '' })) === 0 && /Oura/.test(mas) && /Garmin/.test(mas), '🔴 «Más» también · ' + mas);
    relojAbrir(true);
    const c = document.getElementById('relojCuerpo');
    PRUEBAS.igual(c.querySelectorAll('.rlj-aviso [onclick^="relojDesconectar"]').length, 2, 'la hoja: las dos con su «Desconectar»');
    const marcas = [...c.querySelectorAll('.rlj-marca')].map(b => b.textContent);
    PRUEBAS.cierto(marcas.length > 0 && marcas.indexOf('Oura') < 0 && marcas.indexOf('Garmin') < 0, 'y ninguna de las dos como reloj nuevo');
    PRUEBAS.cierto(p427aTexto(c).indexOf(t('rlj_conectar_otro_t')) >= 0, 'lo que queda se ofrece como «otro reloj»');
  } finally { red2.restaurar(); rep2(); }
});

PRUEBAS.caso('🔒 P427 · contrato: el consentimiento nombra todo lo que el servidor guarda del reloj, en los dos idiomas', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Verificador de P427, H6: `Actividad` guarda `CaloriasActivas` y el consentimiento no las nombraba. Las columnas salen del `.gs` REAL
     (`SUENO_HEAD`, `ACTIVIDAD_HEAD`): las siete primeras y las cuatro últimas son de la fila, no del reloj (lo dice el `.gs`, y de eso depende
     `relojesGuardarDatos_`). Una columna nueva sin su palabra acá hace fallar el caso: primero se nombra en `rlj_c_lee`. */
  const NOMBRA = { Inicio: ['sueño', 'sleep'], Fin: ['sueño', 'sleep'], Tipo: ['sueño', 'sleep'], Dormido: ['dormiste', 'slept'],
    Eficiencia: ['cómo dormiste', 'how well you slept'], PulsoMin: ['pulso', 'heart rate'], PulsoProm: ['pulso', 'heart rate'],
    PulsoReposo: ['pulso', 'heart rate'], PulsoMax: ['pulso', 'heart rate'], HRV: ['variabilidad del pulso', 'heart rate variability'],
    Pasos: ['pasos', 'steps'], CaloriasActivas: ['calorías', 'calories'] };
  const columnas = gs => ['SUENO_HEAD', 'ACTIVIDAD_HEAD'].map(n => {
    const x = new RegExp('var ' + n + ' = \\[([^\\]]+)\\]').exec(gs || '');
    return x ? JSON.parse('[' + x[1] + ']').slice(7, -4) : null;
  });
  const faltan = (gs, es, en) => {
    const cols = columnas(gs);
    if (cols.some(c => !c)) return ['no se encontraron las columnas en el .gs'];
    const txt = [String(es || '').toLowerCase(), String(en || '').toLowerCase()];
    return [].concat(...cols).filter(c => !NOMBRA[c] || NOMBRA[c].some((w, i) => txt[i].indexOf(w) < 0));
  };
  const es = _i18nBuscar('es', sectorActual(), 'rlj_c_lee'), en = _i18nBuscar('en', sectorActual(), 'rlj_c_lee');
  const cols = columnas(CTX.gs);
  PRUEBAS.alMenos(cols[0] ? cols[0].length + cols[1].length : 0, 12, 'guarda · se leyeron las columnas del reloj del .gs real');
  PRUEBAS.igual(faltan(CTX.gs, es, en), [], '🔴 cada columna que se guarda tiene su palabra en el consentimiento, en español y en inglés');
  /* Discriminadores: el consentimiento de antes (sin calorías) y una columna nueva sin nombrar. */
  PRUEBAS.igual(faltan(CTX.gs, String(es).replace(/ y <b>las calorías que gastas al moverte<\/b>/, ''), en), ['CaloriasActivas'],
    'discriminador: sin las calorías en español, falta `CaloriasActivas`');
  PRUEBAS.igual(faltan(String(CTX.gs).replace('"Pasos","CaloriasActivas"', '"Pasos","Distancia","CaloriasActivas"'), es, en), ['Distancia'],
    'discriminador: una columna nueva en el .gs, sin nombrar, se marca');
});

PRUEBAS.caso('P427 · app · escondido no es quieto: con los relojes apagados el bloque no está, y cuando se encienden vuelve solo', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Concede: `relojIniPintar`, que con el bloque escondido igual llama a `relojCargarSiHaceFalta` (el sabotaje `escondido` saca esa línea).
     Antes lo vigilaba el caso del atajo; desde K08 el atajo ya no esconde el bloque, y este camino quedó para los relojes apagados:
     sin la clave de Junction, `wearable_mis_datos` contesta `disponible:false`. Se encienden por el camino real (`relojes_configurar` con el
     token, como lo corre Franco), y la hora de la relectura (`relojRelectura`) pasa moviendo `Date.now` de la pestaña: el reloj del servidor
     es otro (el del mundo). R18: se repone en el `finally`. La clave es inventada. */
  const m = p426Mundo({ sinClave: true });
  if (m.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + m.faltan.join(' · ')); return; }
  const s = m.entrar(P427A_ROSA, 'tel-rosa');
  if (s.error) { PRUEBAS.cierto(false, 'no entró: ' + s.error); return; }
  const red = p427aEnrutar(m), reponer = p427aComo(P427A_ROSA, 'tel-rosa', s.token);
  const ahora = Date.now;
  const misDatos = () => red.pedidos.filter(x => x.action === 'wearable_mis_datos').length;
  try {
    relojCargar(); await p427aEsp(() => !relojSt().enVuelo);
    relojIniPintar();
    PRUEBAS.igual((relojSt().datos || {}).disponible, false, 'guarda · sin la clave, el servidor dice que no está disponible');
    PRUEBAS.cierto(p427aIni().hidden && !p427aIni().innerHTML, 'el bloque no está en el inicio');
    const r = JSON.parse(m.a.accionMantenimiento({ token: p391Token(), tarea: 'relojes_configurar', _post: true,
      clave: 'sk_us_' + 'p427-clave-inventada-0000000000000001' }).getContent());
    PRUEBAS.cierto(!!r.ok, 'guarda · se encienden los relojes por el camino real · ' + (r.error || ''));
    relojIniPintar(); await p427aTic(40);
    PRUEBAS.igual(misDatos(), 1, 'con lo traído todavía fresco no se vuelve a pedir');
    Date.now = () => ahora() + 61 * 60 * 1000;
    relojIniPintar(); await p427aEsp(() => !relojSt().enVuelo && !p427aIni().hidden);
    PRUEBAS.igual(misDatos(), 2, '🔴 pasada la hora, el bloque escondido pide de nuevo');
    PRUEBAS.igual(p427aTexto(p427aIni().querySelector('.rlj-ini-tt')), t('rlj_ini_sin_tt'), '🔴 y vuelve al inicio: ahora se puede conectar un reloj');
  } finally { Date.now = ahora; red.restaurar(); reponer(); }
});

PRUEBAS.caso('🔴 K08 · app · con el atajo cortado, la hoja del reloj ofrece entrar con la contraseña propia (no crearla en el teléfono del administrador), y al entrar se ve lo suyo', async () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Concede: `relojEntrar`, la salida de `necesita_clave` (verificador de P427, 2ª pasada, hallazgo 2): con la sesión guardada abre el
     login con la cédula de la persona; `lgnEntrar` → `lgnAplicarEntrada` guarda la sesión propia, sin la marca del atajo, y corre el
     pendiente, que vuelve a abrir la hoja. Con la sesión de administrador en el teléfono el login no ofrece «Todavía no tengo
     contraseña» (`lgnSinClaveModo`, K08 · §8.5): sería el administrador creándole la contraseña (P427 H2). Desde K06 el atajo ve el reloj
     (`relojesPersona_`), así que lo que lleva a esta hoja es el atajo cortado: Rosa sale de `atajos_admin`. Se entra por el botón, el campo
     y «Entrar» reales (R17); el pedido `login` va al router del mundo, con la contraseña de prueba de Rosa. */
  const m = p427aMundoConDatos(null, true);
  if (m.faltan) { PRUEBAS.cierto(false, 'el mundo no se armó: ' + m.faltan.join(' · ')); return; }
  const red = p427aEnrutar(m), reponer = p427aComo(P427A_ROSA, 'tel-rosa', m.c.token);
  const lgOv = () => document.getElementById('loginOv'), rlOv = () => document.getElementById('relojOv');
  try {
    localStorage.setItem(K_DASH_CREDS_ADM, JSON.stringify({ usuario: '*', token: 'tok-k08-adm' }));   // el teléfono del administrador
    const como = p427EntraComo(m, 'tel-rosa');
    PRUEBAS.cierto(como.ok && !!como.sesion, 'guarda · el atajo da una sesión · ' + (como.motivo || ''));
    p427aAplicar(como, true);
    p427aSinAtajo(m);
    relojAbrir(); await p427aEsp(() => !relojSt().enVuelo && relojSt().motivo === 'necesita_clave');
    const c = document.getElementById('relojCuerpo');
    PRUEBAS.igual(relojSt().motivo, 'necesita_clave', 'guarda · con el atajo cortado, la hoja está en `necesita_clave`');
    const bot = c.querySelector('button[onclick="relojEntrar()"]');
    PRUEBAS.igual(bot ? bot.textContent.trim() : null, t('rlj_clave_entrar'), '🔴 la hoja ofrece una salida: «' + t('rlj_clave_entrar') + '»');
    PRUEBAS.igual(c.querySelectorAll('[onclick*="clvAbrir"], [onclick*="clvPedirAbrir"], [onclick*="miClaveTocar"]').length, 0,
      'y no ofrece crear la contraseña: desde el atajo sería el administrador poniéndosela');
    if (!bot) return;
    bot.click();
    await p427aEsp(() => lgOv().classList.contains('show'));
    PRUEBAS.cierto(lgOv().classList.contains('show') && !rlOv().classList.contains('show'), '🔴 abre el login, y la hoja del reloj se cierra');
    PRUEBAS.igual(document.getElementById('lgnCed').value, P427A_ROSA[1], 'con su cédula puesta');
    /* K08 · `lgnSinClaveModo`: con la sesión de administrador en el teléfono no hay «crear». El perfil de este mundo no está completo (la
       nómina de P394a no trae sexo, edad ni teléfono: `perfilCompleto`), así que el enlace que queda es el del código (P166), como antes
       de K08. El de «crear», con su discriminador, está en `p438-k08-sin-callejones.js`. */
    const sc = document.getElementById('lgnSinClave'), modo = lgnSinClaveModo();
    PRUEBAS.cierto(modo !== 'crear' && (sc.style.display === 'none' || sc.textContent.trim() !== t('lgn_sin_clave_crear')),
      '🔒 K08 · con la sesión de administrador en el teléfono, el login no ofrece «' + t('lgn_sin_clave_crear') + '» · modo «' + modo + '»');
    const pass = document.getElementById('lgnPass');
    pass.value = P427A_CLAVE; pass.dispatchEvent(new Event('input', { bubbles: true }));   // como si la escribiera: el botón se habilita con `input`
    red.pedidos.length = 0;
    document.getElementById('lgnBtn').click();
    await p427aEsp(() => rlOv().classList.contains('show') && !relojSt().enVuelo && red.pedidos.some(x => x.action === 'wearable_mis_datos'), 5000);
    const acciones = red.pedidos.map(x => x.action).filter(a => a === 'login' || /^wearable_/.test(a));
    PRUEBAS.igual(acciones.slice(0, 2), ['login', 'wearable_mis_datos'], '🔴 entra con su contraseña y pide lo suyo');
    const lg = red.pedidos.find(x => x.action === 'login'), md = red.pedidos.find(x => x.action === 'wearable_mis_datos');
    PRUEBAS.cierto(!!(lg && lg.r.ok && lg.r.sesion), 'guarda · el servidor la dejó entrar · ' + ((lg && lg.r.motivo) || ''));
    PRUEBAS.cierto(!!(md && md.r.ok), '🔴 y con la sesión propia el servidor contesta lo suyo · ' + ((md && md.r.motivo) || ''));
    const ses = sesPersonaGuardada() || {};
    PRUEBAS.cierto(!!ses.token && ses.token === (lg && lg.r.sesion) && ses.token !== como.sesion, 'la sesión guardada es la propia, no la del atajo');
    PRUEBAS.falso(sesPersonaEsAtajo(relojPerfil()), '🔒 K08 · y no lleva la marca del atajo: «Mi contraseña» vuelve a ser suya');
    PRUEBAS.cierto(!lgOv().classList.contains('show') && rlOv().classList.contains('show'), 'el login se cerró y la hoja volvió');
    PRUEBAS.igual(relojSt().motivo, '', '🔴 la hoja ya no dice por qué no se ve');
    PRUEBAS.cierto(document.getElementById('relojCuerpo').querySelectorAll('.rlj-fila').length > 0, '🔴 y muestra lo de Rosa');
    PRUEBAS.falso(!!(p427aGuardado() || {}).atajo, 'lo que trajo la sesión propia se guarda sin la marca del atajo');
  } finally {
    try { if (lgOv().classList.contains('show')) lgnCerrarUI(); } catch(e){}
    /* Lo que el login abre detrás con el perfil incompleto (`openSetup`) no es de este caso. */
    ['setup', 'consent', 'claveOv'].forEach(id => { const e = document.getElementById(id); if (e) e.classList.remove('show'); });
    red.restaurar(); reponer();
  }
});
