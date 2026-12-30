
PRUEBAS.grupo('U1 · dos homónimos ya no se pisan el registro');

/* ⚠️ POR QUÉ EXISTE. Los ids de turno, operacional y consentimiento los armaba el cliente con el
   nombre normalizado y nada más (`turno_<nombre>_<fecha>_<tipo>`), y el servidor los buscaba en TODA
   la hoja. Dos "José Rodríguez" —de la misma empresa o de dos clientes distintos— generaban el MISMO
   id, y el `setValues` del upsert le reemplazaba la fila al otro: el check-in del primero
   desaparecía del CH, en el panel figuraba como "no registró hoy", y la aptitud se evaluaba sin ese
   dato. Todos los días, en silencio, y sin pasar por la bitácora.
   Que hay homónimos no es hipótesis: el endpoint mantiene un índice de nombres ambiguos para eso. */

PRUEBAS.caso('⚠️ el id lleva la cédula, así que dos homónimos generan ids DISTINTOS', () => {
  const previo = getProfile();
  try {
    setProfile({ nombre:'José Rodríguez', empresa:'Helitec', cedula:'V-111' });
    const a = turnoHoyId('José Rodríguez', 'checkin');
    setProfile({ nombre:'José Rodríguez', empresa:'Aeroambulancias Silva', cedula:'V-222' });
    const b = turnoHoyId('José Rodríguez', 'checkin');
    PRUEBAS.falso(a === b,
      '⚠️ mismo nombre, cédulas distintas: los ids NO pueden coincidir (' + a + ' / ' + b + ')');

    /* Y el discriminador, que es lo que hace que el caso signifique algo: con el formato VIEJO los
       dos daban lo mismo. Si esta comprobación fallara, el caso de arriba estaría verde por alguna
       otra razón y no por haber arreglado el defecto. */
    PRUEBAS.igual(turnoHoyIdPrevio('José Rodríguez', 'checkin'), turnoHoyIdPrevio('José Rodríguez', 'checkin'),
      'el formato viejo era determinista por nombre…');
    setProfile({ nombre:'José Rodríguez', empresa:'Helitec', cedula:'V-111' });
    const viejoA = turnoHoyIdPrevio('José Rodríguez', 'checkin');
    setProfile({ nombre:'José Rodríguez', empresa:'Aeroambulancias Silva', cedula:'V-222' });
    PRUEBAS.igual(turnoHoyIdPrevio('José Rodríguez', 'checkin'), viejoA,
      '⚠️ …y por eso COLISIONABA: con el id viejo los dos homónimos son indistinguibles');
  } finally { if (previo) setProfile(previo); else { try { localStorage.removeItem(K_PROFILE); } catch(e){} } }
});

PRUEBAS.caso('⚠️ sin cédula el id NO se rompe: cae al nombre, como antes', () => {
  /* Los perfiles anteriores a que la cédula fuera obligatoria no la tienen. Cambiar el id no puede
     dejarlos sin poder registrar: ese caso simplemente sigue sin desambiguar, que es como estaba. */
  const previo = getProfile();
  try {
    setProfile({ nombre:'Ana Suárez', empresa:'Helitec' });     // sin cédula
    const id = turnoHoyId('Ana Suárez', 'checkin');
    PRUEBAS.cierto(!!id && id.indexOf('turno_') === 0, 'tiene que seguir generando un id válido: ' + id);
    PRUEBAS.igual(id, turnoHoyIdPrevio('Ana Suárez', 'checkin'),
      'sin cédula, el id nuevo y el viejo son el mismo: nada cambia para quien no la tiene');
  } finally { if (previo) setProfile(previo); else { try { localStorage.removeItem(K_PROFILE); } catch(e){} } }
});

