/* ══════════════════════════════════════════════════════════════════════════════════════════════
   P440 · LO QUE LA PRIMERA PANTALLA DICE MAL (K01 de P441, 2026-12-28)

   Cuatro arreglos, cada uno con sus casos:
   1 · «Tu gente», con una sola regla (V07, PV-H4, DEMO-09, N1 y N2 visual). Las tres cifras suman; la frase «Los nombres no
       se muestran en esta vista» sale de la VISTA y no de que la lista llegó vacía; singular y plural; «y {n} más» en vez de «…».
   2 · El aviso de rol quitado dice la verdad (N3 de navegación).
   3 · HSEQ dice qué cuenta el estado (PV-H6).
   4 · La ✕ de la cabecera se llama por lo que hace, y el flotante del administrador por lo que abre, en todos los paneles
       (C15, C21, H4 mínimo, H11). El resto de los botones de un símbolo lo vigila `m5-coherencia-visual.js`.

   R17 · nada se arma a mano: «Tu gente» entra por `onDashData` con la respuesta del `.gs` REAL (`accionSupervisor`) sobre el CH
   de prueba de P308 más una hoja `Ausencias`; el estado de HSEQ, por `onDashData` con el payload de `p309Datos` (se cambia un
   número, nunca la forma, como hace `p310-cartel-hseq.js`); el aviso, por `tareasCargar` con el servidor espiado.
   Va DESPUÉS de `p308-totales-hseq.js`, `p309-inicio-hseq.js` y `p310-cartel-hseq.js`: usa sus funciones (sus `const` no se ven
   desde acá: cada archivo se evalúa aparte).
   ══════════════════════════════════════════════════════════════════════════════════════════════ */
PRUEBAS.grupo('P440 · «Tu gente» suma, con una sola regla');

/* Las cuatro vistas, con la contraseña de la fila de `Accesos` de P308 que da cada una (`validarAcceso`: la de empresa da
   `supervisor` porque la médica va aparte; la médica, `medico`; `ClaveHseq`, Dirección; la del panel de HSEQ, HSEQ). */
const P440_VISTAS = [
  { id: 'supervisor', clave: 'sup-308', vista: 'supervisor', panel: null, nombres: true },
  { id: 'médico', clave: 'med-308', vista: 'medico', panel: null, nombres: true },
  { id: 'Dirección', clave: 'dir-308', vista: 'hseq', panel: 'direccion', nombres: false },
  { id: 'HSEQ', clave: 'hseq-308', vista: 'hseq', panel: 'hseq', nombres: false }
];
/* De las doce personas de la nómina de P308 (`p308Hojas` deja afuera a Pedro Pendiente), las tres sin ningún test en
   `p308Cuatro()`. Los otros nueve tienen tests. */
const P440_NUNCA = ['Mario Mes', 'Marta Mes', 'Nora Nueva'];
const P440_AUS_HEAD = ['IdAusencia', 'Empresa', 'Cedula', 'Persona', 'Desde', 'Hasta', 'Motivo', 'Estado',
  'Marcada', 'MarcadaPor', 'Anulada', 'AnuladaPor'];   // `AUS_HEAD` del `.gs`; `ausenciasDe` lee por posición

function p440Saltea() {
  return !CTX.hayGs || typeof onDashData !== 'function' || typeof movCoberturaBloque !== 'function' ||
    typeof p308Hojas !== 'function' || typeof p308Cuatro !== 'function';
}

/* El CH de prueba de P308 con una ausencia VIGENTE, de ayer a mañana, para cada nombre de `ausentes`, como la escribe
   `accionAusenciaGuardar` (empresa canónica, cédula, nombre, Desde, Hasta, motivo operativo, «vigente»). El reloj es el de
   verdad, en los dos lados: el cliente pregunta por HOY (`ausenteHoy` → `todayStr()`, la fecha de Caracas) y el servidor
   indexa de `desde` a su `hoy` (UTC, `accionSupervisor`), que es el mismo día o el siguiente; con «ayer a mañana» el día del
   cliente queda adentro siempre. Cada pedido carga el `.gs` de nuevo, como una ejecución nueva en producción (sus cachés por
   ejecución se vacían, igual que en `p308Mundo`). */
function p440Mundo(ausentes, tests) {
  const hoy = todayStr();
  const hojas = p308Hojas(tests || p308Cuatro());
  hojas['Ausencias'] = [P440_AUS_HEAD].concat((ausentes || []).map((n, i) => ['aus_p440_' + i, 'Helitec', p308FilaNomina(n)[2], n,
    fechaMasDias(hoy, -1), fechaMasDias(hoy, 1), 'vacaciones', 'vigente', '', '', '', '']));
  const env = GS.crearEntorno(hojas);
  return clave => JSON.parse(GS.cargarGs(CTX.gs, env, ['accionSupervisor']).accionSupervisor(
    { usuario: 'helitec', pass: clave, dispositivoId: 'p440' }).getContent());
}

