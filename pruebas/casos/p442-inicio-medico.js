PRUEBAS.grupo('P442 · K04 · el inicio del servicio médico, con el componente común');

/* ══════════════════════════════════════════════════════════════════════════════════════════════
   K04 (P441, prompt P442) · Franco eligió D2 («Sí, seguí así»): en todo panel con inicio, el inicio del rol arriba (estado,
   pilares, gráficos) y «Actividad reciente» debajo; la caja de la demostración en un renglón; y la botonera de HSEQ (⌂, la acción
   del rol, ⓘ) en lugar del flotante de gestiones. Este archivo mide el del servicio médico, que es el que abre la demostración de
   Rafael, y que el de HSEQ no cambió.
   Se entra por el camino real (R17): el paquete que arma el `.gs` emulado para cada camino de entrada (`p391Caminos`, por
   `p440cArmar`) y la demostración (`demoPayloadDeVista`, por `p418pPanel`), siempre por `onDashData`. Por eso va en `soloConGs`,
   después de `p440-el-periodo-a-la-vista.js` y de los archivos de cuyas funciones se sirve (p309, p391, p418b, p440-*).
   Cada caso lleva su discriminador: la misma medición con una línea de la función viva cambiada (`p442Sab`, nunca el archivo) o
   con una regla de CSS inyectada.
   ══════════════════════════════════════════════════════════════════════════════════════════ */

/* Las credenciales de mentira de `p440-la-cabecera.js` (sus `const` no se ven desde acá). La red queda en espera en `p440cArmar`. */
const P442_CUENTA = { action: 'supervisor', usuario: 'demo', empresa: 'demo', pass: 'tok-p442', dispositivoId: 'p442' };
const P442_ADMIN = { action: 'supervisor', usuario: '*', empresa: '*', pass: 'tok-p442-a', dispositivoId: 'p442-a', verEmpresa: 'Empresa Demo' };
/* Las familias del servicio médico (R24): la cuenta combinada en su pestaña médica, el visor del administrador, el administrador
   y la demostración. El administrador entra al servicio médico por el visor (`visor · Servicio médico`). Y el panel de HSEQ, para ver
   que no cambió. */
const P442_FAM = {
  cuenta: { q: 'cuenta · Servicio médico', x: () => ({ d: p440cCaminos()['contraseña combinada, pestaña médica'], label: 'Empresa Demo',
    params: Object.assign({}, P442_CUENTA, { pedida: 'medico' }), vista: 'medico' }) },
  visor: { q: 'visor · Servicio médico', x: () => ({ d: p440cCaminos()['visor · Servicio médico'], label: 'Empresa Demo',
    params: Object.assign({}, P442_ADMIN, { verVista: 'medico' }), vista: 'medico' }) },
  demo: { q: 'demo · Servicio médico', demo: 'medico' },
  hseq: { q: 'Helitec · HSEQ', x: () => { const D = p309Datos(); return { d: D.faltan ? null : D.hseq, label: 'Helitec', params: { usuario: 'helitec' }, vista: 'hseq' }; } }
};
const P442_MEDICO = ['cuenta', 'visor', 'demo'];

function p442Saltea() {
  if (typeof p440cPintar !== 'function' || typeof p440cSaltea !== 'function' || typeof p309Datos !== 'function' ||
      typeof p418pMeses !== 'function' || typeof p440kContraste !== 'function') {
    PRUEBAS.cierto(false, '⚠️ faltan los archivos de los que depende (p309, p418b, p440-lo-que-se-ve-roto, p440-la-cabecera): el inicio del servicio médico queda SIN MEDIR');
    return true;
  }
  return p440cSaltea();
}
function p442Pintar(fam, opc, fn) { return p440cPintar(fam, Object.assign({ ancho: 375, alto: 812, nivel: 1 }, opc || {}), fn); }
/* Un sabotaje por evaluación del texto de la función viva (como `p440pConSabotaje`), devuelto en el `finally`. */
function p442Sab(nombre, pares, fn) {
  const orig = window[nombre];
  if (typeof orig !== 'function') throw new Error('p442: no existe la función ' + nombre);
  let src = orig.toString();
  pares.forEach(([v, n]) => {
    const c = src.split(v).length - 1;
    if (c !== 1) throw new Error('p442: el sabotaje de ' + nombre + ' no aplica: «' + v.slice(0, 70) + '» aparece ' + c + ' veces');
    src = src.replace(v, () => n);
  });
  try {
    (0, eval)(src);
    if (window[nombre] === orig) throw new Error('p442: el sabotaje no reemplazó ' + nombre);
    return fn();
  } finally { window[nombre] = orig; }
}
const P442_SIN_INICIO = ['dashTabsFor', [["if (vista === 'medico' && rol !== 'empleado') base.unshift('inicio');", ';']]];
const p442Num = (s, re) => { const m = String(s || '').match(re); return m ? Number(m[1]) : null; };
/* La tarjeta, como se ve: el número (en el arco o suelto), la flecha, el aviso de poco confiables y si está en rojo. */
function p442Tarjeta(k) {
  const sp = k.querySelector('svg.spark'), linea = sp && sp.querySelector('path[fill="none"]');
  return { kv: ((k.querySelector('.kv') || {}).textContent || '').trim(), trend: ((k.querySelector('.ktrend') || {}).textContent || '').trim(),
    conf: ((k.querySelector('.kconf') || {}).textContent || '').trim(), over: k.classList.contains('over'),
    puntos: linea ? (linea.getAttribute('d').match(/[ML]/g) || []).length : 0, semanal: !!k.querySelector('.kpi-serie') };
}
/* Lo que se ve, leído del DOM que pintó `renderDash`. */
function p442Leer() {
  const q = s => document.querySelector(s), ve = el => !!el && p418pVisible(el);
  const sigue = (a, b) => !!(a && b && (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING));
  const ini = q('#dsec-inicio'), mov = q('#movHueco'), res = q('#dsec-resumen');
  const secs = [...document.querySelectorAll('#dashBody .dash-sec')];
  const pend = [...document.querySelectorAll('#dashBody .dash-block')].find(b => b.querySelector('.an-res-col')) || null;
  const titulos = [...document.querySelectorAll('#dashBody .db-title')].map(x => x.textContent.trim());
  const tarjetas = raiz => raiz ? [...raiz.querySelectorAll('.kpi[data-m]')].reduce((o, k) => { o[k.dataset.m] = p442Tarjeta(k); return o; }, {}) : {};
  const est = q('#dashEstado'), sep = q('#hseqEstadoFila .hseq-estado-sep'), b = q('#hseqBar .hseq-bar-sem');
  return {
    secs: secs.map(s => s.dataset.tab), tab: DASH && DASH.tab, vista: DASH && DASH.vista,
    ordenIniPendMov: !!ini && sigue(ini, mov) && (!pend || (sigue(ini, pend) && sigue(pend, mov))),
    movAntesDelResto: !!mov && secs.filter(s => s.dataset.tab !== 'inicio').every(s => sigue(mov, s)),
    movArribaDeTodo: !!mov && secs.every(s => sigue(mov, s)),
    pendN: pend ? p442Num(pend.querySelector('.db-title').textContent, /\((\d+)\)/) : 0,
    /* la bajada del bloque tiene dos <b>: «Pendiente de revisión» y, si hay, «{n} con patrón sostenido» */
    pendM: pend ? ([...pend.querySelectorAll('.db-sub b')].map(b => p442Num(b.textContent, /^(\d+)/)).find(x => x != null) || 0) : 0,
    palabra: est ? ((est.querySelector('.hse-palabra > span, .hse-sin') || {}).textContent || '').trim() : '',
    sub: est ? ((est.querySelector('.hse-sub') || {}).textContent || '').trim() : '',
    aria: est ? est.getAttribute('aria-label') : null,
    cab: ini ? ((ini.querySelector('.hsi-cab') || {}).textContent || '').trim() : '',
    resSub: res ? ((res.querySelector('.db-sub') || {}).textContent || '') : '',
    ini: tarjetas(ini), res: tarjetas(res),
    franja: ve(q('#hseqEstadoFila')), estadoVe: ve(est), glos: ve(q('#hseqGlosBtn')), sep: sep ? getComputedStyle(sep).display : null,
    bar: ve(q('#hseqBar')), barTxt: b ? b.textContent.trim() : '', barKey: b ? b.getAttribute('data-i18n') : '',
    fab: ve(q('#gestFab')), conGest: q('#portalDash').classList.contains('con-gest-fab'), conBar: q('#portalDash').classList.contains('con-hseq-bar'),
    casos: titulos.some(x => x.indexOf(t('casos_odoo_titulo')) === 0),
    demoDesc: [...document.querySelectorAll('#dashBody .demo-desc')].map(d => ({ txt: d.textContent.trim(), alto: d.getBoundingClientRect().height,
      letra: parseFloat(getComputedStyle(d.querySelector('.dd-t') || d).fontSize), viejos: d.querySelectorAll('.dd-d, .dd-n').length }))
  };
}
/* Los gráficos que se ven enteros en la primera pantalla de `#dashScroll`, sin desplazar, y a cuántos px de su borde de arriba
   empieza el primer pilar. */
function p442PrimeraPantalla() {
  const sc = document.getElementById('dashScroll'); sc.scrollTop = 0; void document.body.offsetWidth;
  const S = sc.getBoundingClientRect(), abajo = Math.min(S.bottom, innerHeight);
  const graf = [...sc.querySelectorAll('svg.spark, .kpi-arco svg')].filter(s => { const r = s.getBoundingClientRect();
    return r.width > 1 && r.height > 1 && r.top >= S.top - 1 && r.bottom <= abajo + 1; }).length;
  const pil = sc.querySelector('#dsec-inicio .hsi-pilar');
  return { graficos: graf, pilar: pil ? Math.round(pil.getBoundingClientRect().top - S.top) : null, alto: Math.round(abajo - S.top) };
}
/* La zona de abajo (R24): los hijos de `#portalDash` que flotan (posición absoluta o fija), a la vista, con sus cajas. */
function p442Flotantes() {
  const pd = document.getElementById('portalDash');
  return [...pd.children].filter(el => { const cs = getComputedStyle(el); return /^(absolute|fixed)$/.test(cs.position) && p418pVisible(el) &&
    el.getBoundingClientRect().bottom > innerHeight - 260; }).map(el => { const r = el.getBoundingClientRect();
    return { id: el.id || el.className, l: r.left, r: r.right, t: r.top, b: r.bottom }; });
}
const p442Cruce = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
/* La primera persona del panel, para entrar a su ficha como la persona lo hace (`dashGoPerson`, el toque de la lista). */
const p442Persona = () => { const r = (DASH.registros || []).find(x => x.persona); return r ? r.persona : null; };