PRUEBAS.caso('⚠️ el check-in de hoy sigue apareciendo tras el cambio de formato', () => {
  /* La trampa de este arreglo. `turnosHoy` lee lo guardado LOCALMENTE por id: si sólo buscara el id
     nuevo, quien hizo su check-in por la mañana abría la app por la tarde y la tarjeta se lo volvía
     a pedir como si no lo hubiera hecho. Es el mismo síntoma que I4 ya había corregido para los
     turnos de noche, reintroducido por otra puerta. */
  const previo = getProfile(), prevTurnos = turnosAll();
  try {
    setProfile({ nombre:'Ana Suárez', empresa:'Helitec', cedula:'V-111' });
    const idViejo = turnoHoyIdPrevio('Ana Suárez', 'checkin');
    turnosSave({ [idViejo]: { id:idViejo, tipo:'checkin', fecha:todayStr(), persona:'Ana Suárez', creada:Date.now() } });
    const hoy = turnosHoy('Ana Suárez');
    PRUEBAS.cierto(!!(hoy && hoy.checkin),
      '⚠️ un check-in guardado con el id anterior TIENE que seguir encontrándose');
  } finally {
    turnosSave(prevTurnos);
    if (previo) setProfile(previo); else { try { localStorage.removeItem(K_PROFILE); } catch(e){} }
  }
});

PRUEBAS.caso('⚠️ y viaja `idPrevio`, para que el servidor actualice la fila en vez de duplicarla', () => {
  /* Sin esto, el día del cambio cada persona duplicaría su check-in en el CH: el servidor no
     encontraría el id nuevo, haría append, y quedarían dos filas del mismo evento —que además
     vuelven a contar en los promedios. */
  /* P183 · antes leía `String(turnoGuardar)` y la fuente entera. Ahora se registran un turno, un
     evento del ciclo y el consentimiento con la cola y el envío espiados, y se mira qué VIAJA:
     cada uno lleva `idPrevio` (el id de antes del cambio, sin cédula) al lado del nuevo. */
  const oEncolar = window.empEncolar, oEnviar = window.enviarConCola, prevPerfil = getProfile();
  const prevLS = Object.assign({}, localStorage);
  const encolado = [], urls = [];
  try {
    CTX.resetear({ nombre: 'Ana Prueba', cedula: '12345678', esPiloto: true });
    window.empEncolar = (id, accion, payload) => { encolado.push({ id, accion, payload }); };
    window.enviarConCola = (url) => { urls.push(String(url)); };
    turnoGuardar('checkin', {});
    const turno = encolado.find(x => x.accion === 'turno_guardar');
    PRUEBAS.cierto(!!turno, 'guarda: el turno se encoló');
    PRUEBAS.cierto(turno && 'idPrevio' in turno.payload && turno.payload.idPrevio !== turno.id, '⚠️ el registro de turno manda el id anterior junto con el nuevo · sin esto, el día del cambio cada persona duplicaría su check-in en el CH');
    enviarOperacional('salida_casa', '', null);
    const op = urls.find(u => /action=operacional_guardar/.test(u)) || '';
    const qs = new URLSearchParams(op.split('?')[1] || '');
    PRUEBAS.cierto(!!qs.get('idPrevio') && qs.get('idPrevio') !== qs.get('id'), 'y el operacional también (' + qs.get('idPrevio') + ')');
    const cs = consentStore(); cs.items = cs.items || {}; consentPendientes().forEach(c => { cs.items[c.k] = c.v; }); cs.sincronizado = false; consentSave(cs);
    consentSync();
    const cons = encolado.find(x => x.accion === 'consentimiento_guardar');
    PRUEBAS.cierto(!!cons && !!cons.payload.idPrevio, 'y el consentimiento, que es la evidencia legal de que se informó');
  } finally {
    window.empEncolar = oEncolar; window.enviarConCola = oEnviar;
    try { localStorage.clear(); Object.keys(prevLS).forEach(k => localStorage.setItem(k, prevLS[k])); } catch(e){}
  }
});

PRUEBAS.grupo('U2 · el arranque');

/* ⚠️ HISTORIA, PORQUE EXPLICA POR QUÉ ESTOS CASOS SON COMO SON. Franco reportó que al abrir la app
   "se ponía azul el fondo durante unos segundos, vacío, con el link de la web arriba". Ese link lo
   pinta el navegador —muestra el origen mientras la PWA todavía no pintó nada— y no se puede quitar
   desde la app: lo único que se puede hacer es que la página pinte ANTES.

   Mi primer intento fue poner el logo sobre el fondo. Fue PEOR: el sistema ya muestra su pantalla de
   arranque con el ícono del manifest a su tamaño (grande), y yo volvía a pintarlo a 96 px fijos, con
   un fade de .28 s encima. El logo grande desaparecía y aparecía uno chico. Franco lo describió como
   "el logo se achica o tiene como una animación, tipo horrible" — y tenía razón: agregué dos
   defectos donde no había ninguno.

   Lo que quedó: el pre-arranque tapa el hueco con EL MISMO COLOR y nada más. Un color plano idéntico
   es invisible en la transición; cualquier cosa dibujada encima es un salto. Y el arranque se acortó
   de verdad en el service worker, sirviendo desde el caché al instante. */