/* Lo que se ve, leído del DOM que pinta `renderDash` (`#movHueco`, con `movBloque` → `movCoberturaBloque`). */
function p440Leer() {
  const cob = document.querySelector('#movHueco .mov-cob');
  if (!cob) return null;
  const txt = el => (el ? el.textContent : '').replace(/\s+/g, ' ').trim();
  const lineas = Array.from(cob.querySelectorAll('.mov-falta'));
  const lista = lineas.find(p => p.querySelector('b') && !p.classList.contains('mov-falta-ok') && !p.classList.contains('mov-falta-aus'));
  const fab = document.getElementById('admFab'), x = document.getElementById('dashCerrarBtn');
  return {
    cifras: Array.from(cob.querySelectorAll('.mov-cif b')).map(b => Number(b.textContent)),
    arias: Array.from(cob.querySelectorAll('.mov-cif')).map(s => s.getAttribute('aria-label')),
    lista: lista ? txt(lista).replace(t('mov_cob_lista'), '').trim() : '',
    aus: txt(cob.querySelector('.mov-falta-aus')),
    todos: !!cob.querySelector('.mov-falta-ok'),
    lineas: lineas.map(txt),
    texto: txt(cob),
    fab: fab ? fab.getAttribute('aria-label') : null,
    x: x ? x.getAttribute('aria-label') : null
  };
}
/* Pinta la respuesta por la entrada real y devuelve lo que se ve. El pedido de actividad que dispara `movCargarSiHaceFalta`
   queda sin contestar a propósito (nunca resuelve, así que ningún `.then` corre después con los stubs ya restaurados); el
   `finally` deja todo como estaba (R18). */
function p440Pintar(d) {
  const prev = { DASH: DASH, MOV: MOV, req: window.dashRequest };
  try {
    window.dashRequest = () => new Promise(() => {});
    CTX.resetear();
    onDashData(JSON.parse(JSON.stringify(d)), 'Helitec', { usuario: 'helitec' }, d.vista);
    return p440Leer();
  } finally {
    window.dashRequest = prev.req;
    try { stopDashAutoRefresh(); dashNivelesFrenar(); } catch (e) {}
    try { DASH = prev.DASH; MOV = prev.MOV; dashApplyMarca(null); dashUpdateHseqUI(); dashUpdateAdmFab(); dashUpdateCerrarNombre(); } catch (e) {}
    try { localStorage.clear(); } catch (e) {}
  }
}
/* El número que hace que `s` sea el texto de esa clave: 1 con la del singular, k con la del plural, 0 si no hay renglón y NaN
   si el renglón no es ninguna de las dos. Se compara contra `t()`, nunca contra una frase escrita acá (R14). */
function p440Cuantos(s, uno, varios, v) {
  if (!s) return 0;
  if (s === t(uno)) return 1;
  for (let k = 2; k <= 60; k++) { const o = {}; o[v] = k; if (s === t(varios, o)) return k; }
  return NaN;
}
/* Lo que se afirma en cada vista. `e`: { cifras, nombres (las vistas con nombres), aus (cuántos ausentes sin pruebas) }. */
function p440Afirmar(f, v, e, rot) {
  const q = rot + ' · ' + v.id;
  PRUEBAS.cierto(!!f, 'guarda: «Tu gente» se pinta en el panel de ' + q);
  if (!f) return;
  const ausK = p440Cuantos(f.aus, 'mov_cob_ausentes_1', 'mov_cob_ausentes', 'k');
  const privK = f.lineas.map(l => p440Cuantos(l, 'mov_cob_n_sin_nombres_1', 'mov_cob_n_sin_nombres_n', 'n')).filter(k => k > 0)[0] || 0;
  PRUEBAS.igual(f.cifras, e.cifras, '🔴 ' + q + ' · nómina, con pruebas, sin medir');
  /* LA PROPIEDAD, más allá de los números de este CH: lo que se ve suma. Medidos + sin medir + ausentes de hoy = nómina. */
  PRUEBAS.igual(f.cifras[1] + f.cifras[2] + (ausK || 0), f.cifras[0], '🔴 ' + q + ' · las cifras suman (con el renglón de ausentes: ' + ausK + ')');
  PRUEBAS.igual(f.arias[2], f.cifras[2] + ' ' + t('mov_cob_faltan'), q + ' · el lector de pantalla dice la misma tercera cifra');
  if (v.nombres) {
    PRUEBAS.igual(privK, 0, '🔴 ' + q + ' · fuera de la vista hseq no dice «Los nombres no se muestran en esta vista» · ' + JSON.stringify(f.lineas));
    PRUEBAS.igual(f.lista ? f.lista.split(' · ').sort() : [], e.nombres.slice().sort(), '🔴 ' + q + ' · la lista nombra a los sin medir que no están ausentes hoy');
    PRUEBAS.igual(ausK, e.aus, '🔴 ' + q + ' · y el renglón dice cuántos sin pruebas tienen una ausencia hoy · «' + f.aus + '»');
  } else {
    PRUEBAS.igual(privK, e.cifras[2], '🔴 ' + q + ' · en la vista hseq la frase de privacidad, con el conteo · ' + JSON.stringify(f.lineas));
    PRUEBAS.igual(f.lista, '', q + ' · y ningún nombre');
    PRUEBAS.igual(ausK, 0, q + ' · ni el renglón de ausentes: esa vista no recibe las ausencias (`gs:2858`)');
  }
  PRUEBAS.igual(f.todos, e.cifras[2] === 0 && !ausK, q + ' · «todas tienen al menos una prueba» sólo si no falta nadie');
  PRUEBAS.falso(f.texto.indexOf('…') >= 0, q + ' · sin «…»');
  /* K01 · 4 · los dos nombres que dependen del panel, en los cuatro (ninguno es la demostración) */
  PRUEBAS.igual(f.fab, t('adm_fab_personas'), '🔴 ' + q + ' · el flotante del administrador se llama por lo que abre, en todos los paneles');
  PRUEBAS.igual(f.x, t('cerrar_panel'), '🔴 ' + q + ' · fuera de la demostración, la ✕ de la cabecera dice «' + t('cerrar_panel') + '»');
}
/* Corre las cuatro vistas sobre un CH con esos ausentes. `esperado(v)` da lo que corresponde a cada una. */
function p440Cuatro(ausentes, esperado, rot, tests) {
  const pedir = p440Mundo(ausentes, tests);
  P440_VISTAS.forEach(v => {
    const d = pedir(v.clave);
    PRUEBAS.igual([d.ok, d.vista, d.panel || null], [true, v.vista, v.panel], 'guarda: la contraseña de ' + v.id + ' abre su vista · ' + (d.error || ''));
    if (!d.ok) return;
    PRUEBAS.igual([d.nominaTotal, d.nominaSinDatoN], [12, esperado(v).cifras[0] - esperado(v).cifras[1]], 'guarda: el servidor cuenta la nómina y a los sin pruebas · ' + v.id);
    /* R19 · QUIÉN CONCEDE CADA COSA. Los NOMBRES de los sin pruebas los manda `accionSupervisor`, salvo a `acc.vista === "hseq"`
       (Dirección y HSEQ), a la que le vacía `nomSinDato` (`gs:2751`); las AUSENCIAS, también sólo a las vistas con nombres
       (`gs:2858`). Que el ausente de hoy no cuente como «sin medir» lo decide `movSinMedirNunca` con `ausenteHoy`. */
    if (v.nombres && (ausentes || []).length) PRUEBAS.cierto(Object.keys(d.ausencias || {}).length > 0, 'guarda: el servidor le manda las ausencias de hoy a ' + v.id);
    if (!v.nombres) PRUEBAS.igual([(d.nominaSinDato || []).length, Object.keys(d.ausencias || {}).length], [0, 0], 'guarda: a ' + v.id + ' no le llegan nombres ni ausencias');
    p440Afirmar(p440Pintar(d), v, esperado(v), rot);
  });
}

