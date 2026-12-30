PRUEBAS.grupo('P442 · K05 · el inicio del supervisor, con el componente común');

/* ══════════════════════════════════════════════════════════════════════════════════════════════
   K05 (P441, prompt P442) · Franco eligió D2 («Sí, seguí así»): el supervisor abre con su inicio arriba —el estado «{n} PARA
   REVISAR», «Hoy en tu equipo», «Quién necesita tu atención» y los tres pilares contados por persona— y «Actividad reciente» debajo,
   con la botonera (⌂, «Ver a todo el equipo ›», ⓘ). Es lo primero que ve quien abre la demostración.
   Se entra por el camino real (R17): el paquete que arma el `.gs` emulado para cada camino (`p391Caminos`, por `p440cPintar`), la
   demostración (`demoPayloadDeVista`, por `p418pPanel`) y el CH de prueba de P308 con el `.gs` real (`p440Mundo`), siempre por
   `onDashData`. Los recortes (`p442supSolo`) quitan personas de la respuesta del servidor sin tocar su forma ni sus niveles, como
   `p442Recorte` de K04.
   Va en `soloConGs`, DESPUÉS de `p442-inicio-medico.js` (usa `p442Sab`, `p442Saltea`, `p442Pintar` y `p442Flotantes`)
   y de los archivos de cuyas funciones se sirve (p308, p309, p391, p418b, p440-*). Cada caso lleva su discriminador: la misma
   medición con una línea de la función viva cambiada (`p442Sab`, nunca el archivo) o con una regla de CSS inyectada.
   ══════════════════════════════════════════════════════════════════════════════════════════ */

const P442SUP_CUENTA = { action: 'supervisor', usuario: 'demo', empresa: 'demo', pass: 'tok-p442s', dispositivoId: 'p442s' };
const P442SUP_ADMIN = { action: 'supervisor', usuario: '*', empresa: '*', pass: 'tok-p442s-a', dispositivoId: 'p442s-a',
  verEmpresa: 'Empresa Demo', verVista: 'supervisor' };
/* Las familias del supervisor (R24): la cuenta (la contraseña de supervisor de Empresa Demo, que es la combinada), el visor del
   administrador, la demostración y la demostración con nombres largos. */
const P442SUP_FAM = {
  cuenta: { q: 'cuenta · Supervisor', x: () => ({ d: p440cCaminos()['contraseña de supervisor'], label: 'Empresa Demo', params: P442SUP_CUENTA, vista: 'supervisor' }) },
  visor: { q: 'visor · Supervisor', x: () => ({ d: p440cCaminos()['visor · Supervisor'], label: 'Empresa Demo', params: P442SUP_ADMIN, vista: 'supervisor' }) },
  demo: { q: 'demo · Supervisor', demo: 'supervisor' },
  largo: { q: 'demo · Supervisor, nombres largos', demo: 'supervisor', largo: true }
};
const P442SUP_TRES = ['cuenta', 'visor', 'demo'];
/* Los siete indicadores de los tres pilares (`hseqPilares`), para mirar que ninguno llegue con su valor. */
const P442SUP_METRICAS = ['fatiga', 'kss', 'cansancio', 'estres', 'ansiedad', 'depresion', 'gastro'];

function p442supSaltea() {
  if (typeof p442Saltea !== 'function' || typeof p442Sab !== 'function' || typeof p442Flotantes !== 'function' || typeof p418pPanel !== 'function' ||
      typeof p440Mundo !== 'function' || typeof p308Cuatro !== 'function' || typeof p308Test !== 'function') {
    PRUEBAS.cierto(false, '⚠️ faltan los archivos de los que depende (p442-inicio-medico, p440-primera-pantalla, p308): el inicio del supervisor queda SIN MEDIR');
    return true;
  }
  return p442Saltea();
}
/* Helitec, el CH de prueba de P308, por el `.gs` real con la contraseña del supervisor (`p440Mundo`): con `ausentes` (una ausencia
   vigente hoy) y `extra` (tests que se suman a los de `p308Cuatro`, con la misma forma). */
function p442supHelitec(q, ausentes, extra) {
  return { q: q, x: () => { const d = p440Mundo(ausentes || [], p308Cuatro().concat((extra || []).map(p308Test)))('sup-308');
    return { d: (d && d.ok) ? d : null, label: 'Helitec', params: { usuario: 'helitec' }, vista: 'supervisor' }; } };
}
/* Dos personas para revisar en Helitec: un segundo test con somnolencia 9 a Alma Única (tenía uno solo, en 9) y a Otto Cuatro (tenía
   8). Con los dos últimos por encima del límite, el servidor las clasifica `alto` (`aptAutoServer`) y el cliente, «Pendiente de
   revisión» (`aptResolverFinal`). */
const P442SUP_DOS = [{ p: 'Alma Única', d: '2026-11-02', h: '07:15', v: 9 }, { p: 'Otto Cuatro', d: '2026-11-02', h: '07:35', v: 9 }];
/* La misma respuesta del servidor con sólo las personas cuya clasificación (`auto`, de `aptAutoServer`) cumpla `pred`. */
function p442supSolo(fam, q, pred) {
  return { q: q, x: () => { const x = fam.x(); if (!x || !x.d) return x;
    const d = JSON.parse(JSON.stringify(x.d)), quedan = new Set((d.aptitud || []).filter(pred).map(a => a.nombre));
    d.registros = (d.registros || []).filter(r => quedan.has(r.persona));
    d.aptitud = (d.aptitud || []).filter(a => quedan.has(a.nombre));
    return Object.assign({}, x, { d: d }); } };
}
/* K05-V1 · la misma respuesta del servidor con UNA persona que hace sus tests con un nombre que no es el de la nómina («Ana Suárez
   Rojas» por «Ana Suárez»): cambia en `registros`, `aptitud` y `pvt`, como llega cuando la identidad no se resolvió (R15). La cuenta
   usa la nómina de ejemplo (`nominaDeEjemplo`), que el cliente cruza con los registros (`demoNominaSinDato`): para «Tu gente», Ana
   Suárez queda sin medir y «Ana Suárez Rojas» no figura en la nómina. Lo midió el verificador (probe5). */
function p442supOtroNombre(fam, q) {
  return { q: q, x: () => { const x = fam.x(); if (!x || !x.d) return x;
    const d = JSON.parse(JSON.stringify(x.d)), quien = ((d.aptitud || [])[0] || {}).nombre, otro = quien + ' Rojas';
    (d.registros || []).forEach(r => { if (r.persona === quien) r.persona = otro; });
    (d.pvt || []).forEach(r => { if (r.persona === quien) r.persona = otro; });
    (d.aptitud || []).forEach(a => { if (a.nombre === quien) a.nombre = otro; });
    return Object.assign({}, x, { d: d, quien: quien, otro: otro }); } };
}
/* K05-V1 · el alta nueva de P308: «Pedro Pendiente» mide antes de estar en la nómina (`p308Hojas` lo deja afuera de `Nómina`). Por
   el `.gs` real tiene pruebas en `registros` y en `aptitud`, y la nómina de Helitec no lo cuenta (`nomSinDatoN` sale de `Nómina`). */
const P442SUP_ALTA = [{ p: 'Pedro Pendiente', d: '2026-11-02', h: '08:45', v: 3 }];
/* K05-V1 · el renglón que corresponde: cuántas personas tienen al menos una prueba (las de «Estado por persona») y, con «de {n}», la
   nómina, sólo si «Tu gente» cuenta con pruebas a las MISMAS (`cif`: nómina, con pruebas, sin medir). Si no, la resta del renglón no
   daría «Sin medir». Y el primer número del renglón, que es cuántas personas afirma con pruebas. */
function p442supCabEsperada(nLista, cif) {
  const u = k => t(k === 1 ? 'n_persona' : 'n_personas');
  return (cif && cif.length === 3 && cif[1] === nLista) ? t('ini_sup_cab', { m: nLista, n: cif[0], u: u(cif[0]) })
    : t('ini_sup_cab_sin', { n: nLista, u: u(nLista) });
}
function p442supCabN(cab) { const m = /^\D*(\d+)/.exec(String(cab || '')); return m ? Number(m[1]) : null; }
/* El texto de un elemento con sus nodos de texto SEPARADOS. `textContent` los pega: «…tu atención» + «Apto con condiciones» queda
   «atenciónApto», y entre dos letras no hay límite de palabra (`\b`), así que una búsqueda de «apto» no lo encontraba. Lo vio el
   discriminador de la insignia en la primera corrida. */