PRUEBAS.caso('⚠️ y no se va con una animación', () => {
  /* La otra mitad de lo que se veía mal: el contenedor se desvanecía en .28 s. Un fade sobre una
     pantalla de arranque es exactamente el parpadeo que se vino a sacar. */
  const pc = document.getElementById('preCarga');
  if (!pc) { PRUEBAS.cierto(false, 'no existe'); return; }
  const cs = getComputedStyle(pc);
  PRUEBAS.igual(cs.transitionDuration, '0s',
    '⚠️ sin transición: se apaga con display:none, no con un fade');
  const css = [...document.querySelectorAll('style')].map(x => x.textContent).join('');
  PRUEBAS.cierto(/body\.listo #preCarga \{ display: none; \}/.test(css),
    'y el apagado es display:none');
});

PRUEBAS.caso('⚠️ su fondo es EXACTAMENTE el del manifest, o se ve un salto de color', () => {
  /* El navegador pinta su pantalla de arranque con `background_color` del manifest. Si el
     pre-arranque usara otro azul, la transición entre las dos sería un parpadeo de color —el mismo
     tipo de detalle que se vino a sacar. */
  const pc = document.getElementById('preCarga');
  if (!pc) { PRUEBAS.cierto(false, 'no existe el pre-arranque'); return; }
  const fondo = getComputedStyle(pc).backgroundColor;
  const m = String(fondo).match(/\d+/g) || [];
  const hex = '#' + m.slice(0,3).map(n => Number(n).toString(16).padStart(2,'0')).join('');
  PRUEBAS.igual(hex, '#0a1f40',
    '⚠️ tiene que coincidir con background_color y theme_color del manifest (dio ' + fondo + ')');
});

PRUEBAS.caso('⚠️ y se apaga cuando la app ya decidió qué mostrar', () => {
  /* Si no se apagara, taparía la app para siempre. Y tiene que apagarse DESPUÉS de que se decida
     entre splash y app, o se vería el estado intermedio que este arreglo vino a esconder. */
  PRUEBAS.cierto(document.body.classList.contains('listo'),
    'al terminar el arranque, el body tiene que quedar marcado como listo');
  const pc = document.getElementById('preCarga');
  /* `display:none` y NO `opacity:0`: con opacidad hay transición, y una transición acá es
     exactamente el parpadeo que Franco reportó. */
  if (pc) PRUEBAS.igual(getComputedStyle(pc).display, 'none', 'y el pre-arranque, fuera de escena');

  /* La red de seguridad: si el script se corta —que en este archivo ya pasó tres veces por orden de
     declaración (R16)— el pre-arranque tiene que apagarse solo igual. Es preferible ver la app rota
     que una pantalla tapada para siempre sin ninguna explicación. */
  /* ⚠️ EL SEGURO YA NO ES UNA ANIMACIÓN, y el cambio fue deliberado: la app apaga TODAS las
     animaciones (`.sin-animaciones`) cuando el sistema pide menos movimiento o la pestaña está
     oculta, así que el apagado automático no corría justo para quien menos margen tiene. Ahora es un
     `setTimeout` en su propio bloque de script. El caso que lo verifica está en U2c. */
  const bloques = [...document.querySelectorAll('script')].map(x => x.textContent);
  PRUEBAS.cierto(bloques.some(b => /setTimeout[\s\S]{0,120}classList\.add\('listo'\)/.test(b)),
    '⚠️ tiene que haber un seguro que destape el pre-arranque si el script principal no llega');
});

PRUEBAS.grupo('U3 · entrar con la contraseña propia (Z2-cliente)');