PRUEBAS.caso('🔴 P440 · sin ausentes: las cuatro vistas dicen 12 · 9 · 3, y sólo la vista hseq calla los nombres', () => {
  if (p440Saltea()) { PRUEBAS.cierto(true, 'se saltea (sin app, sin .gs o sin las funciones de P308)'); return; }
  /* Antes de K01, Dirección y HSEQ veían «0 sin medir» al lado de «3 personas… no se muestran»: la tercera cifra salía del
     largo de la lista, que el servidor les manda vacía. */
  p440Cuatro([], v => ({ cifras: [12, 9, 3], nombres: P440_NUNCA, aus: 0 }), 'sin ausentes');
});

PRUEBAS.caso('🔴 P440 · un ausente que nunca se midió: el supervisor y el médico ven 12 · 9 · 2 más «1 sin pruebas tiene una ausencia», y suma', () => {
  if (p440Saltea()) { PRUEBAS.cierto(true, 'se saltea (sin app, sin .gs o sin las funciones de P308)'); return; }
  /* Antes de K01: 12 · 9 · 2, que no suma —la lista descuenta al ausente (`movSinMedirNunca`) y el conteo no—, sin decir por qué.
     La vista hseq no recibe ausencias (`gs:2858`): cuenta a los tres, como siempre. */
  p440Cuatro(['Mario Mes'], v => v.nombres ? { cifras: [12, 9, 2], nombres: ['Marta Mes', 'Nora Nueva'], aus: 1 }
                                           : { cifras: [12, 9, 3], nombres: [], aus: 0 }, 'un ausente sin pruebas');
});

PRUEBAS.caso('🔴 P440 · todos los sin medir ausentes: el supervisor no lee «Los nombres no se muestran en esta vista», que para él es falso', () => {
  if (p440Saltea()) { PRUEBAS.cierto(true, 'se saltea (sin app, sin .gs o sin las funciones de P308)'); return; }
  /* Antes de K01: la lista llegaba vacía después de descontar a los ausentes y el bloque lo leía como «los nombres se
     recortaron», en la vista que SÍ los recibe. Ahora: 12 · 9 · 0 y «3 sin pruebas tienen una ausencia cargada hoy». */
  p440Cuatro(P440_NUNCA, v => v.nombres ? { cifras: [12, 9, 0], nombres: [], aus: 3 }
                                        : { cifras: [12, 9, 3], nombres: [], aus: 0 }, 'los tres ausentes');
});

PRUEBAS.caso('P440 · CONTROL · la ausencia de alguien que sí tiene pruebas no cambia «Tu gente» en ninguna vista', () => {
  if (p440Saltea()) { PRUEBAS.cierto(true, 'se saltea (sin app, sin .gs o sin las funciones de P308)'); return; }
  /* Sin esto, un renglón de ausentes que contara a cualquier ausente (y no sólo a los sin pruebas) daría verde arriba. */
  p440Cuatro(['Oscar Uno'], v => ({ cifras: [12, 9, 3], nombres: P440_NUNCA, aus: 0 }), 'ausente con pruebas');
});