function p442supTexto(el) {
  if (!el) return '';
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), out = [];
  for (let n = w.nextNode(); n; n = w.nextNode()) { const s = n.textContent.trim(); if (s) out.push(s); }
  return out.join(' · ');
}
/* Cuánto se pisan dos cajas de `p442Flotantes` (la de K04 es una constante de su archivo y no llega acá). */
function p442supCruce(a, b) { return Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t)); }
/* Lo que se ve, leído del DOM que pintó `renderDash`. */
function p442supLeer() {
  const q = s => document.querySelector(s), ve = el => !!el && p418pVisible(el);
  const txt = el => el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
  const sigue = (a, b) => !!(a && b && (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING));
  const ini = q('#dsec-inicio'), mov = q('#movHueco'), est = q('#dashEstado'), b = q('#hseqBar .hseq-bar-sem');
  const secs = [...document.querySelectorAll('#dashBody .dash-sec')];
  const kpi = k => ini && ini.querySelector('[data-ini="' + k + '"]');
  const kv = el => el ? txt(el.querySelector('.kv')) : null;
  const refs = el => el ? [...el.querySelectorAll(':scope > .kref')].map(txt) : [];
  const cont = k => { const c = q('#dsec-aptitud .apt-sum-card[onclick="aptSetFiltro(\'' + k + '\')"] .apt-sum-n'); return c ? Number(c.textContent) : null; };
  const pal = est && est.querySelector('.hse-palabra');
  return {
    secs: secs.map(s => s.dataset.tab), tab: DASH && DASH.tab, vista: DASH && DASH.vista, per: DASH && DASH.f.per,
    movTrasInicio: !!ini && sigue(ini, mov), movAntesDelResto: !!mov && secs.filter(s => s.dataset.tab !== 'inicio').every(s => sigue(mov, s)),
    movArribaDeTodo: !!mov && secs.every(s => sigue(mov, s)),
    palabra: est ? txt(est.querySelector('.hse-palabra > span, .hse-sin')) : '', sub: est ? txt(est.querySelector('.hse-sub')) : '',
    etapa: pal ? pal.getAttribute('data-etapa') : null,
    color: est ? ((est.querySelector('.hse-palabra, .hse-sin') || { className: '' }).className.match(/hse-c-(\w+)/) || [null, null])[1] : null,
    aria: est ? est.getAttribute('aria-label') : null,
    cab: ini ? txt(ini.querySelector('.hsi-cab')) : '',
    encond: kv(kpi('encond')), encondRef: refs(kpi('encond')), revisar: kv(kpi('revisar')), revisarRef: refs(kpi('revisar')),
    revisarRojo: !!(kpi('revisar') && kpi('revisar').classList.contains('over')), sinMedir: kv(kpi('sin_medir')), sinMedirRef: refs(kpi('sin_medir')),
    quien: ini ? [...ini.querySelectorAll('.ini-sup-p')].map(f => ({ nombre: txt(f.querySelector('.an-res-name')), insignia: txt(f.querySelector('.an-res-badge')),
      grupo: f.getAttribute('data-grupo'), linea: txt(f.querySelector('.apt-sem-txt')) })) : [],
    hayQuien: !!(ini && ini.querySelector('.ini-sup-quien')), nadie: ini ? txt(ini.querySelector('.ini-sup-nadie')) : '',
    ind: ini ? [...ini.querySelectorAll('.kpi[data-m]')].reduce((o, k) => { const bar = k.querySelector('.ini-niv');
      o[k.dataset.m] = { kv: txt(k.querySelector('.kv')), refs: refs(k), over: k.classList.contains('over'),
        partes: bar ? [...bar.children].map(i => i.className.replace('ini-niv-', '') + ':' + i.style.flexGrow) : [],
        aria: bar ? bar.getAttribute('aria-label') : null }; return o; }, {}) : {},
    arcos: ini ? ini.querySelectorAll('.kpi-arco').length : 0, barras: ini ? ini.querySelectorAll('.ini-niv').length : 0,
    lista: [...document.querySelectorAll('#aptTarjetas .apt-card')].map(c => ({ nombre: txt(c.querySelector('.apt-name')), insignia: txt(c.querySelector('.apt-badge')),
      linea: txt(c.querySelector('.apt-sem-txt')) })),
    cont: { pendiente: cont('pendiente'), medico: cont('medico'), seguimiento: cont('seguimiento'), ok: cont('ok'), sindato: cont('sindato') },
    gauge: txt(q('#dsec-aptitud .apt-eq-pct')), gaugeCap: txt(q('#dsec-aptitud .apt-eq-cap')),
    cif: [...document.querySelectorAll('#movHueco .mov-cif b')].map(x => Number(x.textContent)),
    franja: ve(q('#hseqEstadoFila')), estadoVe: ve(est), bar: ve(q('#hseqBar')), barTxt: b ? txt(b) : '', barKey: b ? b.getAttribute('data-i18n') : '',
    fab: ve(q('#gestFab')), fichaNombre: txt(q('#dsec-aptitud .apt-card .apt-name')), fichas: document.querySelectorAll('#dsec-aptitud .apt-card').length,
    texto: [ini, est, b].map(p442supTexto).join(' · ')
  };
}
/* Cuántas personas del paquete tienen cada indicador en `alto`, contado DIRECTO de la respuesta del servidor (`DASH.aptitud`, la
   clasificación de `aptAutoServer`), no de lo que arma el cliente: el patrón contra el que se comparan las tarjetas. */
function p442supAltosDelPaquete() {
  const o = {};
  (DASH.aptitud || []).forEach(a => (a.metricas || []).forEach(x => { if (x.nivel === 'alto') o[x.m] = (o[x.m] || 0) + 1; }));
  return o;
}

/* ── 1 · El supervisor tiene inicio, arriba de todo ───────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K05 · el supervisor abre con su inicio arriba y la actividad debajo (D2); tocar a alguien de «Quién necesita tu atención» abre su tarjeta, sin inicio', () => {
  /* R19 · el inicio lo concede `dashTabsFor` (K05: la vista `supervisor`) y lo deja `dashOrderedTabs` mientras no haya una persona
     elegida; el orden en pantalla lo pone `DASH_ORDEN` y el del cuerpo `renderDash`. El toque de una fila llama a `dashGoPerson`, el
     mismo de la bandeja de reportes. R25 · `aptitud` sigue en `tabs[0]`: es `DASH.tab`, y `renderAptitud` repinta las anotaciones
     que llegan sólo con `DASH.tab === 'aptitud'`. */
  if (p442supSaltea()) return;
  ['cuenta', 'visor', 'demo', 'largo'].forEach(k => {
    const fam = P442SUP_FAM[k], q = fam.q;
    const r = p442Pintar(fam, {}, () => {
      const a = p442supLeer(), fila = document.querySelector('#dsec-inicio .ini-sup-p');
      if (fila) fila.click();
      return { a: a, p: p442supLeer() };
    });
    PRUEBAS.igual(r.a.vista, 'supervisor', 'guarda: ' + q + ' es la vista del supervisor');
    PRUEBAS.igual(r.a.secs[0], 'inicio', '🔴 ' + q + ': la primera sección es el inicio · ' + r.a.secs.join(' · '));
    PRUEBAS.cierto(r.a.movTrasInicio && r.a.movAntesDelResto, '🔴 ' + q + ': «Actividad reciente» va debajo del inicio y arriba de las demás secciones (D2)');
    PRUEBAS.igual(r.a.tab, 'aptitud', '🔴 R25 · ' + q + ': sigue abriendo en `aptitud` (`tabs[0]`), del que depende el repintado de las anotaciones');
    PRUEBAS.igual([r.a.franja, r.a.estadoVe, r.a.bar, r.a.fab], [true, true, true, false], q + ': con la franja del estado y la botonera, sin el flotante de gestiones');
    PRUEBAS.igual([r.a.barTxt, r.a.barKey], [t('ini_sup_ver'), 'ini_sup_ver'], q + ': el botón del medio es «' + t('ini_sup_ver') + '», con su clave');
    PRUEBAS.alMenos(r.a.quien.length, 1, 'guarda: ' + q + ' tiene a alguien en «Quién necesita tu atención»');
    if (!r.a.quien.length) return;
    PRUEBAS.igual(r.p.per, r.a.quien[0].nombre, '🔴 ' + q + ': tocar la primera fila elige a esa persona (`dashGoPerson`)');
    PRUEBAS.falso(r.p.secs.indexOf('inicio') >= 0, '🔴 ' + q + ': con una persona elegida no hay inicio · ' + r.p.secs.join(' · '));
    PRUEBAS.igual([r.p.fichas, r.p.fichaNombre], [1, r.a.quien[0].nombre], q + ': y «Aptitud» es su tarjeta, sola');
    PRUEBAS.igual([r.p.franja, r.p.bar], [false, false], q + ': sin inicio no van la franja ni la botonera');
    PRUEBAS.cierto(r.p.movArribaDeTodo, q + ': y la actividad vuelve arriba de todo, como sin inicio');
  });
  /* Control · Dirección no es el supervisor. ⚠️ K17 (P442) le dio a Dirección SU inicio, con su botón (`inicioPanelRol` → 'direccion'):
     antes de K17 este control afirmaba que Dirección no tenía inicio ni botonera. Lo que sigue valiendo es que no le llega nada de este. */
  const dir = p442Pintar({ q: 'demo · Dirección', demo: 'hseq' }, {}, p442supLeer);
  PRUEBAS.igual([dir.secs.indexOf('inicio') >= 0, dir.bar, dir.barKey, dir.quien.length, dir.hayQuien], [true, true, 'ini_dir_ver', 0, false],
    'control · Dirección abre con SU inicio (K17), con «' + t('ini_dir_ver') + '» y sin «Quién necesita tu atención» del supervisor');
  /* DISCRIMINADORES · sin `inicio` en la lista de `dashTabsFor`, el supervisor abre como antes: sin inicio y sin botonera. Y con el
     inicio PRIMERO en esa lista, `DASH.tab` deja de ser `aptitud`. */
  const SUP = "if (vista === 'supervisor') return ['aptitud','inicio','reportes','ciclo','opiniones'];";
  const sin = p442Sab('dashTabsFor', [[SUP, "if (vista === 'supervisor') return ['aptitud','reportes','ciclo','opiniones'];"]],
    () => p442Pintar(P442SUP_FAM.demo, {}, p442supLeer));
  PRUEBAS.igual([sin.secs.indexOf('inicio') >= 0, sin.bar, sin.franja], [false, false, false], 'DISCRIMINADOR · sin `inicio` en `dashTabsFor` no hay inicio, ni botonera, ni franja · ' + sin.secs.join(' · '));
  const pri = p442Sab('dashTabsFor', [[SUP, "if (vista === 'supervisor') return ['inicio','aptitud','reportes','ciclo','opiniones'];"]],
    () => p442Pintar(P442SUP_FAM.cuenta, {}, p442supLeer));
  PRUEBAS.igual(pri.tab, 'inicio', 'DISCRIMINADOR · con el inicio primero en `dashTabsFor`, `DASH.tab` deja de ser `aptitud` · ' + pri.tab);
});