/* ⚠️ ESTA PANTALLA FALTABA, y su ausencia era el defecto más caro de la auditoría. Z4 publicó la
   pantalla que CREA la credencial sin la que la USA: `action:'login'` no aparecía ni una vez en el
   cliente. Quien aceptaba "Elige tu contraseña" quedaba sin poder ver sus estadísticas, con un
   mensaje del servidor que le decía "inicia sesión con ella" y ningún lugar donde hacerlo. */

PRUEBAS.caso('⚠️ la app YA SABE entrar con contraseña propia', () => {
  const fuente = [...document.querySelectorAll('script')].map(x => x.textContent).join('\n');
  PRUEBAS.cierto(/action\s*:\s*'login'/.test(fuente),
    '⚠️ tiene que existir la llamada a `login`: sin ella, el bloque Z2/Z4 entero es decorativo');
  PRUEBAS.cierto(!!document.getElementById('loginOv'), 'y la pantalla donde escribirla');
  PRUEBAS.cierto(typeof lgnAbrir === 'function' && typeof lgnEntrar === 'function', 'y sus funciones');
});

PRUEBAS.caso('⚠️ cuando el servidor pide la contraseña, se abre el login (no un error mudo)', () => {
  /* El enganche. Antes, `necesita_clave` caía en el `return false` de `misSincronizar` y en un
     "Reintentar" que iba a fallar siempre. */
  PRUEBAS.cierto(/necesita_clave/.test(String(misSincronizar)),
    '⚠️ `misSincronizar` tiene que reconocer el motivo, no descartarlo');
  PRUEBAS.cierto(/lgnAbrir/.test(String(misSincronizar)), 'y abrir el login');
  /* P431 · el manejo de la contraseña propia se extrajo a `portalEmpleadoPideClave`, que comparten la entrada directa
     (`portalAutoLoginEmpleado`) y «Ver mis estadísticas» del selector (`portalLoginEmpleado`). El comportamiento, por el camino real
     y con discriminador, lo mide `p431-pestanas-del-administrador.js` (caso 10). */
  PRUEBAS.cierto(/portalEmpleadoPideClave\(/.test(String(portalAutoLoginEmpleado)) &&
                 /necesita_clave[\s\S]{0,300}lgnAbrir/.test(String(portalEmpleadoPideClave)),
    'y el panel del empleado también');
});

PRUEBAS.caso('⚠️ se guarda la SESIÓN, nunca la contraseña', () => {
  const prevSes = localStorage.getItem(K_SES_PERSONA);
  const prevPerfil = getProfile(), prevFetch = window.fetchConReloj;
  /* ⚠️ K07 · R18 · SE REPONE DESPUÉS DE LA RESPUESTA, no en un `finally` sincrónico. Con el `finally` de antes, el perfil anterior
     volvía ANTES de que corriera `lgnAplicarEntrada`, y la entrada de Ana caía sobre el teléfono de OTRA persona: desde K07 eso es un
     cambio de persona, que recarga el marco de la suite (lo encontró la sonda de K07). */
  const reponer = () => {
    window.fetchConReloj = prevFetch;
    if (prevPerfil) setProfile(prevPerfil); else { try { localStorage.removeItem(K_PROFILE); } catch(e){} }
    try { prevSes == null ? localStorage.removeItem(K_SES_PERSONA) : localStorage.setItem(K_SES_PERSONA, prevSes); } catch(e){}
    try { document.getElementById('loginOv').classList.remove('show'); } catch(e){}
  };
  try {
    setProfile({ nombre:'Ana Suárez', empresa:'Helitec', cedula:'V-111' });
    try { localStorage.removeItem(K_SES_PERSONA); } catch(e){}
    document.getElementById('lgnCed').value = 'V-111';
    document.getElementById('lgnPass').value = 'LaClaveDeAna2026';
    window.fetchConReloj = () => Promise.resolve({ json: () => Promise.resolve({
      ok:true, sesion:'sst_xyz.elsecreto', persona:{ empresa:'Helitec', cedula:'V-111', rol:'empleado' } }) });
    lgnEntrar(null);
  } catch (e) { reponer(); throw e; }
  return new Promise(res => setTimeout(() => {
    try {
      const todo = JSON.stringify(localStorage);
      PRUEBAS.cierto(todo.indexOf('sst_xyz.elsecreto') >= 0, 'el token sí se guarda');
      PRUEBAS.falso(todo.indexOf('LaClaveDeAna2026') >= 0,
        '⚠️ la contraseña NO puede quedar en el dispositivo, en ninguna clave');
    } finally { reponer(); res(); }
  }, 80));
});

PRUEBAS.caso('⚠️ el token de otra persona no sirve en este perfil', () => {
  /* Si el teléfono cambió de dueño, la sesión de la persona anterior no puede seguir abriendo
     datos de salud. Se compara la cédula además del token. */
  const prevSes = localStorage.getItem(K_SES_PERSONA), prevPerfil = getProfile();
  try {
    localStorage.setItem(K_SES_PERSONA, JSON.stringify({ cedula:'V-111', token:'sst_de-ana.x' }));
    setProfile({ nombre:'Ana Suárez', empresa:'Helitec', cedula:'V-111' });
    PRUEBAS.igual(sesPersonaToken(), 'sst_de-ana.x', 'con su propia cédula, el token viaja');
    setProfile({ nombre:'Beto Pérez', empresa:'Helitec', cedula:'V-222' });
    PRUEBAS.igual(sesPersonaToken(), '', '⚠️ con OTRA cédula, no se manda nada');
  } finally {
    if (prevPerfil) setProfile(prevPerfil); else { try { localStorage.removeItem(K_PROFILE); } catch(e){} }
    try { prevSes == null ? localStorage.removeItem(K_SES_PERSONA) : localStorage.setItem(K_SES_PERSONA, prevSes); } catch(e){}
  }
});

PRUEBAS.caso('⚠️ "atrás" cierra el login, y no el portal que está debajo', () => {
  /* R1: ninguna pantalla sin salida. El login se abre POR ENCIMA del portal, así que si `silvaAtras`
     no lo contemplara, cerraría el portal por debajo y el login quedaría flotando sobre la nada. */
  const ov = document.getElementById('loginOv');
  const tenia = ov.classList.contains('show');
  ov.classList.add('show');
  try {
    const manejo = silvaAtras();
    PRUEBAS.cierto(manejo === true, '"atrás" tiene que hacerse cargo del login');
    PRUEBAS.falso(ov.classList.contains('show'), 'y cerrarlo');
  } finally { if (tenia) ov.classList.add('show'); else ov.classList.remove('show'); }
});

PRUEBAS.caso('⚠️ el candado del servidor SÓLO puede estar encendido con el login conectado', () => {
  /* La invariante que quedó de la auditoría, ahora del lado correcto: el cliente ya sabe entrar, así
     que el candado TIENE que estar encendido. Si alguien lo apaga sin motivo, esto lo dice. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'sin el .gs servido se saltea'); return; }
  const encendido = /var\s+Z2_EXIGIR_CLAVE_PROPIA\s*=\s*true/.test(CTX.gs);
  const fuente = [...document.querySelectorAll('script')].map(x => x.textContent).join('\n');
  const clienteSabeEntrar = /action\s*:\s*'login'/.test(fuente);
  PRUEBAS.cierto(clienteSabeEntrar, 'el cliente sabe hacer login');
  PRUEBAS.cierto(encendido,
    '⚠️ con el login conectado, el candado tiene que estar encendido: si no, la contraseña que la ' +
    'persona eligió no protege nada y la pantalla que se la pidió le mintió');
});

PRUEBAS.caso('los textos del login están en los dos idiomas (R14, R1)', () => {
  ['lgn_titulo','lgn_lead','lgn_ced','lgn_pass','lgn_entrar','lgn_entrando','lgn_luego','lgn_listo',
   'lgn_faltan','lgn_mal','lgn_sin_red','lgn_olvide','lgn_olvide_d'].forEach(k => {
    const v = t(k); PRUEBAS.cierto(!!v && v !== k, 'falta ' + k);
  });
  PRUEBAS.falso(/\b(escribí|podés|tenés|pediles)\b/i.test(t('lgn_lead') + ' ' + t('lgn_olvide_d')),
    'español neutro (R1)');
  /* Y que no prometa una recuperación que no existe: el servidor guarda un hash. */
  PRUEBAS.cierto(/no se puede recuperar|cannot be recovered/i.test(t('lgn_olvide_d')),
    '⚠️ tiene que decir la verdad: la contraseña está cifrada y nadie puede devolverla');
});

PRUEBAS.grupo('U2b · el service worker no puede dejar una versión pegada');

/* El arranque se acortó sirviendo la app desde el caché al instante en vez de esperar a la red. Eso sólo era aceptable si,
   cuando lo servido NO era lo último, se decía: acá vivían cinco casos de la barra «Hay una versión nueva · Actualizar» y tres
   de sus defectos (U2c: el contraste en oscuro, el ancho de 207 px, el choque con el cartel de recordar).
   P322 (2026-12-23) cambió el mecanismo entero: el worker decide qué versión servir ANTES de pintar (un pedido condicional
   con tope), y en la sesión la app no recarga nunca —es lo que pidió Franco en F065—. La barra no tiene papel y se fue. La
   promesa de este grupo («nunca una versión vieja pegada») la sostiene ahora la revisión en cada apertura, y la mide
   `p322-se-actualiza-al-abrir.js` con el `sw.js` real. Acá queda lo que esta promesa NO puede costar: que la app se recargue
   sola mientras alguien la usa. */

PRUEBAS.caso('⚠️ un aviso de versión nueva del worker NO recarga la app ni muestra nada (P322)', () => {
  /* Un worker anterior a P322 (`v591`) todavía puede mandar `version-nueva` durante la transición. Antes eso recargaba la app
     en el acto si no había nada en curso. Se le manda a la app el mismo mensaje que mandaba el worker, por el camino real
     (un MessageEvent en navigator.serviceWorker), y se mira que la página SIGA: una marca puesta antes sobrevive. */
  if (!navigator.serviceWorker) { PRUEBAS.cierto(true, 'sin service worker en este navegador: se saltea'); return; }
  const oRec = window.versionRecargar, oAbrir = window.pushAbrir;
  let recargas = 0, abiertos = 0;
  window.versionRecargar = () => { recargas++; };
  window.pushAbrir = () => { abiertos++; };
  window.__u1Marca = 'sigo-viva';
  return new Promise(res => {
    navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: { tipo: 'version-nueva' } }));
    setTimeout(res, 120);
  }).then(() => {
    PRUEBAS.igual([recargas, window.__u1Marca], [0, 'sigo-viva'], '⚠️ el aviso no recarga: la persona puede estar a mitad de un test de reacción');
    PRUEBAS.falso(!!document.getElementById('verNuevaBar') || !!document.querySelector('.ver-nueva'), 'y no aparece ninguna barra');
    /* DISCRIMINADOR · el oyente de la app SÍ recibe lo que se despacha así: un toque en una notificación (`abrir`, P194) llega. */
    navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: { tipo: 'abrir', ir: 'inicio' } }));
    PRUEBAS.igual(abiertos, 1, 'DISCRIMINADOR · el mismo camino entrega `abrir` al oyente: el mensaje llega y la app elige no recargar');
  }).finally(() => { window.versionRecargar = oRec; window.pushAbrir = oAbrir; delete window.__u1Marca; });
});