PRUEBAS.caso('🔴 P440 · con más de seis sin medir la lista termina en «y {n} más», no en «…»; y con uno solo, la vista hseq lo dice en singular', () => {
  if (p440Saltea()) { PRUEBAS.cierto(true, 'se saltea (sin app, sin .gs o sin las funciones de P308)'); return; }
  /* Diez sin pruebas: sólo Oscar Uno y Olga Dos contestaron. */
  const pocos = p308Cuatro().filter(x => x.p === 'Oscar Uno' || x.p === 'Olga Dos');
  const pedir = p440Mundo([], pocos);
  const sup = pedir('sup-308');
  PRUEBAS.igual([sup.ok, (sup.nominaSinDato || []).length], [true, 10], 'guarda: diez sin pruebas, con sus nombres');
  const f = p440Pintar(sup);
  PRUEBAS.igual(f.cifras, [12, 2, 10], 'las tres cifras');
  PRUEBAS.igual(f.lista, t('mov_cob_y_mas', { q: sup.nominaSinDato.slice(0, 6).join(' · '), n: 4 }),
    '🔴 seis nombres y «y 4 más»: los puntos suspensivos no decían cuántos quedaban afuera');
  PRUEBAS.falso(f.texto.indexOf('…') >= 0, 'sin «…»');
  /* Uno solo sin pruebas: Nora Nueva. */
  const casi = p308Cuatro().concat([{ p: 'Mario Mes', d: '2026-11-03', h: '09:00', v: 3 }, { p: 'Marta Mes', d: '2026-11-03', h: '09:10', v: 4 }].map(p308Test));
  const pedir1 = p440Mundo([], casi);
  const dir = p440Pintar(pedir1('dir-308'));
  PRUEBAS.igual(dir.cifras, [12, 11, 1], 'Dirección · 12 · 11 · 1');
  PRUEBAS.igual(dir.lineas, [t('mov_cob_n_sin_nombres_1')], '🔴 en singular: «1 persona… todavía no tiene ninguna prueba»');
  const sup1 = p440Pintar(pedir1('sup-308'));
  PRUEBAS.igual([sup1.cifras, sup1.lista], [[12, 11, 1], 'Nora Nueva'], 'y el supervisor la nombra');
});

/* ══════════════════════════════════════════════════════════════════════════════════════════════ */
PRUEBAS.grupo('P440 · el aviso de rol quitado dice la verdad');

/* Entra por `tareasCargar()` con el servidor espiado: es lo que corre en cada arranque y lo único que le quita un rol a alguien
   (la nómina, ADR 002). Se restaura en el `.finally()` de la promesa (R18). */
function p440RolQuitado(perfil, rolesNomina) {
  const o = { fetch: window.fetchConReloj, pintar: window.miRolPintar, aviso: window.sesionAvisarCierre, toast: window.showToast,
    perfil: getProfile(), dash: DASH, ls: Object.assign({}, localStorage) };
  const toasts = [];
  window.miRolPintar = () => {}; window.sesionAvisarCierre = () => {}; window.showToast = m => { toasts.push(String(m)); };
  setProfile(perfil);
  TAREAS.cargando = false; TAREAS._enVuelo = null;
  const resp = { ok: true, tareas: [], pendientes: 0, rolNomina: rolesNomina.length ? rolesNomina[0] : 'empleado', rolesNomina: rolesNomina };
  window.fetchConReloj = () => Promise.resolve({ json: () => Promise.resolve(resp) });
  return Promise.resolve(tareasCargar()).then(() => ({ toasts: toasts, quedan: rolesConPanel(getProfile()) })).finally(() => {
    window.fetchConReloj = o.fetch; window.miRolPintar = o.pintar; window.sesionAvisarCierre = o.aviso; window.showToast = o.toast;
    DASH = o.dash; TAREAS.cargando = false; TAREAS._enVuelo = null;
    try { localStorage.clear(); Object.keys(o.ls).forEach(k => localStorage.setItem(k, o.ls[k])); } catch (e) {}
  });
}
function p440Perfil(roles) {
  return { nombre: 'Ana Prueba', cedula: 'V-440001', empresa: 'Consorcio HELITEC', departamento: 'Operaciones', cargo: 'Piloto',
    esSupervisor: roles.indexOf('supervisor') >= 0, esServicioMedico: roles.indexOf('medico') >= 0, esDireccion: roles.indexOf('hseq') >= 0,
    rolesActivados: roles.slice(), rolesNomina: roles.slice() };
}

PRUEBAS.caso('🔴 P440 · si le queda otro panel, el aviso nombra el que perdió y no dice «como el resto del personal»', () => {
  /* R19 · LOS PANELES QUE LE QUEDAN LOS DA `rolesConPanel(perfil)` —con la lista de la nómina, `rolesDeNomina`—, la misma
     función que arma sus pestañas; el aviso lo arma `rolQuitadoTexto` con el perfil que `tareasCargar` acaba de escribir. */
  return p440RolQuitado(p440Perfil(['supervisor', 'medico']), ['medico']).then(r => {
    PRUEBAS.igual(r.quedan, ['medico'], 'guarda: le queda el panel del servicio médico (`rolesConPanel`)');
    PRUEBAS.igual(r.toasts, [t('rol_quitado_uno', { rol: rolNombre('supervisor') })], '🔴 «ya no tienes el panel de Supervisor», una sola vez');
    PRUEBAS.falso(r.toasts.indexOf(t('rol_quitado')) >= 0, '🔴 y no dice que ahora ve la app como el resto del personal: le queda un panel');
  });
});

PRUEBAS.caso('🔴 P440 · si pierde dos y le queda uno, el aviso nombra los dos', () => {
  return p440RolQuitado(p440Perfil(['supervisor', 'medico', 'hseq']), ['hseq']).then(r => {
    PRUEBAS.igual(r.quedan, ['hseq'], 'guarda: le queda el de Dirección / HSEQ');
    PRUEBAS.igual(r.toasts, [t('rol_quitado_dos', { a: rolNombre('supervisor'), b: rolNombre('medico') })], '🔴 «ya no tienes los paneles de Supervisor y Servicio médico»');
  });
});

PRUEBAS.caso('P440 · CONTROL · si no le queda ninguno, el aviso de siempre: «como el resto del personal» es cierto', () => {
  return p440RolQuitado(p440Perfil(['supervisor', 'medico']), []).then(r => {
    PRUEBAS.igual(r.quedan, [], 'guarda: no le queda ningún panel');
    PRUEBAS.igual(r.toasts, [t('rol_quitado')], 'el aviso que ya existía, una sola vez');
  });
});