/* ── 2 · Una sola derivación (R21) ──────────────────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K05 · R21 · el inicio dice lo mismo que «Aptitud» (contadores, «Estado general del equipo», «Estado por persona») y que «Tu gente», en cada familia, con ausentes y con dos para revisar', () => {
  /* Las personas, los grupos y el orden salen de `aptGente` (los contadores y la lista); el arco, con la cuenta de
     `renderAptitudEquipo`; cuántas personas tienen al menos una prueba (el renglón), también de `aptGente`; la nómina («de {n}» en el
     renglón y «Sin medir»), de `movCoberturaCuenta` (la de `movCoberturaBloque`); y cada tarjeta de indicador, de la clasificación del
     servidor. Se compara lo que se VE, contra lo que se ve en esos otros bloques.
     K05-V1 · dos mundos más, en los que «Tu gente» no cuenta con pruebas a todas las que lista «Estado por persona»: la cuenta con una
     persona que hace sus tests con otro nombre que el de la nómina (la medición del verificador) y Helitec con un alta nueva que mide
     antes de estar en la nómina. La demostración con nombres largos ya era uno: sus nombres no cruzan con la nómina de ejemplo. */
  if (p442supSaltea()) return;
  const FAMS = ['cuenta', 'visor', 'demo', 'largo'].map(k => P442SUP_FAM[k]).concat([
    p442supHelitec('Helitec · supervisor, con una ausente sin pruebas', ['Mario Mes']),
    p442supOtroNombre(P442SUP_FAM.cuenta, 'cuenta · Supervisor, con una persona que hace sus tests con otro nombre que el de la nómina'),
    p442supHelitec('Helitec · supervisor, con un alta nueva que mide antes de estar en la nómina', [], P442SUP_ALTA),
    p442supHelitec('Helitec · supervisor, con dos para revisar', [], P442SUP_DOS)]);
  let conPend = 0, conAus = 0, filas = 0, ind = 0;
  const conOtra = [];
  FAMS.forEach(fam => {
    const q = fam.q;
    const r = p442Pintar(fam, {}, () => Object.assign(p442supLeer(), { altos: p442supAltosDelPaquete(), conAptitud: Array.isArray(DASH.aptitud) }));
    const n = r.cont.pendiente + r.cont.medico + r.cont.seguimiento + r.cont.ok + r.cont.sindato;
    PRUEBAS.alMenos(n, 1, 'guarda: ' + q + ' tiene personas en «Aptitud» · ' + n);
    if (r.cont.pendiente > 0) conPend++;
    /* El estado y «Para revisar» cuentan a los del contador «Pendiente de revisión». */
    const pend = r.cont.pendiente, todos = r.cont.ok === n;
    PRUEBAS.igual(r.palabra, pend ? t('ini_sup_est_n', { n: pend }) : t(todos ? 'ini_sup_est_ok' : 'ini_sup_est_0'),
      '🔴 R21 · ' + q + ': el estado dice lo que el contador «' + t('est_pendiente') + '» (' + pend + ')');
    PRUEBAS.igual(r.sub, pend ? t('ini_sup_est_sub') : '', q + ': y debajo, «' + t('ini_sup_est_sub') + '» sólo con alguien para revisar (R2)');
    PRUEBAS.igual(r.aria, t('hse_aria', { e: [r.palabra, r.sub].filter(Boolean).join(' · ') }), q + ': el lector de pantalla oye lo mismo');
    PRUEBAS.igual([r.revisar, r.revisarRojo], [String(pend), pend > 0], '🔴 R21 · ' + q + ': «' + t('ini_sup_revisar') + '» es el mismo contador, en rojo si hay alguien');
    /* El arco es «Estado general del equipo»: el mismo porcentaje y el mismo «{n} de {m} personas». */
    PRUEBAS.igual(r.encond, r.gauge, '🔴 R21 · ' + q + ': el arco dice el porcentaje de «' + t('db_estado_equipo') + '» · ' + r.encond);
    PRUEBAS.igual(r.encondRef[0], t('apt_n_de_m', { n: r.cont.ok, m: n }), q + ': con el contador «' + t('est_encond') + '» sobre todas las personas');
    PRUEBAS.cierto(r.gaugeCap.indexOf(r.encondRef[0]) >= 0, '🔴 R21 · ' + q + ': y «Estado general del equipo» dice lo mismo · «' + r.gaugeCap + '»');
    /* «Quién necesita tu atención»: las tres primeras de «Estado por persona» que no están en condiciones, en su orden. */
    const esperado = r.lista.filter(p => p.insignia !== t('est_encond')).slice(0, 3);
    filas += r.quien.length;
    PRUEBAS.igual(r.quien.map(p => p.nombre), esperado.map(p => p.nombre), '🔴 ' + q + ': «Quién necesita tu atención» trae a las tres primeras de la lista que no están en condiciones, en su orden');
    PRUEBAS.igual(r.quien.map(p => p.linea), esperado.map(p => p.linea), q + ': cada una con la línea del semáforo de su tarjeta');
    PRUEBAS.cierto(r.quien.every(p => [t('est_pendiente'), t('grp_medico'), t('est_seguimiento'), t('est_sindato')].indexOf(p.insignia) >= 0),
      q + ': con la insignia del contador de su grupo · ' + r.quien.map(p => p.insignia).join(', '));
    /* Las tarjetas de los indicadores: cuántas personas están por encima, contadas del paquete del servidor. */
    if (r.conAptitud) Object.keys(r.ind).forEach(m => { ind++;
      PRUEBAS.igual(Number(r.ind[m].kv), r.altos[m] || 0, '🔴 R21 · ' + q + ' · ' + m + ': las personas por encima son las del paquete del servidor'); });
    Object.keys(r.ind).forEach(m => {
      const suma = r.ind[m].partes.reduce((s, x) => s + Number(x.split(':')[1]), 0);
      PRUEBAS.igual(suma, n, q + ' · ' + m + ': la barra reparte a todo el equipo (' + n + ')');
    });
    /* K05-V1 · el renglón afirma con pruebas a las personas de «Estado por persona», nunca a menos; y dice la nómina («de {n}») sólo si
       «Tu gente» (nómina, con pruebas, sin medir) cuenta con pruebas a las MISMAS: si no, su resta no daría «Sin medir». «Sin medir» es
       la tercera cifra de «Tu gente», y los ausentes de hoy, su renglón. */
    PRUEBAS.igual(r.cif.length, 3, 'guarda: ' + q + ' tiene «Tu gente» con sus tres cifras');
    if (r.cif.length !== 3) return;
    PRUEBAS.igual(r.lista.length, n, 'guarda: ' + q + ': «' + t('apt_estado_persona') + '» lista a las ' + n + ' personas de los contadores');
    PRUEBAS.igual(p442supCabN(r.cab), r.lista.length, '🔴 R21 · K05-V1 · ' + q + ': el renglón afirma con pruebas a las ' + r.lista.length +
      ' personas que lista «' + t('apt_estado_persona') + '» · «' + r.cab + '»');
    PRUEBAS.igual(r.cab, p442supCabEsperada(r.lista.length, r.cif), '🔴 R21 · K05-V1 · ' + q + ': y nombra la nómina sólo si «Tu gente» cuenta a las mismas · ' + r.cif.join('/'));
    if (r.cif[1] !== r.lista.length) conOtra.push(q + ' (' + r.lista.length + ' en la lista, ' + r.cif[1] + ' en «Tu gente»)');
    PRUEBAS.igual(r.sinMedir, String(r.cif[2]), '🔴 R21 · ' + q + ': «' + t('ini_sup_sin_medir') + '» es la tercera');
    const aus = r.cif[0] - r.cif[1] - r.cif[2];
    if (aus > 0) conAus++;
    PRUEBAS.igual(r.sinMedirRef.slice(1), aus > 0 ? [t(aus === 1 ? 'ini_sup_aus_1' : 'ini_sup_aus_n', { k: aus })] : [],
      q + ': y los sin pruebas con una ausencia hoy van en su renglón (' + aus + '), como en «Tu gente»');
  });
  PRUEBAS.alMenos(conPend, 1, 'guarda: al menos una familia con alguien para revisar · ' + conPend);
  PRUEBAS.alMenos(conAus, 1, 'guarda: y una con una ausente sin pruebas · ' + conAus);
  PRUEBAS.alMenos(filas, 10, 'guarda: filas de «Quién necesita tu atención» comparadas · ' + filas);
  PRUEBAS.alMenos(ind, 10, 'guarda: tarjetas de indicador comparadas con el paquete · ' + ind);
  PRUEBAS.alMenos(conOtra.length, 3, 'guarda: K05-V1 · tres familias en las que «Tu gente» no cuenta a todas las de la lista · ' + conOtra.join(' · '));
  /* DISCRIMINADORES · el estado contando otro grupo; la lista sin el orden de `aptGente`; un indicador contando también a los de
     «cerca del límite»; y, para el renglón (K05-V1), dos: contando con la nómina, como en la 7.88 (en la cuenta con una persona que hace
     sus tests con otro nombre dice 18 con 19 en la lista, la medición del verificador), y con «de {n}» aunque «Tu gente» no cuente a
     las mismas («19 de 21», que con «3 sin medir» no suma). */
  const dos = FAMS[FAMS.length - 1];   // Helitec con dos para revisar
  const malE = p442Sab('inicioSupervisorCuenta', [["pend: cuantos('pendiente')", "pend: cuantos('seguimiento')"]], () => p442Pintar(dos, {}, p442supLeer));
  PRUEBAS.cierto(malE.palabra !== t('ini_sup_est_n', { n: malE.cont.pendiente }), 'DISCRIMINADOR · contando a los de seguimiento, el estado ya no dice el contador · «' + malE.palabra + '» con ' + malE.cont.pendiente);
  const malO = p442Sab('inicioSupervisorCuenta', [['top: gente.filter(', 'top: gente.slice().reverse().filter(']], () => p442Pintar(P442SUP_FAM.cuenta, {}, p442supLeer));
  PRUEBAS.cierto(malO.quien.map(p => p.nombre).join() !== malO.lista.filter(p => p.insignia !== t('est_encond')).slice(0, 3).map(p => p.nombre).join(),
    'DISCRIMINADOR · al revés del orden de `aptGente`, «Quién necesita tu atención» deja de ser el principio de la lista');
  const malI = p442Sab('inicioSupervisorCuenta', [["c[(x.nivel === 'alto' || x.nivel === 'medio' || x.nivel === 'ok') ? x.nivel : 'sin']++;",
    "c[(x.nivel === 'alto' || x.nivel === 'medio') ? 'alto' : x.nivel === 'ok' ? 'ok' : 'sin']++;"]],
    () => p442Pintar(P442SUP_FAM.cuenta, {}, () => ({ ind: p442supLeer().ind, altos: p442supAltosDelPaquete() })));
  PRUEBAS.cierto(Object.keys(malI.ind).some(m => Number(malI.ind[m].kv) !== (malI.altos[m] || 0)), 'DISCRIMINADOR · contando «cerca del límite» como «por encima», alguna tarjeta no dice el paquete');
  const OTRO = FAMS.find(f => / otro nombre /.test(f.q));
  const malC = p442Sab('inicioSupervisorHtml', [["(conNom && C.n === cob.medidos) ? t('ini_sup_cab', { m: C.n, n: cob.total,",
    "conNom ? t('ini_sup_cab', { m: cob.medidos, n: cob.total,"]], () => p442Pintar(OTRO, {}, p442supLeer));
  PRUEBAS.cierto(p442supCabN(malC.cab) < malC.lista.length, 'DISCRIMINADOR · contando con la nómina, como en la 7.88, el renglón afirma menos personas con pruebas de las que lista «' +
    t('apt_estado_persona') + '» · «' + malC.cab + '» con ' + malC.lista.length);
  const malD = p442Sab('inicioSupervisorHtml', [['(conNom && C.n === cob.medidos) ?', 'conNom ?']], () => p442Pintar(OTRO, {}, p442supLeer));
  PRUEBAS.cierto(p442supCabN(malD.cab) === malD.lista.length && malD.cab !== p442supCabEsperada(malD.lista.length, malD.cif),
    'DISCRIMINADOR · con «de {n}» aunque «Tu gente» no cuente a las mismas, el renglón no es el que corresponde · «' + malD.cab + '» con ' + malD.cif.join('/'));
});