/* ── 1 · El servicio médico tiene inicio, arriba de todo ─────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K04 · el servicio médico abre con su inicio arriba; «Pendientes de revisión» y la actividad, debajo (D2); con una persona elegida, su ficha como siempre', () => {
  /* R19 · el inicio lo concede `dashTabsFor` (K04: la vista `medico`, salvo una cuenta de empleado) y lo deja `dashOrderedTabs`
     mientras no haya una persona elegida; el orden del cuerpo lo pone `renderDash`. La cuenta combinada sigue abriendo en `aptitud`
     (`tabs[0]`): `renderAptitud` repinta las anotaciones que llegan sólo con `DASH.tab === 'aptitud'` (R25). */
  if (p442Saltea()) return;
  P442_MEDICO.forEach(k => {
    const fam = P442_FAM[k], q = fam.q;
    const r = p442Pintar(fam, {}, () => {
      const a = p442Leer(), n = p442Persona();
      if (n) dashGoPerson(n);
      return { a: a, p: p442Leer(), persona: n, combinada: !!DASH.combinada };
    });
    PRUEBAS.igual(r.a.vista, 'medico', 'guarda: ' + q + ' es el servicio médico');
    PRUEBAS.igual(r.a.secs[0], 'inicio', '🔴 ' + q + ': la primera sección es el inicio · ' + r.a.secs.join(' · '));
    PRUEBAS.cierto(r.a.ordenIniPendMov, '🔴 ' + q + ': el inicio, después «Pendientes de revisión» (si hay) y después «Actividad reciente» (D2)');
    PRUEBAS.cierto(r.a.movAntesDelResto, q + ': y la actividad sigue arriba de las demás secciones');
    if (r.combinada) PRUEBAS.igual(r.a.tab, 'aptitud', 'R25 · ' + q + ': la cuenta combinada sigue abriendo en `aptitud` (`tabs[0]`)');
    PRUEBAS.cierto(!!r.persona, 'guarda: ' + q + ' tiene a alguien en sus registros');
    PRUEBAS.falso(r.p.secs.indexOf('inicio') >= 0, '🔴 ' + q + ': con una persona elegida no hay inicio: la pantalla es su ficha · ' + r.p.secs.join(' · '));
    PRUEBAS.igual([r.p.franja, r.p.bar, r.p.fab], [false, false, true], q + ': y sin inicio no van la franja ni la botonera; vuelve el botón de gestiones');
    PRUEBAS.cierto(r.p.movArribaDeTodo, q + ': y la actividad vuelve arriba de todo, como sin inicio');
  });
  /* DISCRIMINADOR · sin la línea de `dashTabsFor`, el servicio médico abre como antes: sin inicio y con el flotante. */
  const mal = p442Sab(P442_SIN_INICIO[0], P442_SIN_INICIO[1], () => p442Pintar(P442_FAM.demo, {}, p442Leer));
  PRUEBAS.falso(mal.secs.indexOf('inicio') >= 0, 'DISCRIMINADOR · sin la línea de `dashTabsFor` no hay inicio · ' + mal.secs.join(' · '));
  PRUEBAS.igual([mal.bar, mal.fab], [false, true], 'DISCRIMINADOR · y vuelve el flotante de gestiones, sin la botonera');
});

/* ── 2 · Una sola derivación (R21) ──────────────────────────────────────────────────────────────────────────────── */
/* La demostración con dos personas para revisar: a la primera, tres tests seguidos con somnolencia 9 (patrón sostenido, «repetido»,
   `aptPersistencia`); a la segunda, dos (pendiente, sin patrón). Son copias de una fila suya, con la fecha de hoy y de los días
   anteriores. La demostración del CH de prueba trae un test por persona y nadie para revisar. */
function p442ConPendientes(pl) {
  const regs = pl.registros || [], nombres = [...new Set(regs.filter(r => r.persona).map(r => r.persona))];
  [[nombres[0], 3], [nombres[1], 2]].forEach(([n, k]) => {
    const base = regs.find(r => r.persona === n);
    for (let i = 0; i < k; i++) { const ts = Date.now() - i * 86400000;
      regs.push(Object.assign({}, base, { fecha: new Date(ts).toISOString().slice(0, 10), ts: (typeof base.ts === 'number') ? ts : new Date(ts).toISOString(), kss: 9 })); }
  });
  return pl;
}
PRUEBAS.caso('🔴 K04 · R21 · los números del inicio son los de «Resumen» y los de «Pendientes de revisión», en las tres familias y con pendientes', () => {
  /* Cada tarjeta del inicio es la de «Resumen» (`dashKpiCard`, las mismas filas y el mismo período anterior); el estado cuenta con
     `dashPendientesRevision`, la misma lista del bloque; el renglón, con las filas de `dashFiltered`. Se compara lo que se VE. */
  if (p442Saltea()) return;
  let conPend = 0, conSost = 0, metricas = 0;
  const leer = () => { const l = p442Leer(); l.personas = new Set(dashFiltered().filter(x => x.persona).map(x => x.persona)).size; l.filas = dashFiltered().length; return l; };
  const pend = () => p418pPanel('medico', { ancho: 375, alto: 812, transformar: p442ConPendientes }, leer);
  const FAMS = P442_MEDICO.map(k => [P442_FAM[k].q, () => p442Pintar(P442_FAM[k], {}, leer)]).concat([['demo · Servicio médico, con dos para revisar', pend]]);
  FAMS.forEach(([q, pintar]) => {
    const r = pintar();
    const ms = Object.keys(r.ini);
    metricas += ms.length;
    PRUEBAS.alMenos(ms.length, 3, 'guarda: ' + q + ' pinta tarjetas en el inicio · ' + ms.join(','));
    ms.forEach(m => PRUEBAS.igual([r.ini[m].kv, r.ini[m].trend, r.ini[m].conf, r.ini[m].over], [r.res[m].kv, r.res[m].trend, r.res[m].conf, r.res[m].over],
      '🔴 R21 · ' + q + ' · ' + m + ': el número, la flecha, los poco confiables y el rojo son los de «Resumen»'));
    const n = r.pendN, mm = r.pendM;
    if (n > 0) conPend++;
    if (mm > 0) conSost++;
    PRUEBAS.igual(r.palabra, n ? t(n === 1 ? 'ini_med_est_1' : 'ini_med_est_n', { n: n }) : t('ini_med_est_ok'),
      '🔴 R21 · ' + q + ': el estado dice los pendientes que lista «Pendientes de revisión» (' + n + ')');
    PRUEBAS.igual(r.sub, n ? t(mm > 0 ? 'ini_med_est_sub' : 'ini_med_est_sub_0', { m: mm }) : '', q + ': y los de patrón sostenido (' + mm + ')');
    PRUEBAS.igual(r.aria, t('hse_aria', { e: [r.palabra, r.sub].filter(Boolean).join(' · ') }), q + ': el lector de pantalla oye lo mismo');
    PRUEBAS.igual(p442Num(r.resSub, /(\d+)/), r.filas, 'guarda: ' + q + ': «Resumen» cuenta las filas del período');
    PRUEBAS.igual(r.cab, t('ini_med_cab', { r: r.filas, ur: t(r.filas === 1 ? 'n_registro' : 'n_registros'), p: r.personas,
      up: t(r.personas === 1 ? 'n_persona' : 'n_personas') }), '🔴 R21 · ' + q + ': el renglón cuenta las mismas filas que «Resumen» y sus personas');
  });
  PRUEBAS.alMenos(conPend, 1, 'guarda: al menos una familia con pendientes, para comparar el estado en rojo · ' + conPend);
  PRUEBAS.alMenos(conSost, 1, 'guarda: y con patrón sostenido · ' + conSost);
  const dos = pend();
  PRUEBAS.igual([dos.pendN, dos.pendM, dos.palabra, dos.sub], [2, 1, t('ini_med_est_n', { n: 2 }), t('ini_med_est_sub', { m: 1 })],
    '🔴 con dos para revisar y una con patrón sostenido: «' + dos.palabra + '» · «' + dos.sub + '»');
  PRUEBAS.alMenos(metricas, 12, 'guarda: tarjetas comparadas · ' + metricas);
  /* DISCRIMINADORES · el estado contando otra cosa, y una tarjeta del inicio con otras filas. */
  const malE = p442Sab('inicioMedicoCuenta', [['n: pend.length', 'n: gente.length']], pend);
  PRUEBAS.cierto(malE.palabra !== (malE.pendN ? t(malE.pendN === 1 ? 'ini_med_est_1' : 'ini_med_est_n', { n: malE.pendN }) : t('ini_med_est_ok')),
    'DISCRIMINADOR · contando a toda la gente, el estado deja de decir lo que lista el bloque · «' + malE.palabra + '» con ' + malE.pendN + ' pendientes');
  const malT = p442Sab('inicioMedicoHtml', [['dashKpiCard(rows, m, prev,', 'dashKpiCard(rows.filter((x, i) => i % 2), m, prev,']], pend);
  PRUEBAS.cierto(Object.keys(malT.ini).some(m => malT.ini[m].kv !== malT.res[m].kv), 'DISCRIMINADOR · con otras filas, alguna tarjeta del inicio no dice lo de «Resumen»');
});