/* ══════════════════════════════════════════════════════════════════════════════════════════════ */
PRUEBAS.grupo('P440 · HSEQ dice qué cuenta el estado');

/* Sin `hseqTarjetasSinRojo` NO se saltea: sin K01 el caso tiene que dar rojo por lo que se ve, no pasar en verde por un salteo. */
function p440HseqSaltea() { return typeof p310Payload !== 'function' || typeof p309Pintar !== 'function' || p309Saltea(); }
/* El payload real de HSEQ (`p309Datos`) con la etapa de la semana —el período con que abre— cambiada a `etapa`, y `ref` aplicado
   a la referencia de cada métrica (un número del payload, nunca su forma). */
function p440Hseq(etapa, ref) {
  const real = p309Datos().hseq.totalesHseq.periodos.semana.estado;
  const x = p310Payload(Object.assign({}, real, { etapa: etapa }));
  x.referencia = Object.assign({}, x.referencia || {});
  if (ref) ref(x.referencia);
  return x;
}
/* Lo que se ve: el cartel, el renglón del inicio, cuántas tarjetas de los pilares están en rojo EN LA PANTALLA, y lo que
   contesta el ayudante.
   ⚠️ Verificador de K01 (V1) · el renglón iba DENTRO del cartel, en la cabecera fija, y este ayudante lo leía ahí: el caso
   afirmaba el lugar que dejaba 27 px para leer a 320×568 con «Muy grande». Ahora se lee en el CUERPO (`#dsec-inicio`), y
   `enFijo` dice si su texto quedó en la parte que no se desplaza. Esa parte es la de `dashCabPiezas` (la cabecera, el visor
   y el menú), la misma que esconde y mide P418. */
function p440HseqFoto(x) {
  return p309Pintar(x, null, () => {
    const box = document.getElementById('dashEstado');
    const M = hseqTotalesMarco();
    const conDato = Object.keys(M.met || {}).filter(m => M.met[m] && M.met[m].n > 0);
    const linea = document.querySelector('#dsec-inicio .hsi-personas'), pilar = document.querySelector('#dsec-inicio .hsi-pilar');
    const frase = t('hse_sub_personas');
    const fijo = (typeof dashCabPiezas === 'function') ? dashCabPiezas() : [...document.querySelectorAll('#portalDash > .dash-top')];
    return {
      sub: ((box && box.querySelector('.hse-sub')) || {}).textContent || '',
      personas: linea ? linea.textContent : '',
      antesDeLasTarjetas: !!(linea && pilar && (linea.compareDocumentPosition(pilar) & Node.DOCUMENT_POSITION_FOLLOWING)),
      enFijo: fijo.some(e => (e.textContent || '').indexOf(frase) >= 0),
      aria: box ? box.getAttribute('aria-label') || '' : '',
      rojas: document.querySelectorAll('.hsi-pilar .kpi.over').length,
      tarjetas: document.querySelectorAll('.hsi-pilar .kpi').length,
      sinRojo: (typeof hseqTarjetasSinRojo === 'function') ? hseqTarjetasSinRojo(M) : null,
      medias: conDato.map(m => [m, M.met[m].suma / M.met[m].n])   // el promedio de la tarjeta (`dashKpiCardTotal`)
    };
  }).extra;
}
const P440_TODO_VERDE = r => hseqPilares().forEach(p => p.ms.forEach(m => { r[m] = 1e6; }));

PRUEBAS.caso('🔴 P440 · «POCO SEGURO» con las tarjetas en verde dice debajo que el estado cuenta personas, no promedios', () => {
  if (p440HseqSaltea()) { PRUEBAS.cierto(true, 'se saltea (sin app o sin .gs)'); return; }
  const f = p440HseqFoto(p440Hseq('poco', P440_TODO_VERDE));
  PRUEBAS.cierto(f.tarjetas > 0 && f.medias.length > 0, 'guarda: hay tarjetas con datos en la semana · ' + JSON.stringify(f.medias));
  PRUEBAS.igual(f.rojas, 0, 'guarda: ninguna tarjeta de los pilares en rojo, EN LA PANTALLA');
  PRUEBAS.igual(f.sub, t('hse_sub_poco'), 'el renglón de siempre sigue en el cartel («requiere acción»)');
  PRUEBAS.igual(f.personas, t('hse_sub_personas'), '🔴 y el inicio, debajo, dice «' + t('hse_sub_personas') + '»');
  PRUEBAS.cierto(f.antesDeLasTarjetas, 'arriba de las tarjetas que explica');
  PRUEBAS.falso(f.enFijo, '🔴 V1 · y no en la parte fija del panel, que en un teléfono chico con letra grande no deja leer');
  PRUEBAS.cierto(f.aria.indexOf(t('hse_sub_personas')) >= 0, 'y el lector de pantalla lo dice con el cartel · ' + f.aria);
});