/* ── 2b · Una sola regla para «hay un filtro» (K05-V2) ───────────────────────────────────────────────────────────── */
/* La respuesta de la cuenta con una operación que trae gente, con la forma de `opPayloadPara_` (`gente`: `{persona, clave, desde,
   hasta}`): sin gente, `buildDashFilters` no ofrece el selector de operación (`_ops`). Asignadas, las tres primeras personas. */
function p442supConOperacion(fam, q) {
  return { q: q, x: () => { const x = fam.x(); if (!x || !x.d) return x;
    const d = JSON.parse(JSON.stringify(x.d));
    const gente = (d.aptitud || []).slice(0, 3).map(a => ({ persona: a.nombre, clave: dashNorm(a.nombre), desde: '', hasta: '' }));
    d.operaciones = [{ nombre: 'Planta Norte', tipo: 'instalacion', estado: 'activo', genteN: gente.length, genteHistN: gente.length, gente: gente }];
    d.operacionesError = null;
    return Object.assign({}, x, { d: d }); } };
}
PRUEBAS.caso('🔴 K05-V2 · con un filtro de alcance (departamento, nivel u operación), el inicio y «Tu gente» esconden la nómina juntos, con la misma regla', () => {
  /* R19 · lo decide `hseqFiltroDeAlcance` (departamento, persona, nivel u operación: los filtros que la nómina no sigue, P385 · D1 y
     D2), y lo preguntan los dos: `inicioSupervisorCuenta` («con un filtro no se ve» en «Sin medir») y `movBloque` (la nota
     `mov_cob_filtro` en lugar de `movCoberturaBloque`). En la 7.88 el inicio preguntaba `dashFiltrosPuestos` y «Tu gente», sólo
     persona o departamento: con un nivel, el inicio decía «con un filtro no se ve» y «Tu gente», debajo, «21 en la nómina · 19 con
     pruebas» con los nombres de quien falta medir en toda la empresa (la medición del verificador). El filtro se pone como lo pone la
     persona: su `<select>` y `dashFilterChange`. */
  if (p442supSaltea()) return;
  const leer = () => { const r = p442supLeer(), mov = document.getElementById('movHueco');
    return Object.assign(r, { puestos: dashFiltrosPuestos(), tuGente: !!(mov && mov.querySelector('.mov-cob')),
      nota: !!(mov && [...mov.querySelectorAll('.hs-nota-filtro')].some(x => x.textContent.trim() === t('mov_cob_filtro'))) }); };
  const conFiltro = (id, k) => () => { const s = document.getElementById(id), op = s && [...s.options].find(o => o.value);
    if (!op) return { sinSelector: true, puestos: dashFiltrosPuestos() };
    s.value = op.value; dashFilterChange(k); return Object.assign(leer(), { valor: op.value }); };
  const MUNDOS = [
    { q: 'demo · Supervisor, sin filtro', fam: P442SUP_FAM.demo, fn: leer, filtro: null },
    { q: 'demo · Supervisor, con un nivel', fam: P442SUP_FAM.demo, fn: conFiltro('dashNivel', 'nivel'), filtro: 'nivel' },
    { q: 'cuenta · Supervisor, con un departamento', fam: P442SUP_FAM.cuenta, fn: conFiltro('dashDep', 'dep'), filtro: 'dep' },
    { q: 'cuenta · Supervisor, con una operación', fam: p442supConOperacion(P442SUP_FAM.cuenta, 'cuenta · con una operación'), fn: conFiltro('dashOp', 'op'), filtro: 'op' }
  ];
  MUNDOS.forEach(M => {
    const r = p442Pintar(M.fam, {}, M.fn), q = M.q;
    PRUEBAS.falso(!!r.sinSelector, 'guarda: ' + q + ' ofrece el selector del filtro · ' + JSON.stringify(r.puestos));
    if (r.sinSelector) return;
    PRUEBAS.igual(r.puestos, M.filtro ? [M.filtro] : [], 'guarda: ' + q + ': el filtro puesto es ' + (M.filtro || 'ninguno') + (r.valor ? ' («' + r.valor + '»)' : ''));
    PRUEBAS.cierto(r.sinMedir != null && r.lista.length > 0, 'guarda: ' + q + ': con el filtro queda gente, y el inicio tiene «' + t('ini_sup_hoy') + '» · «' + r.cab + '»');
    const iniEsconde = r.sinMedir === '—' && r.sinMedirRef[0] === t('ini_sup_filtro');
    PRUEBAS.igual(iniEsconde, !!M.filtro, '🔴 ' + q + ': «' + t('ini_sup_sin_medir') + '» ' + (M.filtro ? 'dice «' + t('ini_sup_filtro') + '»' : 'tiene su cifra') + ' · ' + r.sinMedir + ' · ' + r.sinMedirRef.join(' · '));
    PRUEBAS.igual([r.tuGente, r.nota], [!M.filtro, !!M.filtro], '🔴 K05-V2 · ' + q + ': «Tu gente» ' + (M.filtro ? 'esconde la nómina y lo dice' : 'muestra la nómina') + ', igual que el inicio · ' + r.cif.join('/'));
    if (M.filtro) PRUEBAS.igual(r.cab, p442supCabEsperada(r.lista.length, null), q + ': y el renglón no nombra la nómina · «' + r.cab + '»');
  });
  /* R24 · «Tu gente» (`movBloque`) va en todo panel que no es de una persona, así que la regla nueva le llega a cada uno: con un nivel,
     la nómina se esconde también en el del servicio médico, el de Dirección y el de HSEQ (como ya lo hacía la disponibilidad de
     Dirección, `renderHseqIdc`), y sin filtro se ve como siempre. Un panel sin el selector de nivel no se mide, y se dice. */
  const OTROS = [{ q: 'demo · Servicio médico', demo: 'medico' }, { q: 'demo · Dirección', demo: 'hseq' }, { q: 'demo · HSEQ', demo: 'hseqPanel' }];
  const medidos = [];
  OTROS.forEach(fam => {
    const sin = p442Pintar(fam, {}, leer), con = p442Pintar(fam, {}, conFiltro('dashNivel', 'nivel'));
    if (con.sinSelector) { medidos.push(fam.q + ': sin selector de nivel'); return; }
    medidos.push(fam.q + ': sin filtro ' + (sin.tuGente ? 'la ve' : 'no la ve') + ', con el nivel «' + con.valor + '» ' + (con.tuGente ? 'la ve' : 'no la ve'));
    PRUEBAS.igual([sin.tuGente, sin.nota], [true, false], 'control · ' + fam.q + ': sin filtro, «Tu gente» muestra la nómina, como siempre');
    PRUEBAS.igual([con.puestos, con.tuGente, con.nota], [['nivel'], false, true], '🔴 K05-V2 · R24 · ' + fam.q + ': con un nivel, «Tu gente» esconde la nómina y lo dice');
  });
  PRUEBAS.alMenos(medidos.filter(x => !/sin selector/.test(x)).length, 1, 'guarda: R24 · se midió al menos otro panel con un nivel · ' + medidos.join(' · '));
  /* DISCRIMINADORES · con un nivel: «Tu gente» con su regla de la 7.88 (persona o departamento) muestra la nómina mientras el inicio la
     esconde; y el inicio con esa misma regla la muestra mientras «Tu gente» la esconde. */
  const NIVEL = MUNDOS[1];
  const malM = p442Sab('movBloque', [["(hseqFiltroDeAlcance() ? '<div class=\"hs-nota-filtro\">'", "(filtrado ? '<div class=\"hs-nota-filtro\">'"]], () => p442Pintar(NIVEL.fam, {}, NIVEL.fn));
  PRUEBAS.cierto(malM.tuGente && malM.sinMedir === '—', 'DISCRIMINADOR · con la regla de la 7.88 en «Tu gente» y un nivel, «Tu gente» muestra la nómina (' + malM.cif.join('/') + ') y el inicio dice «' + malM.sinMedirRef[0] + '»');
  const malI = p442Sab('inicioSupervisorCuenta', [['filtro: hseqFiltroDeAlcance() }', 'filtro: !!(DASH.f.per || DASH.f.dep) }']], () => p442Pintar(NIVEL.fam, {}, NIVEL.fn));
  PRUEBAS.cierto(!malI.tuGente && malI.sinMedir !== '—', 'DISCRIMINADOR · con la regla de persona o departamento en el inicio y un nivel, el inicio muestra la nómina («' + malI.sinMedir + '») y «Tu gente» no');
});