/* ── 3 · Gráficos en el primer pantallazo ───────────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K04 · H2 · el servicio médico tiene gráficos en la primera pantalla, a 375 y a 1366 (antes, ninguno)', () => {
  /* primer-vistazo.md, H2: fuera de HSEQ ningún panel abría con un gráfico; el médico, a 375, tenía sus tarjetas a 1.212 px. */
  if (p442Saltea()) return;
  const out = [];
  [['demo', 375, 812], ['cuenta', 375, 812], ['demo', 1366, 768], ['cuenta', 1366, 768]].forEach(([k, w, h]) => {
    const r = p442Pintar(P442_FAM[k], { ancho: w, alto: h }, p442PrimeraPantalla);
    out.push(k + '@' + w + ': ' + r.graficos + ' gráficos, el primer pilar a ' + r.pilar + ' px (de ' + r.alto + ')');
    PRUEBAS.alMenos(r.graficos, 3, '🔴 ' + P442_FAM[k].q + ' a ' + w + ': por lo menos los tres arcos del primer pilar, enteros, sin desplazar · ' + r.graficos);
    PRUEBAS.cierto(r.pilar != null && r.pilar < r.alto / 2, '🔴 ' + P442_FAM[k].q + ' a ' + w + ': el primer pilar empieza en la mitad de arriba · ' + r.pilar + ' de ' + r.alto + ' px');
  });
  PRUEBAS.cierto(true, 'medido · ' + out.join(' · '));
  /* DISCRIMINADOR · sin la línea de `dashTabsFor` (sin inicio) la medida baja: lo que cuenta es lo que el inicio pone arriba. */
  ['demo', 'cuenta'].forEach(k => {
    const bien = p442Pintar(P442_FAM[k], {}, p442PrimeraPantalla);
    const mal = p442Sab(P442_SIN_INICIO[0], P442_SIN_INICIO[1], () => p442Pintar(P442_FAM[k], {}, p442PrimeraPantalla));
    PRUEBAS.cierto(mal.graficos < bien.graficos && mal.pilar == null, 'DISCRIMINADOR · ' + P442_FAM[k].q + ' a 375 sin inicio: ' + mal.graficos +
      ' gráficos en la primera pantalla, contra ' + bien.graficos + ' con él');
  });
});

/* ── 4 · Una sola zona abajo ────────────────────────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K04 · H9 · una sola zona abajo: la botonera reemplaza al flotante de gestiones, nada se pisa (320 y 375, Normal y «Muy grande») y su ⓘ dice lo que decía el flotante', () => {
  /* R19 · `dashUpdateGestFab` esconde el flotante con el inicio a la vista (`inicioPanelRol`) y `dashUpdateHseqUI` muestra la
     botonera con el botón del rol (`inicioPanelBarRotulo`). R24 · inventario: los hijos de `#portalDash` que flotan, por familia. */
  if (p442Saltea()) return;
  P442_MEDICO.forEach(k => {
    const fam = P442_FAM[k], q = fam.q;
    [[375, 812, 1], [375, 812, 3], [320, 693, 1], [320, 693, 3]].forEach(([w, h, n]) => {
      const r = p442Pintar(fam, { ancho: w, alto: h, nivel: n }, () => {
        const l = p442Leer(), fl = p442Flotantes(), b = document.querySelector('#hseqBar .hseq-bar-sem'), cs = getComputedStyle(b);
        const pisan = [];
        for (let i = 0; i < fl.length; i++) for (let j = i + 1; j < fl.length; j++) if (p442Cruce(fl[i], fl[j]) > 0.5) pisan.push(fl[i].id + ' × ' + fl[j].id);
        const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.25;
        return { l: l, ids: fl.map(f => f.id), pisan: pisan,
                 renglones: Math.round((b.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)) / lh),
                 corta: b.scrollWidth > b.clientWidth + 1 || cs.textOverflow === 'ellipsis', letra: parseFloat(cs.fontSize) };
      });
      const qq = q + ' a ' + w + ' con letra ' + n;
      PRUEBAS.igual([r.l.bar, r.l.fab, r.l.conGest, r.l.conBar], [true, false, false, true], '🔴 ' + qq + ': la botonera, sin el flotante de gestiones');
      PRUEBAS.igual([r.l.barTxt, r.l.barKey], [t('gest_abrir'), 'gest_abrir'], qq + ': el botón del medio abre las gestiones, con su clave');
      PRUEBAS.igual([r.l.franja, r.l.estadoVe, r.l.glos, r.l.sep], [true, true, false, 'none'], qq + ': la franja con el estado, sin el glosario (va en el ☰) ni su separador');
      PRUEBAS.igual(r.pisan, [], '🔴 R24 · ' + qq + ': ningún flotante pisa a otro · ' + r.ids.join(', '));
      PRUEBAS.cierto(!r.corta && r.letra >= 11.95, qq + ': el botón del medio no se corta y su letra es de 12 px o más · ' + r.renglones + ' renglón(es)');
      if (w === 320 && n === 1) PRUEBAS.comoMucho(r.renglones, 2, 'PV-H9 · ' + qq + ': el botón del medio entra en dos renglones como mucho · ' + r.renglones);
    });
  });
  /* R24 · EL MARGEN DE ABAJO CONTRA EL FLOTANTE CHICO. Con la botonera a todo el ancho (menos de 520 px), el ⌂ del administrador (en el
     visor) y el ojo de la demostración suben por encima de ella. Al final del desplazamiento, lo último del panel queda a `reserva` px
     del borde de abajo, y el flotante empieza a `necesita`: tiene que entrar. Lo resuelve la regla de K04 sobre `.dash-scroll` con
     `con-hseq-bar` y `con-adm-fab` o `con-demo-fab`; antes, el margen era el de la botonera sola, y el ⌂ del visor del médico tapaba
     4 px del botón «Ver quiénes» del ciclo a 320 (medido con `K04-instrumento/medir/bajo-flotante.js`).
     El ojo lo enciende `demoPintarBarra` sólo con `DEMO_PAYLOAD`, que la entrada real (`portalVerDemo`) guarda ANTES de `onDashData`;
     `p418pPanel` no lo guarda, así que acá se guarda igual que ahí y se devuelve al terminar. */
  const reservaChico = () => { const sc = document.getElementById('dashScroll'), chico = ['admFab', 'demoFab'].map(id => document.getElementById(id)).find(p418pVisible);
    return { chico: chico ? chico.id : null, reserva: Math.round(parseFloat(getComputedStyle(sc).paddingBottom)),
      necesita: chico ? Math.round(sc.getBoundingClientRect().bottom - chico.getBoundingClientRect().top) : null }; };
  const conOjo = (vista, o, fn) => {
    let antes; try { antes = DEMO_PAYLOAD; } catch (e) {}
    try {
      return p418pPanel(vista, Object.assign({}, o, { transformar: p => { DEMO_PAYLOAD = { d: p, params: { action: 'demo' }, scope: 'Empresa Demo', lang: idiomaActual() }; return p; } }), fn);
    } finally { try { DEMO_PAYLOAD = antes; demoPintarBarra(); } catch (e) {} }
  };
  const VISOR_HSEQ = { q: 'visor · HSEQ', x: () => ({ d: p440cCaminos()['visor · HSEQ'], label: 'Empresa Demo',
    params: Object.assign({}, P442_ADMIN, { verVista: 'hseq' }), vista: 'hseq' }) };
  const CHICO = { 'visor · Servicio médico': (o, fn) => p442Pintar(P442_FAM.visor, o, fn), 'demo · Servicio médico': (o, fn) => conOjo('medico', o, fn),
                  'visor · HSEQ': (o, fn) => p442Pintar(VISOR_HSEQ, o, fn), 'demo · HSEQ': (o, fn) => conOjo('hseqPanel', o, fn) };   // 'hseq' a secas es Dirección (`demoVistaReal`)
  Object.keys(CHICO).forEach(q => [[375, 812, 1], [375, 812, 3], [320, 693, 1], [320, 693, 3]].forEach(([w, h, n]) => {
    const rc = CHICO[q]({ ancho: w, alto: h, nivel: n }, reservaChico), qq = q + ' a ' + w + ' con letra ' + n;
    PRUEBAS.cierto(!!rc.chico, 'guarda: ' + qq + ': el flotante chico a la vista · ' + rc.chico);
    PRUEBAS.cierto(rc.chico && rc.reserva >= rc.necesita, '🔴 R24 · ' + qq + ': lo último del panel queda arriba del ' + rc.chico + ', que sube por encima de la botonera · ' +
      rc.reserva + ' px de margen, ' + rc.necesita + ' hasta el flotante');
  }));
  /* La guía ⓘ y el botón del medio, en la cuenta (traspaso apagado) y en la demostración (no se menciona). */
  ['cuenta', 'demo'].forEach(k => {
    const fam = P442_FAM[k], q = fam.q;
    const push = window.navPush;
    const r = p442Pintar(fam, {}, () => {
      hseqGuiaToggle();
      const g = document.getElementById('hseqGuiaTexto'), guia = g.textContent, abierta = !document.getElementById('hseqGuia').hidden;
      const cuenta = gestFabCuentaTexto();   // lo que dice ahora: abrir las gestiones de la demostración siembra las suyas
      hseqGuiaCerrar();
      let gest = false;
      try { window.navPush = () => {}; document.querySelector('#hseqBar .hseq-bar-sem').click(); gest = document.getElementById('gestionesOverlay').classList.contains('show'); }
      finally { try { closeGestiones(); } catch (e) {} window.navPush = push; }
      return { guia: guia, abierta: abierta, gest: gest, casos: p442Leer().casos, apagado: casosOdooApagado(), cuenta: cuenta };
    });
    const plano = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; };
    PRUEBAS.cierto(r.abierta, 'guarda: ' + q + ': la ⓘ abre la guía');
    PRUEBAS.cierto(r.guia.indexOf(plano(t('ini_med_guia', { d: dashSerieTopeDiario() })).slice(0, 60)) >= 0, '🔴 R5 · ' + q + ': la guía es la del servicio médico');
    PRUEBAS.cierto(r.guia.indexOf(t('gest_realizadas')) >= 0 && r.guia.indexOf(r.cuenta) >= 0 && r.guia.indexOf(t('gest_fab_sub')) >= 0,
      '🔴 ' + q + ': y dice lo que decía el ⓘ del flotante: qué son las gestiones y cuántas hay («' + r.cuenta + '»)');
    PRUEBAS.cierto(r.gest, '🔴 ' + q + ': el botón del medio abre el panel de gestiones');
    if (k === 'cuenta') PRUEBAS.cierto(r.apagado, 'guarda: en la cuenta del CH de prueba el traspaso está apagado, como viene de fábrica (`CASOS_ODOO_DEFAULTS`)');
    PRUEBAS.falso(r.casos, '🔴 H10 · ' + q + ': «Casos para atención interna» ' + (r.apagado ? 'apagado' : 'en la demostración') + ' no ocupa el panel');
    PRUEBAS.igual(r.guia.indexOf(plano(t('casos_odoo_off_1')).slice(0, 50)) >= 0, r.apagado,
      q + ': su explicación va en la guía sólo cuando el bloque saldría con el traspaso apagado (' + (r.apagado ? 'la cuenta' : 'la demostración no lo mostraba') + ')');
  });
  /* DISCRIMINADORES · el flotante sin la condición nueva (dos zonas), el bloque de casos sin la salida nueva, y el flotante del
     administrador sin subir por encima de la botonera. */
  const dos = p442Sab('dashUpdateGestFab', [[' || inicioPanelRol()', '']], () => p442Pintar(P442_FAM.visor, {}, p442Leer));
  PRUEBAS.igual([dos.bar, dos.fab], [true, true], 'DISCRIMINADOR · sin la condición de `dashUpdateGestFab`, el flotante y la botonera a la vez: dos zonas');
  const casos = p442Sab('casosOdooBloque', [["if (casosOdooApagado()) return '';", ';']], () => p442Pintar(P442_FAM.cuenta, {}, p442Leer));
  PRUEBAS.cierto(casos.casos, 'DISCRIMINADOR · sin la salida de `casosOdooBloque`, el bloque apagado vuelve al panel');
  const baja = p442Pintar(P442_FAM.visor, { sabotaje: '#portalDash.con-hseq-bar .adm-fab { bottom: 1.1rem !important; }' }, () => {
    const fl = p442Flotantes(); let x = 0; for (let i = 0; i < fl.length; i++) for (let j = i + 1; j < fl.length; j++) x += p442Cruce(fl[i], fl[j]); return x; });
  PRUEBAS.cierto(baja > 0.5, 'DISCRIMINADOR · con el flotante del administrador abajo de todo, pisa la botonera · ' + Math.round(baja) + ' px²');
  const VIEJO = '#portalDash.con-hseq-bar.con-adm-fab .dash-scroll, #portalDash.con-hseq-bar.con-demo-fab .dash-scroll { padding-bottom: max(6.4rem, calc(var(--hseq-bar-alto, 46px) + 2.6rem)) !important; }';
  [['visor · Servicio médico', 320, 693, 1], ['demo · HSEQ', 375, 812, 3]].forEach(([q, w, h, n]) => {
    const corto = CHICO[q]({ ancho: w, alto: h, nivel: n, sabotaje: VIEJO }, reservaChico);
    PRUEBAS.cierto(corto.chico && corto.reserva < corto.necesita, 'DISCRIMINADOR · ' + q + ' a ' + w + ' con letra ' + n + ': con el margen de la botonera sola, el ' +
      corto.chico + ' queda encima de lo último · ' + corto.reserva + ' px de ' + corto.necesita);
  });
});