PRUEBAS.caso('🔴 P440 · DISCRIMINADOR · con una tarjeta en rojo no se contradicen, y el renglón no va', () => {
  if (p440HseqSaltea()) { PRUEBAS.cierto(true, 'se saltea (sin app o sin .gs)'); return; }
  const verde = p440HseqFoto(p440Hseq('poco', P440_TODO_VERDE));
  /* la métrica de los pilares con el promedio más alto, con la referencia a la mitad de su promedio: su tarjeta pasa a rojo */
  const pil = [].concat(...hseqPilares().map(p => p.ms));
  const [m, media] = verde.medias.filter(z => pil.indexOf(z[0]) >= 0 && z[1] > 0).sort((a, b) => b[1] - a[1])[0] || [];
  PRUEBAS.cierto(!!m, 'guarda: una métrica de los pilares con datos · ' + JSON.stringify(verde.medias));
  if (!m) return;
  const f = p440HseqFoto(p440Hseq('poco', r => { P440_TODO_VERDE(r); r[m] = media / 2; }));
  PRUEBAS.alMenos(f.rojas, 1, 'guarda: la tarjeta de «' + m + '» está en rojo EN LA PANTALLA');
  PRUEBAS.igual(f.personas, '', '🔴 con una tarjeta en rojo el cartel y las tarjetas ya dicen lo mismo: sin el renglón');
  PRUEBAS.falso(f.enFijo, 'ni en la parte fija');
  PRUEBAS.falso(f.aria.indexOf(t('hse_sub_personas')) >= 0, 'ni en lo que dice el lector de pantalla');
  PRUEBAS.igual(f.sub, t('hse_sub_poco'), 'y «requiere acción» sigue');
});

PRUEBAS.caso('P440 · R21 · el cartel decide «en verde» con lo mismo que pintan las tarjetas, en todos los estados', () => {
  if (p440HseqSaltea()) { PRUEBAS.cierto(true, 'se saltea (sin app o sin .gs)'); return; }
  /* `hseqTarjetasSinRojo` usa las tarjetas de `hseqPilares`, los totales de `hseqTotalesMarco` y la regla de `dashKpiCardHtml`
     (`dashKpiSobreRef`): se compara con las tarjetas que pintó `renderHseqInicio`, no con una cuenta propia. */
  const verde = p440HseqFoto(p440Hseq('poco', P440_TODO_VERDE));
  const real = p440HseqFoto(p440Hseq('poco'));
  /* y una en rojo, como en el discriminador de arriba: con las referencias de este CH no queda ninguna en rojo, así que sin
     este tercer estado un ayudante que contestara siempre «en verde» pasaría este caso */
  const pil = [].concat(...hseqPilares().map(p => p.ms));
  const [m, media] = verde.medias.filter(z => pil.indexOf(z[0]) >= 0 && z[1] > 0).sort((a, b) => b[1] - a[1])[0] || [];
  const rojo = m ? p440HseqFoto(p440Hseq('poco', r => { P440_TODO_VERDE(r); r[m] = media / 2; })) : null;
  PRUEBAS.cierto(!!rojo && rojo.rojas >= 1, 'guarda: el estado con una tarjeta en rojo · ' + m);
  [['todo en verde', verde], ['las referencias de verdad', real], ['una en rojo', rojo || {}]].forEach(([q, f]) =>
    PRUEBAS.igual(f.sinRojo, f.rojas === 0, q + ' · el ayudante (' + f.sinRojo + ') y la pantalla (' + f.rojas + ' en rojo) dicen lo mismo'));
  PRUEBAS.igual(real.personas, real.rojas === 0 ? t('hse_sub_personas') : '', 'con las referencias de verdad, el renglón va sólo si no hay ninguna en rojo');
  /* K01-V1 · lo que se ve (el inicio) y lo que dice el lector (el `aria-label` del cartel) salen de `hseqPersonasTexto`: si un
     lado lo calculara por su cuenta, podrían separarse sin que nadie lo vea */
  [['todo en verde', verde], ['las referencias de verdad', real], ['una en rojo', rojo || {}]].forEach(([q, f]) =>
    PRUEBAS.igual(f.personas !== '', String(f.aria || '').indexOf(t('hse_sub_personas')) >= 0,
      q + ' · el inicio (' + JSON.stringify(f.personas) + ') y el lector de pantalla dicen lo mismo'));
});

PRUEBAS.caso('P440 · CONTROL · las otras etapas no llevan el renglón, aunque las tarjetas estén en verde', () => {
  if (p440HseqSaltea()) { PRUEBAS.cierto(true, 'se saltea (sin app o sin .gs)'); return; }
  /* El diseño lo pide sólo para «POCO SEGURO»: es la única etapa que se lee como un error al lado de siete tarjetas en verde. */
  ['seguro', 'atencion', 'levemente'].forEach(e => {
    const f = p440HseqFoto(p440Hseq(e, P440_TODO_VERDE));
    PRUEBAS.igual(f.personas, '', 'etapa «' + e + '»: sin el renglón');
    PRUEBAS.falso(f.aria.indexOf(t('hse_sub_personas')) >= 0, 'etapa «' + e + '»: y el lector de pantalla tampoco lo dice');
  });
});

/* K01-V1 (verificador) · LA PARTE FIJA DEL PANEL NO CRECE CON EL RENGLÓN. Con el renglón dentro del cartel, a 320×568 con
   «Muy grande» la cabecera de HSEQ pasaba de 322 a 433 px y dejaba 27 px para leer (eran 138); acostado, nada. Y no se
   arreglaba bajando: la cabecera vuelve entera al subir 24 px (P418).
   Se mide lo mismo que mide `dashCabMedir`: del borde del panel al de lo que se desplaza (`#dashScroll`). Se compara con el
   mismo panel y una tarjeta en rojo, que no lleva el renglón: así no hace falta afirmar ningún alto en píxeles, que cambia
   con la cuenta, la letra y el ancho. Con el portal abierto, como `p311ConPortal`: cerrado, todo mide 0 (`p309Pintar`, P392). */