/* ── 2c · «Quién necesita tu atención» no sigue a la lista (K05-V3) ─────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K05-V3 · «Quién necesita tu atención» trae a las tres más urgentes y no cambia con lo que se haga en «Estado por persona» (el orden, un contador, la búsqueda); la guía dice eso y lo que el inicio muestra', () => {
  /* `inicioSupervisorCuenta` toma `top` de `aptGente`, en su orden de urgencia (`aptOrden`). Los acomodos de la lista son de la lista:
     `aptToggleOrden` (`DASH._aptOrden`, que `aptVisibles` da vuelta), `aptSetFiltro` (`DASH._aptFiltro`) y `aptBuscar` (`DASH._aptQ`).
     La guía decía «en el mismo orden de esa lista», falso con la lista dada vuelta o con un contador tocado (la medición del
     verificador). Después de buscar se repinta todo el panel (`renderDash`), como lo hace cualquier otro toque con la búsqueda puesta:
     `aptBuscar` sola repinta sólo la lista. */
  if (p442supSaltea()) return;
  const nombres = r => r.quien.map(p => p.nombre).join(' | ');
  const primeras = r => r.lista.filter(p => p.insignia !== t('est_encond')).slice(0, 3).map(p => p.nombre).join(' | ');
  const medir = () => {
    const base = p442supLeer();
    aptToggleOrden(); const inv = p442supLeer(); aptToggleOrden();
    /* el primer contador que cambia el principio de la lista (si las tres son del mismo grupo y hay más de tres en él, ese contador
       no lo cambia: se prueba el siguiente). `aptSetFiltro` dos veces con el mismo grupo lo pone y lo saca. */
    let cont = null;
    for (const g of ['pendiente', 'medico', 'seguimiento', 'sindato', 'ok']) {
      if (!(base.cont[g] > 0)) continue;
      aptSetFiltro(g); const r = Object.assign(p442supLeer(), { g: g }); aptSetFiltro(g);
      if (primeras(r) !== nombres(base)) { cont = r; break; }
    }
    const ultima = base.lista.length ? base.lista[base.lista.length - 1].nombre : '';
    aptBuscar(ultima); DASH._skipAnim = true; renderDash(); const bus = Object.assign(p442supLeer(), { buscado: ultima });
    aptBuscar(''); DASH._skipAnim = true; renderDash();
    return { base: base, inv: inv, cont: cont, bus: bus, fin: p442supLeer() };
  };
  ['cuenta', 'demo'].forEach(k => {
    const q = P442SUP_FAM[k].q, r = p442Pintar(P442SUP_FAM[k], {}, medir);
    PRUEBAS.alMenos(r.base.quien.length, 2, 'guarda: ' + q + ' tiene a dos o más en «Quién necesita tu atención» · ' + nombres(r.base));
    PRUEBAS.igual(primeras(r.base), nombres(r.base), 'guarda: ' + q + ': con la lista como abre, son sus tres primeras que no están En condiciones');
    PRUEBAS.cierto(primeras(r.inv) !== nombres(r.base), 'guarda: ' + q + ': con el orden dado vuelta, la lista empieza por otras · ' + primeras(r.inv));
    PRUEBAS.igual(nombres(r.inv), nombres(r.base), '🔴 K05-V3 · ' + q + ': con la lista dada vuelta, «Quién necesita tu atención» no cambia');
    PRUEBAS.cierto(!!r.cont, 'guarda: ' + q + ': hay un contador que cambia el principio de la lista · ' + (r.cont && r.cont.g));
    if (r.cont) {
      PRUEBAS.cierto(primeras(r.cont) !== nombres(r.base), 'guarda: ' + q + ': con el contador «' + r.cont.g + '», la lista empieza por otras · «' + primeras(r.cont) + '»');
      PRUEBAS.igual(nombres(r.cont), nombres(r.base), '🔴 K05-V3 · ' + q + ': con un contador tocado, «Quién necesita tu atención» no cambia');
    }
    PRUEBAS.cierto(r.bus.lista.length >= 1 && r.bus.lista.length < r.base.lista.length, 'guarda: ' + q + ': la búsqueda de «' + r.bus.buscado + '» deja ' + r.bus.lista.length + ' de ' + r.base.lista.length);
    PRUEBAS.igual(nombres(r.bus), nombres(r.base), '🔴 K05-V3 · ' + q + ': con una búsqueda puesta, «Quién necesita tu atención» no cambia');
    PRUEBAS.igual([nombres(r.fin), r.fin.lista.length], [nombres(r.base), r.base.lista.length], q + ': y al soltarlo todo, la pantalla vuelve a ser la de antes');
  });
  /* DISCRIMINADORES · con `top` armado sobre lo que la lista muestra: el orden, el contador o la búsqueda, cada uno se ve. */
  const C = P442SUP_FAM.cuenta;
  const malO = p442Sab('inicioSupervisorCuenta', [['top: gente.filter(', "top: (DASH._aptOrden === 'inv' ? gente.slice().reverse() : gente).filter("]], () => p442Pintar(C, {}, medir));
  PRUEBAS.cierto(nombres(malO.inv) !== nombres(malO.base), 'DISCRIMINADOR · si siguiera al orden de la lista, con el orden dado vuelta cambiaría · ' + nombres(malO.inv));
  const malF = p442Sab('inicioSupervisorCuenta', [['top: gente.filter(', 'top: (DASH._aptFiltro ? gente.filter(p => aptEnGrupo(p, DASH._aptFiltro)) : gente).filter(']], () => p442Pintar(C, {}, medir));
  PRUEBAS.cierto(!!malF.cont && nombres(malF.cont) !== nombres(malF.base), 'DISCRIMINADOR · si siguiera al contador, con uno tocado cambiaría · ' + (malF.cont ? nombres(malF.cont) : '—'));
  const malB = p442Sab('inicioSupervisorCuenta', [['top: gente.filter(', "top: (DASH._aptQ ? gente.filter(p => buscarCoincide((p.nombre || '') + ' ' + (p.dep || ''), DASH._aptQ)) : gente).filter("]], () => p442Pintar(C, {}, medir));
  PRUEBAS.cierto(nombres(malB.bus) !== nombres(malB.base), 'DISCRIMINADOR · si siguiera a la búsqueda, con una puesta cambiaría · ' + nombres(malB.bus));
  /* La guía (R5) dice lo que el inicio muestra —el nivel de cada indicador, sin los puntajes de los tests ni la nota clínica, como
     dice la lámina (`priv_sup_1` a `priv_sup_3`)— y no promete que el bloque siga a la lista. Las cuatro frases son las de la guía de
     la 7.88 que no eran ciertas; `VIEJA` las trae para que la medición se pruebe contra algo que sí las tiene. */
  const plano = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; };
  const FALSAS = [/sin mostrar resultados de tests ni datos médicos/i, /en el mismo orden de esa lista/i, /without showing test results or medical data/i, /in the order of that list/i];
  const VIEJA = 'resume a tu equipo sin mostrar resultados de tests ni datos médicos · en el mismo orden de esa lista · sums up your team without showing test results or medical data · in the order of that list';
  PRUEBAS.igual(FALSAS.filter(re => !re.test(VIEJA)).map(String), [], 'DISCRIMINADOR · las cuatro frases falsas de la guía de la 7.88 las encuentra la medición');
  const lang0 = localStorage.getItem(K_LANG);
  try {
    ['es', 'en'].forEach(l => { localStorage.setItem(K_LANG, l); const g = plano(t('ini_sup_guia'));
      PRUEBAS.igual(FALSAS.filter(re => re.test(g)).map(String), [], '🔴 K05-V3 · R5 · ' + l + ': la guía no dice que el inicio esconda lo médico ni que siga el orden de la lista'); });
  } finally { if (lang0 == null) localStorage.removeItem(K_LANG); else localStorage.setItem(K_LANG, lang0); }
});

/* ── 3 · Los estados de la franja ───────────────────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K05 · el estado: rojo con alguien para revisar, verde sin nadie («EQUIPO EN CONDICIONES» sólo si lo están todas), tenue sin pruebas; y «Nadie necesita atención hoy.»', () => {
  /* `inicioSupervisorEstado`: con alguien en «Pendiente de revisión», rojo y «con indicadores que sugieren fatiga» (R2); sin nadie, en
     verde, «EQUIPO EN CONDICIONES» si TODAS están en condiciones (el arco en 100 %) y si no «NADIE PARA REVISAR», porque el arco de
     abajo dice menos (R21); sin nadie con pruebas, tenue. Los mundos son respuestas del `.gs` real (Helitec) y recortes de la de la
     cuenta. */
  if (p442supSaltea()) return;
  const C = P442SUP_FAM.cuenta;
  const MUNDOS = [
    { q: 'Helitec con dos para revisar', fam: p442supHelitec('Helitec · dos para revisar', [], P442SUP_DOS), color: 'rojo', etapa: 'para_revisar' },
    { q: 'cuenta, sólo los que están en condiciones', fam: p442supSolo(C, 'cuenta · sólo en condiciones', a => a.auto === 'ok'), color: 'verde', etapa: 'en_condiciones' },
    { q: 'cuenta, con seguimiento y sin nadie para revisar', fam: C, color: 'verde', etapa: 'nadie_para_revisar' },
    /* Helitec sin tests: `p440Mundo` con la lista vacía, no la de `p308Cuatro` */
    { q: 'Helitec sin ningún test', fam: { q: 'Helitec · sin tests', x: () => { const d = p440Mundo([], [])('sup-308');
      return { d: (d && d.ok) ? d : null, label: 'Helitec', params: { usuario: 'helitec' }, vista: 'supervisor' }; } }, color: 'tenue', etapa: null, vacio: true }
  ];
  MUNDOS.forEach(M => {
    const r = p442Pintar(M.fam, {}, p442supLeer), q = M.q;
    const n = r.cont.pendiente + r.cont.medico + r.cont.seguimiento + r.cont.ok + r.cont.sindato;
    PRUEBAS.igual([r.color, r.etapa], [M.color, M.etapa], '🔴 ' + q + ': ' + M.color + ' · «' + r.palabra + '»');
    if (M.etapa === 'para_revisar') {
      PRUEBAS.alMenos(r.cont.pendiente, 2, 'guarda: ' + q + ' tiene a dos para revisar · ' + r.cont.pendiente);
      PRUEBAS.igual([r.palabra, r.sub], [t('ini_sup_est_n', { n: r.cont.pendiente }), t('ini_sup_est_sub')], '🔴 ' + q + ': «' + r.palabra + '» · «' + r.sub + '»');
    }
    if (M.etapa === 'en_condiciones') {
      PRUEBAS.cierto(n > 0 && r.cont.ok === n, 'guarda: ' + q + ': todas en condiciones · ' + r.cont.ok + ' de ' + n);
      PRUEBAS.igual([r.palabra, r.encond], [t('ini_sup_est_ok'), '100%'], '🔴 ' + q + ': «' + t('ini_sup_est_ok') + '», con el arco en 100 %');
      PRUEBAS.igual([r.quien.length, r.nadie, r.hayQuien], [0, t('ini_sup_nadie'), true], q + ': «Quién necesita tu atención» dice que nadie, en vez de quedar vacío');
    }
    if (M.etapa === 'nadie_para_revisar') {
      PRUEBAS.cierto(r.cont.pendiente === 0 && r.cont.ok < n, 'guarda: ' + q + ': nadie para revisar y no todas en condiciones · ' + r.cont.ok + ' de ' + n);
      PRUEBAS.igual(r.palabra, t('ini_sup_est_0'), '🔴 ' + q + ': «' + t('ini_sup_est_0') + '», no «' + t('ini_sup_est_ok') + '»: el arco dice ' + r.encond);
    }
    if (M.vacio) {
      PRUEBAS.igual([n, r.palabra, r.secs[0]], [0, t('ini_sup_est_sin'), 'inicio'], '🔴 ' + q + ': «' + t('ini_sup_est_sin') + '», tenue, con el inicio arriba igual');
      PRUEBAS.igual([r.arcos, r.barras, r.hayQuien], [0, 0, false], q + ': sin arco, sin barras y sin «Quién necesita tu atención»: no hay a quién contar');
      PRUEBAS.cierto(r.cab.length > 0 && r.cif.length === 3 && r.cab === t('ini_sup_cab', { m: r.cif[1], n: r.cif[0], u: t(r.cif[0] === 1 ? 'n_persona' : 'n_personas') }),
        q + ': el renglón sigue diciendo la nómina · «' + r.cab + '»');
    }
  });
  /* DISCRIMINADOR · «EQUIPO EN CONDICIONES» siempre que no hay nadie para revisar: con gente en seguimiento, el cartel contradice al
     arco. */
  const mal = p442Sab('inicioSupervisorEstado', [["t(todos ? 'ini_sup_est_ok' : 'ini_sup_est_0')", "t('ini_sup_est_ok')"]], () => p442Pintar(C, {}, p442supLeer));
  PRUEBAS.cierto(mal.palabra === t('ini_sup_est_ok') && mal.encond !== '100%', 'DISCRIMINADOR · sin la distinción, la cuenta dice «' + mal.palabra + '» con el arco en ' + mal.encond);
});