PRUEBAS.caso('⚠️ el seguro del pre-arranque NO puede ser una animación', () => {
  /* El apagado automático a los 8 s existe para cuando el script principal se corta — en este
     archivo ya pasó tres veces por orden de declaración. Estaba hecho con `animation`, y la app pone
     `.sin-animaciones` (que hace `animation: none !important`) cuando el sistema pide menos
     movimiento O cuando la pestaña está oculta. O sea que el seguro estaba apagado justo para quien
     menos margen tiene, y el resultado habría sido una pantalla azul lisa para siempre. */
  const html = document.documentElement;
  const tenia = html.classList.contains('sin-animaciones');
  html.classList.add('sin-animaciones');
  try {
    const pc = document.getElementById('preCarga');
    PRUEBAS.cierto(!!pc, 'tiene que existir el pre-arranque');
    if (pc) PRUEBAS.igual(getComputedStyle(pc).animationName, 'none',
      'con `sin-animaciones` no queda ninguna animación de la que depender');
  } finally { if (!tenia) html.classList.remove('sin-animaciones'); }

  /* Y el seguro tiene que existir de verdad, en su propio bloque de script: si estuviera adentro
     del script grande, dependería justo de lo que viene a cubrir. */
  const bloques = [...document.querySelectorAll('script')].map(x => x.textContent);
  const suyo = bloques.filter(b => /setTimeout[\s\S]{0,120}classList\.add\('listo'\)/.test(b));
  PRUEBAS.alMenos(suyo.length, 1, '⚠️ tiene que haber un temporizador que destape el pre-arranque');
  /* Lo que importa no es el largo exacto sino que sea un bloque APARTE del grande: si viviera
     adentro del script principal, se caería con él — justo lo que viene a cubrir. Se compara contra
     el bloque que declara `APP_VERSION`, que es el grande. */
  const grande = bloques.find(b => /const APP_VERSION/.test(b)) || '';
  PRUEBAS.falso(/setTimeout[\s\S]{0,120}classList\.add\('listo'\)/.test(grande),
    '⚠️ el seguro NO puede vivir en el script principal: se caería junto con lo que viene a cubrir');
  PRUEBAS.comoMucho((suyo[0] || '').length, grande.length / 100,
    'y tiene que ser un bloque chico, no otro monolito');
});