function p440ConPortal(fn) {
  const ov = document.getElementById('portalOverlay'), dash = document.getElementById('portalDash');
  const ovTenia = !!(ov && ov.classList.contains('show')), dashTenia = dash ? dash.style.display : null;
  try {
    if (ov) ov.classList.add('show');
    if (dash) dash.style.display = '';
    return fn();
  } finally {
    if (ov) ov.classList.toggle('show', ovTenia);
    if (dash) dash.style.display = dashTenia;
  }
}
function p440AltoFijo() {
  const pd = document.getElementById('portalDash'), sc = document.getElementById('dashScroll');
  return (pd && sc) ? Math.round(sc.getBoundingClientRect().top - pd.getBoundingClientRect().top + pd.scrollTop) : null;
}
PRUEBAS.caso('🔴 P440 · V1 · el renglón no agranda la parte fija del panel: mide lo mismo con él y sin él, en un teléfono chico, acostado y con «Muy grande»', () => {
  if (p440HseqSaltea()) { PRUEBAS.cierto(true, 'se saltea (sin app o sin .gs)'); return; }
  const verde = p440HseqFoto(p440Hseq('poco', P440_TODO_VERDE));
  const pil = [].concat(...hseqPilares().map(p => p.ms));
  const [m, media] = verde.medias.filter(z => pil.indexOf(z[0]) >= 0 && z[1] > 0).sort((a, b) => b[1] - a[1])[0] || [];
  PRUEBAS.cierto(!!m, 'guarda: una métrica de los pilares con datos · ' + JSON.stringify(verde.medias));
  if (!m) return;
  const conRojo = r => { P440_TODO_VERDE(r); r[m] = media / 2; };
  const medir = x => p309Pintar(x, null, () => p440ConPortal(() => {
    const linea = document.querySelector('#dsec-inicio .hsi-personas');
    return { fijo: p440AltoFijo(), linea: !!linea, alto: linea ? Math.round(linea.getBoundingClientRect().height) : 0,
             letra: linea ? parseFloat(getComputedStyle(linea).fontSize) : null, w: innerWidth, h: innerHeight,
             rojas: document.querySelectorAll('.hsi-pilar .kpi.over').length };
  })).extra;
  /* R18 · la letra vuelve a como estaba, aunque el caso tire: `p043` hace lo mismo */
  let nivelPrevio = null; try { nivelPrevio = localStorage.getItem(K_TEXTO); } catch (e) {}
  const filas = [];
  try {
    [1, 3].forEach(nivel => {
      fijarTamanoTexto(nivel);
      [[320, 568], [568, 320]].forEach(([w, h]) => PRUEBAS.enVentana(w, h, () =>
        filas.push({ nivel: nivel, w: w, h: h, con: medir(p440Hseq('poco', P440_TODO_VERDE)), sin: medir(p440Hseq('poco', conRojo)) })));
    });
  } finally {
    if (nivelPrevio == null) { try { localStorage.removeItem(K_TEXTO); } catch (e) {} aplicarTamanoTexto(); }
    else fijarTamanoTexto(nivelPrevio);
  }
  PRUEBAS.igual(filas.length, 4, 'guarda: 2 tamaños de pantalla × 2 tamaños de letra');
  filas.forEach(f => {
    const q = f.w + '×' + f.h + ' con letra ' + (f.nivel === 3 ? '«Muy grande»' : 'Normal');
    const c = f.con || {}, s = f.sin || {};
    PRUEBAS.cierto(!!(window.frameElement ? c.w === f.w : c.w), q + ' · guarda: medido a ese tamaño de pantalla · ' + c.w + '×' + c.h);
    PRUEBAS.cierto(c.linea && c.alto > 0, '🔴 ' + q + ' · el renglón está en el inicio, con alto: se midió con el panel a la vista · ' + c.alto);
    PRUEBAS.cierto(!s.linea && s.rojas >= 1, q + ' · guarda: con una tarjeta en rojo no va el renglón');
    PRUEBAS.cierto(c.fijo > 0 && s.fijo > 0, q + ' · guarda: la parte fija tiene alto · ' + c.fijo + ' y ' + s.fijo);
    PRUEBAS.cierto(Math.abs(c.fijo - s.fijo) <= 1, '🔴 ' + q + ' · la parte fija mide lo mismo con el renglón (' + c.fijo + ' px) y sin él (' + s.fijo + ' px)');
    PRUEBAS.alMenos(c.letra, 12, q + ' · letra de 12 px o más');
  });
});

/* ══════════════════════════════════════════════════════════════════════════════════════════════ */
PRUEBAS.grupo('P440 · la ✕ de la cabecera dice lo que hace');

function p440DemoPayload() {
  /* La forma que manda `accionDemo` (la misma que usa `bugs-uso-real-2026-09-17.js`): `demo: true` y una persona */
  return { ok: true, demo: true, rol: 'supervisor', vista: 'supervisor', combinada: true, referencia: { kss: 5 }, metricas: ['kss'],
    registros: [{ persona: 'Ana Suárez', empresa: 'Empresa Demo', departamento: 'Administración', cargo: 'Piloto', fecha: todayStr(), kss: 6 }],
    comentarios: [], pvt: [], aptitud: [], operacional: [], turnos: [], config: { persistencia: 3, anonN: 5 }, marca: null, duty: null, ausencias: {} };
}