/* ── 4 · Lo que el supervisor puede ver: R19, privacidad y R2 ─────────────────────────────────────────────────────── */
PRUEBAS.caso('🔒 K05 · R19 · el inicio cuenta personas con los niveles que el servidor ya le manda al supervisor; ningún valor de test, y ni «apto» ni «no apto» (R2)', () => {
  /* R19 · EL DERECHO a ver el nivel de cada indicador de cada persona lo concede `armarAptitudServer` en el `.gs` (`accionSupervisor`
     lo llama para la vista del supervisor): manda `registros` con la identidad sola —persona, empresa, departamento, cargo— y
     `aptitud`, la clasificación de `aptAutoServer`, que por indicador es `{m, nivel}` y nada más. `aptTarjeta` ya se lo mostraba
     persona por persona; el inicio los cuenta. La demostración trae filas con valores (es de muestra): el inicio tampoco los lee. */
  if (p442supSaltea()) return;
  ['cuenta', 'visor'].forEach(k => {
    const fam = P442SUP_FAM[k], d = fam.x().d;
    PRUEBAS.cierto(!!d && Array.isArray(d.aptitud) && d.aptitud.length > 0, 'guarda: ' + fam.q + ' trae la clasificación del servidor');
    if (!d || !Array.isArray(d.aptitud)) return;
    const claves = new Set(); (d.registros || []).forEach(r => Object.keys(r).forEach(c => claves.add(c)));
    PRUEBAS.igual(P442SUP_METRICAS.filter(m => claves.has(m)), [], '🔒 R19 · ' + fam.q + ': los registros no traen ningún valor de indicador · ' + [...claves].sort().join(','));
    const formas = new Set(); d.aptitud.forEach(a => (a.metricas || []).forEach(x => formas.add(Object.keys(x).sort().join(','))));
    PRUEBAS.igual([...formas], ['m,nivel'], '🔒 R19 · ' + fam.q + ': por indicador, sólo `{m, nivel}` (`armarAptitudServer` → `aptAutoServer`)');
  });
  const DEC = /\d[.,]\d/;
  const leerTodo = () => { const l = p442supLeer(); hseqGuiaToggle(); l.guia = p442supTexto(document.getElementById('hseqGuiaTexto')); hseqGuiaCerrar(); return l; };
  P442SUP_TRES.concat(['largo']).forEach(k => {
    const fam = P442SUP_FAM[k], r = p442Pintar(fam, {}, leerTodo);
    PRUEBAS.falso(DEC.test(r.texto), '🔒 ' + fam.q + ': ningún número con decimales en el inicio, el estado ni la botonera (un promedio o un valor) · ' + (r.texto.match(DEC) || [''])[0]);
    PRUEBAS.cierto(Object.keys(r.ind).every(m => /^\d+$/.test(r.ind[m].kv)), fam.q + ': cada tarjeta de indicador es una cantidad de personas');
    PRUEBAS.falso(/\bapto\b/i.test(r.texto + ' ' + r.guia), '🔴 R2 · ' + fam.q + ': ni «apto» ni «no apto» en el inicio, el estado, la botonera ni la guía');
  });
  /* La demostración trae a alguien con una determinación del servicio médico entre las tres primeras: su insignia es la del contador
     («Indicación médica»), no la de su tarjeta. */
  const demo = p442Pintar(P442SUP_FAM.demo, {}, p442supLeer);
  const conDet = demo.quien.filter(p => p.grupo === 'medico');
  PRUEBAS.alMenos(conDet.length, 1, 'guarda: en la demostración hay alguien con indicación médica entre las tres primeras · ' + demo.quien.map(p => p.nombre + '|' + p.grupo).join(', '));
  PRUEBAS.cierto(conDet.every(p => p.insignia === t('grp_medico')), '🔴 R2 · su insignia es «' + t('grp_medico') + '» · ' + conDet.map(p => p.insignia).join(', '));
  /* En inglés: ni «Unfit» ni «Fit with conditions». («Fit to work» es la traducción que la app ya usa para «En condiciones», en el
     contador y en «Estado general del equipo»; el arco la repite para que digan lo mismo, R21. Cambiarla es del diccionario entero.) */
  const en = p442Pintar(P442SUP_FAM.demo, { lang: 'en' }, () => Object.assign(leerTodo(), { idioma: idiomaActual(), noapto: t('est_noapto'), cond: t('est_condiciones'),
    ver: t('ini_sup_ver'), estados: [t('ini_sup_est_ok'), t('ini_sup_est_0'), t('ini_sup_est_sin')], revisar: t('ini_sup_est_n', { n: 1 }) }));
  PRUEBAS.igual(en.idioma, 'en', 'guarda: pintado en inglés');
  PRUEBAS.falso(en.texto.indexOf(en.noapto) >= 0 || en.texto.indexOf(en.cond) >= 0 || en.guia.indexOf(en.noapto) >= 0 || /\bunfit\b/i.test(en.texto + en.guia),
    '🔴 R2 · en inglés, ni «' + en.noapto + '» ni «' + en.cond + '»');
  PRUEBAS.cierto((en.estados.indexOf(en.palabra) >= 0 || en.palabra.slice(-8) === en.revisar.slice(-8)) && en.barTxt === en.ver && en.ver !== 'Ver a todo el equipo ›',
    '🔴 y el estado y el botón, en inglés: «' + en.palabra + '» · «' + en.barTxt + '»');
  /* DISCRIMINADORES · un promedio con su decimal en una tarjeta (un valor de test, inyectado); la insignia de la tarjeta en vez de la
     del contador; y la aclaración del estado con la palabra de la determinación. */
  const prom = p442Sab('inicioSupervisorIndTarjeta', [["'<div class=\"kv\">' + c.alto + '</div>'", "'<div class=\"kv\">' + (c.alto + 0.37).toFixed(1) + '</div>'"]],
    () => p442Pintar(P442SUP_FAM.demo, {}, p442supLeer));
  PRUEBAS.cierto(DEC.test(prom.texto), 'DISCRIMINADOR · con un valor con decimal en la tarjeta, la medición lo ve · ' + (prom.texto.match(DEC) || [''])[0]);
  const ins = p442Sab('inicioSupervisorHtml', [["'<span class=\"an-res-badge\">' + esc(g.t) + '</span>'", "'<span class=\"an-res-badge\">' + esc(aptEstadoInfo(p.estado).t) + '</span>'"]],
    () => p442Pintar(P442SUP_FAM.demo, {}, p442supLeer));
  PRUEBAS.cierto(/\bapto\b/i.test(ins.texto), 'DISCRIMINADOR · con la insignia de la tarjeta, «' + (ins.texto.match(/[^·]*\bapto\b[^·]*/i) || [''])[0].trim().slice(0, 40) + '» aparece');
  const sub = p442Sab('inicioSupervisorEstado', [["hay ? t('ini_sup_est_sub') : ''", "t('est_noapto')"]], () => p442Pintar(P442SUP_FAM.cuenta, {}, p442supLeer));
  PRUEBAS.cierto(/\bno apto\b/i.test(sub.texto), 'DISCRIMINADOR · con la palabra de la determinación debajo del estado, la medición la ve');
});

/* ── 5 · La primera pantalla ───────────────────────────────────────────────────────────────────────────────────── */
/* Dónde queda «Quién necesita tu atención» desde el borde de arriba de `#dashScroll`, si su primera fila se ve entera arriba de la
   botonera, y cuántos arcos y barras tiene el inicio. */