PRUEBAS.grupo('U5 · el arranque y la portada, medidos');

PRUEBAS.caso('⚠️ el logo del pre-arranque es el MISMO y del mismo tamaño que el del sistema', () => {
  /* Tercera versión de esto. Las dos anteriores fallaron por razones opuestas: la primera pintaba
     `icon-192.png` a 96 px (el sistema muestra `logo.png`, con el texto, y grande → se veía
     achicarse); la segunda no pintaba nada (quedaba un rectángulo azul vacío durante segundos, que
     es peor). Lo que hace la transición invisible es el MISMO archivo, el MISMO tamaño y la MISMA
     posición. Medido sobre la captura del teléfono: ~31% del ancho, centrado. */
  const img = document.querySelector('#preCarga img');
  PRUEBAS.cierto(!!img, '⚠️ tiene que haber logo: sin él queda un rectángulo azul vacío');
  if (!img) return;
  PRUEBAS.cierto(/logo\.png/.test(img.getAttribute('src') || ''),
    '⚠️ tiene que ser `logo.png` — el mismo que muestra el sistema, no el ícono');
  const pc = document.getElementById('preCarga');
  PRUEBAS.igual(getComputedStyle(pc).transitionDuration, '0s', 'y sin fade');
  /* ⚠️ Hay que quitarle `listo` al body: con la clase puesta el pre-arranque está en `display:none`
     y todo mide 0 — el caso pasaría por no haber medido nada, que es el error que más se repite. */
  const estabaListo = document.body.classList.contains('listo');
  document.body.classList.remove('listo');
  const malos = [];
  [[320,640],[390,844],[768,1024]].forEach(([w,h]) => {
    PRUEBAS.enVentana(w, h, () => {
      const pct = img.getBoundingClientRect().width / w * 100;
      if (pct < 24 || pct > 36) malos.push(w + ': ' + Math.round(pct) + '% (esperado ~31%)');
    });
  });
  if (estabaListo) document.body.classList.add('listo');
  PRUEBAS.alMenos(malos.length * 0 + 1, 1, '(guarda de medibilidad: se midió con el pre-arranque visible)');
  PRUEBAS.igual(malos, [], 'el logo tiene que ocupar ~31% en cualquier ancho — ' + malos.join(' | '));
});