PRUEBAS.caso('🔴 P440 · en la demostración la ✕ vuelve a los paneles y lo dice; fuera de ella, cierra y dice «Cerrar el panel»', async () => {
  /* R19 · LO QUE HACE Y CÓMO SE LLAMA SALEN DE LA MISMA PREGUNTA: `demoXVuelveAVistas()` la usan `closePortal` para decidir y
     `dashUpdateCerrarNombre` (desde `renderDash`, el esqueleto y el propio `closePortal`) para nombrar la ✕. */
  const prev = { dash: DASH, payload: DEMO_PAYLOAD, ls: Object.assign({}, localStorage), fetch: window.fetch, reloj: window.fetchConReloj, toast: window.showToast };
  window.fetch = () => new Promise(() => {}); window.fetchConReloj = () => new Promise(() => {}); window.showToast = () => {};
  const x = () => document.getElementById('dashCerrarBtn');
  const visible = id => getComputedStyle(document.getElementById(id)).display !== 'none';
  try {
    const params = { action: 'demo', dispositivoId: 'p440', pass: 'clave-demo' };
    DEMO_PAYLOAD = { d: p440DemoPayload(), params: params, scope: 'Empresa Demo' };
    onDashData(DEMO_PAYLOAD.d, 'Empresa Demo', params, 'supervisor');
    PRUEBAS.cierto(!!(DASH && DASH.demoMode) && visible('portalDash'), 'guarda: el panel de la demostración está abierto');
    PRUEBAS.igual(x().getAttribute('aria-label'), t('demo_x_volver'), '🔴 la ✕ se llama «' + t('demo_x_volver') + '»');
    PRUEBAS.igual(x().getAttribute('data-i18n-attr'), 'aria-label:demo_x_volver', 'y un cambio de idioma le pone la misma clave');
    closePortalUI();
    await PRUEBAS.esperarA(() => visible('portalGate'), 2500);
    PRUEBAS.cierto(document.getElementById('portalOverlay').classList.contains('show') && visible('portalGate') && !!DEMO_PAYLOAD,
      '🔴 y hace lo que dice: vuelve a elegir el panel, con la demostración guardada');
    PRUEBAS.igual(x().getAttribute('aria-label'), t('cerrar_panel'), 'sin panel, la ✕ de la cabecera vuelve a su nombre (la próxima carga la muestra con el esqueleto)');
    demoSalirUI();
    await PRUEBAS.esperarA(() => !document.getElementById('portalOverlay').classList.contains('show'), 2500);
    /* fuera de la demostración: un panel cualquiera por la entrada real */
    DEMO_PAYLOAD = null;
    onDashData(Object.assign(p440DemoPayload(), { demo: false }), 'Helitec', { usuario: 'helitec' }, 'supervisor');
    PRUEBAS.cierto(!!DASH && !DASH.demoMode && visible('portalDash'), 'guarda: un panel que no es la demostración');
    PRUEBAS.igual(x().getAttribute('aria-label'), t('cerrar_panel'), '🔴 fuera de la demostración, «' + t('cerrar_panel') + '»');
    closePortalUI();
    await PRUEBAS.esperarA(() => !document.getElementById('portalOverlay').classList.contains('show'), 2500);
    PRUEBAS.falso(document.getElementById('portalOverlay').classList.contains('show'), 'DISCRIMINADOR · y ahí la ✕ cierra de verdad: con el mismo nombre que en la demo, este paso daría rojo arriba');
  } finally {
    window.fetch = prev.fetch; window.fetchConReloj = prev.reloj; window.showToast = prev.toast;
    try { closePortal(true); } catch (e) {}
    try { document.getElementById('splashOv').classList.remove('show'); } catch (e) {}
    DEMO_PAYLOAD = prev.payload; DASH = prev.dash;
    try { dashUpdateCerrarNombre(); } catch (e) {}
    try { localStorage.clear(); Object.keys(prev.ls).forEach(k => localStorage.setItem(k, prev.ls[k])); } catch (e) {}
  }
});

PRUEBAS.caso('🔴 P440 · los nombres nuevos se traducen: la ✕, la ←, la ✕ del documento y de las guías, y el flotante', () => {
  /* Los nombres van en `data-i18n-attr` (los barre `i18nBarrer` al cambiar de idioma, sin recargar) y el título del documento
     en `data-i18n`. Se mide en los dos idiomas con `aplicarIdioma`, el camino del selector de idioma. */
  const SEL = [['#portalGate > .portal-x', 'cerrar_panel'], ['#dashCerrarBtn', 'cerrar_panel'], ['#portalBackBtn', 'volver'],
    ['#docOverlay .portal-x', 'cerrar'], ['#iosModal .x', 'cerrar'], ['#androidModal .x', 'cerrar'], ['#admFab', 'adm_fab_personas']];
  let antes = null;
  try { antes = localStorage.getItem(K_LANG); } catch (e) {}
  const leer = () => SEL.map(([s]) => { const el = document.querySelector(s); return el ? el.getAttribute('aria-label') : '(no está ' + s + ')'; });
  try {
    ['es', 'en'].forEach(lang => {
      localStorage.setItem(K_LANG, lang); aplicarIdioma();
      PRUEBAS.igual(leer(), SEL.map(([, k]) => t(k)), '🔴 en «' + lang + '» cada botón dice lo que hace · ' + SEL.map(z => z[0]).join(', '));
      PRUEBAS.igual(document.querySelector('#docOverlay .doc-title').textContent, t('adm_doc'), 'y el título del documento, en «' + lang + '»');
    });
    PRUEBAS.falso(t('cerrar_panel') === 'cerrar_panel' || t('volver') === 'volver' || t('demo_x_volver') === 'demo_x_volver', 'guarda: las claves existen en inglés');
  } finally {
    try { if (antes === null) localStorage.removeItem(K_LANG); else localStorage.setItem(K_LANG, antes); aplicarIdioma(); } catch (e) {}
  }
});