function p442supPrimeraPantalla() {
  const sc = document.getElementById('dashScroll'); sc.scrollTop = 0; void document.body.offsetWidth;
  const S = sc.getBoundingClientRect(), bar = document.getElementById('hseqBar');
  const piso = Math.min(S.bottom, innerHeight, (bar && p418pVisible(bar)) ? bar.getBoundingClientRect().top : Infinity);
  const qn = document.querySelector('#dsec-inicio .ini-sup-quien'), f = document.querySelectorAll('#dsec-inicio .ini-sup-p');
  return { quien: qn ? Math.round(qn.getBoundingClientRect().top - S.top) : null, fila1: f[0] ? Math.round(f[0].getBoundingClientRect().bottom) : null,
    piso: Math.round(piso), arcos: document.querySelectorAll('#dsec-inicio .kpi-arco').length, barras: document.querySelectorAll('#dsec-inicio .ini-niv').length,
    tops: [...f].map(x => Math.round(x.getBoundingClientRect().top)), enUso: new Set((DASH.aptitud || []).flatMap(a => (a.metricas || []).map(x => x.m))).size };
}
PRUEBAS.caso('🔴 K05 · la primera pantalla del supervisor: «Quién necesita tu atención» y su primera persona se ven sin desplazar, a 375 y a 1366, con un arco y una barra por indicador', () => {
  /* Maqueta (primer-vistazo.md §5.2): «Quién necesita tu atención» a 270 px con la franja del estado en la cabecera; acá la franja va
     dentro de `#dashScroll` (K03), así que se mide lo que le importa a quien mira: que la primera persona se vea entera, arriba de la
     botonera, sin desplazar. En la 7.88, la primera persona estaba a 1.509 px. */
  if (p442supSaltea()) return;
  const out = [];
  [['cuenta', 375, 812], ['visor', 375, 812], ['demo', 375, 812], ['cuenta', 1366, 768], ['demo', 1366, 768]].forEach(([k, w, h]) => {
    const r = p442Pintar(P442SUP_FAM[k], { ancho: w, alto: h }, p442supPrimeraPantalla), q = P442SUP_FAM[k].q + ' a ' + w;
    out.push(k + '@' + w + ': «Quién» a ' + r.quien + ' px, la primera persona termina en ' + r.fila1 + ' (piso ' + r.piso + ')');
    PRUEBAS.cierto(r.fila1 != null && r.fila1 <= r.piso, '🔴 ' + q + ': la primera persona de «Quién necesita tu atención» se ve entera sin desplazar · ' + r.fila1 + ' de ' + r.piso);
    PRUEBAS.igual(r.arcos, 1, q + ': un arco («' + t('est_encond') + '»)');
    if (k !== 'demo') PRUEBAS.igual(r.barras, r.enUso, q + ': una barra por indicador en uso (' + r.enUso + ')');
    else PRUEBAS.igual(r.barras, 7, q + ': siete barras, los siete indicadores de la demostración');
    if (w === 1366) PRUEBAS.cierto(r.tops.length === 3 && Math.max(...r.tops) - Math.min(...r.tops) <= 1, '🔴 ' + q + ': las tres personas, lado a lado · ' + r.tops.join(', '));
  });
  PRUEBAS.cierto(true, 'medido · ' + out.join(' · '));
  /* DISCRIMINADORES · sin inicio no hay «Quién necesita tu atención»; y sin la regla de escritorio, las tres personas una debajo de otra. */
  const sin = p442Sab('dashTabsFor', [["if (vista === 'supervisor') return ['aptitud','inicio','reportes','ciclo','opiniones'];", "if (vista === 'supervisor') return ['aptitud','reportes','ciclo','opiniones'];"]],
    () => p442Pintar(P442SUP_FAM.cuenta, {}, p442supPrimeraPantalla));
  PRUEBAS.igual([sin.quien, sin.arcos], [null, 0], 'DISCRIMINADOR · sin inicio, ni «Quién necesita tu atención» ni arco en la primera pantalla');
  const apil = p442Pintar(P442SUP_FAM.cuenta, { ancho: 1366, alto: 768, sabotaje: '.ini-sup-lista { display: flex !important; }' }, p442supPrimeraPantalla);
  PRUEBAS.cierto(Math.max(...apil.tops) - Math.min(...apil.tops) > 50, 'DISCRIMINADOR · sin la regla de escritorio, a 1366 las tres quedan una debajo de otra · ' + apil.tops.join(', '));
});

/* ── 6 · Una sola zona abajo ────────────────────────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K05 · H9 · la botonera del supervisor: nada se pisa abajo (320 y 375, Normal y «Muy grande»), el botón del medio se lee entero, y lo último del panel queda arriba del ⌂ y del ojo', () => {
  /* R19 · `dashUpdateHseqUI` muestra la botonera con `inicioPanelRol`, y `inicioPanelBarRotulo` le pone «Ver a todo el equipo ›».
     R24 · inventario: los hijos de `#portalDash` que flotan (`p442Flotantes`), por familia; el ⌂ del administrador en el visor y el
     ojo en la demostración suben por encima de la botonera (la regla de K04 sobre `.dash-scroll`, que ya cubre a todo panel con
     botonera). */
  if (p442supSaltea()) return;
  const reservaChico = () => { const sc = document.getElementById('dashScroll'), chico = ['admFab', 'demoFab'].map(id => document.getElementById(id)).find(p418pVisible);
    return { chico: chico ? chico.id : null, reserva: Math.round(parseFloat(getComputedStyle(sc).paddingBottom)),
      necesita: chico ? Math.round(sc.getBoundingClientRect().bottom - chico.getBoundingClientRect().top) : null }; };
  /* El ojo lo enciende `demoPintarBarra` sólo con `DEMO_PAYLOAD`, que la entrada real (`portalVerDemo`) guarda antes de `onDashData`;
     `p418pPanel` no lo guarda: se guarda igual que ahí y se devuelve al terminar (como en K04). */
  const conOjo = (o, fn) => {
    let antes; try { antes = DEMO_PAYLOAD; } catch (e) {}
    try {
      return p418pPanel('supervisor', Object.assign({}, o, { transformar: p => { DEMO_PAYLOAD = { d: p, params: { action: 'demo' }, scope: 'Empresa Demo', lang: idiomaActual() }; return p; } }), fn);
    } finally { try { DEMO_PAYLOAD = antes; demoPintarBarra(); } catch (e) {} }
  };
  const FAMS = { 'cuenta · Supervisor': (o, fn) => p442Pintar(P442SUP_FAM.cuenta, o, fn), 'visor · Supervisor': (o, fn) => p442Pintar(P442SUP_FAM.visor, o, fn),
    'demo · Supervisor': (o, fn) => conOjo(o, fn) };
  Object.keys(FAMS).forEach(q => [[375, 812, 1], [375, 812, 3], [320, 693, 1], [320, 693, 3]].forEach(([w, h, n]) => {
    const r = FAMS[q]({ ancho: w, alto: h, nivel: n }, () => {
      const fl = p442Flotantes(), b = document.querySelector('#hseqBar .hseq-bar-sem'), cs = getComputedStyle(b), pisan = [];
      for (let i = 0; i < fl.length; i++) for (let j = i + 1; j < fl.length; j++) if (p442supCruce(fl[i], fl[j]) > 0.5) pisan.push(fl[i].id + ' × ' + fl[j].id);
      const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.25;
      return { ids: fl.map(f => f.id), pisan: pisan, bar: p418pVisible(document.getElementById('hseqBar')), txt: b.textContent.trim(),
        renglones: Math.round((b.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)) / lh),
        corta: b.scrollWidth > b.clientWidth + 1 || cs.textOverflow === 'ellipsis', letra: parseFloat(cs.fontSize), chico: reservaChico() };
    });
    const qq = q + ' a ' + w + ' con letra ' + n;
    PRUEBAS.igual([r.bar, r.txt], [true, t('ini_sup_ver')], '🔴 ' + qq + ': la botonera, con «' + t('ini_sup_ver') + '»');
    PRUEBAS.igual(r.pisan, [], '🔴 R24 · ' + qq + ': ningún flotante pisa a otro · ' + r.ids.join(', '));
    PRUEBAS.cierto(!r.corta && r.letra >= 11.95, qq + ': el botón del medio no se corta y su letra es de 12 px o más · ' + r.renglones + ' renglón(es)');
    if (w === 320 && n === 1) PRUEBAS.comoMucho(r.renglones, 2, 'PV-H9 · ' + qq + ': el botón del medio entra en dos renglones como mucho');
    if (q !== 'cuenta · Supervisor') {
      PRUEBAS.cierto(!!r.chico.chico, 'guarda: ' + qq + ': el flotante chico a la vista · ' + r.chico.chico);
      PRUEBAS.cierto(r.chico.chico && r.chico.reserva >= r.chico.necesita, '🔴 R24 · ' + qq + ': lo último del panel queda arriba del ' + r.chico.chico + ' · ' +
        r.chico.reserva + ' px de margen, ' + r.chico.necesita + ' hasta el flotante');
    }
  }));
  /* DISCRIMINADOR · el ⌂ del administrador abajo de todo pisa la botonera del supervisor. */
  const baja = p442Pintar(P442SUP_FAM.visor, { sabotaje: '#portalDash.con-hseq-bar .adm-fab { bottom: 1.1rem !important; }' }, () => {
    const fl = p442Flotantes(); let x = 0; for (let i = 0; i < fl.length; i++) for (let j = i + 1; j < fl.length; j++) x += p442supCruce(fl[i], fl[j]); return x; });
  PRUEBAS.cierto(baja > 0.5, 'DISCRIMINADOR · con el ⌂ del administrador abajo de todo, pisa la botonera · ' + Math.round(baja) + ' px²');
});

/* ── 7 · La botonera hace lo suyo ───────────────────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K05 · «Ver a todo el equipo ›» lleva a «Estado por persona» y le da el foco; ⌂ vuelve arriba; la ⓘ, cerrada de entrada, es la guía del supervisor (R5)', () => {
  /* `inicioPanelBarAccion` → `inicioSupervisorVerEquipo` → `dashScrollTo('aptitud', bloque)`. El desplazamiento suave no avanza con la
     pestaña oculta (pruebas/LEEME.md): el de `#dashScroll` se reemplaza, sólo en este elemento y durante la medición, por uno que llega
     de una vez al mismo lugar que pide. */
  if (p442supSaltea()) return;
  const medir = () => {
    const sc = document.getElementById('dashScroll');
    sc.scrollTo = function (o) { this.scrollTop = (o && typeof o === 'object') ? o.top : o; };
    try {
      const guiaCerrada = document.getElementById('hseqGuia').hidden;
      document.querySelector('#hseqBar .hseq-bar-sem').click();
      const blk = document.getElementById('aptTarjetas').closest('.dash-block'), S = sc.getBoundingClientRect();
      const r = { y: Math.round(blk.getBoundingClientRect().top - S.top), titulo: blk.querySelector('.db-title').textContent.trim(),
        foco: document.activeElement === blk, bajo: sc.scrollTop, guiaCerrada: guiaCerrada };
      document.querySelector('#hseqBar .hseq-bar-ini').click();
      r.arriba = sc.scrollTop;
      document.getElementById('hseqInfoBtn').click();
      r.guia = document.getElementById('hseqGuiaTexto').textContent; r.guiaAbierta = !document.getElementById('hseqGuia').hidden;
      hseqGuiaCerrar();
      return r;
    } finally { delete sc.scrollTo; }
  };
  const plano = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; };
  P442SUP_TRES.forEach(k => {
    const q = P442SUP_FAM[k].q, r = p442Pintar(P442SUP_FAM[k], {}, medir);
    PRUEBAS.igual(r.titulo, t('apt_estado_persona'), 'guarda: ' + q + ': el bloque de la lista es «' + t('apt_estado_persona') + '»');
    PRUEBAS.cierto(r.bajo > 0 && Math.abs(r.y - 6) <= 2, '🔴 ' + q + ': «Ver a todo el equipo» deja «Estado por persona» arriba de todo · a ' + r.y + ' px (desplazó ' + r.bajo + ')');
    PRUEBAS.cierto(r.foco, q + ': y le da el foco, para el teclado y el lector de pantalla');
    PRUEBAS.igual(r.arriba, 0, '🔴 ' + q + ': el ⌂ vuelve al principio');
    PRUEBAS.cierto(r.guiaCerrada, 'R5 · ' + q + ': la guía empieza cerrada');
    PRUEBAS.cierto(r.guiaAbierta && r.guia === plano(t('ini_sup_guia')), '🔴 R5 · ' + q + ': la ⓘ abre la guía del supervisor');
  });
  /* DISCRIMINADORES · sin el bloque, el botón va al principio de «Aptitud» (los contadores), no a la lista; y la guía de HSEQ. */
  const mal = p442Sab('inicioSupervisorVerEquipo', [["dashScrollTo('aptitud', blk);", "dashScrollTo('aptitud');"]], () => p442Pintar(P442SUP_FAM.cuenta, {}, medir));
  PRUEBAS.cierto(Math.abs(mal.y - 6) > 50, 'DISCRIMINADOR · sin el bloque, «Estado por persona» queda a ' + mal.y + ' px: el botón fue al principio de «Aptitud»');
  const guia = p442Sab('inicioPanelGuiaHtml', [["if (rol === 'supervisor') return t('ini_sup_guia');", ';']], () => p442Pintar(P442SUP_FAM.cuenta, {}, medir));
  PRUEBAS.cierto(guia.guia !== plano(t('ini_sup_guia')), 'DISCRIMINADOR · sin su línea, la ⓘ del supervisor no dice su guía');
});