/* ── 5 · HSEQ no cambia ────────────────────────────────────────────────────────────────────────────────────────── */
/* El inicio de HSEQ como lo armaba la 7.88, con SUS pilares escritos acá (no `hseqPilares`): el patrón contra el que se compara. */
function p442HseqInicioViejo() {
  const PIL = [
    { t: 'hsi_p1', ms: ['fatiga', 'kss', 'cansancio'], op: { arco: true, semaforo: true, sparkSinRef: true, desc: true, sinRef: true } },
    { t: 'hsi_p2', ms: ['estres', 'ansiedad', 'depresion'], op: { semaforo: true } },
    { t: 'hsi_p3', ms: ['gastro'], op: { semaforo: true, sparkAlto: true, titulo: 'hsi_gastro' } }
  ];
  const M = hseqTotalesMarco();
  if (M.error) return '<div class="hsi">' + dashWarn(esc(M.error)) + '</div>';
  if (M.rango) return '<div class="hsi"><div class="hs-aviso-est">' + esc(t('hst_rango')) + '</div></div>';
  const personas = hseqPersonasTexto(M);
  return '<div class="hsi">' +
    (personas ? '<div class="hsi-personas">' + esc(personas) + '</div>' : '') +
    '<div class="hsi-cab">' + esc(M.nombre) + '</div>' +
    (M.filtro ? '<div class="hs-aviso-est">' + esc(t('hst_filtro')) + '</div>' : '') + M.aviso +
    hseqCausaHtml(M.causa, M.piso, true) +
    PIL.map(p => '<div class="hsi-pilar" data-pilar="' + p.t + '">' +
      '<div class="hsi-pt">' + esc(t(p.t)) + '</div>' +
      '<div class="hsi-fila' + (p.ms.length === 1 ? ' hsi-fila-1' : '') + '">' +
        p.ms.map(m => dashKpiCardTotal(m, M.met[m], M.prev[m], M.piso, p.op)).join('') +
      '</div></div>').join('') +
    '<div class="kfresco">' + esc(M.corte) + '</div>' +
  '</div>';
}
PRUEBAS.caso('🔒 K04 · el inicio de HSEQ no cambia con el componente común: la misma salida que la 7.88, la misma botonera y la misma guía', () => {
  if (p442Saltea()) return;
  const D = p309Datos(); if (D.faltan) { PRUEBAS.igual(D.faltan, [], 'guarda: el mundo de P308'); return; }
  /* Por `p442Pintar` (el panel a la vista: lo que se ve se lee con `checkVisibility`). «Mes», tocando su chip como la persona. */
  const foto = chip => () => {
    if (chip) { const c = document.querySelector('#dashFilters .pchip[onclick*="dashSetPeriod(\'' + chip + '\')"]');
      if (!c) throw new Error('p442: no está el chip del período ' + chip); c.click(); }
    const l = p442Leer(); hseqGuiaToggle(); const guia = document.getElementById('hseqGuiaTexto').innerHTML; hseqGuiaCerrar();
    return { ahora: renderHseqInicio(), viejo: p442HseqInicioViejo(), l: l, guia: guia, periodo: DASH.f.period,
             guiaVieja: t('hsi_guia', { n: hseqPiso(), u: hseqUmbralEstado(), c: dashCoberturaMinima() }) }; };
  [null, 'mes'].forEach(f => {
    const r = p442Pintar(P442_FAM.hseq, {}, foto(f)), q = 'HSEQ' + (f ? ' con «Mes»' : ', como abre');
    if (f) PRUEBAS.igual(r.periodo, f, 'guarda: ' + q + ' quedó elegido');
    PRUEBAS.cierto(r.ahora.length > 500, 'guarda: ' + q + ' pinta su inicio · ' + r.ahora.length);
    PRUEBAS.igual(r.ahora, r.viejo, '🔒 ' + q + ': `renderHseqInicio` da lo mismo que la 7.88');
    PRUEBAS.igual([r.l.bar, r.l.barTxt, r.l.barKey, r.l.glos, r.l.fab], [true, t('hsi_ver_semana'), 'hsi_ver_semana', true, false],
      '🔒 ' + q + ': la botonera con «Ver reporte semanal», el glosario en la franja y sin flotante de gestiones');
    PRUEBAS.cierto(r.l.sep && r.l.sep !== 'none', q + ': el separador de la franja sigue');
    PRUEBAS.igual(r.guia, r.guiaVieja, '🔒 ' + q + ': la guía ⓘ es la de siempre');
  });
  /* DISCRIMINADOR · tocar `hseqPilares` (el orden del primer pilar) cambia el inicio de HSEQ: el patrón, escrito acá, ya no coincide. */
  const mal = p442Sab('hseqPilares', [["ms: ['fatiga', 'kss', 'cansancio']", "ms: ['fatiga', 'cansancio', 'kss']"]], () => p442Pintar(P442_FAM.hseq, {}, foto(null)));
  PRUEBAS.cierto(mal.ahora !== mal.viejo, 'DISCRIMINADOR · con `hseqPilares` tocado, el inicio de HSEQ ya no es el de la 7.88');
});

/* ── 6 · La tendencia por semana en la tarjeta ancha ─────────────────────────────────────────────────────────── */
/* Lo que se dibuja de la línea de la tarjeta, en px: cuántos px de ancho le tocan a cada tramo y qué tan gruesa sale la línea en el
   tramo más empinado (el trazo de 1,6 se estira con el dibujo, que con `preserveAspectRatio="none"` se estira sólo de costado; con
   `vector-effect: non-scaling-stroke` no se estira y mide 1,6 a cualquier ancho). */
function p442Trazo(k) {
  const sp = k && k.querySelector('svg.spark'), p = sp && sp.querySelector('path[fill="none"]');
  if (!p) return null;
  const m = sp.getScreenCTM(), sx = Math.hypot(m.a, m.b), sy = Math.hypot(m.c, m.d), w = 1.6;
  const fijo = p.getAttribute('vector-effect') === 'non-scaling-stroke' || getComputedStyle(p).vectorEffect === 'non-scaling-stroke';
  const pts = (p.getAttribute('d').match(/[ML]\s*[-\d.]+\s+[-\d.]+/g) || []).map(s => s.slice(1).trim().split(/\s+/).map(Number));
  let grueso = 0;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1], L = Math.hypot(dx, dy) || 1;
    const hx = -dy / L * w / 2, hy = dx / L * w / 2, X = dx * sx, Y = dy * sy, LL = Math.hypot(X, Y) || 1;
    grueso = Math.max(grueso, 2 * Math.abs(hx * sx * (-Y / LL) + hy * sy * (X / LL)));
  }
  return { puntos: pts.length, pxTramo: pts.length > 1 ? sp.getBoundingClientRect().width / (pts.length - 1) : 0,
    grueso: fijo ? w : +grueso.toFixed(2), fijo: fijo, ancho: Math.round(sp.getBoundingClientRect().width) };
}
/* Las mismas filas de la demostración, con las fechas repartidas en `n` días seguidos hasta hoy (como `p418pMeses`, que las reparte
   cada seis días y deja 15 fechas: casi una por semana, y ahí la diaria y la semanal se parecen). */