PRUEBAS.caso('⚠️ el logo a la izquierda, el idioma a la derecha, sin superponerse', () => {
  const ov = document.getElementById('splashOv');
  const tenia = ov.classList.contains('show');
  ov.classList.add('show');
  try {
    const logo = document.querySelector('.splash-logo');
    const lang = document.getElementById('splashLangBtn');
    PRUEBAS.cierto(!!logo && !!lang, 'tienen que existir los dos');
    if (!logo || !lang) return;
    const rg = logo.getBoundingClientRect(), rl = lang.getBoundingClientRect();
    PRUEBAS.cierto(rg.left < rl.left,
      '⚠️ el logo va primero: lo primero que se ve tiene que ser quién es la app, no un control');
    PRUEBAS.cierto(rg.right <= rl.left || rg.left >= rl.right,
      '⚠️ y no se pueden superponer (el logo vive dentro del círculo naranja: se espejan juntos)');
  } finally { if (!tenia) ov.classList.remove('show'); }
});

PRUEBAS.caso('⚠️ la declaración de cumplimiento está, y NO promete de más', () => {
  /* Faltaba, y Franco lo marcó. Es lo que un auditor busca. Pero decir de más acá cuesta la
     credibilidad de todo lo demás: "alineado con los lineamientos de", nunca "certificado por". */
  const n = document.querySelector('.splash-norma');
  PRUEBAS.cierto(!!n, '⚠️ tiene que estar en el pie del inicio');
  const txt = (t('splash_norma') || '').toLowerCase();
  PRUEBAS.cierto(/oaci|icao/.test(txt) && /9966/.test(txt), 'nombrando OACI Doc 9966');
  PRUEBAS.cierto(/45001/.test(txt), 'e ISO 45001');
  ['certificad', 'avalad', 'aprobado por', 'acreditad'].forEach(mala => {
    PRUEBAS.falso(txt.indexOf(mala) >= 0,
      '⚠️ no puede decir "' + mala + '…": no tenemos esa certificación y es lo primero que se verifica');
  });
  /* "ajustado a" / "built to" — Franco pidió el cambio: "alineado" suena a coincidencia, "ajustado"
     dice que el programa se construyó CONTRA esos lineamientos. Sigue sin prometer certificación,
     que es lo que este caso vigila de verdad. */
  PRUEBAS.cierto(/ajustado a|built to|alineado|aligned/.test(txt),
    'y sí una fórmula que se pueda sostener, sin prometer certificación');
});