/* ── 8 · Contraste, idiomas y textos ───────────────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K05 · lo nuevo se lee en los dos temas (4,5:1) y en los dos idiomas, en español neutro y sin términos de sector (R1, R13, R14)', () => {
  if (p442supSaltea()) return;
  const SEL = ['#dashEstado .hse-palabra > span', '#dashEstado .hse-sub', '#dsec-inicio .hsi-cab', '#dsec-inicio .hsi-pt', '#dsec-inicio [data-ini="encond"] .km',
    '#dsec-inicio [data-ini="encond"] .kref', '#dsec-inicio [data-ini="revisar"] .kv', '#dsec-inicio [data-ini="revisar"] .kref', '#dsec-inicio [data-ini="sin_medir"] .kref',
    '#dsec-inicio .ini-sup-p .an-res-badge', '#dsec-inicio .ini-sup-p .an-res-name', '#dsec-inicio .ini-sup-p .apt-sem-txt', '#dsec-inicio .kpi[data-m] .km',
    '#dsec-inicio .kpi[data-m] .kref', '#dsec-inicio .ini-sup-ley .apt-lg', '#hseqBar .hseq-bar-sem'];
  const medir = () => SEL.map(s => { const el = [...document.querySelectorAll(s)].find(p418pVisible) || document.querySelector(s); return [s, el ? p440kContraste(el) : null]; });
  const DOS = p442supHelitec('Helitec · dos para revisar', [], P442SUP_DOS), OK = p442supSolo(P442SUP_FAM.cuenta, 'cuenta · sólo en condiciones', a => a.auto === 'ok');
  ['claro', 'oscuro'].forEach(tema => {
    [P442SUP_FAM.demo, DOS].forEach(fam => {
      const r = PRUEBAS.enTema(tema, () => p442Pintar(fam, {}, medir));
      r.forEach(([s, c]) => { if (c == null) return; PRUEBAS.alMenos(c, 4.5, '🔴 ' + tema + ' · ' + fam.q + ' · ' + s + ': ' + c + ':1'); });
      PRUEBAS.alMenos(r.filter(x => x[1] != null).length, 12, 'guarda: ' + tema + ' · ' + fam.q + ' · se midieron ' + r.filter(x => x[1] != null).length + ' de ' + SEL.length);
    });
    const nadie = PRUEBAS.enTema(tema, () => p442Pintar(OK, {}, () => { const el = document.querySelector('#dsec-inicio .ini-sup-nadie'); return el ? p440kContraste(el) : null; }));
    PRUEBAS.alMenos(nadie, 4.5, '🔴 ' + tema + ' · «' + t('ini_sup_nadie') + '»: ' + nadie + ':1');
  });
  /* DISCRIMINADOR · el renglón de la nómina con el color de una línea divisoria no se lee. */
  const mal = p442Pintar(P442SUP_FAM.demo, { sabotaje: '#dsec-inicio .hsi-cab { color: var(--linea) !important; }' }, () => p440kContraste(document.querySelector('#dsec-inicio .hsi-cab')));
  PRUEBAS.cierto(mal < 4.5, 'DISCRIMINADOR · el renglón con el color de una divisoria: ' + mal + ':1');
  /* Los textos nuevos: en los dos idiomas, distintos entre sí, sin voseo y sin términos de sector; los singulares, singulares. */
  const CLAVES = ['ini_sup_cab', 'ini_sup_cab_sin', 'ini_sup_est_n', 'ini_sup_est_sub', 'ini_sup_est_ok', 'ini_sup_est_0', 'ini_sup_est_sin', 'ini_sup_hoy',
    'ini_sup_revisar', 'ini_sup_rev_1', 'ini_sup_rev_n', 'ini_sup_sin_medir', 'ini_sup_de_nomina', 'ini_sup_aus_1', 'ini_sup_aus_n', 'ini_sup_sin_nomina',
    'ini_sup_nomina_err', 'ini_sup_filtro', 'ini_sup_quien', 'ini_sup_nadie', 'ini_sup_encima_1', 'ini_sup_encima_n', 'ini_sup_cerca', 'ini_sup_ver', 'ini_sup_guia'];
  const lang0 = localStorage.getItem(K_LANG);
  try {
    const val = {};
    ['es', 'en'].forEach(l => { localStorage.setItem(K_LANG, l); val[l] = CLAVES.map(k => t(k, { n: 2, m: 1, u: 'x', k: 3 })); });
    CLAVES.forEach((k, i) => {
      PRUEBAS.cierto(val.es[i] && val.es[i] !== k && val.en[i] && val.en[i] !== k && val.es[i] !== val.en[i], 'R14 · ' + k + ' existe en los dos idiomas');
      PRUEBAS.falso(/\b(tenés|podés|querés|sabés|hacé|mirá|tocá|elegí|vos|ustedes)\b/i.test(val.es[i]), 'R1 · ' + k + ' sin voseo');
      PRUEBAS.falso(/pilot|vuelo|tripulaci|aeropuerto|aeronave|flight|crew|airport/i.test(val.es[i] + ' ' + val.en[i]), 'R14 · ' + k + ' sin términos de un sector');
      PRUEBAS.falso(/\bapto\b|\bunfit\b/i.test(val.es[i] + ' ' + val.en[i]), 'R2 · ' + k + ' sin «apto» ni «unfit»');
    });
    localStorage.setItem(K_LANG, 'es');
    PRUEBAS.cierto(/^persona\b/.test(t('ini_sup_encima_1')) && /^personas\b/.test(t('ini_sup_encima_n')) && /^pendiente\b/.test(t('ini_sup_rev_1')) && /^pendientes\b/.test(t('ini_sup_rev_n')),
      'singular y plural: «' + t('ini_sup_encima_1') + '», «' + t('ini_sup_encima_n') + '», «' + t('ini_sup_rev_1') + '», «' + t('ini_sup_rev_n') + '»');
  } finally { if (lang0 == null) localStorage.removeItem(K_LANG); else localStorage.setItem(K_LANG, lang0); }
});

/* ── 9 · El estado del servicio médico salió de su función sin cambiar ────────────────────────────────────────────── */
/* `inicioMedicoEstado` como estaba en la 7.88, antes de que K05 sacara su marcado a `inicioEstadoMarcado`: el patrón. */
function p442supMedicoEstadoViejo(C) {
  if (!C || !C.r) {
    const txt = t('ini_med_est_sin');
    return { html: hseqEscudoSvg('hse-c-tenue', '') + '<div class="hse-txt"><div class="hse-sin hse-c-tenue">' + esc(txt) + '</div></div>',
             aria: t('hse_aria', { e: txt }) };
  }
  const hay = C.n > 0, clase = hay ? 'hse-c-rojo' : 'hse-c-verde', signo = hay ? 'alerta' : 'tilde';
  const palabra = hay ? t(C.n === 1 ? 'ini_med_est_1' : 'ini_med_est_n', { n: C.n }) : t('ini_med_est_ok');
  const sub = hay ? t(C.m > 0 ? 'ini_med_est_sub' : 'ini_med_est_sub_0', { m: C.m }) : '';
  return { html: hseqEscudoSvg(clase, signo) + '<div class="hse-txt"><div class="hse-palabra ' + clase + '" data-etapa="' +
      (hay ? 'pendientes' : 'sin_pendientes') + '"><span>' + esc(palabra) + '</span>' + hseqCirculoSvg(clase, signo) + '</div>' +
      (sub ? '<div class="hse-sub">' + esc(sub) + '</div>' : '') + '</div>',
    aria: t('hse_aria', { e: [palabra, sub].filter(Boolean).join(' · ') }) };
}
PRUEBAS.caso('🔒 K05 · el estado del servicio médico sale igual que en la 7.88 después de compartir su marcado con el supervisor (`inicioEstadoMarcado`)', () => {
  const CS = [null, { r: 0 }, { r: 12, n: 0, m: 0 }, { r: 12, n: 1, m: 0 }, { r: 12, n: 1, m: 1 }, { r: 12, n: 3, m: 0 }, { r: 12, n: 3, m: 2 }];
  const lang0 = localStorage.getItem(K_LANG);
  const comparar = () => CS.map(C => { const a = inicioMedicoEstado(C), b = p442supMedicoEstadoViejo(C); return a.html === b.html && a.aria === b.aria; });
  try {
    ['es', 'en'].forEach(l => { localStorage.setItem(K_LANG, l);
      comparar().forEach((ok, i) => PRUEBAS.cierto(ok, '🔒 ' + l + ' · ' + JSON.stringify(CS[i]) + ': el mismo marcado y el mismo aria-label')); });
    localStorage.setItem(K_LANG, 'es');
    /* DISCRIMINADOR · el marcado común sin la aclaración: el estado del médico deja de ser el de antes. */
    const mal = p442Sab('inicioEstadoMarcado', [["(sub ? '<div class=\"hse-sub\">' + esc(sub) + '</div>' : '')", "''"]], comparar);
    PRUEBAS.cierto(mal.some(ok => !ok), 'DISCRIMINADOR · sin la aclaración en `inicioEstadoMarcado`, el estado del médico cambia');
  } finally { if (lang0 == null) localStorage.removeItem(K_LANG); else localStorage.setItem(K_LANG, lang0); }
});