function p442Dias(n) {
  return pl => { const hoy = Date.now();
    (pl.registros || []).forEach((r, i) => { const dd = new Date(hoy - (i % n) * 86400000);
      if (r.fecha) r.fecha = dd.toISOString().slice(0, 10);
      if (r.ts != null) r.ts = (typeof r.ts === 'number') ? dd.getTime() : dd.toISOString(); });
    return pl; };
}
PRUEBAS.caso('🔴 K04 · PV-H14 · la tarjeta ancha del inicio va por semana cuando hay más de 14 días, y ninguna línea del inicio se estira con el ancho; «Resumen» sigue igual; medido a 1366', () => {
  /* R19 · lo decide `dashKpiCard` con `op.porSemana`, que `inicioMedicoHtml` pone sólo en la tarjeta ancha (`sparkAlto`). El
     tope es `dashSerieTopeDiario`. Las semanas se cuentan acá aparte (de lunes a domingo), no con `dashSerieSemanal`.
     El grosor lo da `op.trazoFijo` (`inicioMedicoHtml` → `dashKpiCardHtml` → `dashSpark`), en todas las tarjetas del inicio. */
  if (p442Saltea()) return;
  const lunes = f => { const x = String(f).slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!x) return null;
    const d = new Date(Date.UTC(+x[1], +x[2] - 1, +x[3])); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
  const medir = (transformar) => p418pPanel('medico', { ancho: 1366, alto: 768, nivel: 1, transformar: transformar }, () => {
    const filas = dashFiltered().filter(x => x.gastro != null && x.fecha);
    const ini = document.querySelector('#dsec-inicio .kpi[data-m="gastro"]'), res = document.querySelector('#dsec-resumen .kpi[data-m="gastro"]');
    return { dias: new Set(filas.map(x => String(x.fecha).slice(0, 10))).size, semanas: new Set(filas.map(x => lunes(x.fecha)).filter(Boolean)).size,
      ini: ini && p442Tarjeta(ini), res: res && p442Tarjeta(res), trazo: p442Trazo(ini),
      lineasIni: [...document.querySelectorAll('#dsec-inicio .kpi[data-m]')].map(p442Trazo).filter(Boolean),
      lineasRes: [...document.querySelectorAll('#dsec-resumen .kpi[data-m]')].map(p442Trazo).filter(Boolean),
      otras: [...document.querySelectorAll('#dsec-inicio .kpi[data-m]:not([data-m="gastro"]) .kpi-serie')].length };
  });
  const muchos = medir(p442Dias(42));
  PRUEBAS.cierto(muchos.dias > dashSerieTopeDiario(), 'guarda: con las fechas repartidas en seis semanas hay más de 14 días · ' + muchos.dias);
  PRUEBAS.cierto(muchos.ini && muchos.ini.semanal, '🔴 con ' + muchos.dias + ' días, la tarjeta ancha del inicio dice «' + t('kpi_serie_semanal') + '»');
  PRUEBAS.igual(muchos.ini && muchos.ini.puntos, muchos.semanas, '🔴 y dibuja un punto por semana (' + muchos.semanas + ')');
  PRUEBAS.igual([muchos.res && muchos.res.puntos, muchos.res && muchos.res.semanal], [muchos.dias, false], '«Resumen» sigue con un punto por día, sin el rótulo');
  PRUEBAS.igual(muchos.otras, 0, 'las otras tarjetas del inicio siguen por día');
  PRUEBAS.igual(muchos.ini.kv, muchos.res.kv, 'R21 · el promedio es el mismo: cambia la línea, no el número');
  const pocos = medir(p442Dias(10));
  PRUEBAS.comoMucho(pocos.dias, dashSerieTopeDiario(), 'guarda: con las fechas en diez días · ' + pocos.dias);
  PRUEBAS.igual([pocos.ini && pocos.ini.semanal, pocos.ini && pocos.ini.puntos], [false, pocos.dias], 'con 14 días o menos, la tarjeta ancha sigue por día, sin rótulo');
  /* DISCRIMINADOR y medida · la misma tarjeta, por día (el tope fuera de alcance): más tramos, más angostos y más gruesos. */
  const diaria = p442Sab('dashSerieTopeDiario', [['return 14;', 'return 9999;']], () => medir(p442Dias(42)));
  PRUEBAS.falso(diaria.ini.semanal, 'DISCRIMINADOR · con el tope fuera de alcance, la tarjeta ancha va por día');
  PRUEBAS.cierto(muchos.trazo.pxTramo > 2 * diaria.trazo.pxTramo,
    '🔴 a 1366, por semana: ' + Math.round(muchos.trazo.pxTramo) + ' px por tramo; por día: ' + Math.round(diaria.trazo.pxTramo) + ' px');
  /* El grosor: todas las líneas del inicio, de 1,6 px a 1366; las de «Resumen», como estaban (sin `vector-effect`). */
  PRUEBAS.alMenos(muchos.lineasIni.length, 6, 'guarda: se midieron las líneas del inicio · ' + muchos.lineasIni.length);
  PRUEBAS.igual(muchos.lineasIni.filter(x => !x.fijo || x.grueso > 1.61).map(x => x.ancho + ' px: ' + x.grueso), [],
    '🔴 a 1366, ninguna línea del inicio pasa de 1,6 px · anchos ' + [...new Set(muchos.lineasIni.map(x => x.ancho))].join(', '));
  PRUEBAS.alMenos(muchos.lineasRes.length, 6, 'guarda: y las de «Resumen» · ' + muchos.lineasRes.length);
  PRUEBAS.igual(muchos.lineasRes.filter(x => x.fijo).length, 0, '«Resumen» dibuja su línea como antes');
  const estirada = p442Sab('inicioMedicoHtml', [['{ trazoFijo: true }', '{ trazoFijo: false }']], () => medir(p442Dias(42)));
  const peor = Math.max.apply(null, estirada.lineasIni.map(x => x.grueso));
  PRUEBAS.cierto(peor > 2, 'DISCRIMINADOR · sin `trazoFijo`, las líneas del inicio se estiran con el ancho: hasta ' + peor + ' px a 1366');
});

/* ── 7 · Las piezas para los inicios que vienen ─────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('⚠️ K04 · `dashArco` gana el tono ámbar y el formato del número sin cambiar el de siempre (para el supervisor y la persona)', () => {
  /* La 7.88, escrita acá: sin `op`, el arco tiene que salir igual. */
  const viejo = (a, ref, over) => { const r = 40, C = 2 * Math.PI * r, L = C * 0.75, frac = (a != null && ref) ? Math.max(0, Math.min(1, a / ref)) : 0;
    const trazo = (largo, color, clase) => '<circle class="' + clase + '" cx="50" cy="50" r="' + r + '" fill="none" stroke="' + color +
      '" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + largo.toFixed(2) + ' ' + C.toFixed(2) + '" transform="rotate(135 50 50)"/>';
    return '<div class="kpi-arco"><svg viewBox="0 0 100 100" aria-hidden="true">' + trazo(L, 'var(--linea)', 'kpi-arco-fondo') +
      (frac > 0 ? trazo(L * frac, over ? 'var(--sem-rojo-alt)' : 'var(--sem-verde-int)', 'kpi-arco-valor') : '') +
      '</svg><div class="kv">' + (a == null ? '—' : a.toFixed(1)) + '</div></div>'; };
  [[18, 36, false], [40, 36, true], [null, 36, false], [5, null, false]].forEach(x =>
    PRUEBAS.igual(dashArco.apply(null, x), viejo.apply(null, x), 'sin `op`, el arco de siempre · ' + JSON.stringify(x)));
  const caja = h => { const d = document.createElement('div'); d.innerHTML = h; return d; };
  const valor = h => (caja(h).querySelector('.kpi-arco-valor') || { getAttribute: () => null }).getAttribute('stroke');
  PRUEBAS.igual(valor(dashArco(18, 36, false, { tono: 'ambar' })), 'var(--sem-ambar-alt)', 'el tono ámbar, por token (R13)');
  PRUEBAS.igual(valor(dashArco(18, 36, false, { tono: 'rojo' })), 'var(--sem-rojo-alt)', 'y el rojo aunque no pase la referencia');
  PRUEBAS.igual(caja(dashArco(9, 12, false, { formato: a => a + ' de 12' })).querySelector('.kv').textContent, '9 de 12', 'el número del centro, con su formato');
  PRUEBAS.igual(caja(dashArco(9, 12, false, { formato: () => '<b>x</b>' })).querySelector('.kv').innerHTML, '&lt;b&gt;x&lt;/b&gt;', 'y escapado');
  const mal = p442Sab('dashArco', [['TONO[op.tono] || ', '']], () => valor(dashArco(18, 36, false, { tono: 'ambar' })));
  PRUEBAS.igual(mal, 'var(--sem-verde-int)', 'DISCRIMINADOR · sin leer `op.tono`, el arco vuelve al verde');
});

/* La 7.88 de `dashSpark` y de `dashKpiCardHtml`, copiadas acá tal cual (la segunda llama a la primera). R25: las dos las llaman
   «Resumen» (sin `op`), el inicio de HSEQ (con el `op` de sus pilares) y ahora el del médico. */