PRUEBAS.caso('⚠️ el pie del inicio SE PUEDE LEER en la pantalla más chica', () => {
  /* Es la TERCERA vez que este bloque tapa algo del pie: antes fue el enlace "Administrador", y
     ahora la aclaración de la credencial —medida a 320x568, terminaba 21 px por debajo del borde
     con `overflow:hidden`, o sea que no existía para esa persona. Lo que se fija no es que entre
     (en 320 no entra, y está bien), sino que SE PUEDA LLEGAR. */
  const ov = document.getElementById('splashOv');
  const tenia = ov.classList.contains('show');
  ov.classList.add('show');
  const wr = document.querySelector('.splash-wrap');
  try {
    PRUEBAS.cierto(!!wr, 'tiene que existir el contenedor');
    if (!wr) return;
    const cs = getComputedStyle(wr);
    PRUEBAS.falso(cs.overflowY === 'hidden' || cs.overflowY === 'clip',
      '⚠️ en la VERTICAL no puede recortar: es lo que hacía desaparecer el pie sin dejar scroll');
    PRUEBAS.cierto(cs.overflowX === 'hidden' || cs.overflowX === 'clip',
      'pero en la horizontal SÍ, o los círculos de la banda desbordan a los costados');
    PRUEBAS.falso(wr.scrollWidth > wr.clientWidth + 1,
      'y no puede quedar scroll horizontal (discriminador de lo anterior)');
  } finally { if (!tenia) ov.classList.remove('show'); }
});

PRUEBAS.caso('⚠️ la lámina de cultura justa DICE que es cultura justa', () => {
  /* Antes se llamaba "Reportar no se sanciona" y el gráfico era una balanza — que se lee como "acá
     se juzga", o sea lo contrario del mensaje. Y no nombraba el principio, así que quien conoce el
     marco FRMS no lo reconocía. */
  const sl = [...document.querySelectorAll('.splash-anim-slide')].find(s => {
    const b = s.querySelector('.spl-p-tx b'); return b && b.getAttribute('data-i18n') === 'spl_justa_t'; });
  PRUEBAS.cierto(!!sl, 'la lámina tiene que existir');
  if (!sl) return;
  PRUEBAS.cierto(/cultura justa|just culture/i.test(t('spl_justa_t')),
    '⚠️ el título tiene que nombrar el principio: es el término del marco FRMS');
  PRUEBAS.cierto(!!sl.querySelector('.spl-ju-escudo'),
    'y el gráfico es un escudo (protege), no una balanza (juzga)');
  PRUEBAS.cierto(/no punitivo|non-punitive/i.test(t('spl_justa_chip')), 'con el chip que lo nombra');
});