function p442ViejoSpark(vals, ref, op){
  op = op || {};
  const n = vals.length;
  if (n < 2) return '<div class="spark spark-vacia' + (op.alto ? ' spark-alta' : '') + '"></div>';
  const W = 100, H = op.alto ? 49 : 26, p = 3;
  const conRef = ref != null && !op.sinRef;
  const todos = conRef ? vals.concat([ref]) : vals;
  let min = Math.min.apply(null, todos), max = Math.max.apply(null, todos);
  if (max === min){ max = min + 1; }
  const x = i => p + (i / (n - 1)) * (W - p * 2);
  const y = v => H - p - ((v - min) / (max - min)) * (H - p * 2);
  const d = vals.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ');
  const area = d + ' L' + x(n-1).toFixed(1) + ' ' + (H - p) + ' L' + x(0).toFixed(1) + ' ' + (H - p) + ' Z';
  const sube = vals[n-1] > vals[0];
  const rojo = op.semaforo ? !!op.over : sube;
  const col = rojo ? 'var(--sem-rojo-alt)' : 'var(--sem-verde-int)';
  const refLn = conRef ? '<line x1="'+p+'" y1="'+y(ref).toFixed(1)+'" x2="'+(W-p)+'" y2="'+y(ref).toFixed(1)+
    '" stroke="var(--ch-ref)" stroke-width="1" stroke-dasharray="2 2"/>' : '';
  return '<svg class="spark' + (op.alto ? ' spark-alta' : '') + '" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
    '<path d="' + area + '" fill="' + col + '" opacity=".12"/>' + refLn +
    '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>' +
    '<line class="spark-fin" x1="' + x(n-1).toFixed(1) + '" y1="' + y(vals[n-1]).toFixed(1) + '" x2="' + x(n-1).toFixed(1) + '" y2="' + y(vals[n-1]).toFixed(1) +
    '" stroke="' + col + '" stroke-width="4.4" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>';
}
function p442ViejoKpiHtml(m, a, prev, serie, nMal, op){
  op = op || {};
  const ref = DASH.ref[m];
  const over = dashKpiSobreRef(a, ref);
  let html = '<div class="kpi ' + (over ? 'over' : '') + (op.arco ? ' kpi-con-arco' : '') + '" data-m="' + esc(m) + '">' +
    '<div class="km">' + esc(op.titulo ? t(op.titulo) : (METRIC_LABELS[m] || m)) + '</div>' +
    (op.arco ? dashArco(a, ref, over) : '<div class="kv">' + (a == null ? '—' : a.toFixed(1)) + '</div>');
  html += dashVariacionHtml(a, prev);
  html += p442ViejoSpark(serie || [], ref, { semaforo: !!op.semaforo, over: over, sinRef: !!op.sparkSinRef, alto: !!op.sparkAlto });
  if (op.desc) html += '<div class="kpi-desc">' + esc(t('hsi_d_' + m)) + '</div>';
  if (op.sinRef){ }
  else if (a != null && ref){
    const dif = Math.round(Math.abs(a / ref - 1) * 100);
    html += '<div class="kref">' +
      (dif === 0 ? esc(t('kpi_justo_ref', { r: ref }))
                 : esc(t(over ? 'kpi_sobre_ref' : 'kpi_bajo_ref', { p: dif, r: ref }))) + '</div>';
  } else {
    html += '<div class="kref">' + esc(t('kpi_sin_dato')) + '</div>';
  }
  if (nMal > 0){
    if (op.desc) html += '<div class="kpi-div"></div>';
    html += '<div class="kconf" title="' + esc(t('kpi_conf_ayuda')) + '">⚠ ' +
      esc(t(nMal === 1 ? 'kpi_conf_1' : 'kpi_conf_n', { n: nMal })) + '</div>';
  }
  return html + '</div>';
}
PRUEBAS.caso('🔒 K04 · la tarjeta y su línea salen igual que en la 7.88 para «Resumen» y para el inicio de HSEQ (lo nuevo sólo lo pide el médico)', () => {
  /* K04 agregó a `dashKpiCardHtml` el rótulo semanal (`op.serieSemanal`) y a `dashSpark` la línea fija (`op.trazoFijo`), y
     `dashKpiCard` pasó a recibir `op`. Sin esos dos, todo tiene que salir byte a byte como antes. Por el camino real: las filas,
     el período anterior y los `op` de los pilares de HSEQ (`hseqPilares`) del panel pintado. */
  if (p442Saltea()) return;
  const comparar = () => p442Pintar(P442_FAM.cuenta, {}, () => {
    const rows = dashFiltered(), prev = dashFilasPrevias(), ops = [undefined].concat(hseqPilares().map(p => p.op));
    let n = 0; const mal = [];
    (DASH.metrics || []).forEach(m => ops.forEach(op => {
      const a = dashAvg(rows, m), pr = (a != null && prev) ? dashAvg(prev, m) : null, se = dashSerieDiaria(rows, m), nm = dashPocoConfiables(rows, m);
      n++;
      if (dashKpiCardHtml(m, a, pr, se, nm, op) !== p442ViejoKpiHtml(m, a, pr, se, nm, op)) mal.push(m + (op ? ' con op' : ' sin op'));
      if (!op && dashKpiCard(rows, m, prev) !== p442ViejoKpiHtml(m, a, pr, se, nm)) mal.push(m + ' · dashKpiCard sin op');
    }));
    [[3, 5, 4, 6], [2, 2], [7], [], [1, 9, 2, 8, 3]].forEach(v => [null, 4, 10].forEach(ref =>
      [undefined, { semaforo: true, over: true, sinRef: true }, { semaforo: true, over: false, alto: true }, { alto: true, trazoFijo: false }].forEach(op => {
        n++; if (dashSpark(v, ref, op) !== p442ViejoSpark(v, ref, op)) mal.push('dashSpark ' + JSON.stringify([v, ref, op])); })));
    return { n, mal };
  });
  PRUEBAS.alMenos(comparar().n, 60, 'guarda: combinaciones comparadas');
  PRUEBAS.igual(comparar().mal, [], '🔒 sin `serieSemanal` ni `trazoFijo`, la tarjeta y su línea son las de la 7.88');
  const conTrazo = h => /<path [^>]*fill="none"[^>]*vector-effect/.test(h);
  PRUEBAS.cierto(conTrazo(dashSpark([1, 2, 3], 2, { trazoFijo: true })) && !conTrazo(dashSpark([1, 2, 3], 2)), 'y con `trazoFijo` la línea lleva su `vector-effect`');
  /* DISCRIMINADOR · la línea fija para todos: «Resumen» y HSEQ ya no salen como antes. */
  const mal = p442Sab('dashSpark', [["(op.trazoFijo ? ' vector-effect", "(true ? ' vector-effect"]], comparar);
  PRUEBAS.alMenos(mal.mal.length, 10, 'DISCRIMINADOR · con la línea fija para todos, ' + mal.mal.length + ' combinaciones dejan de ser las de la 7.88');
});

/* ── 8 · La caja de la demostración ────────────────────────────────────────────────────────────────────────────── */
/* La caja de la 7.88, para el discriminador: el título del panel y sus dos párrafos (`demoDescBloque` de entonces) con su CSS de
   entonces (una regla inyectada, con tokens). Se pone en lugar de la función viva y se devuelve en el `finally`. */
function p442CajaVieja(fn) {
  const orig = window.demoDescBloque;
  window.demoDescBloque = function () {
    if (!(DASH && DASH.demoMode)) return '';
    const v = DASH.vista || PORTAL_VISTA, titulo = vistaLabel(v) || '';
    return '<div class="demo-desc">' + (titulo ? '<div class="dd-t">' + esc(titulo) + '</div>' : '') +
      '<div class="dd-d">' + esc(t(demoDescClave(v))) + '</div><div class="dd-n">' + esc(t('pg_desc_inicio')) + '</div></div>';
  };
  try { return fn('.demo-desc { padding: .8rem .95rem !important; margin-bottom: 1rem !important; }' +
    '.demo-desc .dd-t { font-size: .92rem !important; font-weight: 800 !important; line-height: 1.35 !important; }' +
    '.demo-desc .dd-d { font-size: .85rem; line-height: 1.55; color: var(--text-soft); margin-top: .28rem; }' +
    '.demo-desc .dd-n { font-size: .8rem; line-height: 1.5; color: var(--text-soft); margin-top: .5rem; padding-top: .5rem; border-top: 1px solid var(--linea); }'); }
  finally { window.demoDescBloque = orig; }
}
PRUEBAS.caso('🔴 K04 · D2 · la caja de la demostración pasa a un renglón (dos, como mucho, en un teléfono angosto), y con «Muy grande» el período de HSEQ queda en la primera pantalla', () => {
  /* R19 · `demoDescBloque`; la descripción larga de cada panel sigue donde se elige el panel (`portalMode`, ZD). Medido: a 375 entran en
     un renglón «Personal», «Supervisor», «Dirección» y «HSEQ»; «Servicio médico» pide 319 px en un renglón de 294 y pasa a dos (la
     letra no baja de 13,6 px). K03b dejó anotado que con «Muy grande», a 375, el renglón del período de HSEQ (`.hsi-cab`) quedaba
     debajo de la primera pantalla. */
  if (p442Saltea()) return;
  const VISTAS = [['empleado', 'demo · Personal'], ['supervisor', 'demo · Supervisor'], ['medico', 'demo · Servicio médico'], ['hseq', 'demo · Dirección'], ['hseqPanel', 'demo · HSEQ']];
  const leerCaja = () => { const dd = document.querySelector('#dashBody .demo-desc'); if (!dd) return null;
    const tt = dd.querySelector('.dd-t'), cs = getComputedStyle(tt);
    return { txt: dd.textContent.trim(), alto: Math.round(dd.getBoundingClientRect().height), letra: parseFloat(cs.fontSize),
      renglones: Math.round(tt.getBoundingClientRect().height / parseFloat(cs.lineHeight)), viejos: dd.querySelectorAll('.dd-d, .dd-n').length,
      /* el nombre del panel, como lo dice la insignia de la cabecera (`dashPintarVista`) */
      esperado: t('ini_ejemplo', { v: document.getElementById('dashVista').textContent.trim() }) }; };
  const res = [];
  VISTAS.forEach(([v, q]) => [375, 768].forEach(w => {
    const c = p442Pintar({ q: q, demo: v }, { ancho: w, alto: w === 375 ? 812 : 1024 }, leerCaja);
    res.push(q + '@' + w + ': ' + (c ? c.renglones + ' renglón(es), ' + c.alto + ' px' : 'sin caja'));
    PRUEBAS.cierto(!!c, 'guarda: ' + q + ' tiene su caja');
    if (!c) return;
    PRUEBAS.igual(c.txt, c.esperado, '🔴 ' + q + ' dice «' + c.esperado + '», con el nombre de la insignia de la cabecera');
    PRUEBAS.igual(c.viejos, 0, q + ': sin la descripción larga ni la aclaración del inicio');
    PRUEBAS.alMenos(c.letra, 11.95, q + ': con letra de 12 px o más');
    if (w === 768) PRUEBAS.igual(c.renglones, 1, '🔴 ' + q + ' a 768: un renglón');
    else PRUEBAS.comoMucho(c.renglones, 2, '🔴 ' + q + ' a 375: dos renglones como mucho (eran 251 px)');
  }));
  PRUEBAS.cierto(true, 'medido · ' + res.join(' · '));
  const cab = sab => p442Pintar({ q: 'demo · HSEQ', demo: 'hseqPanel' }, { nivel: 3, sabotaje: sab }, () => {
    const sc = document.getElementById('dashScroll'); sc.scrollTop = 0; void document.body.offsetWidth;
    const c = document.querySelector('#dsec-inicio .hsi-cab'), S = sc.getBoundingClientRect(), dd = document.querySelector('#dashBody .demo-desc');
    return c ? { abajo: Math.round(c.getBoundingClientRect().bottom - S.top), alto: Math.round(Math.min(S.bottom, innerHeight) - S.top),
                 caja: dd ? Math.round(dd.getBoundingClientRect().height) : null } : null; });
  const ok = cab();
  PRUEBAS.cierto(!!ok, 'guarda: el inicio de HSEQ de la demostración nombra su período');
  PRUEBAS.cierto(ok && ok.abajo <= ok.alto, '🔴 con «Muy grande» a 375, el período de HSEQ termina a ' + (ok && ok.abajo) + ' px, dentro de los ' +
    (ok && ok.alto) + ' de la primera pantalla (la caja, ' + (ok && ok.caja) + ' px)');
  const mal = p442CajaVieja(css => cab(css));
  PRUEBAS.cierto(mal && mal.abajo > mal.alto, 'DISCRIMINADOR · con la caja de la 7.88 (' + (mal && mal.caja) + ' px), el período queda debajo · ' +
    (mal && mal.abajo) + ' de ' + (mal && mal.alto));
});

/* ── 9 · Contraste, idiomas y textos ───────────────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K04 · lo nuevo se lee en los dos temas (4,5:1) y en los dos idiomas, en español neutro y sin términos de sector (R1, R13, R14)', () => {
  if (p442Saltea()) return;
  const SEL = ['#dashEstado .hse-palabra > span', '#dashEstado .hse-sub', '#dsec-inicio .hsi-cab', '#dashBody .demo-desc .dd-t', '#hseqBar .hseq-bar-sem'];
  ['claro', 'oscuro'].forEach(tema => {
    const r = PRUEBAS.enTema(tema, () => p442Pintar(P442_FAM.demo, {}, () => SEL.map(s => { const el = document.querySelector(s); return [s, el ? p440kContraste(el) : null]; })));
    r.forEach(([s, c]) => { if (c == null) return; PRUEBAS.alMenos(c, 4.5, '🔴 ' + tema + ' · ' + s + ': ' + c + ':1'); });
    PRUEBAS.alMenos(r.filter(x => x[1] != null).length, 4, 'guarda: ' + tema + ' · se midieron ' + r.filter(x => x[1] != null).map(x => x[0]).join(', '));
    const s = PRUEBAS.enTema(tema, () => p418pPanel('medico', { ancho: 1366, alto: 768, transformar: p442Dias(42) }, () => {
      const el = document.querySelector('#dsec-inicio .kpi-serie'); return el ? p440kContraste(el) : null; }));
    PRUEBAS.alMenos(s, 4.5, '🔴 ' + tema + ' · «' + t('kpi_serie_semanal') + '»: ' + s + ':1');
  });
  const en = p442Pintar(P442_FAM.cuenta, { lang: 'en' }, () => ({ bar: document.querySelector('#hseqBar .hseq-bar-sem').textContent.trim(),
    palabra: p442Leer().palabra, gest: t('gest_abrir'), cab: p442Leer().cab, idioma: idiomaActual() }));
  PRUEBAS.igual(en.idioma, 'en', 'guarda: pintado en inglés');
  PRUEBAS.igual(en.bar, en.gest, '🔴 en inglés, el botón del medio en inglés: «' + en.bar + '»');
  PRUEBAS.cierto(/PENDING|NOTHING PENDING|No tests/.test(en.palabra) && /records? from/.test(en.cab), '🔴 y el estado y el renglón: «' + en.palabra + '» · «' + en.cab + '»');
  const CLAVES = ['ini_ejemplo', 'ini_med_est_n', 'ini_med_est_1', 'ini_med_est_ok', 'ini_med_est_sub', 'ini_med_est_sub_0', 'ini_med_est_sin',
    'ini_med_cab', 'kpi_serie_semanal', 'ini_med_guia'];
  const lang0 = localStorage.getItem(K_LANG);
  try {
    const val = {};
    ['es', 'en'].forEach(l => { localStorage.setItem(K_LANG, l); val[l] = CLAVES.map(k => t(k, { n: 2, m: 1, r: 3, ur: 'x', p: 1, up: 'y', v: 'z', d: 14 })); });
    CLAVES.forEach((k, i) => {
      PRUEBAS.cierto(val.es[i] && val.es[i] !== k && val.en[i] && val.en[i] !== k && val.es[i] !== val.en[i], 'R14 · ' + k + ' existe en los dos idiomas');
      PRUEBAS.falso(/\b(tenés|podés|querés|sabés|hacé|mirá|tocá|elegí|vos|ustedes)\b/i.test(val.es[i]), 'R1 · ' + k + ' sin voseo');
      PRUEBAS.falso(/pilot|vuelo|tripulaci|aeropuerto|aeronave/i.test(val.es[i]), 'R14 · ' + k + ' sin términos de un sector');
    });
    localStorage.setItem(K_LANG, 'es');
    PRUEBAS.falso(/aquí arriba/.test(t('casos_odoo_off_2')), 'la explicación de los casos ya no dice «aquí arriba»: se lee en la guía');
  } finally { if (lang0 == null) localStorage.removeItem(K_LANG); else localStorage.setItem(K_LANG, lang0); }
});

/* ── 10 · V1 (verificador de K04) · con 1 o 2 registros, el aviso va arriba del primer promedio ─────────────────────────── */
/* El paquete del `.gs` emulado recortado a `n` filas con persona: la cuenta, el visor y HSEQ por `p440cPintar` (la `x()` de
   `P442_FAM`, recortada), y la demostración por `p418pPanel` con `transformar` (R17). */
const p442Recorte = n => d => { d.registros = (d.registros || []).filter(r => r.persona).slice(0, n); return d; };
function p442PintarRecortado(k, n, opc, fn) {
  const fam = P442_FAM[k], o = Object.assign({ ancho: 375, alto: 812, nivel: 1 }, opc || {});
  if (fam.demo) return p418pPanel(fam.demo, Object.assign({}, o, { transformar: p442Recorte(n) }), fn);
  return p440cPintar({ q: fam.q + ' con ' + n, x: () => { const x = fam.x(); return x.d ? Object.assign({}, x, { d: p442Recorte(n)(JSON.parse(JSON.stringify(x.d))) }) : x; } }, o, fn);
}
/* Dónde queda el aviso, leído del DOM: sus bordes, el del primer promedio a la vista (la primera `.kpi`, la que se lee como «promedio
   del grupo»), el alto de la primera pantalla de `#dashScroll`, y el aire hasta el primer pilar contra el que hay entre los pilares. */
function p442Aviso() {
  const sc = document.getElementById('dashScroll'); sc.scrollTop = 0; void document.body.offsetWidth;
  const S = sc.getBoundingClientRect(), y = (el, abajo) => el ? Math.round(el.getBoundingClientRect()[abajo ? 'bottom' : 'top'] - S.top) : null;
  const n = dashFiltered().length, txt = t('dw_pocos_registros', { n: n });
  const ws = [...document.querySelectorAll('#dashBody .dash-warn')].filter(x => x.getClientRects().length && x.textContent.indexOf(txt) >= 0), w = ws[0];
  const k = [...document.querySelectorAll('#dashBody .kpi')].find(x => x.getClientRects().length);
  const pil = [...document.querySelectorAll('#dsec-inicio .hsi-pilar')].slice(0, 2);
  const resto = [...document.querySelectorAll('#dashBody .dash-sec')].filter(s => s.dataset.tab !== 'inicio');
  return { filas: n, avisos: ws.length, aviso: y(w), avisoAbajo: y(w, true), kpi: y(k), pantalla: Math.round(Math.min(S.bottom, innerHeight) - S.top),
    enInicio: !!(w && w.closest('#dsec-inicio')), trasCab: !!(w && w.previousElementSibling && w.previousElementSibling.classList.contains('hsi-cab')),
    antesDelResto: !!w && resto.length > 0 && resto.every(s => w.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING),
    hueco: (w && pil[0]) ? Math.round(pil[0].getBoundingClientRect().top - w.getBoundingClientRect().bottom) : null,
    huecoPilares: pil[1] ? Math.round(pil[1].getBoundingClientRect().top - pil[0].getBoundingClientRect().bottom) : null,
    contraste: w ? [p440kContraste(w.querySelector('.dw-t')), p440kContraste(w.querySelector('.dw-d'))] : null, persona: DASH.f.per || null };
}
PRUEBAS.caso('🔴 K04 · V1 · con 1 o 2 registros, el aviso de pocos registros va arriba del primer promedio y empieza en la primera pantalla; sin el inicio del médico, donde estaba', () => {
  /* R19 · el lugar lo decide `renderDash` con `iniMed` (el inicio del servicio médico a la vista): con él, el aviso viaja por
     `inicioPanelHtml` → `inicioMedicoHtml`, debajo de `.hsi-cab`; sin él, va donde siempre. En el médico cada tarjeta es el promedio de
     esas filas (`dashKpiCard`), sin piso de personas: con una fila, el «promedio del grupo» es el valor de una persona.
     Medido en la 7.88 (K04.md, «Verificación y correcciones»): la cuenta a 375 tenía el aviso a 713 y el primer promedio a 977; K04
     los dejó al revés (1.055 y 148). */
  if (p442Saltea()) return;
  const out = [];
  P442_MEDICO.forEach(k => [1, 2].forEach(n => [[375, 812, 1], [1366, 768, 1], [320, 693, 1], [375, 812, 3], [320, 693, 3]].forEach(([w, h, nivel]) => {
    const r = p442PintarRecortado(k, n, { ancho: w, alto: h, nivel: nivel }, p442Aviso), q = P442_FAM[k].q + ' con ' + n + ' a ' + w + ' con letra ' + nivel;
    out.push(k + n + '@' + w + 'L' + nivel + ' ' + r.aviso + '/' + r.kpi + '/' + r.pantalla);
    PRUEBAS.igual([r.filas, r.avisos], [n, 1], 'guarda: ' + q + ': ' + n + ' fila(s) y un aviso, no dos');
    PRUEBAS.cierto(r.enInicio && r.trasCab, '🔴 ' + q + ': el aviso va adentro del inicio, debajo de su renglón');
    PRUEBAS.cierto(r.aviso != null && r.kpi != null && r.aviso < r.kpi, '🔴 ' + q + ': arriba del primer promedio · aviso a ' + r.aviso + ', promedio a ' + r.kpi);
    PRUEBAS.cierto(r.aviso != null && r.aviso < r.pantalla, '🔴 ' + q + ': y empieza en la primera pantalla · ' + r.aviso + ' de ' + r.pantalla);
    if (nivel === 1) PRUEBAS.comoMucho(r.avisoAbajo, r.pantalla, q + ': con letra Normal entra entero en la primera pantalla');
    if (r.huecoPilares != null) PRUEBAS.comoMucho(Math.abs(r.hueco - r.huecoPilares), 1, q + ': con el aire de entre los pilares · ' + r.hueco + ' y ' + r.huecoPilares + ' px');
  })));
  PRUEBAS.cierto(true, 'medido (aviso/primer promedio/primera pantalla) · ' + out.join(' · '));
  ['claro', 'oscuro'].forEach(tema => {
    const c = PRUEBAS.enTema(tema, () => p442PintarRecortado('cuenta', 2, {}, p442Aviso)).contraste || [];
    PRUEBAS.cierto(c.length === 2 && c.every(x => x >= 4.5), '🔴 ' + tema + ' · el aviso, adentro del inicio, se lee: ' + c.join(' y ') + ':1');
  });
  /* Controles · con 3 filas no hay aviso. Con una persona elegida (su ficha, sin inicio) y en HSEQ (sus tarjetas son los totales del
     servidor, con piso de personas), el aviso queda donde estaba: afuera del inicio, antes de las demás secciones. */
  PRUEBAS.igual(p442PintarRecortado('cuenta', 3, {}, p442Aviso).avisos, 0, 'con 3 filas no hay aviso');
  const ficha = p442PintarRecortado('cuenta', 1, {}, () => { const p = p442Persona(); if (p) dashGoPerson(p); return p442Aviso(); });
  PRUEBAS.igual([!!ficha.persona, ficha.avisos, ficha.enInicio, ficha.antesDelResto], [true, 1, false, true], 'con una persona elegida, el aviso va donde iba, antes de las secciones');
  const D = p309Datos();
  if (D.faltan) PRUEBAS.igual(D.faltan, [], 'guarda: el mundo de P308, para el control de HSEQ');
  else { const hs = p442PintarRecortado('hseq', 1, {}, p442Aviso);
    PRUEBAS.igual([hs.avisos, hs.enInicio, hs.antesDelResto], [1, false, true], 'en HSEQ, el aviso sigue afuera del inicio y antes de las demás secciones, como en la 7.88'); }
  /* DISCRIMINADORES · el orden de K04 (el aviso abajo, sin pasarlo al inicio) lo deja abajo del primer promedio y fuera de la primera
     pantalla; pasarlo sin sacarlo de abajo lo repite; y sin la regla de CSS, el aire debajo del aviso es otro. */
  const mal = p442Sab('renderDash', [["inicioPanelHtml(rows, iniMed, iniMed ? aviso : '')", "inicioPanelHtml(rows, iniMed, '')"], ["(iniMed ? '' : aviso)", 'aviso']],
    () => p442PintarRecortado('cuenta', 1, {}, p442Aviso));
  PRUEBAS.cierto(mal.aviso > mal.kpi && mal.aviso > mal.pantalla, 'DISCRIMINADOR · con el orden de K04, el aviso queda a ' + mal.aviso + ' px: abajo del primer promedio (' +
    mal.kpi + ') y fuera de la primera pantalla (' + mal.pantalla + ')');
  const dos = p442Sab('renderDash', [["(iniMed ? '' : aviso)", 'aviso']], () => p442PintarRecortado('cuenta', 1, {}, p442Aviso));
  PRUEBAS.igual(dos.avisos, 2, 'DISCRIMINADOR · adentro y también abajo: dos avisos');
  const aire = p442PintarRecortado('cuenta', 1, { sabotaje: '.hsi-cab + .dash-warn { margin-bottom: 1rem !important; }' }, p442Aviso);
  PRUEBAS.cierto(aire.hueco - aire.huecoPilares > 1, 'DISCRIMINADOR · sin la regla de CSS, el aire debajo del aviso es otro · ' + aire.hueco + ' contra ' + aire.huecoPilares + ' px');
});

/* ── 11 · V2 (verificador de K04) · la guía ⓘ abierta dice lo de ahora ───────────────────────────────────────────────────── */
/* `p442Sab` para un caso asíncrono: la función vuelve en el `finally` de la función `async`, DESPUÉS de lo que se esperó (R18). */
async function p442SabAsync(nombre, pares, fn) {
  const orig = window[nombre];
  if (typeof orig !== 'function') throw new Error('p442: no existe la función ' + nombre);
  let src = orig.toString();
  pares.forEach(([v, n]) => {
    const c = src.split(v).length - 1;
    if (c !== 1) throw new Error('p442: el sabotaje de ' + nombre + ' no aplica: «' + v.slice(0, 70) + '» aparece ' + c + ' veces');
    src = src.replace(v, () => n);
  });
  try {
    (0, eval)(src);
    if (window[nombre] === orig) throw new Error('p442: el sabotaje no reemplazó ' + nombre);
    return await fn();
  } finally { window[nombre] = orig; }
}
const p442Gestiones = n => ({ ok: true, gestiones: Array.from({ length: n }, (_, i) => ({ id: 'p442-g' + i, tipo: 'caso', estado: i ? 'resuelta' : 'abierta',
  titulo: 'Caso ' + (i + 1), detalle: 'Seguimiento', actualizada: Date.now() - i * 1000 })) });
/* La cuenta (o el visor) del médico por su camino real, con la guía abierta antes de que vuelva el pedido `gestiones`: se entra por
   `onDashData` con `gestPost` contestando, que es cuando el servidor responde después de pintar; el propio `onDashData` llama `gestPull`
   y, al volver, `dashRepintar`. Después, el cambio de idioma con la guía abierta (`fijarIdioma` → `aplicarIdioma` → `renderDash`).
   `p440cArmar` devuelve la red, el idioma y el `localStorage` al salir. */
async function p442GuiaAlDia(fam) {
  const fin = p440cArmar(fam, { ancho: 375, alto: 812, nivel: 1, lang: 'es' });
  try {
    const x = fam.x(), guia = () => document.getElementById('hseqGuiaTexto').textContent, abierta = () => !document.getElementById('hseqGuia').hidden;
    const o = { rol: inicioPanelRol(), sync: gestCanSync() };
    hseqGuiaToggle();
    o.antes = gestFabCuentaTexto(); o.dice0 = guia().indexOf(o.antes) >= 0;
    window.gestPost = () => Promise.resolve(p442Gestiones(3));
    onDashData(JSON.parse(JSON.stringify(x.d)), x.label, Object.assign({}, x.params), x.vista);
    o.llego = await PRUEBAS.esperarA(() => gestCasos().length === 3, 3000);
    await new Promise(r => setTimeout(r, 0));   // `gestPull` → `dashRepintar` son microtareas: ya corrieron
    o.ahora = gestFabCuentaTexto(); o.abierta = abierta(); o.dice = guia().indexOf(o.ahora) >= 0; o.diceViejo = guia().indexOf(o.antes) >= 0;
    fijarIdioma('en');
    o.idioma = idiomaActual(); o.abiertaEn = abierta(); o.ahoraEn = gestFabCuentaTexto();
    o.diceEn = guia().indexOf(o.ahoraEn) >= 0 && guia().indexOf(t('gest_realizadas')) >= 0;
    return o;
  } finally { fin(); }
}
PRUEBAS.caso('🔴 K04 · V2 · con la guía ⓘ abierta, la cuenta de gestiones se pone al día cuando vuelve el pedido `gestiones`, y la guía cambia de idioma con la app (también la de HSEQ)', async () => {
  /* R19 · lo hace `dashUpdateHseqUI`, al final de cada `renderDash`: con la guía abierta y el mismo rol, la reescribe con
     `hseqGuiaPintar` (`inicioPanelGuiaHtml`, la misma que escribe la apertura). La cuenta la da `gestFabCuentaTexto` (R21). En la 7.88
     esto lo hacía `dashUpdateGestFab` sobre `#gestFabCount`, el ⓘ del flotante, que en el inicio del médico ya no está. */
  if (p442Saltea()) return;
  for (const k of ['cuenta', 'visor']) {
    const q = P442_FAM[k].q, r = await p442GuiaAlDia(P442_FAM[k]);
    PRUEBAS.igual([r.rol, r.sync, r.llego], ['medico', true, true], 'guarda: ' + q + ': el inicio del médico, que pide las gestiones, y la respuesta llegó');
    PRUEBAS.cierto(r.dice0, 'guarda: ' + q + ': la guía abrió con lo que había («' + r.antes + '»)');
    PRUEBAS.cierto(r.abierta && r.dice && !r.diceViejo, '🔴 ' + q + ': la guía sigue abierta y dice «' + r.ahora + '», no «' + r.antes + '»');
    PRUEBAS.cierto(r.idioma === 'en' && r.abiertaEn && r.diceEn, '🔴 ' + q + ': y con la app en inglés, en inglés («' + r.ahoraEn + '»)');
  }
  /* HSEQ · la misma guía común: con la app en inglés, la de HSEQ también (en la 7.88 quedaba en el idioma de cuando se abrió). */
  const plano = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; };
  const D = p309Datos();
  if (D.faltan) PRUEBAS.igual(D.faltan, [], 'guarda: el mundo de P308, para la guía de HSEQ');
  else {
    const hs = p442Pintar(P442_FAM.hseq, { lang: 'es' }, () => {
      hseqGuiaToggle(); const g = () => document.getElementById('hseqGuiaTexto').textContent, es = g();
      fijarIdioma('en');
      return { es: es, en: g(), esperado: plano(inicioPanelGuiaHtml('hseq')), idioma: idiomaActual(), abierta: !document.getElementById('hseqGuia').hidden };
    });
    PRUEBAS.cierto(hs.idioma === 'en' && hs.abierta && hs.en === hs.esperado && hs.en !== hs.es, '🔴 HSEQ: con la guía abierta, el cambio de idioma la traduce');
  }
  /* Un repintado sin cambios no toca la guía abierta: `hseqGuiaPintar` escribe sólo si cambió. */
  const quieta = () => p442Pintar(P442_FAM.cuenta, {}, () => {
    hseqGuiaToggle();
    const mo = new MutationObserver(() => {}); mo.observe(document.getElementById('hseqGuiaTexto'), { childList: true, subtree: true, characterData: true });
    try { dashRepintar(); return mo.takeRecords().length; } finally { mo.disconnect(); }
  });
  PRUEBAS.igual(quieta(), 0, 'un repintado sin cambios no toca la guía abierta');
  /* DISCRIMINADORES · sin la reescritura de `dashUpdateHseqUI`, la guía se queda con lo de cuando abrió; reescribiéndola siempre, cada
     repintado la toca. */
  const mal = await p442SabAsync('dashUpdateHseqUI', [['else if (guia && !guia.hidden){ try { hseqGuiaPintar(rol); } catch (e) {} }', ';']], () => p442GuiaAlDia(P442_FAM.cuenta));
  PRUEBAS.cierto(mal.llego && !mal.dice && mal.diceViejo && !mal.diceEn, 'DISCRIMINADOR · sin la reescritura, la guía abierta sigue diciendo «' + mal.antes + '», y en español');
  const siempre = p442Sab('hseqGuiaPintar', [['if (x.__html !== h)', 'if (true)']], quieta);
  PRUEBAS.alMenos(siempre, 1, 'DISCRIMINADOR · reescribiéndola siempre, el repintado la toca · ' + siempre + ' mutación(es)');
});
