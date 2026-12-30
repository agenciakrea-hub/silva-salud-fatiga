PRUEBAS.grupo('P442 · K17 · el inicio de Dirección, con el componente común');

/* ══════════════════════════════════════════════════════════════════════════════════════════════
   K17 (P441, prompt P442) · Franco, el 2026-12-29: «supongo, si, lo que sea mas logico, y coherente, vos podes modificar lo que
   quieras». Dirección abre con un inicio de la misma forma común que el del servicio médico (K04) y el del supervisor (K05): el
   renglón de arriba (`.hsi-cab`), el estado en la franja (`hseqEstadoPintar` → `inicioDireccionEstado`), los pilares
   (`inicioPanelPilaresHtml`) y la botonera con ⌂, «Ver mapa de riesgo ›» y su guía ⓘ. Lo que muestra es lo de arriba de cada
   pestaña que Dirección YA ve, en totales: la disponibilidad y la cobertura (IDC), el mapa de riesgo y las intervenciones, el ciclo y
   la jornada y, si la empresa cargó los datos, los costos. Ningún cálculo nuevo de riesgo.
   R21 · cada número sale de la MISMA función que usa su pestaña: `hseqIdcCuenta`, `hseqMrfoCuenta`, `hseqSenalesCuenta`,
   `hseqIntervCuenta`, `hseqCostosCuenta`, `cicloFilasDelPeriodo` + `cicloHseqCuenta` y `jorCuenta`. Estos casos no leen esas
   funciones: comparan lo que el inicio PINTA con lo que la pestaña PINTA, en el mismo panel.
   Se entra por el camino real (R17): el paquete que arma el `.gs` emulado para cada camino (`p440cCaminos`: la contraseña de
   Dirección y el visor del administrador), la demostración (`p418pPanel`) y el CH de prueba de P308 por el `.gs` real
   (`p309Datos`, Helitec), siempre por `onDashData`. Los cambios de la respuesta del servidor (`p442dirNomina1000`,
   `p442dirSinPruebas`) cambian un campo que el servidor manda, sin tocar su forma, como los recortes de K04 y K05.
   Va en `soloConGs`, DESPUÉS de `p442-inicio-supervisor.js` (usa `p442Sab`, `p442Saltea`, `p442Pintar` y `p442Flotantes` de
   `p442-inicio-medico.js`) y de los archivos de cuyas funciones se sirve (p308, p309, p391, p418b, p440-*). Cada caso lleva su
   discriminador: la misma medición con una línea de la función viva cambiada (`p442Sab`, nunca el archivo) o con una regla de CSS
   inyectada.
   ══════════════════════════════════════════════════════════════════════════════════════════ */

const P442DIR_CUENTA = { action: 'supervisor', usuario: 'demo', empresa: 'demo', pass: 'tok-p442d', dispositivoId: 'p442d' };
const P442DIR_ADMIN = { action: 'supervisor', usuario: '*', empresa: '*', pass: 'tok-p442d-a', dispositivoId: 'p442d-a',
  verEmpresa: 'Empresa Demo', verVista: 'direccion' };
/* Las familias de Dirección (R24): la contraseña de Dirección de Empresa Demo, el visor del administrador («Empresa Demo ·
   Dirección»), la demostración, el CH de prueba de P308 y la demostración con nombres largos. Y el panel de HSEQ, para ver que su
   inicio no cambió. */
const P442DIR_FAM = {
  cuenta: { q: 'cuenta · Dirección', x: () => ({ d: p440cCaminos()['contraseña de Dirección'], label: 'Empresa Demo', params: P442DIR_CUENTA, vista: 'hseq' }) },
  /* como `visorCambiar`: `onDashData(d, label, params, d.vista || vis)`, con `vis` el valor del selector («direccion») */
  visor: { q: 'visor · Dirección', x: () => { const d = p440cCaminos()['visor · Dirección'];
    return { d: d, label: (d && d.visor && d.visor.empresa) || 'Empresa Demo', params: P442DIR_ADMIN, vista: (d && d.vista) || 'direccion' }; } },
  demo: { q: 'demo · Dirección', demo: 'hseq' },
  helitec: { q: 'Helitec · Dirección', x: () => { const D = p309Datos(); return { d: D.faltan ? null : D.dir, label: 'Helitec', params: { usuario: 'helitec' }, vista: 'hseq' }; } },
  largo: { q: 'demo · Dirección, nombres largos', demo: 'hseq', largo: true },
  hseq: { q: 'Helitec · HSEQ', x: () => { const D = p309Datos(); return { d: D.faltan ? null : D.hseq, label: 'Helitec', params: { usuario: 'helitec' }, vista: 'hseq' }; } }
};
const P442DIR_CUATRO = ['cuenta', 'visor', 'demo', 'helitec'];
/* Las claves nuevas de K17, para mirarlas en los dos idiomas. */
const P442DIR_CLAVES = ['ini_dir_cab', 'ini_dir_cab_filtro', 'ini_dir_p1', 'ini_dir_p2', 'ini_dir_p3', 'ini_dir_p4', 'ini_dir_est', 'ini_dir_est_sub',
  'ini_dir_est_filtro', 'ini_dir_est_floja', 'ini_dir_sin_pruebas', 'ini_dir_nomina_err', 'ini_dir_cob_t', 'ini_dir_cob_filtro', 'ini_dir_cob_baja',
  'ini_dir_mapa_de_1', 'ini_dir_mapa_de_n', 'ini_dir_mapa_peor', 'ini_dir_mapa_aria', 'ini_dir_senales_1', 'ini_dir_senales_n', 'ini_dir_bit_error',
  'ini_dir_interv_r1', 'ini_dir_interv_rn', 'ini_dir_cic_hoy', 'ini_dir_cic_per', 'ini_dir_cic_exc_1', 'ini_dir_cic_exc_n', 'ini_dir_cic_sin',
  'ini_dir_jor_total', 'ini_dir_jor_empresa', 'ini_dir_jor_todas', 'ini_dir_jor_hist', 'ini_dir_costos_t', 'ini_dir_ver', 'ini_dir_guia',
  'ini_dir_guia_costos', 'ini_dir_guia_pie', 'ini_dir_est_piso', 'ini_dir_piso', 'ini_dir_mapa_piso', 'ini_dir_jor_ahora_filtro',
  'ini_dir_mapa_no_desgl', 'ini_dir_nomina_piso'];
/* Las que K17 cambió fuera de su bloque (la segunda vuelta del verificador: el piso con datos en las ⓘ, el mapa y la guía del rol), para
   mirarlas con las mismas reglas. */
const P442DIR_CAMBIADAS = ['hlp_idc', 'hlp_idc_filtro', 'hlp_mrfo', 'hs_ninguna_area', 'rol_of_guia_hseq'];

function p442dirSaltea() {
  if (typeof p442Saltea !== 'function' || typeof p442Sab !== 'function' || typeof p442Pintar !== 'function' || typeof p442Flotantes !== 'function' ||
      typeof p418pPanel !== 'function' || typeof p309Datos !== 'function' || typeof p440cArmar !== 'function' || typeof inicioDireccionHtml !== 'function') {
    PRUEBAS.cierto(false, '⚠️ faltan los archivos de los que depende (p442-inicio-medico, p440-la-cabecera, p418b, p309) o la app: el inicio de Dirección queda SIN MEDIR');
    return true;
  }
  return p442Saltea();
}
/* La misma respuesta del servidor con la nómina en 1000 personas (`nominaTotal`, la cifra que el servidor manda): la cobertura queda
   por debajo del corte (`dashCoberturaMinima`), como en una empresa que recién empieza a medir. Nada más cambia. */
function p442dirNomina1000(fam) {
  return { q: fam.q + ', con la nómina en 1000', x: () => { const x = fam.x(); if (!x || !x.d) return x;
    const d = JSON.parse(JSON.stringify(x.d)); d.nominaTotal = 1000; return Object.assign({}, x, { d: d }); } };
}
/* ⚠️ Sobre Helitec, nunca sobre la cuenta Empresa Demo: esa cuenta toma su nómina de la demostración (`demoNominaTotal`, con
   `nominaDeEjemplo`, P387 · D3) y el 1000 no llegaba a ninguna parte (la primera corrida lo mostró: 18 de 21, a toda letra). */
/* La misma respuesta sin ninguna prueba: `registros`, `aptitud` y `pvt` vacíos. */
function p442dirSinPruebas(fam) {
  return { q: fam.q + ', sin pruebas', x: () => { const x = fam.x(); if (!x || !x.d) return x;
    const d = JSON.parse(JSON.stringify(x.d)); d.registros = []; d.aptitud = []; d.pvt = []; return Object.assign({}, x, { d: d }); } };
}
const p442dirTxt = el => el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
function p442dirTexto(el) {
  if (!el) return '';
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), out = [];
  for (let n = w.nextNode(); n; n = w.nextNode()) { const s = n.textContent.trim(); if (s) out.push(s); }
  return out.join(' · ');
}
const p442dirNum = s => { const m = /(\d+)/.exec(String(s == null ? '' : s)); return m ? Number(m[1]) : null; };
const p442dirPlano = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; };
/* Una tarjeta del inicio, como se ve. */
function p442dirTarjeta(c) {
  if (!c) return null;
  const txt = p442dirTxt, valor = c.querySelector('.kpi-arco-valor'), tira = c.querySelector('.ini-dir-mapa');
  const kvSuelto = c.querySelector(':scope > .kv');
  return { kv: txt(c.querySelector('.kv')), refs: [...c.querySelectorAll(':scope > .kref')].map(txt),
    /* las aclaraciones que van ANTES del número suelto (la nota de los totales de la jornada con un filtro) */
    antesKv: kvSuelto ? [...c.querySelectorAll(':scope > .kref')].filter(r => r.compareDocumentPosition(kvSuelto) & Node.DOCUMENT_POSITION_FOLLOWING).map(txt) : [],
    alertas: [...c.querySelectorAll(':scope > .kref.ini-dir-alerta')].map(txt), flojo: c.classList.contains('ini-dir-flojo'),
    arco: !!c.querySelector('.kpi-arco'), trazo: valor ? valor.getAttribute('stroke') : null, titulo: txt(c.querySelector('.km')),
    tira: tira ? [...tira.children].map(i => (i.getAttribute('style') || '').replace(/^background:\s*/, '').trim()) : [],
    tiraAria: tira ? tira.getAttribute('aria-label') : null,
    barras: [...c.querySelectorAll('.ini-dir-hist > i')].map(i => (i.getAttribute('style') || '').replace(/^height:\s*/, '').trim()),
    area: txt(c.querySelector('.ini-dir-area')) };
}
/* Lo que se ve del inicio, la franja y la botonera, leído del DOM que pintó `renderDash`. */
function p442dirLeer() {
  const q = s => document.querySelector(s), ve = el => !!el && p418pVisible(el), txt = p442dirTxt;
  const sigue = (a, b) => !!(a && b && (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING));
  const ini = q('#dsec-inicio'), mov = q('#movHueco'), est = q('#dashEstado'), b = q('#hseqBar .hseq-bar-sem');
  const secs = [...document.querySelectorAll('#dashBody .dash-sec')], pal = est && est.querySelector('.hse-palabra');
  const tarjetas = {}; if (ini) ini.querySelectorAll('.kpi[data-ini]').forEach(k => { tarjetas[k.dataset.ini] = p442dirTarjeta(k); });
  const r = {
    secs: secs.map(s => s.dataset.tab), tab: DASH && DASH.tab, vista: DASH && DASH.vista, panel: DASH && DASH.panel, per: DASH && DASH.f.per,
    movTrasInicio: !!ini && sigue(ini, mov), movAntesDelResto: !!mov && secs.filter(s => s.dataset.tab !== 'inicio').every(s => sigue(mov, s)),
    movArribaDeTodo: !!mov && secs.every(s => sigue(mov, s)),
    dir: !!(ini && ini.querySelector('.ini-dir')), pilares: ini ? [...ini.querySelectorAll('.hsi-pilar')].map(p => p.dataset.pilar) : [],
    orden: ini ? [...ini.querySelectorAll('.kpi[data-ini]')].map(k => k.dataset.ini) : [], conM: ini ? ini.querySelectorAll('[data-m]').length : 0,
    cab: ini ? txt(ini.querySelector('.hsi-cab')) : '',
    palabra: est ? txt(est.querySelector('.hse-palabra > span, .hse-sin')) : '', sub: est ? txt(est.querySelector('.hse-sub')) : '',
    cob: est ? txt(est.querySelector('.hse-cob')) : '', etapa: pal ? pal.getAttribute('data-etapa') : null,
    color: est ? ((est.querySelector('.hse-palabra, .hse-sin') || { className: '' }).className.match(/hse-c-(\w+)/) || [null, null])[1] : null,
    signo: !!(est && est.querySelector('.hse-circulo')), aria: est ? est.getAttribute('aria-label') : null,
    t: tarjetas, franja: ve(q('#hseqEstadoFila')), estadoVe: ve(est), chip: ve(q('#hseqChip')), glos: ve(q('#hseqGlosBtn')),
    bar: ve(q('#hseqBar')), barTxt: b ? txt(b) : '', barKey: b ? b.getAttribute('data-i18n') : '',
    fab: ve(q('#gestFab')), conBar: q('#portalDash').classList.contains('con-hseq-bar'),
    iniHtml: ini ? ini.innerHTML : '', texto: [ini, est, b].map(p442dirTexto).join(' · ')
  };
  /* K17 · el panel que se midió, sin enumerar (no entra en las comparaciones ni en un JSON): `p442dirR21` lee el panel vivo y lo exige. */
  Object.defineProperty(r, 'dash', { value: (typeof DASH !== 'undefined') ? DASH : null });
  return r;
}
/* Lo que pintan las pestañas, en los mismos lugares donde la persona lo lee. */
function p442dirPestanas() {
  const q = s => document.querySelector(s), txt = p442dirTxt;
  const idc = q('#dsec-idc'), duo = idc ? [...idc.querySelectorAll('.hs-duo-c')] : [];
  const mr = q('#dsec-mrfo'), iv = q('#dsec-intervenciones'), co = q('#dsec-costos'), ci = q('#dsec-ciclo'), jo = q('#dsec-jornada');
  return {
    idc: { hay: !!idc, vacio: !duo.length, pct: duo[0] ? txt(duo[0].querySelector('.hs-pct-big')) : null,
      flojo: duo[0] ? duo[0].classList.contains('hs-duo-flojo') : null, datos: duo[0] ? txt(duo[0].querySelector('small')) : null,
      cob: duo[1] ? txt(duo[1].querySelector('.hs-pct-big')) : null, cobAlerta: duo[1] ? duo[1].classList.contains('hs-duo-alerta') : null,
      pers: duo[1] ? txt(duo[1].querySelector('small')) : null, solo: !!(idc && idc.querySelector('.hs-duo--solo')), texto: txt(idc) },
    mapa: mr ? [...mr.querySelectorAll('.hs-cell')].map(c => ({ a: txt(c.querySelector('.hs-cell-dep')), p: parseInt(txt(c.querySelector('.hs-cell-pct')), 10),
      col: c.style.getPropertyValue('--hc').trim(), n: p442dirNum(txt(c.querySelector('.hs-cell-sub'))) })) : null,
    agregado: mr ? txt(mr.querySelector('.hs-agregado')) : '',
    /* K17 · segunda vuelta · las notas «Totales de toda la empresa» de sus bloques, y si cada una va antes del primer número de su bloque */
    interv: iv ? { total: txt(iv.querySelector('.hs-gauge .hs-pct-big')), restr: txt(iv.querySelector('.hs-row .hs-v')), texto: txt(iv),
      notas: [...iv.querySelectorAll('.interv-total-alc')].map(txt), bloques: iv.querySelectorAll('.dash-block').length,
      notasAntes: [...iv.querySelectorAll('.interv-total-alc')].every(n => { const b = n.closest('.dash-block'), x = b && b.querySelector('.hs-gauge, .hs-row');
        return !!x && !!(n.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING); }) } : null,
    costos: co ? { monto: txt(co.querySelector('.hs-gauge .hs-pct-big')), texto: txt(co) } : null,
    ciclo: ci ? { texto: txt(ci), cargando: txt(ci.querySelector('.cic-cargando')) } : null,
    jornada: jo ? { kpis: [...jo.querySelectorAll('.jor-kpis .jor-kpi .jk-n')].map(txt), ahora: txt(jo.querySelector('.jor-ahora > b')), nota: txt(jo.querySelector('.jor-total-alc')),
      barras: [...jo.querySelectorAll('.jor-hist i')].map(i => (i.getAttribute('style') || '').replace(/^height:\s*/, '').trim()),
      cargando: txt(jo.querySelector('.cic-cargando')), texto: txt(jo) } : null
  };
}
/* R21 · lo que dice cada tarjeta contra lo que dice su pestaña. Devuelve las diferencias y qué bloques se compararon con un número. */
function p442dirR21(a, p) {
  const mal = [], conDato = [], T = a.t, num = p442dirNum;
  /* K17 · desde las correcciones del verificador, R21 lee el panel VIVO: el piso (`cfg('anonN')`) y la gente de cada área
     (`hseqGente(dashFiltered())`). Se llama con el panel pintado, adentro del `fn` de `p442Pintar`. Llamada después, compararía contra el
     `DASH` que dejó la restauración: en el turno 8, el borde del caso 13 tiró con `DASH` en null, y dos llamadas de antes pasaban sólo
     porque no tenían áreas que contar. */
  if (a.dash !== undefined && a.dash !== ((typeof DASH !== 'undefined') ? DASH : null))
    return { mal: ['R21 se llamó fuera del pintado: el panel medido ya no es el de `DASH`'], conDato: [] };
  /* K17 · el piso de anonimato (`anonN`): bajo el piso, la pestaña y el inicio dicen por qué, sin número */
  const piso = cfg('anonN'), pisoTxt = t('ini_dir_piso', { n: piso });
  const E = T.encond, C = T.cobertura;
  if (!E || !C) mal.push('faltan las tarjetas de la disponibilidad');
  else if (!p.idc.hay) mal.push('falta la pestaña IDC');
  else if (p.idc.vacio) { if (E.kv !== '—' || C.kv !== '—') mal.push('IDC sin pruebas, y el inicio dice ' + E.kv + ' / ' + C.kv); }
  else {
    if (E.kv !== p.idc.pct) mal.push('en condiciones ' + E.kv + ' ≠ pestaña ' + p.idc.pct);
    if (p.idc.datos === pisoTxt) {
      conDato.push('idc-piso');
      if (E.kv !== '—' || E.refs[0] !== pisoTxt) mal.push('bajo el piso, la pestaña no muestra el porcentaje y el inicio dice «' + E.kv + ' · ' + E.refs[0] + '»');
    } else if (p.idc.pct !== '—') {
      conDato.push('idc');
      if (E.flojo !== p.idc.flojo) mal.push('atenuada ' + E.flojo + ' ≠ pestaña ' + p.idc.flojo);
      if (E.refs[0] !== p.idc.datos) mal.push('«' + E.refs[0] + '» ≠ «' + p.idc.datos + '»');
    }
    if (p.idc.solo) { if (C.kv !== '—' || C.refs[0] !== t('ini_dir_cob_filtro')) mal.push('con un filtro la cobertura no se conoce, y dice ' + C.kv); }
    else {
      if (C.kv !== p.idc.cob) mal.push('cobertura ' + C.kv + ' ≠ pestaña ' + p.idc.cob);
      if (C.refs[0] !== p.idc.pers) mal.push('«' + C.refs[0] + '» ≠ «' + p.idc.pers + '»');
      const baja = C.alertas.indexOf(t('ini_dir_cob_baja', { c: dashCoberturaMinima() })) >= 0;
      if (baja !== !!p.idc.cobAlerta) mal.push('cobertura baja ' + baja + ' ≠ pestaña ' + p.idc.cobAlerta);
    }
  }
  const M = T.mapa;
  /* K17 · las personas de cada área salen de la gente del panel filtrado (`hseqGente(dashFiltered())`, la que cuenta la pestaña) con la
     regla del mapa: requiere atención quien no está en condiciones, ni con indicación médica, ni sin datos; tiene datos quien no está sin
     datos. Segunda vuelta del verificador: el piso del mapa cuenta personas CON DATOS (`cdDe`), como la IDC: se desglosa toda área que
     llega al piso con datos, y el agregado de las demás dice su porcentaje si y sólo si entre todas llegan. */
  const clave = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim(), malDe = {}, nDe = {}, cdDe = {};
  if (p.mapa) hseqGente(dashFiltered()).forEach(x => { const k = clave(x.dep || '—'); nDe[k] = (nDe[k] || 0) + 1;
    if (x.estado !== 'sindato') cdDe[k] = (cdDe[k] || 0) + 1;
    if (x.estado !== 'ok' && x.estado !== 'aptomed' && x.estado !== 'sindato') malDe[k] = (malDe[k] || 0) + 1; });
  if (p.mapa) {
    const chicasCd = Object.keys(nDe).filter(k => !((cdDe[k] || 0) >= piso)), cdCh = chicasCd.reduce((s, k) => s + (cdDe[k] || 0), 0);
    Object.keys(nDe).filter(k => (cdDe[k] || 0) >= piso).forEach(k => { if (!p.mapa.some(c => c.a === k))
      mal.push('el área «' + k + '» llega al piso con datos (' + cdDe[k] + ' de ' + piso + ') y el mapa no la desglosa'); });
    const conPct = p.agregado.indexOf(t('hs_requiere_atencion')) >= 0;
    if (!chicasCd.length !== !p.agregado) mal.push('el agregado de las áreas chicas: ' + chicasCd.length + ' bajo el piso y la pestaña ' + (p.agregado ? 'lo muestra' : 'no lo muestra'));
    else if (p.agregado && conPct !== (cdCh >= piso)) mal.push('el agregado: con datos ' + cdCh + ' (el piso es ' + piso + ') y ' + (conPct ? 'dice' : 'no dice') + ' su porcentaje');
  }
  if (!M || !p.mapa) mal.push('falta el mapa (tarjeta ' + !!M + ', pestaña ' + !!p.mapa + ')');
  else if (!p.mapa.length) { if (M.kv !== '—') mal.push('el mapa no desglosa áreas y el inicio dice ' + M.kv); }
  else {
    conDato.push('mapa');
    /* K17 · corrección del verificador · «con alguien» cuenta PERSONAS, no el porcentaje redondeado: con `c.p > 0` el caso bendecía el
       defecto (un área de 201 o más con una sola persona daba 0 % y no contaba). Las personas de cada área salen de la gente del panel
       filtrado (`hseqGente(dashFiltered())`, la que cuenta la pestaña) con la regla del mapa: requiere atención quien no está en
       condiciones, ni con indicación médica, ni sin datos. Y cada celda se compara con sus personas: más de 0 % si y sólo si hay alguien;
       100 % si y sólo si son todas. */
    const con = p.mapa.filter(c => (malDe[c.a] || 0) > 0);
    if (M.kv !== String(con.length)) mal.push('áreas con alguien ' + M.kv + ' ≠ ' + con.length + ' áreas del mapa con alguien que requiere atención');
    p.mapa.forEach(c => {
      const m = malDe[c.a] || 0;
      if (c.n !== nDe[c.a]) mal.push('el área «' + c.a + '» dice ' + c.n + ' personas y el panel tiene ' + nDe[c.a]);
      if ((c.p > 0) !== (m > 0)) mal.push('el área «' + c.a + '» dice ' + c.p + ' % con ' + m + ' que requieren atención');
      if ((c.p === 100) !== (m === c.n)) mal.push('el área «' + c.a + '» dice ' + c.p + ' % con ' + m + ' de ' + c.n);
      /* segunda vuelta · cada celda llega al piso con datos, y su porcentaje sigue sobre TODAS las personas del área (`mal / n`) */
      if (!((cdDe[c.a] || 0) >= piso)) mal.push('el área «' + c.a + '» se desglosa con ' + (cdDe[c.a] || 0) + ' con datos (el piso es ' + piso + ')');
      if (c.p !== hseqPctPersonas(m, nDe[c.a])) mal.push('el área «' + c.a + '» dice ' + c.p + ' % y sus personas dan ' + hseqPctPersonas(m, nDe[c.a]) + ' % (' + m + ' de las ' + nDe[c.a] + ' del área)');
    });
    if (num(M.refs[0]) !== p.mapa.length) mal.push('«de ' + num(M.refs[0]) + '» áreas ≠ ' + p.mapa.length + ' en el mapa');
    if (M.tira.join('|') !== p.mapa.map(c => c.col).join('|')) mal.push('la tira ' + M.tira.join(',') + ' ≠ ' + p.mapa.map(c => c.col).join(','));
    const peor = (malDe[p.mapa[0].a] || 0) > 0 ? t('ini_dir_mapa_peor', { a: p.mapa[0].a, p: p.mapa[0].p }) : '';
    if (M.area !== peor) mal.push('la más alta «' + M.area + '» ≠ «' + peor + '»');
    if (M.tiraAria !== t('ini_dir_mapa_aria', { l: p.mapa.map(c => c.a + ': ' + c.p + '%').join(' · ') })) mal.push('el nombre accesible de la tira');
  }
  const I = T.interv;
  if (!I || !p.interv) mal.push('faltan las intervenciones');
  else if (!p.interv.total) {
    const motivo = p.interv.texto.indexOf(t('dw_bitacora_error')) >= 0 ? t('ini_dir_bit_error') : t('cargando');
    if (I.kv !== '—' || I.refs[0] !== motivo) mal.push('la bitácora sin bajar: «' + I.kv + ' · ' + I.refs[0] + '», se esperaba «— · ' + motivo + '»');
  } else {
    conDato.push('interv');
    if (I.kv !== p.interv.total) mal.push('intervenciones ' + I.kv + ' ≠ pestaña ' + p.interv.total);
    /* K17 · segunda vuelta del verificador · con un filtro, «Totales de toda la empresa» va antes del número, en la tarjeta y en cada
       bloque de la pestaña; sin filtro, en ninguna. La pregunta es la del panel (`hseqFiltroDeAlcance`), no la de la tarjeta. */
    const notaI = hseqFiltroDeAlcance() ? t('ini_dir_jor_empresa') : '';
    if ((I.antesKv[0] || '') !== notaI) mal.push('intervenciones: antes del número «' + (I.antesKv[0] || '') + '», se esperaba «' + notaI + '»');
    if (p.interv.notas.join('|') !== (notaI ? Array(p.interv.bloques).fill(notaI).join('|') : '') || !p.interv.notasAntes)
      mal.push('intervenciones: la pestaña dice «' + p.interv.notas.join(' | ') + '» en ' + p.interv.bloques + ' bloques' +
        (p.interv.notasAntes ? '' : ', alguna después de su número') + ', se esperaba «' + notaI + '» en cada uno');
    const despues = I.refs.slice(I.antesKv.length);
    const r = Number(p.interv.restr) || 0, linea = r ? t(r === 1 ? 'ini_dir_interv_r1' : 'ini_dir_interv_rn', { n: r }) : null;
    if (linea ? despues.indexOf(linea) < 0 : despues.length !== 1) mal.push('las restricciones: «' + despues.join(' | ') + '», la pestaña dice ' + r);
  }
  const K = T.costos;
  if (!!K !== !!p.costos) mal.push('costos: tarjeta ' + !!K + ', pestaña ' + !!p.costos);
  else if (K) {
    if (p.costos.monto) { conDato.push('costos'); if (K.kv !== p.costos.monto) mal.push('costo evitado ' + K.kv + ' ≠ pestaña ' + p.costos.monto); }
    else if (K.kv !== '—') mal.push('la pestaña de costos no tiene monto y el inicio dice ' + K.kv);
  }
  const Y = T.ciclo;
  if (!Y || !p.ciclo) mal.push('falta el ciclo');
  else if (p.ciclo.cargando) { if (Y.kv !== '—' || Y.refs[0] !== p.ciclo.cargando) mal.push('ciclo cargando «' + Y.refs[0] + '» ≠ «' + p.ciclo.cargando + '»'); }
  else if (Y.kv === '—') { if (p.ciclo.texto.indexOf(t('cic_hseq_t')) >= 0) mal.push('el inicio dice que no hay ciclos y la pestaña los cuenta'); }
  else {
    conDato.push('ciclo');
    const nums = (Y.refs[0].match(/\d+/g) || []).map(Number), aN = Number(Y.kv);
    const sub = nums.length > 1 ? t('cic_hseq_d_per', { a: aN, n: nums[0], d: nums[1] }) : t('cic_hseq_d', { a: aN, n: nums[0] });
    if (p.ciclo.texto.indexOf(sub) < 0) mal.push('la pestaña del ciclo no dice «' + sub + '»');
    const exc = Y.alertas.length ? num(Y.alertas[0]) : 0, excTxt = exc ? t('cic_hseq_exc', { n: exc }) : t('cic_hseq_ok');
    if (p.ciclo.texto.indexOf(excTxt) < 0) mal.push('la pestaña del ciclo no dice «' + excTxt + '»');
  }
  const J = T.jornada;
  if (!J || !p.jornada) mal.push('falta la jornada');
  else if (p.jornada.cargando) { if (J.kv !== '—' || J.refs[0] !== p.jornada.cargando) mal.push('jornada cargando «' + J.refs[0] + '» ≠ «' + p.jornada.cargando + '»'); }
  else if (!p.jornada.kpis.length) { if (J.kv !== '—') mal.push('la pestaña de jornada no tiene cifras y el inicio dice ' + J.kv); }
  else {
    conDato.push('jornada');
    if (J.kv !== p.jornada.kpis[0]) mal.push('días con exceso ' + J.kv + ' ≠ pestaña ' + p.jornada.kpis[0]);
    const tot = t('ini_dir_jor_total', { t: p.jornada.kpis[1] });
    if (J.refs.indexOf(tot) < 0) mal.push('falta «' + tot + '»');
    /* K17 · corrección del verificador · con un filtro, la nota de los totales va ANTES del número, como en la pestaña, y el «ahora» dice
       que es del filtro */
    const nota = p.jornada.nota ? t(p.jornada.nota === t('jor_total_todas') ? 'ini_dir_jor_todas' : 'ini_dir_jor_empresa') : '';
    if ((J.antesKv[0] || '') !== nota) mal.push('antes del número «' + (J.antesKv[0] || '') + '», se esperaba «' + nota + '»');
    if (nota && J.refs.lastIndexOf(nota) >= J.antesKv.length) mal.push('la nota de los totales también va después del número');
    const ahora = p.jornada.ahora ? (nota ? t('ini_dir_jor_ahora_filtro', { x: p.jornada.ahora }) : p.jornada.ahora) : '';
    if ((J.alertas[0] || '') !== ahora) mal.push('«ahora» «' + (J.alertas[0] || '') + '» ≠ «' + ahora + '»');
    if (J.barras.join(',') !== (p.jornada.barras.length > 1 ? p.jornada.barras.join(',') : '')) mal.push('las barras del día por día ' + J.barras.join(',') + ' ≠ ' + p.jornada.barras.join(','));
  }
  /* La franja: la disponibilidad de la pestaña, atenuada con la misma regla (`numFlojo`); bajo el piso, sin número. */
  if (p.idc.hay && !p.idc.vacio && p.idc.datos === pisoTxt) {
    if (a.palabra !== t('ini_dir_est_piso', { n: piso }) || a.color !== 'tenue') mal.push('bajo el piso, la franja dice «' + a.palabra + '» en ' + a.color);
  } else if (p.idc.hay && !p.idc.vacio && p.idc.pct !== '—') {
    if (a.palabra !== t('ini_dir_est', { p: num(p.idc.pct) })) mal.push('la franja dice «' + a.palabra + '» y la pestaña ' + p.idc.pct);
    if (a.color !== (p.idc.flojo ? 'tenue' : 'neutro')) mal.push('la franja en ' + a.color + ' con la pestaña ' + (p.idc.flojo ? 'atenuada' : 'a toda letra'));
  } else if (a.palabra !== t('ini_dir_sin_pruebas') || a.color !== 'tenue') mal.push('sin disponibilidad, la franja dice «' + a.palabra + '» en ' + a.color);
  return { mal: mal, conDato: conDato };
}
/* Elige en el menú (`#dashDep`, `#dashPer`) el primer valor que tenga, por el camino del menú (`dashFilterChange`). */
function p442dirFiltrar(id, cambio) {
  const s = document.getElementById(id), o = s && [...s.options].find(x => x.value);
  if (!o) return null;
  s.value = o.value; dashFilterChange(cambio); return o.value;
}
/* Cuenta cuántas veces se llama a cada función mientras corre `fn`, y las devuelve como estaban. `n` cuenta sólo las llamadas con
   OTRO panel que el que había antes (`DASH !== previo`): al terminar, `p440cArmar` devuelve el panel de antes y lo repinta
   (`dashUpdateHseqUI`), y si ése era el de HSEQ, su franja pasa por `hseqTotalesMarco` (`hseqEstadoPintar`). Eso es del panel de
   antes, no del inicio de Dirección. Medido el 2026-12-29 en la corrida larga: el espía contaba esa restauración, [1,0,0] en las tres
   familias que entran por `p440cArmar` y 0 en la demostración, que devuelve `DASH` sin repintar. `todas` las cuenta igual, y
   `quien` dice desde dónde llegó cada una: son para el control del caso de privacidad. */
function p442dirEspiar(nombres, fn) {
  const orig = {}, n = {}, todas = {}, quien = {}, previo = (typeof DASH !== 'undefined') ? DASH : null;
  const pila = () => String(new Error().stack || '').split('\n').slice(3, 7)
    .map(l => (/at (?:Object\.|window\.)?([\w$.]+) \(/.exec(l) || [null, '?'])[1]).join(' ← ');
  nombres.forEach(k => { orig[k] = window[k]; n[k] = 0; todas[k] = 0; quien[k] = [];
    window[k] = function () { todas[k]++; quien[k].push(pila()); if (DASH !== previo) n[k]++; return orig[k].apply(this, arguments); }; });
  try { return { r: fn(), n: n, todas: todas, quien: quien }; } finally { nombres.forEach(k => { window[k] = orig[k]; }); }
}
/* Los nombres de personas que llegan en la respuesta del servidor: los valores de `persona`, `nombre`, `name`, `empleado` y
   `nominaSinDato`, en cualquier lugar del paquete. */
function p442dirNombres(d) {
  const out = new Set(), areas = new Set(), K = /^(persona|nombre|name|empleado|sujeto)$/, A = /^(departamento|dep|area|área)$/i;
  const ir = (x, k) => {
    if (x == null) return;
    if (typeof x === 'string') { const s = x.trim(); if (k && A.test(k)) areas.add(s);
      else if (k && (K.test(k) || k === 'nominaSinDato') && s.length >= 2) out.add(s); return; }
    if (Array.isArray(x)) { x.forEach(v => ir(v, k)); return; }
    if (typeof x === 'object') Object.keys(x).forEach(c => ir(x[c], c));
  };
  ir(d, null);
  return [...out].filter(s => !areas.has(s));
}

/* ── 1 · Dirección tiene inicio, arriba de todo ─────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K17 · Dirección abre con su inicio arriba y la actividad debajo, en la cuenta, el visor del administrador y la demostración; con un seudónimo elegido, sin inicio', () => {
  /* R19 · el inicio lo concede `dashTabsFor` (vista `hseq` sin la marca de HSEQ, ADR 017: `['inicio','idc',…]`) y lo deja
     `dashOrderedTabs` mientras no haya una persona elegida; `inicioPanelRol` lo nombra «direccion» e `inicioPanelHtml` pinta el de
     Dirección. El inicio va PRIMERO en la lista, como en el panel de HSEQ y en el servicio médico: `dashOrderedTabs` sólo ordena, y
     P097 (`p097-pestanas-hseq.js`) exige que las dos listas coincidan. La primera versión de K17 dejaba `idc` primera, por analogía con
     `aptitud` en la del supervisor, y P097 se puso en rojo en la corrida de después: el supervisor la conserva porque `renderAptitud`
     pregunta por `DASH.tab === 'aptitud'`; nadie pregunta por `'idc'`. */
  if (p442dirSaltea()) return;
  const ref = {};
  P442DIR_CUATRO.forEach(k => {
    const fam = P442DIR_FAM[k], q = fam.q;
    const r = p442Pintar(fam, {}, () => { const a = p442dirLeer(), orden = { ord: dashOrderedTabs(), tabs: (DASH.tabs || []).slice() },
      puesto = p442dirFiltrar('dashPer', 'per'); return { a: a, orden: orden, p: p442dirLeer(), puesto: puesto }; });
    PRUEBAS.igual([r.a.vista, r.a.panel], ['hseq', 'direccion'], 'guarda: ' + q + ' es Dirección (la vista de HSEQ sin su marca, ADR 017)');
    PRUEBAS.igual(r.a.secs[0], 'inicio', '🔴 ' + q + ': la primera sección es el inicio · ' + r.a.secs.join(' · '));
    PRUEBAS.cierto(r.a.dir, '🔴 ' + q + ': y es el de Dirección (`.ini-dir`), no el de HSEQ');
    PRUEBAS.cierto(r.a.secs.indexOf('idc') > 0 && r.a.tab === 'inicio', 'R25 · ' + q + ': `idc` sigue en su lista, y `DASH.tab` (`tabs[0]`) es el inicio, como en HSEQ y en el servicio médico');
    PRUEBAS.igual(r.orden.ord, r.orden.tabs, 'P097 · ' + q + ': la lista de `dashTabsFor` ya viene en el orden de la pantalla (`dashOrderedTabs` no la cambia)');
    PRUEBAS.cierto(r.a.movTrasInicio && r.a.movAntesDelResto, '🔴 ' + q + ': «Actividad reciente» va debajo del inicio y arriba de las demás secciones');
    PRUEBAS.igual([r.a.franja, r.a.estadoVe, r.a.bar, r.a.chip, r.a.glos], [true, true, true, false, false],
      q + ': con la franja del estado y la botonera; sin el chip de confiabilidad ni el glosario de la franja (son de los totales de HSEQ)');
    PRUEBAS.igual([r.a.barTxt, r.a.barKey], [t('ini_dir_ver'), 'ini_dir_ver'], q + ': el botón del medio es «' + t('ini_dir_ver') + '», con su clave');
    ref[k] = { pilares: r.a.pilares.join(','), orden: r.a.orden.filter(x => x !== 'costos').join(',') };
    PRUEBAS.cierto(!!r.puesto, 'guarda: ' + q + ' tiene a alguien para elegir en el menú');
    PRUEBAS.falso(r.p.secs.indexOf('inicio') >= 0, '🔴 ' + q + ': con un seudónimo elegido no hay inicio · ' + r.p.secs.join(' · '));
    PRUEBAS.igual([r.p.franja, r.p.bar], [false, false], q + ': y sin inicio no van la franja ni la botonera');
    PRUEBAS.cierto(r.p.movArribaDeTodo, q + ': y la actividad vuelve arriba de todo, como sin inicio');
  });
  /* El visor del administrador y la demostración abren EL MISMO inicio que la cuenta: los mismos pilares y las mismas tarjetas. */
  PRUEBAS.igual([ref.visor, ref.demo].map(x => x && x.orden), [ref.cuenta.orden, ref.cuenta.orden], '🔴 el visor y la demostración muestran las mismas tarjetas que la cuenta · ' + ref.cuenta.orden);
  PRUEBAS.igual(ref.cuenta.pilares.split(',').slice(0, 3), ['ini_dir_p1', 'ini_dir_p2', 'ini_dir_p3'], 'los tres pilares: la disponibilidad, el riesgo y la prevención, la operación');
  /* Control · el panel de HSEQ sigue con su inicio (`renderHseqInicio`), sin `idc` y sin nada del de Dirección. */
  const h = p442Pintar(P442DIR_FAM.hseq, {}, p442dirLeer);
  PRUEBAS.igual([h.secs[0], h.dir, h.secs.indexOf('idc') >= 0, h.barKey], ['inicio', false, false, 'hsi_ver_semana'], 'control · el panel de HSEQ sigue con su inicio y su botón');
  /* DISCRIMINADORES · sin `inicio` en la lista de Dirección de `dashTabsFor`, Dirección abre como en la 7.89: con `idc` arriba de todo y
     sin botonera. Y sin la condición de Dirección en `dashOrderedTabs`, con un seudónimo elegido el inicio seguiría. */
  const LISTA = "const hseq = panel === 'hseq' ? ['inicio','mrfo','intervenciones','auditoria'] : ['inicio','idc','mrfo','intervenciones','auditoria'];";
  const sin = p442Sab('dashTabsFor', [[LISTA, "const hseq = panel === 'hseq' ? ['inicio','mrfo','intervenciones','auditoria'] : ['idc','mrfo','intervenciones','auditoria'];"]],
    () => p442Pintar(P442DIR_FAM.cuenta, {}, p442dirLeer));
  PRUEBAS.igual([sin.secs[0], sin.bar, sin.franja], ['idc', false, false], 'DISCRIMINADOR · sin `inicio` en su lista, Dirección abre con `idc`, sin franja ni botonera · ' + sin.secs.join(' · '));
  /* DISCRIMINADOR · con `idc` primera (la primera versión de K17), la pantalla igual abre con el inicio, pero la lista ya no viene en
     el orden de la pantalla: lo que P097 encontró. */
  const idcPrimera = p442Sab('dashTabsFor', [[LISTA, "const hseq = panel === 'hseq' ? ['inicio','mrfo','intervenciones','auditoria'] : ['idc','inicio','mrfo','intervenciones','auditoria'];"]],
    () => p442Pintar(P442DIR_FAM.cuenta, {}, () => ({ secs: p442dirLeer().secs, ord: dashOrderedTabs(), tabs: (DASH.tabs || []).slice(), tab: DASH.tab })));
  PRUEBAS.cierto(idcPrimera.secs[0] === 'inicio' && idcPrimera.tab === 'idc' && idcPrimera.ord.join() !== idcPrimera.tabs.join(),
    'DISCRIMINADOR · con `idc` primera en la lista, `DASH.tab` es `idc` y las dos listas difieren · ' + idcPrimera.tabs.join(',') + ' / ' + idcPrimera.ord.join(','));
  const per = p442Sab('dashOrderedTabs', [["(DASH.vista === 'hseq' && !hseqEsPanel())", 'false']],
    () => p442Pintar(P442DIR_FAM.cuenta, {}, () => { p442dirFiltrar('dashPer', 'per'); return p442dirLeer(); }));
  PRUEBAS.cierto(per.secs.indexOf('inicio') >= 0, 'DISCRIMINADOR · sin la condición de Dirección en `dashOrderedTabs`, con un seudónimo elegido el inicio sigue');
});

/* ── 2 · Una sola derivación (R21) ──────────────────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K17 · R21 · cada tarjeta y la franja dicen lo mismo que su pestaña (IDC, mapa de riesgo, intervenciones, costos, ciclo y jornada), en cada familia y con un departamento', () => {
  if (p442dirSaltea()) return;
  const medir = () => { const a = p442dirLeer(), p = p442dirPestanas(); return Object.assign(p442dirR21(a, p), { cab: a.cab }); };
  const conDato = {}, vueltas = [];
  P442DIR_CUATRO.concat(['largo']).forEach(k => {
    const fam = P442DIR_FAM[k];
    const r = p442Pintar(fam, {}, () => { const a = medir(); const dep = p442dirFiltrar('dashDep', 'dep'); return { a: a, dep: dep, f: dep ? medir() : null }; });
    PRUEBAS.igual(r.a.mal, [], '🔴 R21 · ' + fam.q + ': el inicio y la franja dicen lo de sus pestañas · con número: ' + r.a.conDato.join(', '));
    PRUEBAS.igual(r.a.cab, t('ini_dir_cab'), fam.q + ': el renglón de arriba dice que son totales');
    r.a.conDato.forEach(x => { conDato[x] = (conDato[x] || []).concat(fam.q); });
    vueltas.push(fam);
    if (!r.dep) return;
    PRUEBAS.igual(r.f.mal, [], '🔴 R21 · ' + fam.q + ' con «' + r.dep + '»: lo mismo, con el filtro');
    PRUEBAS.igual(r.f.cab, t('ini_dir_cab_filtro'), fam.q + ' con «' + r.dep + '»: el renglón de arriba dice que hay filtros');
  });
  /* Que la comparación no sea vacía: cada bloque se comparó CON un número en al menos una familia. */
  ['idc', 'mapa', 'interv', 'ciclo', 'jornada', 'costos'].forEach(x => PRUEBAS.cierto((conDato[x] || []).length > 0,
    'guarda: «' + x + '» se comparó con un número en ' + ((conDato[x] || []).join(', ') || 'ninguna familia')));
  /* DISCRIMINADORES · la disponibilidad contada sobre la nómina entera (el denominador de la cobertura) en vez de sobre quienes tienen
     datos, como la pestaña; las personas que requieren atención en lugar de las áreas; el % de cada área sobre toda la empresa; la
     tira en verde; y las barras del día por día con otra escala. Cada una es una derivación «que hace lo mismo»: la medición tiene que
     verla en alguna familia.
     ⚠️ La primera corrida tenía otras dos que no mordían, y por qué importa: «sobre toda la gente» daba lo mismo porque en estos datos
     toda la gente de los registros tiene dato, y «todas las áreas» daba lo mismo porque en las cinco familias cada área del mapa tiene
     a alguien que requiere atención. Un área sin nadie (la rama `x.mal > 0` en falso) no aparece en ningún dato de prueba; un área grande
     con una sola persona que requiere atención, sí: el caso 14. */
  const SAB = [
    ['inicioDireccionTarjeta', [["dashArco(I.pct, 100, false, { tono: I.numFlojo ? 'neutro' : 'verde', formato: pct })",
      "dashArco(Math.round(I.disp / Math.max(1, I.baseCob) * 100), 100, false, { tono: I.numFlojo ? 'neutro' : 'verde', formato: pct })"]], 'la disponibilidad sobre la nómina entera'],
    ['inicioDireccionTarjeta', [['conAlguien = areas.filter(x => x.mal > 0).length', 'conAlguien = areas.reduce((s, x) => s + x.mal, 0)']], 'las personas que requieren atención en lugar de las áreas'],
    ['inicioDireccionTarjeta', [['p: hseqMrfoPct(M.porDep[a])', 'p: Math.round(M.porDep[a].mal / M.gente.length * 100)']], 'el % de cada área sobre toda la empresa'],
    ['inicioDireccionTarjeta', [['hseqMrfoColor(x.p)', "'var(--sem-verde)'"]], 'la tira en verde'],
    ['inicioDireccionTarjeta', [["b.alto + '%", "(b.alto > 50 ? 100 : 2) + '%"]], 'las barras con otra escala']
  ];
  SAB.forEach(([fn, pares, que]) => {
    const vio = p442Sab(fn, pares, () => vueltas.map(fam => p442Pintar(fam, {}, medir).mal.length > 0));
    PRUEBAS.cierto(vio.some(Boolean), 'DISCRIMINADOR · ' + que + ': la medición lo ve en ' + vio.filter(Boolean).length + ' de ' + vio.length + ' familias');
  });
});

/* ── 3 · El período del ciclo ───────────────────────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K17 · R21 · R25 · al elegir otro período (7 y 30 días), el pilar de la operación sigue a Ciclo y Jornada sin repintar el panel (`cicloRepintar`)', () => {
  /* R25 · `cicloPeriodoSet` → `cicloRepintar` repinta Ciclo y Jornada sin `renderDash`: el pilar de la operación se rehace ahí con
     `inicioDireccionOpRepintar`, de las mismas funciones. Con 7 días alcanza lo traído (recorte en el cliente); con 30 se pide al
     servidor (`CICLO_PIDIENDO`), que acá nunca contesta (`p440cArmar` deja la red en espera). Se devuelven las globales del período
     y el ↻ como estaban (R18). */
  if (p442dirSaltea()) return;
  const correr = fam => p442Pintar(fam, {}, () => {
    const antes = { per: CICLO_PERIODO, pid: CICLO_PIDIENDO };
    const leer = () => { const a = p442dirLeer(), p = p442dirPestanas(); return { r21: p442dirR21(a, p), ciclo: a.t.ciclo, jornada: a.t.jornada, cic: p.ciclo, jor: p.jornada }; };
    try {
      const hoy = leer(), puede = cicloPuedeHistorico(), demo = !!DASH.demoMode, traidos = cicloDiasTraidos();
      cicloPeriodoSet('7'); const siete = leer();
      cicloPeriodoSet('30'); const treinta = leer();
      return { hoy: hoy, siete: siete, treinta: treinta, puede: puede, demo: demo, traidos: traidos, pidiendo: CICLO_PIDIENDO };
    } finally {
      CICLO_PERIODO = antes.per; CICLO_PIDIENDO = antes.pid;
      const b = document.getElementById('dashRefreshBtn'); if (b) { b.classList.remove('spin'); b.disabled = false; }
    }
  });
  let conHistorico = 0;
  ['cuenta', 'visor', 'demo'].forEach(k => {
    const fam = P442DIR_FAM[k], r = correr(fam), q = fam.q;
    PRUEBAS.igual(r.hoy.r21.mal, [], '🔴 ' + q + ' · «Hoy»: el pilar de la operación dice lo de Ciclo y Jornada');
    PRUEBAS.igual(r.siete.r21.mal, [], '🔴 R21 · ' + q + ' · 7 días: el inicio sigue al período');
    PRUEBAS.igual(r.treinta.r21.mal, [], '🔴 R21 · ' + q + ' · 30 días: el inicio sigue al período (o a su carga)');
    if (!r.puede) return;   // sin histórico no hay botones de período: sólo se mide que el inicio siga a sus pestañas (arriba)
    conHistorico++;
    PRUEBAS.cierto(r.siete.ciclo.kv === '—' || /\b7\b/.test(r.siete.ciclo.refs[0]), '🔴 ' + q + ' · 7 días: la tarjeta del ciclo nombra los 7 días · ' + r.siete.ciclo.refs[0]);
    /* con 30 días se pide al servidor salvo en la demostración o si ya se trajeron (`cicloPeriodoSet`: `alcanza`) */
    if (!r.demo && r.traidos < 30) PRUEBAS.igual([r.treinta.ciclo.refs[0], r.treinta.jornada.refs[0]], [t('per_cargando', { n: 30 }), t('per_cargando', { n: 30 })],
      '🔴 ' + q + ' · 30 días: mientras viaja, el ciclo y la jornada dicen que cargan, como sus pestañas');
  });
  PRUEBAS.cierto(conHistorico > 0, 'guarda: al menos una familia puede ver el histórico (`operacionalPeriodo.puedeVerHistorico`)');
  /* DISCRIMINADOR · sin `inicioDireccionOpRepintar` en `cicloRepintar`, el inicio se queda en «Hoy» mientras las pestañas cambian. */
  const mal = p442Sab('cicloRepintar', [['try { inicioDireccionOpRepintar(); } catch (e) {}', ';']],
    () => ['cuenta', 'visor', 'demo'].map(k => { const r = correr(P442DIR_FAM[k]); return r.siete.r21.mal.concat(r.treinta.r21.mal); }));
  PRUEBAS.cierto(mal.some(x => x.length > 0),
    'DISCRIMINADOR · sin el repintado del pilar, el inicio deja de decir lo de Ciclo y Jornada en ' + mal.filter(x => x.length).length + ' de 3 · ' +
    (mal.find(x => x.length) || []).slice(0, 2).join(' | '));
});

/* ── 4 · El estado de la franja ──────────────────────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K17 · la franja: la disponibilidad sin juicio de color; atenuada con la cobertura baja (y la cobertura al lado) o con un filtro; sin pruebas, tenue', () => {
  /* El estado no inventa un corte de riesgo: no hay uno para la disponibilidad en la app. Es el número de la pestaña IDC, con la regla
     de la pestaña para atenuarlo (`numFlojo` de `hseqIdcCuenta`: la cobertura por debajo de `dashCoberturaMinima` o un filtro de
     alcance). Ni signo ni chip: el chip es de la confiabilidad de los totales de HSEQ. */
  if (p442dirSaltea()) return;
  const C = dashCoberturaMinima();
  const n = p442Pintar(P442DIR_FAM.cuenta, {}, () => ({ a: p442dirLeer(), p: p442dirPestanas() }));
  PRUEBAS.cierto(!n.p.idc.flojo && n.p.idc.pct !== '—', 'guarda: la cuenta de Dirección tiene la cobertura sobre el corte · ' + n.p.idc.pct + ' / ' + n.p.idc.cob);
  PRUEBAS.igual([n.a.color, n.a.etapa, n.a.signo, n.a.cob], ['neutro', 'disponible', false, ''], '🔴 cobertura sobre el corte: la palabra a toda letra, sin signo ni cobertura al lado');
  PRUEBAS.igual(n.a.sub, t('ini_dir_est_sub', { c: p442dirNum(n.p.idc.cob), n: p442dirNum(n.p.idc.pers), m: Number((n.p.idc.pers.match(/\d+/g) || [])[1]) }),
    '🔴 y debajo, la cobertura con sus personas, la de la pestaña');
  const baja = p442Pintar(p442dirNomina1000(P442DIR_FAM.helitec), {}, () => ({ a: p442dirLeer(), p: p442dirPestanas() }));
  PRUEBAS.cierto(baja.p.idc.cobAlerta && baja.p.idc.flojo, 'guarda: con la nómina en 1000, la pestaña IDC marca la cobertura baja y atenúa el número');
  PRUEBAS.igual([baja.a.color, baja.a.etapa, baja.a.sub], ['tenue', 'cobertura_baja', t('ini_dir_est_floja', { c: C })], '🔴 cobertura baja: tenue, y dice por qué');
  PRUEBAS.igual(baja.a.cob, t('hse_n_de_m', { n: p442dirNum(baja.p.idc.pers), m: Number((baja.p.idc.pers.match(/\d+/g) || [])[1]) }),
    '🔴 con la cobertura al lado de la palabra, la de la pestaña (' + baja.p.idc.pers + '), como en HSEQ');
  PRUEBAS.cierto(baja.a.t.encond.flojo && baja.a.t.encond.trazo === 'var(--ch-neutro)', 'y la tarjeta, atenuada: el número gris y el arco gris');
  PRUEBAS.cierto(baja.a.aria.indexOf(baja.a.cob) >= 0 && baja.a.aria.indexOf(baja.a.sub) >= 0, 'el nombre accesible lleva la aclaración y la cobertura');
  /* K17 · con un departamento de `anonN` personas con datos (el borde del piso de anonimato, el caso 13): con menos, el porcentaje no
     sale y la franja dice por qué. */
  const nPiso = p442dirPiso();
  const fil = p442Pintar(p442dirArea(P442DIR_FAM.cuenta, nPiso), {}, () => { p442dirElegir('dashDep', P442DIR_AREA, 'dep'); return { a: p442dirLeer(), p: p442dirPestanas() }; });
  PRUEBAS.cierto(fil.p.idc.solo && fil.p.idc.pct !== '—', 'guarda: con un departamento de ' + nPiso + ' personas con datos, la pestaña IDC no muestra la cobertura y sí el porcentaje · ' + fil.p.idc.pct);
  PRUEBAS.igual([fil.a.color, fil.a.etapa, fil.a.sub, fil.a.cob], ['tenue', 'con_filtro', t('ini_dir_est_filtro'), ''], '🔴 con un filtro: tenue, y dice que la cobertura no se conoce');
  const sin = p442Pintar(p442dirSinPruebas(P442DIR_FAM.cuenta), {}, () => { const a = p442dirLeer(), p = p442dirPestanas(); return { a: a, p: p, r21: p442dirR21(a, p).mal }; });
  PRUEBAS.igual([sin.a.palabra, sin.a.color, sin.a.etapa], [t('ini_dir_sin_pruebas'), 'tenue', null], '🔴 sin pruebas: «' + t('ini_dir_sin_pruebas') + '», tenue');
  PRUEBAS.igual(['encond', 'cobertura', 'mapa'].map(k => sin.a.t[k].kv), ['—', '—', '—'], 'y las tarjetas de la disponibilidad y del mapa, con «—»: nunca un cero que no se midió');
  PRUEBAS.igual(sin.r21, [], 'R21 · y la pestaña IDC tampoco tiene a quién contar');
  /* DISCRIMINADOR · sin la rama de la cobertura baja, la franja dice el número a toda letra con la cobertura en 0 %. */
  const mal = p442Sab('inicioDireccionEstado', [['if (I.cobFlaca) return inicioEstadoMarcado(', 'if (false) return inicioEstadoMarcado(']],
    () => p442Pintar(p442dirNomina1000(P442DIR_FAM.helitec), {}, p442dirLeer));
  PRUEBAS.igual(mal.color, 'neutro', 'DISCRIMINADOR · sin la rama de la cobertura baja, la franja queda a toda letra');
});

/* ── 5 · Privacidad ──────────────────────────────────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔒 K17 · R19 · el inicio de Dirección no muestra nombres, seudónimos ni un valor de test, y no llega a los totales de HSEQ', () => {
  /* R19 · lo que el inicio muestra ya lo muestran las pestañas de Dirección, que lo cuentan con las MISMAS funciones (ver arriba).
     El derecho de Dirección a esas cifras sale del servidor: `anonimizarHseq` (seudónimos) y su lista `CAMPOS_HSEQ`, que le manda
     `registros` con la identidad sola y la clasificación por seudónimo en `aptitud`. El inicio no agrega ninguna: cuenta personas,
     áreas y hechos, sin decir quién. Ni los nombres de la nómina que la pestaña IDC lista («nunca se midieron»), ni los seudónimos,
     ni el nombre de un indicador. Y nunca pasa por los totales de HSEQ (`hseqTotalesMarco`, `renderHseqInicio`, `hseqSemanaAbrir`). */
  if (p442dirSaltea()) return;
  const ESPIAS = ['hseqTotalesMarco', 'renderHseqInicio', 'hseqSemanaAbrir'];
  /* el panel que dejó el caso de antes: es el que `p440cArmar` devuelve al terminar cada familia (ver `p442dirEspiar`) */
  const base = (typeof DASH !== 'undefined') ? DASH : null;
  PRUEBAS.cierto(true, 'medido · el panel que había antes del caso: ' + (base ? base.vista + (base.panel ? ' · ' + base.panel : '') : 'ninguno'));
  const ETIQ = Object.keys(METRIC_LABELS_DEF).map(m => METRIC_LABELS[m]).filter(x => x && x.length > 3);
  const DEC = /\d[.,]\d(?!\d\d)/;   // un decimal; los miles de un monto («$1.234.000») no cuentan
  const tocarTodo = () => {
    const a = p442dirLeer();
    document.querySelector('#hseqBar .hseq-bar-ini').click();
    document.querySelector('#hseqBar .hseq-bar-sem').click();
    document.getElementById('hseqInfoBtn').click();
    a.guia = p442dirTxt(document.getElementById('hseqGuiaTexto'));
    hseqGuiaCerrar();
    /* lo que ya mostraban las pestañas (anterior a K17): cuántos nombres del paquete aparecen en IDC y en Jornada */
    a.pest = { idc: p442dirTxt(document.getElementById('dsec-idc')), jor: p442dirTxt(document.getElementById('dsec-jornada')) };
    return a;
  };
  const revisar = (fam, nombres) => {
    const x = p442dirEspiar(ESPIAS, () => p442Pintar(fam, {}, tocarTodo)), a = x.r;
    const todo = [a.texto, a.aria || '', a.guia, (a.t.mapa && a.t.mapa.tiraAria) || '', (a.t.jornada && a.t.jornada.refs.join(' ')) || ''].join(' · ');
    const vistos = nombres.filter(nm => todo.indexOf(nm) >= 0 || a.iniHtml.indexOf(esc(nm)) >= 0);
    return { a: a, n: x.n, todas: x.todas, quien: x.quien, todo: todo, vistos: vistos, alias: (todo.match(/\bP\d+\b/) || [null])[0],
      etiq: ETIQ.filter(e => todo.indexOf(e) >= 0), dec: (todo.match(DEC) || [null])[0], pest: a.pest };
  };
  P442DIR_CUATRO.forEach(k => {
    const fam = P442DIR_FAM[k];
    let nombres = [];
    if (fam.x) { const d = fam.x().d; nombres = p442dirNombres(d);
      const claves = new Set(); (d.registros || []).forEach(r => Object.keys(r).forEach(c => claves.add(c)));
      PRUEBAS.igual(['fatiga', 'kss', 'cansancio', 'estres', 'ansiedad', 'depresion', 'gastro'].filter(m => claves.has(m)), [],
        '🔒 R19 · ' + fam.q + ': los registros que manda el servidor no traen ningún valor de indicador · ' + [...claves].sort().join(','));
    } else nombres = p418pPanel('hseq', {}, () => p442dirNombres(DASH));
    PRUEBAS.alMenos(nombres.length, 2, 'guarda: ' + fam.q + ' trae nombres o seudónimos que buscar · ' + nombres.slice(0, 4).join(', '));
    const r = revisar(fam, nombres);
    PRUEBAS.igual(r.vistos, [], '🔒 ' + fam.q + ': ningún nombre ni seudónimo de la respuesta en el inicio, la franja, la botonera ni la guía');
    PRUEBAS.igual(r.alias, null, '🔒 ' + fam.q + ': ningún seudónimo (P1, P2…)');
    PRUEBAS.igual([r.a.conM, r.etiq], [0, []], '🔒 ' + fam.q + ': ninguna tarjeta de un test (`data-m`) ni el nombre de un indicador');
    PRUEBAS.igual(r.dec, null, '🔒 ' + fam.q + ': ningún número con decimales (un promedio o un valor de test)');
    PRUEBAS.igual(ESPIAS.map(s => r.n[s]), [0, 0, 0], '🔒 ' + fam.q + ': ni los totales de HSEQ ni su hoja de la semana, al pintar ni al tocar la botonera');
    PRUEBAS.falso(/\bapto\b|\bunfit\b/i.test(r.todo), '🔴 R2 · ' + fam.q + ': ni «apto» ni «no apto»');
    /* MEDIDO, no afirmado (anterior a K17, fuera de su alcance): las pestañas IDC y Jornada de Dirección ya listan nombres del paquete
       («nunca se midieron», `renderHseqIdc`; las jornadas, `renderJornada`). Va al informe. */
    /* seudónimo (P1, P2…) o nombre escrito: se cuentan aparte, y de los nombres sólo se dejan las iniciales */
    const esAlias = s => /^P\d+$/.test(s), cuenta = xs => xs.filter(esAlias).length + ' seudónimos y ' + xs.filter(s => !esAlias(s)).length + ' nombres';
    const enIdc = nombres.filter(nm => r.pest.idc.indexOf(nm) >= 0), enJor = nombres.filter(nm => r.pest.jor.indexOf(nm) >= 0);
    PRUEBAS.cierto(true, 'medido · ' + fam.q + ': en el paquete, ' + cuenta(nombres) + ' (`nominaSinDato`: ' + ((fam.x ? fam.x().d : DASH || {}).nominaSinDato || []).length +
      '); en la pestaña IDC, ' + cuenta(enIdc) + '; en Jornada, ' + cuenta(enJor) + ' · ' +
      enIdc.concat(enJor).filter(s => !esAlias(s)).slice(0, 3).map(s => s.replace(/(\S)\S*/g, '$1.')).join(', '));
  });
  /* DISCRIMINADORES · el primer seudónimo en el renglón de arriba; el inicio de HSEQ en lugar del de Dirección (sin su línea en
     `inicioPanelHtml`); y el botón del medio sin su rama de Dirección (cae en la hoja de la semana de HSEQ). */
  const CAB = "esc(t(hseqFiltroDeAlcance() ? 'ini_dir_cab_filtro' : 'ini_dir_cab'))";
  const fuga = p442Sab('inicioDireccionHtml', [[CAB, "esc(((DASH.registros || [])[0] || {}).persona || '')"]],
    () => revisar(P442DIR_FAM.cuenta, p442dirNombres(P442DIR_FAM.cuenta.x().d)));
  PRUEBAS.cierto(fuga.vistos.length > 0 || !!fuga.alias, 'DISCRIMINADOR · con el primer seudónimo en el renglón de arriba, la medición lo ve · ' + (fuga.alias || fuga.vistos[0]));
  const hseq = p442Sab('inicioPanelHtml', [["if (rol === 'direccion') return inicioDireccionHtml((DASH && DASH._iniDir) || inicioDireccionCuenta(rows));", ';']],
    () => revisar(P442DIR_FAM.cuenta, []));
  PRUEBAS.cierto(hseq.n.renderHseqInicio > 0 && hseq.n.hseqTotalesMarco > 0, 'DISCRIMINADOR · sin la línea de Dirección en `inicioPanelHtml`, el espía ve el inicio de HSEQ');
  const semana = p442Sab('inicioPanelBarAccion', [["if (rol === 'direccion'){ inicioDireccionVerMapa(); return; }", ';']],
    () => { try { return revisar(P442DIR_FAM.cuenta, []); } finally { try { hseqSemanaCerrar(); } catch (e) {} } });
  PRUEBAS.cierto(semana.n.hseqSemanaAbrir > 0, 'DISCRIMINADOR · sin la rama de Dirección, el botón abre la hoja de la semana de HSEQ');
  /* CONTROL del espía · con el panel de HSEQ como el de antes (así quedó en la corrida larga del 2026-12-29), la restauración de
     `p440cArmar` pasa por los totales de HSEQ: el espía la ve (`todas`) y no la cuenta (`n`), porque es del panel de antes. El panel
     de HSEQ sale de pintarlo por el camino real (R17); al final vuelve el que había, repintado. Los discriminadores de arriba son el
     otro lado: lo que pasa con el panel de Dirección puesto, el espía lo cuenta. */
  const dHseq = p442Pintar(P442DIR_FAM.hseq, {}, () => DASH);
  let ctl = null;
  try { DASH = dHseq; ctl = revisar(P442DIR_FAM.cuenta, []); } finally { DASH = base; try { dashUpdateHseqUI(); } catch (e) {} }
  PRUEBAS.cierto(!!dHseq && dHseq.vista === 'hseq' && dHseq.panel === 'hseq', 'guarda del control: el panel de HSEQ de Helitec, pintado por `onDashData`');
  PRUEBAS.cierto(ctl.todas.hseqTotalesMarco > 0 && ESPIAS.every(s => ctl.n[s] === 0),
    'CONTROL del espía · con el panel de HSEQ antes, la restauración pasa por sus totales (' + ctl.todas.hseqTotalesMarco + ' · ' +
    (ctl.quien.hseqTotalesMarco[0] || '—') + ') y el espía no la cuenta: es del panel de antes');
});

/* ── 6 · La botonera hace lo suyo ───────────────────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K17 · «Ver mapa de riesgo ›» lleva al mapa por área y le da el foco; ⌂ vuelve arriba; la ⓘ, cerrada de entrada, es la guía de Dirección (R5)', () => {
  /* `inicioPanelBarAccion` → `inicioDireccionVerMapa` → `dashScrollTo('mrfo')`. El desplazamiento suave no avanza con la pestaña oculta
     (pruebas/LEEME.md): el de `#dashScroll` se reemplaza, sólo en este elemento y durante la medición, por uno que llega de una vez al
     mismo lugar que pide (como en K05). */
  if (p442dirSaltea()) return;
  const medir = () => {
    const sc = document.getElementById('dashScroll');
    sc.scrollTo = function (o) { this.scrollTop = (o && typeof o === 'object') ? o.top : o; };
    try {
      const guiaCerrada = document.getElementById('hseqGuia').hidden;
      document.querySelector('#hseqBar .hseq-bar-sem').click();
      const sec = document.getElementById('dsec-mrfo'), S = sc.getBoundingClientRect();
      const r = { y: sec ? Math.round(sec.getBoundingClientRect().top - S.top) : null, foco: document.activeElement === sec, bajo: sc.scrollTop,
        guiaCerrada: guiaCerrada, semana: document.getElementById('hseqSemanaOv').classList.contains('show') };
      document.querySelector('#hseqBar .hseq-bar-ini').click();
      r.arriba = sc.scrollTop;
      document.getElementById('hseqInfoBtn').click();
      r.guia = document.getElementById('hseqGuiaTexto').textContent; r.guiaAbierta = !document.getElementById('hseqGuia').hidden;
      r.expandida = document.getElementById('hseqInfoBtn').getAttribute('aria-expanded');
      r.esperada = p442dirPlano(inicioDireccionGuiaHtml()); r.costos = dashOrderedTabs().indexOf('costos') >= 0;
      hseqGuiaCerrar();
      return r;
    } finally { delete sc.scrollTo; try { hseqSemanaCerrar(); } catch (e) {} }
  };
  const vistos = { con: 0, sin: 0 };
  ['cuenta', 'visor', 'demo', 'helitec'].forEach(k => {
    const q = P442DIR_FAM[k].q, r = p442Pintar(P442DIR_FAM[k], {}, medir);
    /* `dashScrollTo` deja la sección a 6 px del borde de arriba (`top - 6`), como el botón del supervisor */
    PRUEBAS.cierto(r.bajo > 0 && r.y != null && Math.abs(r.y - 6) <= 2, '🔴 ' + q + ': «Ver mapa de riesgo» deja el mapa arriba de todo · a ' + r.y + ' px (desplazó ' + r.bajo + ')');
    PRUEBAS.cierto(r.foco, q + ': y le da el foco, para el teclado y el lector de pantalla');
    PRUEBAS.falso(r.semana, '🔴 ' + q + ': nunca la hoja de la semana de HSEQ');
    PRUEBAS.igual(r.arriba, 0, '🔴 ' + q + ': el ⌂ vuelve al principio');
    PRUEBAS.cierto(r.guiaCerrada, 'R5 · ' + q + ': la guía empieza cerrada');
    PRUEBAS.cierto(r.guiaAbierta && r.expandida === 'true' && r.guia === r.esperada, '🔴 R5 · ' + q + ': la ⓘ abre la guía de Dirección');
    PRUEBAS.igual(r.guia.indexOf(p442dirPlano(t('ini_dir_guia_costos'))) >= 0, r.costos, q + ': el párrafo de los costos va sólo con la pestaña de costos (' + r.costos + ')');
    vistos[r.costos ? 'con' : 'sin']++;
  });
  PRUEBAS.cierto(vistos.con > 0 && vistos.sin > 0, 'guarda: se vio la guía con y sin la pestaña de costos · ' + JSON.stringify(vistos));
  /* La guía dice lo que pide el encargo: qué muestra, que no hay nombres ni resultados de tests, y que la decisión médica es del servicio. */
  const g = p442dirPlano(t('ini_dir_guia', { c: 70, n: 3 }));
  PRUEBAS.cierto(/no hay nombres, seudónimos ni el resultado del test de nadie/.test(g) && /servicio médico/.test(g), 'R5 · la guía dice que aquí no hay nombres ni resultados, y quién decide');
  /* DISCRIMINADORES · sin la rama del botón, no va al mapa; y sin la línea de la guía, la ⓘ dice la de HSEQ. */
  const mal = p442Sab('inicioPanelBarAccion', [["if (rol === 'direccion'){ inicioDireccionVerMapa(); return; }", ';']], () => p442Pintar(P442DIR_FAM.cuenta, {}, medir));
  PRUEBAS.cierto(mal.semana || !mal.foco, 'DISCRIMINADOR · sin la rama de Dirección, el botón no lleva al mapa (abre la hoja de HSEQ)');
  const guia = p442Sab('inicioPanelGuiaHtml', [["if (rol === 'direccion') return inicioDireccionGuiaHtml();", ';']], () => p442Pintar(P442DIR_FAM.cuenta, {}, medir));
  PRUEBAS.cierto(guia.guia !== guia.esperada, 'DISCRIMINADOR · sin su línea, la ⓘ de Dirección no dice su guía');
});

/* ── 7 · La primera pantalla y la letra ──────────────────────────────────────────────────────────────────────────── */
function p442dirPrimeraPantalla() {
  const sc = document.getElementById('dashScroll'); sc.scrollTop = 0; void document.body.offsetWidth;
  const S = sc.getBoundingClientRect(), bar = document.getElementById('hseqBar');
  const piso = Math.min(S.bottom, innerHeight, (bar && p418pVisible(bar)) ? bar.getBoundingClientRect().top : Infinity);
  const p1 = document.querySelector('#dsec-inicio .hsi-pilar[data-pilar="ini_dir_p1"]'), est = document.getElementById('dashEstado');
  const arcos = [...document.querySelectorAll('#dsec-inicio [data-pilar="ini_dir_p1"] .kpi-arco')].filter(a => {
    const r = a.getBoundingClientRect(); return r.width > 1 && r.top >= S.top - 1 && r.bottom <= piso + 1; }).length;
  /* la letra de cada texto del inicio, la franja y la botonera que se ve */
  const chicos = [];
  [document.getElementById('dsec-inicio'), est, bar].forEach(raiz => { if (!raiz) return;
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) { const el = n.parentElement; if (!n.textContent.trim() || !el || !p418pVisible(el)) continue;
      const f = parseFloat(getComputedStyle(el).fontSize); if (f < 11.95) chicos.push(n.textContent.trim().slice(0, 30) + ' · ' + f); } });
  return { p1: p1 ? Math.round(p1.getBoundingClientRect().bottom) : null, p1Arriba: p1 ? Math.round(p1.getBoundingClientRect().top - S.top) : null,
    piso: Math.round(piso), arcos: arcos,
    est: est && p418pVisible(est) ? Math.round(est.getBoundingClientRect().top - S.top) : null, chicos: chicos };
}
PRUEBAS.caso('🔴 K17 · la primera pantalla de Dirección: la franja y el pilar de la disponibilidad (sus dos arcos) se ven sin desplazar, a 375 y a 1366; nada por debajo de 12 px', () => {
  if (p442dirSaltea()) return;
  const out = [];
  [['cuenta', 375, 812], ['visor', 375, 812], ['demo', 375, 812], ['cuenta', 1366, 768], ['demo', 1366, 768], ['cuenta', 768, 1024]].forEach(([k, w, h]) => {
    const r = p442Pintar(P442DIR_FAM[k], { ancho: w, alto: h }, p442dirPrimeraPantalla), q = P442DIR_FAM[k].q + ' a ' + w;
    out.push(k + '@' + w + ': el pilar termina en ' + r.p1 + ' (piso ' + r.piso + ')');
    PRUEBAS.cierto(r.est != null && r.est >= 0 && r.est < r.p1Arriba, q + ': la franja del estado se ve, arriba del pilar · a ' + r.est + ' px, el pilar a ' + r.p1Arriba);
    PRUEBAS.cierto(r.p1 != null && r.p1 <= r.piso, '🔴 ' + q + ': el pilar de la disponibilidad se ve entero sin desplazar · ' + r.p1 + ' de ' + r.piso);
    PRUEBAS.igual(r.arcos, 2, q + ': con sus dos arcos a la vista (en condiciones y nómina medida)');
    PRUEBAS.igual(r.chicos, [], '🔴 ' + q + ': ningún texto del inicio, la franja ni la botonera por debajo de 12 px');
  });
  PRUEBAS.cierto(true, 'medido · ' + out.join(' · '));
  /* DISCRIMINADOR · las aclaraciones de las tarjetas a 9 px se ven como chicas; y un renglón de arriba enorme empuja el pilar. */
  const chica = p442Pintar(P442DIR_FAM.cuenta, { sabotaje: '.ini-dir .kref { font-size: 9px !important; }' }, p442dirPrimeraPantalla);
  PRUEBAS.cierto(chica.chicos.length > 0, 'DISCRIMINADOR · con las aclaraciones a 9 px, la medición las ve · ' + chica.chicos.length);
  const baja = p442Pintar(P442DIR_FAM.cuenta, { sabotaje: '.ini-dir .hsi-cab { display: block; height: 900px; }' }, p442dirPrimeraPantalla);
  PRUEBAS.cierto(baja.p1 > baja.piso, 'DISCRIMINADOR · con el renglón de arriba de 900 px, el pilar queda abajo · ' + baja.p1 + ' de ' + baja.piso);
});

/* ── 8 · Una sola zona abajo ────────────────────────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K17 · R24 · la botonera de Dirección: nada se pisa abajo (320 y 375, Normal y «Muy grande»), el botón del medio se lee entero, y lo último del panel queda arriba del ⌂ y del ojo', () => {
  /* R19 · `dashUpdateHseqUI` muestra la botonera con `inicioPanelRol` ('direccion') y `inicioPanelBarRotulo` le pone «Ver mapa de
     riesgo ›». R24 · inventario: los hijos de `#portalDash` que flotan (`p442Flotantes`), por familia; el ⌂ del administrador en el
     visor y el ojo en la demostración suben por encima de la botonera con la regla de K04 sobre `.dash-scroll` (todo panel con
     botonera). Como en K05. */
  if (p442dirSaltea()) return;
  const cruce = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
  const reservaChico = () => { const sc = document.getElementById('dashScroll'), chico = ['admFab', 'demoFab'].map(id => document.getElementById(id)).find(p418pVisible);
    return { chico: chico ? chico.id : null, reserva: Math.round(parseFloat(getComputedStyle(sc).paddingBottom)),
      necesita: chico ? Math.round(sc.getBoundingClientRect().bottom - chico.getBoundingClientRect().top) : null }; };
  /* El ojo lo enciende `demoPintarBarra` sólo con `DEMO_PAYLOAD`, que la entrada real (`portalVerDemo`) guarda antes de `onDashData`;
     `p418pPanel` no lo guarda: se guarda igual que ahí y se devuelve al terminar (como en K04 y K05). */
  const conOjo = (o, fn) => {
    let antes; try { antes = DEMO_PAYLOAD; } catch (e) {}
    try {
      return p418pPanel('hseq', Object.assign({}, o, { transformar: p => { DEMO_PAYLOAD = { d: p, params: { action: 'demo' }, scope: 'Empresa Demo', lang: idiomaActual() }; return p; } }), fn);
    } finally { try { DEMO_PAYLOAD = antes; demoPintarBarra(); } catch (e) {} }
  };
  const FAMS = { 'cuenta · Dirección': (o, fn) => p442Pintar(P442DIR_FAM.cuenta, o, fn), 'visor · Dirección': (o, fn) => p442Pintar(P442DIR_FAM.visor, o, fn),
    'demo · Dirección': (o, fn) => conOjo(o, fn) };
  Object.keys(FAMS).forEach(q => [[375, 812, 1], [375, 812, 3], [320, 693, 1], [320, 693, 3]].forEach(([w, h, n]) => {
    const r = FAMS[q]({ ancho: w, alto: h, nivel: n }, () => {
      const fl = p442Flotantes(), b = document.querySelector('#hseqBar .hseq-bar-sem'), cs = getComputedStyle(b), pisan = [];
      for (let i = 0; i < fl.length; i++) for (let j = i + 1; j < fl.length; j++) if (cruce(fl[i], fl[j]) > 0.5) pisan.push(fl[i].id + ' × ' + fl[j].id);
      const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.25;
      return { ids: fl.map(f => f.id), pisan: pisan, bar: p418pVisible(document.getElementById('hseqBar')), txt: b.textContent.trim(),
        renglones: Math.round((b.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)) / lh),
        corta: b.scrollWidth > b.clientWidth + 1 || cs.textOverflow === 'ellipsis', letra: parseFloat(cs.fontSize), chico: reservaChico() };
    });
    const qq = q + ' a ' + w + ' con letra ' + n;
    PRUEBAS.igual([r.bar, r.txt], [true, t('ini_dir_ver')], '🔴 ' + qq + ': la botonera, con «' + t('ini_dir_ver') + '»');
    PRUEBAS.igual(r.pisan, [], '🔴 R24 · ' + qq + ': ningún flotante pisa a otro · ' + r.ids.join(', '));
    PRUEBAS.cierto(!r.corta && r.letra >= 11.95, qq + ': el botón del medio no se corta y su letra es de 12 px o más · ' + r.renglones + ' renglón(es)');
    if (w === 320 && n === 1) PRUEBAS.comoMucho(r.renglones, 2, qq + ': el botón del medio entra en dos renglones como mucho');
    if (q !== 'cuenta · Dirección') {
      PRUEBAS.cierto(!!r.chico.chico, 'guarda: ' + qq + ': el flotante chico a la vista · ' + r.chico.chico);
      PRUEBAS.cierto(r.chico.chico && r.chico.reserva >= r.chico.necesita, '🔴 R24 · ' + qq + ': lo último del panel queda arriba del ' + r.chico.chico + ' · ' +
        r.chico.reserva + ' px de margen, ' + r.chico.necesita + ' hasta el flotante');
    }
  }));
  /* DISCRIMINADOR · el ⌂ del administrador abajo de todo pisa la botonera de Dirección. */
  const baja = p442Pintar(P442DIR_FAM.visor, { sabotaje: '#portalDash.con-hseq-bar .adm-fab { bottom: 1.1rem !important; }' }, () => {
    const fl = p442Flotantes(); let x = 0; for (let i = 0; i < fl.length; i++) for (let j = i + 1; j < fl.length; j++) x += cruce(fl[i], fl[j]); return x; });
  PRUEBAS.cierto(baja > 0.5, 'DISCRIMINADOR · con el ⌂ del administrador abajo de todo, pisa la botonera · ' + Math.round(baja) + ' px²');
});

/* ── 9 · Con datos larguísimos ──────────────────────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K17 · con nombres de área larguísimos (y uno de una sola palabra), a 320 y 375 y con las tres letras, nada del inicio se sale de su tarjeta ni de la pantalla, se corta con «…» ni parte una palabra que entra', () => {
  /* K02 · «palabras enteras»: la tarjeta no baja de su palabra más larga (`.hsi .kpi { min-width: min-content }`) y, si no entra al
     lado de la otra, baja al renglón siguiente. ⚠️ La primera versión de la línea del área llevaba `overflow-wrap: anywhere`, que anula
     ese mínimo (lo dice el comentario de K02 en el CSS): a 375 con «Muy grande» partía «Mantenimiento» en dos renglones. Medido en la
     corrida iter3, antes del arreglo. */
  if (p442dirSaltea()) return;
  const medir = () => {
    const ini = document.getElementById('dsec-inicio'), sale = [], cortado = [];
    const nom = el => (el.getAttribute('class') || el.tagName) + '';
    if (ini) ini.querySelectorAll('.kpi[data-ini]').forEach(k => { const K = k.getBoundingClientRect();
      [k, ...k.querySelectorAll('*')].forEach(el => {
        if (!p418pVisible(el)) return;
        const cs = getComputedStyle(el), r = el.getBoundingClientRect();
        if (el.scrollWidth > el.clientWidth + 1 && cs.overflowX !== 'visible') sale.push(nom(el));
        if (el !== k && (r.right > K.right + 1 || r.left < K.left - 1)) sale.push(nom(el) + ' fuera de la tarjeta');
        if (cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1) cortado.push(nom(el));
      }); });
    const kpis = ini ? [...ini.querySelectorAll('.kpi[data-ini]')] : [];
    const fuera = kpis.filter(k => { const r = k.getBoundingClientRect(), p = k.closest('.hsi-pilar').getBoundingClientRect(); return r.right > p.right + 1 || r.left < p.left - 1; })
      .map(k => k.dataset.ini);
    const area = ini && ini.querySelector('.ini-dir-area'), est = document.getElementById('dashEstado');
    /* el panel es una capa fija: que la página no se ensanche no dice que el panel no se salga. Se mira también cada pilar contra la
       ventana y si el inicio (`#dsec-inicio`) tiene algo más ancho que su caja (lo que haría deslizar el panel de costado). */
    const pilarFuera = ini ? [...ini.querySelectorAll('.hsi-pilar')].filter(x => { const r = x.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1; })
      .map(x => x.dataset.pilar) : [];
    return { sale: sale, cortado: cortado, fuera: fuera, area: area ? area.textContent : '', ancho: document.documentElement.scrollWidth - innerWidth,
      estSale: est ? est.scrollWidth > est.clientWidth + 1 : false, partidas: ini ? p440kPartidas(ini) : [],
      pilarFuera: pilarFuera, desliza: ini ? ini.scrollWidth - ini.clientWidth : 0 };
  };
  [[375, 812, 1], [375, 812, 2], [375, 812, 3], [320, 693, 1], [320, 693, 2], [320, 693, 3]].forEach(([w, h, n]) => {
    const r = p442Pintar(P442DIR_FAM.largo, { ancho: w, alto: h, nivel: n }, medir), q = 'nombres largos a ' + w + ' con letra ' + n;
    PRUEBAS.cierto(r.area.length > 40, 'guarda: ' + q + ': la línea del área más alta trae un nombre largo · ' + r.area.slice(0, 60));
    PRUEBAS.igual(r.fuera, [], '🔴 ' + q + ': ninguna tarjeta se sale de su pilar');
    PRUEBAS.igual([r.sale, r.cortado], [[], []], '🔴 ' + q + ': nada se desliza ni se corta con «…» dentro de las tarjetas');
    PRUEBAS.cierto(r.ancho <= 0 && !r.estSale, q + ': y la página no se ensancha ni la franja se sale · ' + r.ancho);
    PRUEBAS.igual([r.pilarFuera, r.desliza > 1], [[], false], '🔴 ' + q + ': ningún pilar se sale de la pantalla y nada del inicio es más ancho que su caja · ' + r.desliza);
    /* una palabra partida en dos renglones (el detector de P360, `p440kPartidas`) */
    PRUEBAS.igual(r.partidas, [], '🔴 K02 · ' + q + ': ninguna palabra partida en dos renglones');
  });
  /* DISCRIMINADOR · con `anywhere` otra vez en la línea del área, a 375 con «Muy grande» se parte una palabra (el defecto de la primera
     versión). */
  const anyw = p442Pintar(P442DIR_FAM.largo, { ancho: 375, alto: 812, nivel: 3, sabotaje: '.ini-dir-area { overflow-wrap: anywhere !important; }' }, medir);
  PRUEBAS.cierto(anyw.partidas.length > 0, 'DISCRIMINADOR · con `overflow-wrap: anywhere` en la línea del área, la medición ve la palabra partida · ' + anyw.partidas.join(' | '));
  /* UNA SOLA PALABRA MÁS ANCHA QUE EL PILAR (un código de área sin espacios). `break-word` no achica el mínimo de la tarjeta
     (`.hsi .kpi { min-width: min-content }`): sin la regla de la tarjeta del mapa (`min-width: auto; max-width: 100%`), la tarjeta se
     sale de su pilar. Con la regla, queda en su renglón y la palabra, y sólo ella, se corta. Entra por el camino real de la
     demostración (`p418pPanel('hseq')` es Dirección), con el departamento cambiado en la respuesta, como `p418pLargo`. */
  const gigante = p => JSON.parse(JSON.stringify(p).replace(/"departamento":"([^"]+)"/g, (x, v) => '"departamento":"' + v.replace(/\s+/g, '') + 'Aeronauticoyequiposdetierraintegradosdelaflota"'));
  const unaPalabra = (w, h, n, sab) => p418pPanel('hseq', { ancho: w, alto: h, nivel: n, transformar: gigante, sabotaje: sab }, medir);
  [[375, 812, 1], [320, 693, 3]].forEach(([w, h, n]) => {
    const r = unaPalabra(w, h, n), q = 'un área de una sola palabra a ' + w + ' con letra ' + n;
    PRUEBAS.cierto(/\S{40,}/.test(r.area), 'guarda: ' + q + ': la línea del área trae una palabra de más de 40 letras · ' + r.area.slice(0, 70));
    PRUEBAS.igual(r.fuera, [], '🔴 ' + q + ': la tarjeta del mapa no se sale de su pilar');
    PRUEBAS.igual([r.pilarFuera, r.desliza > 1], [[], false], '🔴 ' + q + ': ni el pilar de la pantalla, y nada del inicio es más ancho que su caja · ' + r.desliza);
    PRUEBAS.igual([r.sale, r.cortado], [[], []], '🔴 ' + q + ': nada se sale de su tarjeta ni se corta con «…»');
    PRUEBAS.cierto(r.partidas.every(x => /ini-dir-area/.test(x) && /Aeronauticoyequipos/.test(x)), q + ': lo único partido es esa palabra · ' + r.partidas.join(' | '));
    PRUEBAS.cierto(true, 'medido · ' + q + ': la página se ensancha ' + r.ancho + ' px (las pestañas de abajo también reciben el nombre)');
  });
  const sinTope = unaPalabra(320, 693, 3, '.ini-dir .kpi[data-ini="mapa"] { min-width: min-content !important; }');
  PRUEBAS.cierto(sinTope.fuera.indexOf('mapa') >= 0 || sinTope.pilarFuera.length > 0 || sinTope.desliza > 1,
    'DISCRIMINADOR · sin el tope de la tarjeta del mapa, con una sola palabra algo se sale · tarjetas fuera del pilar: ' + sinTope.fuera.join(',') +
    ' · pilares fuera de la pantalla: ' + sinTope.pilarFuera.join(',') + ' · el inicio, ' + sinTope.desliza + ' px más ancho que su caja');
  /* DISCRIMINADOR · la línea del área más alta sin cortarse (en un renglón) se sale de su tarjeta. */
  const mal = p442Pintar(P442DIR_FAM.largo, { ancho: 320, alto: 693, nivel: 3, sabotaje: '.ini-dir-area { white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important; }' }, medir);
  PRUEBAS.cierto(mal.cortado.length > 0 || mal.fuera.length > 0 || mal.sale.length > 0, 'DISCRIMINADOR · con el área en un renglón, la medición ve el corte · ' + mal.cortado.concat(mal.sale).join(', '));
});

PRUEBAS.caso('🔴 K17 · K02 · ninguna palabra del inicio de Dirección se parte a 320 ni a 375, con letra Normal, Grande y «Muy grande» (cuenta, visor, demo y Helitec)', () => {
  /* El mismo criterio que K02 aplicó a HSEQ, al supervisor y al servicio médico (`p440-lo-que-se-ve-roto.js`), sobre lo nuevo: el inicio,
     la franja y la botonera. Sin nada afuera por nombre: el inicio de Dirección no tiene el rótulo del ciclo (`.cic-seg`). */
  if (p442dirSaltea()) return;
  const medir = () => { const raices = [document.getElementById('dsec-inicio'), document.getElementById('dashEstado'), document.getElementById('hseqBar')];
    return { p: [].concat(...raices.filter(Boolean).map(p440kPartidas)),
      km: [...document.querySelectorAll('#dsec-inicio .kpi[data-ini] .km')].filter(p418pVisible).length }; };
  let medidas = 0;
  P442DIR_CUATRO.forEach(k => [[320, 693], [375, 812]].forEach(([w, h]) => [1, 2, 3].forEach(n => {
    const r = p442Pintar(P442DIR_FAM[k], { ancho: w, alto: h, nivel: n }, medir);
    medidas += r.km;
    PRUEBAS.igual(r.p, [], '🔴 ' + P442DIR_FAM[k].q + ' a ' + w + ' px con letra ' + n + ': ninguna palabra partida');
  })));
  PRUEBAS.alMenos(medidas, 4 * 2 * 3 * 4, 'guarda: se midieron los rótulos de las tarjetas del inicio (cuatro o más por pintado; son seis, siete con costos) · ' + medidas);
  /* DISCRIMINADOR · la grilla de tres columnas iguales sin el mínimo de la palabra (lo de antes de K02): a 375 algo se parte. */
  const mal = p442Pintar(P442DIR_FAM.demo, { ancho: 375, alto: 812, nivel: 1,
    sabotaje: '.ini-dir .hsi-fila { display: grid !important; grid-template-columns: repeat(3, minmax(0, 1fr)) !important; } .ini-dir .kpi { min-width: 0 !important; } .ini-dir .kpi .km { overflow-wrap: anywhere !important; }' }, medir);
  PRUEBAS.cierto(mal.p.length > 0, 'DISCRIMINADOR · con la grilla de tres y sin el mínimo de la palabra, la medición ve una palabra partida · ' + mal.p.slice(0, 3).join(' | '));
});

/* ── 10 · Los estados de la bitácora ─────────────────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K17 · R25 · mientras la bitácora viaja, las intervenciones dicen «Cargando…»; al llegar (`dashCargarBitacora` → `dashRepintar`) cuentan lo de su pestaña; si falla, lo dicen', () => {
  /* R25 · quién lee lo que guarda: `dashCargarBitacora` marca `_bitBajada` o `_bitError` y repinta (`dashRepintar` → `renderDash`), y
     `renderDash` vuelve a armar `DASH._iniDir` con `hseqIntervCuenta` y `hseqCostosCuenta`, que leen `hseqBitEstado`. La respuesta se
     simula en `bitPull`, la función que la trae; lo demás es el camino de la app. La restauración va en el `.finally()` (R18). */
  if (p442dirSaltea()) return;
  const fin = p440cArmar(P442DIR_FAM.cuenta, {}), bp = window.bitPull, res = {};
  const leer = () => { const a = p442dirLeer(), p = p442dirPestanas(); return { interv: a.t.interv, costos: a.t.costos, r21: p442dirR21(a, p) }; };
  const espera = () => new Promise(r => setTimeout(r, 0));
  let cadena;
  try {
    res.viaja = leer();
    window.bitPull = () => Promise.resolve(true);
    DASH._bitPedida = false; dashCargarBitacora();
    cadena = espera().then(() => {
      res.llego = leer();
      window.bitPull = () => Promise.resolve(false);
      DASH._bitPedida = false; DASH._bitBajada = false; dashCargarBitacora();
      return espera();
    }).then(() => { res.fallo = leer(); });
  } catch (e) { window.bitPull = bp; fin(); throw e; }
  return cadena.then(() => {
    PRUEBAS.igual([res.viaja.interv.kv, res.viaja.interv.refs[0]], ['—', t('cargando')], '🔴 mientras viaja: «—» y «' + t('cargando') + '», nunca un 0');
    PRUEBAS.igual(res.viaja.r21.mal, [], 'R21 · y la pestaña también espera');
    PRUEBAS.cierto(/^\d+$/.test(res.llego.interv.kv), '🔴 al llegar, la tarjeta cuenta · ' + res.llego.interv.kv);
    PRUEBAS.igual(res.llego.r21.mal, [], '🔴 R21 · y cuenta lo mismo que su pestaña');
    PRUEBAS.igual([res.fallo.interv.kv, res.fallo.interv.refs[0]], ['—', t('ini_dir_bit_error')], '🔴 si falla: «—» y «' + t('ini_dir_bit_error') + '»');
    PRUEBAS.igual(res.fallo.r21.mal, [], 'R21 · y la pestaña también lo dice');
  }).finally(() => { window.bitPull = bp; fin(); });
});

/* ── 11 · Contraste, idiomas y textos ───────────────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K17 · lo nuevo se lee en los dos temas (4,5:1) y en los dos idiomas, en español neutro y sin términos de sector (R1, R13, R14)', () => {
  if (p442dirSaltea()) return;
  const SEL = ['#dashEstado .hse-palabra > span', '#dashEstado .hse-sub', '#dashEstado .hse-cob', '#dashEstado .hse-sin', '#dsec-inicio .hsi-cab', '#dsec-inicio .hsi-pt',
    '#dsec-inicio .kpi[data-ini] .km', '#dsec-inicio .kpi[data-ini] .kv', '#dsec-inicio .kpi[data-ini] > .kref', '#dsec-inicio .ini-dir-alerta',
    '#dsec-inicio .ini-dir-flojo .kv', '#dsec-inicio .ini-dir-area', '#hseqBar .hseq-bar-sem'];
  /* el contraste más bajo de cada selector, entre TODOS los elementos que se ven */
  const medir = () => SEL.map(s => { const els = [...document.querySelectorAll(s)].filter(p418pVisible);
    return [s, els.length ? Math.min(...els.map(el => p440kContraste(el))) : null]; });
  const FAMS = [P442DIR_FAM.demo, P442DIR_FAM.cuenta, p442dirNomina1000(P442DIR_FAM.helitec), p442dirSinPruebas(P442DIR_FAM.cuenta)];
  ['claro', 'oscuro'].forEach(tema => {
    const vistos = new Set();
    FAMS.forEach(fam => {
      const r = PRUEBAS.enTema(tema, () => p442Pintar(fam, {}, medir));
      r.forEach(([s, c]) => { if (c == null) return; vistos.add(s); PRUEBAS.alMenos(c, 4.5, '🔴 ' + tema + ' · ' + fam.q + ' · ' + s + ': ' + c + ':1'); });
    });
    PRUEBAS.igual(SEL.filter(s => !vistos.has(s)), [], 'guarda: ' + tema + ' · cada selector se midió en alguna familia');
  });
  /* DISCRIMINADOR · el renglón de arriba con el color de una línea divisoria no se lee. */
  const mal = p442Pintar(P442DIR_FAM.demo, { sabotaje: '#dsec-inicio .hsi-cab { color: var(--linea) !important; }' }, () => p440kContraste(document.querySelector('#dsec-inicio .hsi-cab')));
  PRUEBAS.cierto(mal < 4.5, 'DISCRIMINADOR · el renglón con el color de una divisoria: ' + mal + ':1');
  /* R13 · la tira del mapa y las barras de la jornada llevan tokens, nunca un color escrito. */
  const col = p442Pintar(P442DIR_FAM.demo, {}, () => [...document.querySelectorAll('#dsec-inicio .ini-dir-mapa > i')].map(i => i.getAttribute('style')));
  PRUEBAS.cierto(col.length > 0 && col.every(s => /^background:var\(--[\w-]+\)$/.test(s)), 'R13 · la tira del mapa, con tokens · ' + col.join(' '));
  /* Los textos nuevos: en los dos idiomas, distintos entre sí, sin voseo y sin términos de sector; los singulares, singulares. */
  const lang0 = localStorage.getItem(K_LANG);
  try {
    const val = {}, CLAVES = P442DIR_CLAVES.concat(P442DIR_CAMBIADAS);
    ['es', 'en'].forEach(l => { localStorage.setItem(K_LANG, l); val[l] = CLAVES.map(k => t(k, { n: 2, m: 3, u: 'x', p: 40, c: 70, a: 'Área', l: 'x', d: 7, t: '1 h', x: 'x' })); });
    CLAVES.forEach((k, i) => {
      PRUEBAS.cierto(val.es[i] && val.es[i] !== k && val.en[i] && val.en[i] !== k && val.es[i] !== val.en[i], 'R14 · ' + k + ' existe en los dos idiomas');
      PRUEBAS.falso(/\b(tenés|podés|querés|sabés|hacé|mirá|tocá|elegí|vos|ustedes|vosotros)\b/i.test(val.es[i]), 'R1 · ' + k + ' sin voseo');
      PRUEBAS.falso(/pilot|vuelo|tripulaci|aeropuerto|aeronave|flight|crew|airport|aircraft/i.test(val.es[i] + ' ' + val.en[i]), 'R14 · ' + k + ' sin términos de un sector');
      PRUEBAS.falso(/\bapto\b|\bunfit\b/i.test(val.es[i] + ' ' + val.en[i]), 'R2 · ' + k + ' sin «apto» ni «unfit»');
    });
    localStorage.setItem(K_LANG, 'es');
    PRUEBAS.cierto(/^de 1 área\b/.test(t('ini_dir_mapa_de_1')) && /^1 persona\b/.test(t('ini_dir_cic_exc_1')) && /^incluye 1 restricción\b/.test(t('ini_dir_interv_r1')),
      'singular: «' + t('ini_dir_mapa_de_1') + '», «' + t('ini_dir_cic_exc_1') + '», «' + t('ini_dir_interv_r1') + '»');
  } finally { if (lang0 == null) localStorage.removeItem(K_LANG); else localStorage.setItem(K_LANG, lang0); }
  /* En inglés, pintado: el estado y el botón, traducidos. */
  const en = p442Pintar(P442DIR_FAM.demo, { lang: 'en' }, () => Object.assign(p442dirLeer(), { idioma: idiomaActual(), ver: t('ini_dir_ver') }));
  PRUEBAS.igual(en.idioma, 'en', 'guarda: pintado en inglés');
  PRUEBAS.cierto(/FIT TO WORK/.test(en.palabra) && en.barTxt === en.ver && en.ver !== 'Ver mapa de riesgo ›', '🔴 en inglés, el estado y el botón: «' + en.palabra + '» · «' + en.barTxt + '»');
});

/* ══ 13 a 16 · Las correcciones del verificador independiente (2026-12-30) ═══════════════════════════════════════════════════
   1 · el piso de anonimato (`anonN`) para el grupo que se muestra, con o sin filtro; 2 · el porcentaje de personas sin mentir en las
   puntas (`hseqPctPersonas`); 3 · la nota de los totales de la jornada antes del número; 4 · sin la nómina, la cobertura «—» y el número
   atenuado. Cada caso entra por `onDashData` con la respuesta del servidor cambiada en sus valores, no en su forma. */
const P442DIR_AREA = 'Archivo';
/* El piso con el que pinta una familia: `cfg('anonN')`, de la configuración que manda el servidor (`d.config`). */
function p442dirPiso(fam) { return p442Pintar(fam || P442DIR_FAM.cuenta, {}, () => Number(cfg('anonN'))); }
/* La gente del panel de una familia, como la cuenta su pestaña (`hseqGente(dashFiltered())`): nombre, estado y área. */
function p442dirGente(fam) { return p442Pintar(fam, {}, () => hseqGente(dashFiltered()).map(p => ({ n: p.nombre, e: p.estado, dep: p.dep }))); }
/* La misma respuesta con las primeras `k` personas CON DATOS movidas a un área nueva («Archivo»): en `registros` (lo que filtra el menú)
   y en `aptitud` (el área de cada persona). `auto` cambia la clasificación de la primera, como la manda el servidor ('ok', 'alto'). Con
   `solo`, el resto de la gente sale de la respuesta: la empresa entera queda con esas `k`. `gente`, la de `p442dirGente(fam)` si ya se
   contó (cada cuenta pinta el panel una vez). */
function p442dirArea(fam, k, auto, solo, gente) {
  const quien = (gente || p442dirGente(fam)).filter(p => p.e !== 'sindato').slice(0, k).map(p => p.n);
  return { q: fam.q + (solo ? ', sólo ' : ', ') + k + ' en «' + P442DIR_AREA + '»' + (auto ? ' (la primera: ' + auto + ')' : ''), quien: quien, x: () => {
    const x = fam.x(); if (!x || !x.d) return x;
    const d = JSON.parse(JSON.stringify(x.d)), dentro = new Set(quien);
    if (solo) { d.registros = (d.registros || []).filter(r => r && dentro.has(r.persona)); d.aptitud = (d.aptitud || []).filter(a => a && dentro.has(a.nombre)); }
    (d.registros || []).forEach(r => { if (r && dentro.has(r.persona)) r.departamento = P442DIR_AREA; });
    (d.aptitud || []).forEach(a => { if (a && dentro.has(a.nombre)) { a.dep = P442DIR_AREA; if (auto && a.nombre === quien[0]) a.auto = auto; } });
    return Object.assign({}, x, { d: d });
  } };
}
/* Elige en un menú (`#dashDep`, `#dashPer`) el valor pedido, por el camino del menú (`dashFilterChange`). */
function p442dirElegir(id, valor, cambio) {
  const s = document.getElementById(id), o = s && [...s.options].find(x => x.value === valor);
  if (!o) return null;
  s.value = o.value; dashFilterChange(cambio); return o.value;
}
/* Lo que se ve del inicio, la franja y las pestañas IDC y Mapa, tal cual (para comparar dos respuestas que sólo difieren en el estado
   de una persona), y el resto del panel aparte. */
function p442dirVisto() {
  const T = id => p442dirTexto(document.getElementById(id)), est = document.getElementById('dashEstado'), idc = document.getElementById('dsec-idc');
  const titulos = idc ? [...idc.querySelectorAll('.db-title')].map(p442dirTxt) : [];
  return { inicio: T('dsec-inicio'), franja: T('dashEstado') + ' · ' + ((est && est.getAttribute('aria-label')) || ''), idc: T('dsec-idc'), mapa: T('dsec-mrfo'),
    resto: [...document.querySelectorAll('#dashBody .dash-sec')].filter(s => ['inicio', 'idc', 'mrfo'].indexOf(s.dataset.tab) < 0).map(p442dirTexto).join(' · '),
    reparto: titulos.indexOf(t('db_reparto_estado')) >= 0, niveles: titulos.indexOf(t('db_exposicion_nivel')) >= 0,
    barra: !!(idc && idc.querySelector('.hs-bar')), agregado: p442dirTxt(document.querySelector('#dsec-mrfo .hs-agregado')),
    estados: hseqGente(dashFiltered()).map(p => p.nombre + ':' + p.estado).sort() };
}
/* Dónde empiezan a diferir dos textos, para el renglón «medido». */
function p442dirDif(a, b) {
  if (a === b) return '';
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  return '«…' + a.slice(Math.max(0, i - 30), i + 40) + '…» / «…' + b.slice(Math.max(0, i - 30), i + 40) + '…»';
}

/* ── 13 · El piso de anonimato ──────────────────────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔒 K17 · R19 · con menos de `anonN` personas con datos en lo que se muestra (con o sin filtro), ni la franja, ni la tarjeta, ni la pestaña IDC, ni el agregado del mapa dicen un porcentaje: lo que se ve no cambia con el estado de esa persona', () => {
  /* El hallazgo 1 del verificador independiente: con un departamento de una persona, la franja decía «0% EN CONDICIONES» o «100%… 1 de
     1 con datos», el estado de esa persona, y la guía promete que «aquí» no hay el resultado de nadie. La pestaña IDC ya lo mostraba
     («0 % · 0 de 1»). R19 · el derecho a ver el porcentaje lo concede `hseqIdcCuenta`: `bajoPiso`, con `cfg('anonN')`, el piso que el
     mapa por área ya usaba (`hseqMrfoCuenta`). La franja (`inicioDireccionEstado`), la tarjeta (`inicioDireccionTarjeta`) y la pestaña
     (`renderHseqIdc`, con su reparto y sus niveles) lo leen de ahí, y el agregado de las áreas chicas (`renderHseqMrfo`) aplica el del
     mapa a su total. Lo que se afirma es el invariante, no la forma: con la persona en condiciones o con indicadores que requieren
     atención, lo que se ve es lo mismo. */
  if (p442dirSaltea()) return;
  const N = p442dirPiso(), pisoTxt = t('ini_dir_piso', { n: N }), pisoEst = t('ini_dir_est_piso', { n: N });
  PRUEBAS.cierto(N >= 2, 'guarda: el piso de la cuenta de Dirección es de ' + N + ' personas (con 1, no hay grupo chico que medir)');
  if (!(N >= 2)) return;
  const leer = () => { const a = p442dirLeer(), p = p442dirPestanas(); return Object.assign(p442dirVisto(), { a: a, p: p, r21: p442dirR21(a, p).mal }); };
  const conFiltro = fam => p442Pintar(fam, {}, () => { const v = p442dirElegir('dashDep', P442DIR_AREA, 'dep'); return Object.assign(leer(), { elegido: v }); });
  const sinFiltro = fam => p442Pintar(fam, {}, leer);
  const PARTES = ['inicio', 'franja', 'idc', 'mapa'];
  const bajo = (r, q) => {
    PRUEBAS.igual([r.a.palabra, r.a.color, r.a.etapa], [pisoEst, 'tenue', null], '🔒 ' + q + ': la franja dice «' + pisoEst + '», sin número');
    PRUEBAS.igual([r.a.t.encond.kv, r.a.t.encond.refs[0]], ['—', pisoTxt], '🔒 ' + q + ': la tarjeta «En condiciones», «—» y por qué');
    PRUEBAS.igual([r.p.idc.pct, r.p.idc.datos], ['—', pisoTxt], '🔒 ' + q + ': la pestaña IDC, «—» y por qué');
    PRUEBAS.igual([r.reparto, r.niveles, r.barra], [false, false, false], '🔒 ' + q + ': ni el reparto por estado, ni los niveles, ni la barra');
    PRUEBAS.cierto(r.agregado === '' || r.agregado.indexOf(t('ini_dir_mapa_piso', { n: N })) >= 0, '🔒 ' + q + ': el agregado de las áreas chicas, sin su porcentaje · «' + r.agregado.slice(0, 120) + '»');
    PRUEBAS.igual(r.r21, [], 'R21 · ' + q + ': el inicio y la franja dicen lo de sus pestañas');
  };
  /* Las respuestas, armadas antes de los sabotajes (cada `p442dirArea` pinta la familia una vez para saber a quién mover). */
  const G = p442dirGente(P442DIR_FAM.cuenta);
  PRUEBAS.cierto(G.filter(p => p.e !== 'sindato').length > N, 'guarda: la cuenta tiene más de ' + N + ' personas con datos (' + G.filter(p => p.e !== 'sindato').length + ')');
  const F1 = ['ok', 'alto'].map(au => p442dirArea(P442DIR_FAM.cuenta, 1, au, false, G));
  const FC = ['ok', 'alto'].map(au => p442dirArea(P442DIR_FAM.cuenta, N - 1, au, false, G));
  const FN = p442dirArea(P442DIR_FAM.cuenta, N, null, false, G);
  const FP = ['ok', 'alto'].map(au => p442dirArea(P442DIR_FAM.cuenta, N - 1, au, true, G));
  const RP = FP.map(sinFiltro);
  const pares = [['un departamento de 1', F1.map(conFiltro)], ['un departamento de ' + (N - 1), FC.map(conFiltro)],
    ['la empresa entera con ' + (N - 1) + ' con datos, sin filtro', RP]];
  pares.forEach(([q, rs]) => {
    PRUEBAS.cierto(rs.every(r => r.elegido === undefined || r.elegido === P442DIR_AREA), 'guarda: ' + q + ' · el menú ofrece «' + P442DIR_AREA + '» y quedó elegido');
    PRUEBAS.cierto(rs[0].estados.join() !== rs[1].estados.join(), 'guarda: ' + q + ' · entre las dos respuestas cambia el estado de una persona · ' +
      rs.map(r => r.estados.filter(x => rs[0].estados.indexOf(x) < 0 || rs[1].estados.indexOf(x) < 0).join(',')).join(' / '));
    rs.forEach((r, i) => bajo(r, q + ' (' + ['en condiciones', 'requiere atención'][i] + ')'));
    PARTES.forEach(k => PRUEBAS.igual(rs[1][k], rs[0][k], '🔒 ' + q + ': «' + k + '» se ve igual con la persona en condiciones o no'));
    PRUEBAS.cierto(true, 'medido · ' + q + ': el resto del panel ' + (rs[0].resto === rs[1].resto ? 'también se ve igual' : 'cambia: ' + p442dirDif(rs[0].resto, rs[1].resto)));
  });
  PRUEBAS.cierto(FP.every(f => f.quien.length === N - 1), 'guarda: la empresa entera quedó con ' + (N - 1) + ' personas con datos');
  const pocos = RP;
  PRUEBAS.cierto(pocos.every(r => !r.p.idc.solo && !!r.p.idc.cob && r.p.idc.cob !== '—' && r.a.t.cobertura.kv === r.p.idc.cob),
    '🔴 sin filtro, la cobertura se sigue viendo, en la pestaña y en la tarjeta: cuenta a quién falta medir, no el resultado de nadie · ' + pocos[0].p.idc.cob);
  /* El borde: con `anonN` personas con datos, el porcentaje sale (atenuado por el filtro). */
  const borde = conFiltro(FN);
  PRUEBAS.cierto(borde.p.idc.pct !== '—' && borde.p.idc.datos === t('hs_n_de_m_datos', { n: p442dirNum(borde.p.idc.datos), m: N }),
    '🔴 el borde, un departamento de ' + N + ': la pestaña IDC muestra el porcentaje · ' + borde.p.idc.pct + ' · ' + borde.p.idc.datos);
  PRUEBAS.igual([borde.a.palabra, borde.a.color, borde.a.etapa, borde.a.t.encond.kv], [t('ini_dir_est', { p: p442dirNum(borde.p.idc.pct) }), 'tenue', 'con_filtro', borde.p.idc.pct],
    '🔴 el borde: la franja y la tarjeta dicen el porcentaje de la pestaña, atenuado por el filtro');
  PRUEBAS.igual(borde.r21, [], 'R21 · el borde');
  /* DISCRIMINADOR de la guarda de R21 · la misma medición del borde, comparada después de la restauración: la guarda la rechaza. */
  PRUEBAS.igual(p442dirR21(borde.a, borde.p).mal, ['R21 se llamó fuera del pintado: el panel medido ya no es el de `DASH`'],
    'DISCRIMINADOR · R21 llamada fuera del pintado (con el `DASH` que dejó la restauración) no compara: lo dice');
  /* CONTROL · la cuenta sin filtro, con más de `anonN` personas con datos: el porcentaje, a toda letra. */
  const ctl = sinFiltro(P442DIR_FAM.cuenta);
  PRUEBAS.cierto(ctl.p.idc.pct !== '—' && ctl.a.etapa === 'disponible' && ctl.reparto, 'CONTROL · la cuenta sin filtro: el porcentaje a toda letra y el reparto · ' + ctl.a.palabra + ' · ' + ctl.p.idc.datos);
  /* Con un seudónimo elegido no hay inicio (caso 1), y la pestaña IDC tampoco dice su porcentaje. */
  const g = G.find(p => p.e !== 'sindato');
  const per = p442Pintar(P442DIR_FAM.cuenta, {}, () => { const v = g ? p442dirElegir('dashPer', g.n, 'per') : null; return { v: v, p: p442dirPestanas() }; });
  PRUEBAS.cierto(!!per.v, 'guarda: el menú «Empleado» ofrece a alguien con datos');
  PRUEBAS.igual([per.p.idc.pct, per.p.idc.datos], ['—', pisoTxt], '🔒 con un seudónimo elegido, la pestaña IDC no dice su porcentaje');
  /* A 320 con «Muy grande», bajo el piso, ninguna palabra partida en el inicio ni en la franja. */
  const partidas = p442Pintar(F1[0], { ancho: 320, alto: 693, nivel: 3 }, () => { p442dirElegir('dashDep', P442DIR_AREA, 'dep');
    return [document.getElementById('dsec-inicio'), document.getElementById('dashEstado')].filter(Boolean).map(p440kPartidas).reduce((x, y) => x.concat(y), []); });
  PRUEBAS.igual(partidas, [], '🔴 a 320 px con «Muy grande», bajo el piso, ninguna palabra partida en el inicio ni en la franja');
  /* DISCRIMINADORES · sin el piso, la franja y la pestaña dicen el estado de la persona; con el borde corrido, el departamento de `anonN`
     pierde el porcentaje; sin la rama de la franja o de la tarjeta, dicen otra cosa; con el reparto bajo el piso, la pestaña cambia con la
     persona; y sin el piso del agregado, el mapa también. */
  const sinPiso = p442Sab('hseqIdcCuenta', [['const bajoPiso = conDato.length > 0 && !(conDato.length >= piso);', 'const bajoPiso = false;']], () => F1.map(conFiltro));
  PRUEBAS.cierto(sinPiso[0].a.palabra !== pisoEst && sinPiso[0].franja !== sinPiso[1].franja && sinPiso[0].idc !== sinPiso[1].idc,
    'DISCRIMINADOR · sin el piso, la franja y la pestaña cambian con la persona: «' + sinPiso[0].a.palabra + '» / «' + sinPiso[1].a.palabra + '»');
  const corrido = p442Sab('hseqIdcCuenta', [['!(conDato.length >= piso)', '!(conDato.length > piso)']], () => conFiltro(FN));
  PRUEBAS.igual(corrido.p.idc.pct, '—', 'DISCRIMINADOR · con el borde corrido (`>` en lugar de `>=`), el departamento de ' + N + ' ya no muestra el porcentaje: el borde se mide');
  const franja = p442Sab('inicioDireccionEstado', [['if (I && !I.vacio && I.bajoPiso) return', 'if (false) return']], () => conFiltro(F1[0]));
  PRUEBAS.cierto(franja.a.palabra !== pisoEst, 'DISCRIMINADOR · sin la rama del piso, la franja dice «' + franja.a.palabra + '»');
  const tarjeta = p442Sab('inicioDireccionTarjeta', [['if (I.bajoPiso) return tarjeta(', 'if (false) return tarjeta(']], () => conFiltro(F1[0]));
  PRUEBAS.cierto(tarjeta.a.t.encond.refs[0] !== pisoTxt, 'DISCRIMINADOR · sin la rama del piso, la tarjeta dice «' + tarjeta.a.t.encond.refs[0] + '»');
  const reparto = p442Sab('renderHseqIdc', [["(bajoPiso ? '' : '<div class=\"dash-block\">", "(false ? '' : '<div class=\"dash-block\">"]], () => F1.map(conFiltro));
  PRUEBAS.cierto(reparto[0].reparto && reparto[0].idc !== reparto[1].idc, 'DISCRIMINADOR · con el reparto bajo el piso, la pestaña IDC cambia con la persona');
  const agregado = p442Sab('renderHseqMrfo', [['cdChicos >= min ?', 'true ?']], () => F1.map(conFiltro));
  PRUEBAS.cierto(agregado[0].mapa !== agregado[1].mapa, 'DISCRIMINADOR · sin el piso del agregado, el mapa cambia con la persona: «' +
    agregado[0].agregado.slice(0, 80) + '» / «' + agregado[1].agregado.slice(0, 80) + '»');
});

/* ── 14 · Un área de 201 personas o más ────────────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K17 · R21 · un área de 252 personas con una sola que requiere atención: el mapa dice 1 % (no 0), la tarjeta cuenta el área, y la disponibilidad dice 99 % (no 100)', () => {
  /* El hallazgo 2 del verificador: `hseqMrfoPct` redondeaba con `Math.round`, y en un área de 201 o más con una sola persona que
     requiere atención el mapa decía «0 %» y el inicio «0 de 1 área con alguien…»; la franja, «100% EN CONDICIONES». Y el caso 2 de este
     archivo decidía «con alguien» con el porcentaje redondeado (`c.p > 0`): bendecía el defecto. Ahora `p442dirR21` cuenta personas.
     R19 · el porcentaje lo da `hseqPctPersonas` (con alguien, nunca 0 %; sin todos, nunca 100 %), que leen `hseqMrfoPct` y
     `hseqIdcCuenta`; «con alguien» lo decide `inicioDireccionTarjeta` con `mal`, las personas. La respuesta es la del caso A del
     verificador: un área, «Planta», con una persona en condiciones, otra que requiere atención y 250 copias de la primera. */
  if (p442dirSaltea()) return;
  const g = p442dirGente(P442DIR_FAM.cuenta);
  const ok = g.find(p => p.e === 'ok'), mal = g.find(p => p.e !== 'ok' && p.e !== 'aptomed' && p.e !== 'sindato');
  PRUEBAS.cierto(!!ok && !!mal, 'guarda: la cuenta tiene a alguien en condiciones y a alguien que requiere atención · ' + g.map(p => p.e).join(','));
  if (!ok || !mal) return;
  const EXTRA = 250, AREA = 'Planta';
  const fam = { q: 'cuenta · Dirección, un área de ' + (EXTRA + 2), x: () => {
    const x = P442DIR_FAM.cuenta.x(); if (!x || !x.d) return x;
    const d = JSON.parse(JSON.stringify(x.d));
    const rOk = d.registros.filter(r => r.persona === ok.n), rMal = d.registros.filter(r => r.persona === mal.n);
    const aOk = (d.aptitud || []).find(a => a.nombre === ok.n), aMal = (d.aptitud || []).find(a => a.nombre === mal.n);
    d.registros = rOk.concat(rMal).map(r => Object.assign({}, r, { departamento: AREA }));
    d.aptitud = [aOk, aMal].filter(Boolean).map(a => Object.assign({}, a, { dep: AREA }));
    for (let i = 0; i < EXTRA; i++) {
      const nm = 'Z' + (1000 + i);
      rOk.forEach(r => d.registros.push(Object.assign({}, r, { persona: nm, departamento: AREA })));
      if (aOk) d.aptitud.push(Object.assign({}, aOk, { nombre: nm, dep: AREA }));
    }
    return Object.assign({}, x, { d: d });
  } };
  const medir = () => { const a = p442dirLeer(), p = p442dirPestanas(); return { a: a, p: p, r21: p442dirR21(a, p).mal }; };
  const r = p442Pintar(fam, {}, medir), M = r.a.t.mapa, celda = (r.p.mapa || [])[0] || {};
  PRUEBAS.igual([(r.p.mapa || []).length, celda.a, celda.n], [1, AREA, EXTRA + 2], 'guarda: el mapa tiene un área, «' + AREA + '», de ' + (EXTRA + 2) + ' personas');
  PRUEBAS.igual([celda.p, celda.col], [1, 'var(--niv-3)'], '🔴 la celda dice 1 %, con el color de «alguien», no 0 % en verde');
  PRUEBAS.igual([M.kv, M.refs[0], M.area], ['1', t('ini_dir_mapa_de_1'), t('ini_dir_mapa_peor', { a: AREA, p: 1 })], '🔴 la tarjeta del mapa cuenta el área con alguien, y dice cuál es la más alta');
  PRUEBAS.igual([r.p.idc.pct, r.a.t.encond.kv, r.a.palabra], ['99%', '99%', t('ini_dir_est', { p: 99 })], '🔴 la disponibilidad dice 99 % en la pestaña, la tarjeta y la franja: nunca «100 %» con alguien que requiere atención');
  PRUEBAS.igual(r.r21, [], 'R21 · el inicio y la franja dicen lo de sus pestañas, contando personas');
  /* DISCRIMINADORES · con `Math.round` a secas (lo de antes), la celda dice 0 % y la pestaña 100 %, y R21, que cuenta personas, lo ve;
     y con «con alguien» decidido por el porcentaje redondeado (`x.p > 0`, lo de antes), la tarjeta dice 0 áreas. */
  const PCT = ['return (parte > 0 && p < 1) ? 1 : (parte < total && p > 99) ? 99 : p;', 'return p;'];
  const redondo = p442Sab('hseqPctPersonas', [PCT], () => p442Pintar(fam, {}, medir));
  PRUEBAS.cierto(redondo.p.mapa[0].p === 0 && redondo.p.idc.pct === '100%' && redondo.r21.length > 0,
    'DISCRIMINADOR · con `Math.round` a secas, la celda dice ' + redondo.p.mapa[0].p + ' % y la pestaña ' + redondo.p.idc.pct + ', y R21 lo ve: ' + redondo.r21.slice(0, 2).join(' | '));
  const porPct = p442Sab('hseqPctPersonas', [PCT], () => p442Sab('inicioDireccionTarjeta', [['areas.filter(x => x.mal > 0)', 'areas.filter(x => x.p > 0)']], () => p442Pintar(fam, {}, medir)));
  PRUEBAS.igual(porPct.a.t.mapa.kv, '0', 'DISCRIMINADOR · con «con alguien» por el porcentaje redondeado (lo de antes), la tarjeta dice 0 áreas');
  PRUEBAS.cierto(porPct.r21.some(x => /^áreas con alguien/.test(x)), 'y R21, que cuenta personas, lo ve · ' + porPct.r21.slice(0, 1).join(''));
});

/* ── 15 · Sin la nómina ─────────────────────────────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K17 · R21 · cuando el servidor no pudo leer la nómina (`nominaError`), la cobertura dice «—» y la disponibilidad va atenuada, en la franja, las tarjetas y la pestaña IDC', () => {
  /* El hallazgo 4 del verificador: con `DASH.nominaError`, la cobertura se calculaba sobre los medidos (100 %) y la franja de Dirección
     quedaba a toda letra; la de HSEQ ya se atenuaba (M2). R19 · lo concede `hseqIdcCuenta`: `sinNomina` deja la cobertura en null y
     activa `numFlojo`; la franja (`inicioDireccionEstado`) lo dice con cuántos se midieron, sin el total. La respuesta es la que manda el
     servidor cuando no puede abrir la hoja (`nominaTotal` en 0, `nominaSinDato` vacío y `nominaError` con el motivo), sobre la cuenta sin
     la nómina de la demostración (`nominaDeEjemplo` en falso, como en el caso F del verificador). El control es la misma respuesta con
     `nominaError` en null: lo único que cambia es el aviso. */
  if (p442dirSaltea()) return;
  const con = cambios => ({ q: 'cuenta · Dirección, ' + JSON.stringify(cambios), x: () => { const x = P442DIR_FAM.cuenta.x(); if (!x || !x.d) return x;
    return Object.assign({}, x, { d: Object.assign(JSON.parse(JSON.stringify(x.d)), { nominaDeEjemplo: false, demo: false }, cambios) }); } });
  const ROTA = con({ nominaTotal: 0, nominaSinDato: [], nominaError: 'No se pudo leer la nómina' }), SANA = con({ nominaTotal: 0, nominaSinDato: [], nominaError: null });
  const medir = () => { const a = p442dirLeer(), p = p442dirPestanas(), idc = document.getElementById('dsec-idc');
    return { a: a, p: p, r21: p442dirR21(a, p).mal, ok: !!(idc && idc.querySelector('.hs-ok')), txt: p442dirTxt(idc), err: DASH.nominaError }; };
  const r = p442Pintar(ROTA, {}, medir), m = Number((String(r.p.idc.datos || '').match(/\d+/g) || [])[1]);
  PRUEBAS.cierto(!!r.err && m > 0, 'guarda: el aviso llegó al panel, y la pestaña IDC cuenta ' + m + ' personas con datos («' + r.p.idc.datos + '»)');
  PRUEBAS.igual([r.a.color, r.a.etapa, r.a.sub, r.a.cob], ['tenue', 'sin_nomina', t('ini_dir_nomina_err'), m + ' ' + t(m === 1 ? 'n_persona' : 'n_personas')],
    '🔴 la franja, atenuada: dice que no se pudo leer la nómina, y cuántos se midieron sin el total');
  PRUEBAS.igual([r.a.t.cobertura.kv, r.a.t.cobertura.alertas[0]], ['—', t('ini_dir_nomina_err')], '🔴 la tarjeta de la cobertura, «—» y por qué');
  PRUEBAS.igual([r.p.idc.cob, r.p.idc.pers, r.p.idc.flojo, r.p.idc.cobAlerta, r.ok], ['—', t('ini_dir_nomina_err'), true, false, false],
    '🔴 la pestaña IDC: la cobertura «—» y por qué, el número atenuado, y sin «cobertura completa»');
  PRUEBAS.cierto(r.a.t.encond.flojo && r.a.t.encond.trazo === 'var(--ch-neutro)', '🔴 y la tarjeta «En condiciones», atenuada como la pestaña');
  PRUEBAS.cierto(r.txt.indexOf(p442dirPlano(t('idc_cob_sin_nomina'))) >= 0, 'la pestaña dice por qué, sin prometer una cobertura: «' + p442dirPlano(t('idc_cob_sin_nomina')).slice(0, 70) + '…»');
  PRUEBAS.igual(r.r21, [], 'R21 · el inicio y la franja dicen lo de la pestaña');
  const ctl = p442Pintar(SANA, {}, medir);
  PRUEBAS.cierto(!ctl.err && ctl.a.color === 'neutro' && ctl.a.etapa === 'disponible' && ctl.p.idc.cob !== '—' && !ctl.p.idc.flojo,
    'CONTROL · la misma respuesta sin el aviso: a toda letra, con la cobertura · ' + ctl.a.palabra + ' · ' + ctl.p.idc.cob);
  /* medido · la cuenta Empresa Demo con `nominaDeEjemplo` en falso y la nómina en el triple de los medidos: ¿el panel usa ese total
     (`demoNominaTotal`)? La guarda del caso F del verificador lo supone, y en su corrida la cobertura siguió sobre 21. */
  const leida = p442Pintar(con({ nominaTotal: 3 * m, nominaError: null }), {}, () => ({ tot: DASH.nominaTotal, ej: DASH.nominaDeEjemplo, demo: DASH.demo, a: p442dirLeer(), p: p442dirPestanas() }));
  PRUEBAS.cierto(true, 'medido · con la nómina en ' + (3 * m) + ': DASH.nominaTotal ' + leida.tot + ' · nominaDeEjemplo ' + leida.ej + ' · demo ' + leida.demo +
    ' · franja ' + leida.a.color + ' (' + leida.a.etapa + ') · pestaña ' + leida.p.idc.cob + ' «' + leida.p.idc.pers + '»');
  /* DISCRIMINADORES · sin `sinNomina` en `numFlojo`, la pestaña y la tarjeta a toda letra; con la cobertura calculada sobre los medidos
     (lo de antes), la pestaña dice un porcentaje y R21 lo ve; sin la rama de la franja, la franja a toda letra. */
  const flojo = p442Sab('hseqIdcCuenta', [['const numFlojo = conFiltro || cobFlaca || sinNomina;', 'const numFlojo = conFiltro || cobFlaca;']], () => p442Pintar(ROTA, {}, medir));
  PRUEBAS.cierto(!flojo.p.idc.flojo && !flojo.a.t.encond.flojo, 'DISCRIMINADOR · sin `sinNomina` en `numFlojo`, la pestaña y la tarjeta quedan a toda letra');
  const cob = p442Sab('hseqIdcCuenta', [['const cobertura = (baseCob && !sinNomina) ?', 'const cobertura = baseCob ?']], () => p442Pintar(ROTA, {}, medir));
  PRUEBAS.cierto(cob.p.idc.cob !== '—' && cob.r21.length > 0, 'DISCRIMINADOR · con la cobertura sobre los medidos, la pestaña dice ' + cob.p.idc.cob + ' y R21 lo ve · ' + cob.r21.slice(0, 1).join(''));
  const fr = p442Sab('inicioDireccionEstado', [['if (I.sinNomina) return inicioEstadoMarcado(', 'if (false) return inicioEstadoMarcado(']], () => p442Pintar(ROTA, {}, medir));
  PRUEBAS.igual(fr.a.color, 'neutro', 'DISCRIMINADOR · sin la rama de la nómina, la franja queda a toda letra');
});

/* ── 16 · La jornada con un filtro ──────────────────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K17 · R21 · Jornada con un departamento: «Totales de toda la empresa» va antes de los totales, como en la pestaña, y el «ahora» dice que es del filtro', () => {
  /* El hallazgo 3 del verificador: con un filtro, «Totales de toda la empresa, sin el filtro» quedaba pegado al único número filtrado
     («1 persona sigue en jornada…») y se leía como que la empresa tenía una sola. R19 · `jorCuenta` da los totales de toda la empresa y
     el «ahora» del filtro (`jorAlcance`); `inicioDireccionTarjeta` los pinta en el orden de `renderJornada`. La respuesta es la del caso
     B2 del verificador: tres jornadas abiertas y excedidas, una en el primer departamento y dos en otro. */
  if (p442dirSaltea()) return;
  const base = P442DIR_FAM.cuenta.x().d, regs = (base && base.registros) || [];
  const deps = [...new Set(regs.map(r => r.departamento).filter(Boolean))], X = deps[0], Y = deps.find(dp => dp !== X);
  const de = dp => [...new Set(regs.filter(r => r.departamento === dp).map(r => r.persona))];
  const dentro = de(X).slice(0, 1), fuera = de(Y).slice(0, 2);
  PRUEBAS.cierto(!!X && !!Y && dentro.length === 1 && fuera.length === 2, 'guarda: dos departamentos con gente (' + X + ', ' + Y + ')');
  if (!(X && Y && dentro.length === 1 && fuera.length === 2)) return;
  const emp = (regs[0] && regs[0].empresa) || 'Empresa Demo', dia = '2026-12-29';
  const quien = dentro.map(p => [p, X]).concat(fuera.map(p => [p, Y]));
  const fam = { q: 'cuenta · Dirección, tres jornadas abiertas', x: () => { const x = P442DIR_FAM.cuenta.x(); if (!x || !x.d) return x;
    const d = JSON.parse(JSON.stringify(x.d));
    d.operacional = (d.operacional || []).concat(quien.map(([p, dp], i) => ({ persona: p, empresa: emp, departamento: dp, cargo: '', fecha: dia,
      hora: '07:0' + i, iso: dia + 'T11:0' + i + ':00.000Z', evento: 'salida_casa', resultado: '', plan: '' })));
    d.duty = Object.assign({}, d.duty || {}, { diario: ((d.duty && d.duty.diario) || []).map(f => Object.assign({}, f, { abierto: false })).concat(
      quien.map(([p]) => ({ fecha: dia, persona: p, empresa: emp, jornadaMin: 900, excesoMin: 60, abierto: true, umbralCongelado: true, eventos: [] }))) });
    return Object.assign({}, x, { d: d }); } };
  const medir = () => { const a = p442dirLeer(), p = p442dirPestanas(), jo = document.getElementById('dsec-jornada');
    return { a: a, p: p, J: a.t.jornada, r21: p442dirR21(a, p).mal,
      orden: jo ? [...jo.querySelectorAll('.jor-total-alc, .jor-kpis, .jor-ahora')].map(e => e.classList.contains('jor-total-alc') ? 'nota' : e.classList.contains('jor-kpis') ? 'totales' : 'ahora') : [] }; };
  const conX = () => { p442dirElegir('dashDep', X, 'dep'); return medir(); };
  const sin = p442Pintar(fam, {}, medir), con = p442Pintar(fam, {}, conX);
  const nota = t(con.p.jornada.nota === t('jor_total_todas') ? 'ini_dir_jor_todas' : 'ini_dir_jor_empresa');
  PRUEBAS.igual([sin.J.alertas[0], con.p.jornada.ahora], [t('jor_ahora', { n: 3 }), t('jor_ahora_1')], 'guarda: tres jornadas abiertas y excedidas en la empresa, una en «' + X + '»');
  PRUEBAS.igual(con.orden.slice(0, 2), ['nota', 'totales'], 'guarda: en la pestaña, con el filtro, la nota va antes de los totales · ' + con.orden.join(' → '));
  PRUEBAS.igual(sin.J.antesKv, [], 'sin filtro, nada antes del número');
  PRUEBAS.igual(con.J.antesKv, [nota], '🔴 con el filtro, «' + nota + '» va antes del número, como en la pestaña');
  PRUEBAS.igual(con.J.alertas[0], t('ini_dir_jor_ahora_filtro', { x: t('jor_ahora_1') }), '🔴 y el «ahora» dice que es del filtro: «' + con.J.alertas[0] + '»');
  PRUEBAS.cierto(con.J.refs.lastIndexOf(nota) < con.J.antesKv.length, 'y la nota no se repite pegada al «ahora»');
  PRUEBAS.igual([sin.r21, con.r21], [[], []], 'R21 · con y sin filtro, la tarjeta dice lo de la pestaña');
  /* DISCRIMINADORES · la nota al final (lo de antes) y el «ahora» sin decir que es del filtro: la medición y R21 lo ven. */
  const NOTA = "(J.alc ? ref(t(J.deTodas ? 'ini_dir_jor_todas' : 'ini_dir_jor_empresa')) : '') +";
  const AHORA = "(ahora ? ref(J.alc ? t('ini_dir_jor_ahora_filtro', { x: ahora }) : ahora, 'ini-dir-alerta') : ''));";
  const alFinal = p442Sab('inicioDireccionTarjeta', [[NOTA, ''], [AHORA, AHORA.slice(0, -2) + ' + ' + NOTA.slice(0, -2) + ');']], () => p442Pintar(fam, {}, conX));
  PRUEBAS.cierto(alFinal.J.antesKv.length === 0 && alFinal.r21.length > 0, 'DISCRIMINADOR · con la nota al final (lo de antes), R21 la ve fuera de lugar · ' + alFinal.r21.slice(0, 1).join(''));
  const sinPrefijo = p442Sab('inicioDireccionTarjeta', [["ref(J.alc ? t('ini_dir_jor_ahora_filtro', { x: ahora }) : ahora, 'ini-dir-alerta')", "ref(ahora, 'ini-dir-alerta')"]], () => p442Pintar(fam, {}, conX));
  PRUEBAS.cierto(sinPrefijo.J.alertas[0] === t('jor_ahora_1') && sinPrefijo.r21.some(x => /«ahora»/.test(x)), 'DISCRIMINADOR · con el «ahora» sin decir que es del filtro, R21 lo ve');
});

/* ══ 17 a 21 · La segunda vuelta del verificador (2026-12-30) ══════════════════════════════════════════════════════════════
   1 · las intervenciones con un filtro dicen que son de toda la empresa; 2 · el piso del mapa por área cuenta personas con datos; 3 · el
   filtro por operación; 5 · sin la nómina y sin porcentaje, el aviso no dice «atenuada»; 6 · ¿Dirección ve el semáforo de una persona en
   algún otro lugar? El 4 (las ⓘ de la IDC nombran el piso) lo miden el caso 11 de este archivo y P386-11, con su `{ n }`. */

/* La misma respuesta con el `auto` de algunas personas cambiado, como lo manda el servidor: `auto` es su clasificación (`'sin'` cuando
   ninguna métrica confiable tiene nivel). `cambios`: { seudónimo: auto }. */
function p442dirAuto(fam, cambios, q) {
  return { q: fam.q + ', ' + (q || JSON.stringify(cambios)), x: () => { const x = fam.x(); if (!x || !x.d) return x;
    const d = JSON.parse(JSON.stringify(x.d));
    (d.aptitud || []).forEach(a => { if (a && Object.prototype.hasOwnProperty.call(cambios, a.nombre)) a.auto = cambios[a.nombre]; });
    return Object.assign({}, x, { d: d }); } };
}
/* Un área («Archivo») con `k` personas, de las que sólo `conDatos` tienen datos. Son las primeras `k` en condiciones o en seguimiento:
   las que no tienen una determinación médica vigente, que pisaría su `auto` (`aptResolverFinal`). Se mueven como en `p442dirArea`, y las
   que pasan de `conDatos` llegan con `auto: 'sin'`. `auto`, el de la primera; con `solo`, la empresa entera queda con esas `k`. */
function p442dirAreaMedidas(fam, G, k, conDatos, auto, solo) {
  const libres = G.filter(p => p.e === 'ok' || p.e === 'seguimiento').slice(0, k).map(p => p.n), sinDatos = new Set(libres.slice(conDatos));
  return { q: fam.q + (solo ? ', sólo ' : ', ') + k + ' en «' + P442DIR_AREA + '», ' + conDatos + ' con datos' + (auto ? ' (la primera: ' + auto + ')' : ''),
    quien: libres, x: () => { const x = fam.x(); if (!x || !x.d) return x;
      const d = JSON.parse(JSON.stringify(x.d)), dentro = new Set(libres);
      if (solo) { d.registros = (d.registros || []).filter(r => r && dentro.has(r.persona)); d.aptitud = (d.aptitud || []).filter(a => a && dentro.has(a.nombre)); }
      (d.registros || []).forEach(r => { if (r && dentro.has(r.persona)) r.departamento = P442DIR_AREA; });
      (d.aptitud || []).forEach(a => { if (!a || !dentro.has(a.nombre)) return; a.dep = P442DIR_AREA;
        if (sinDatos.has(a.nombre)) a.auto = 'sin'; else if (auto && a.nombre === libres[0]) a.auto = auto; });
      return Object.assign({}, x, { d: d }); } };
}

/* ── 17 · Las intervenciones con un filtro ──────────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K17 · R21 · las intervenciones con un filtro: «Totales de toda la empresa, sin el filtro» va antes del número, en la tarjeta del inicio y en los dos bloques de la pestaña, y los números no cambian; sin filtro, ninguna nota', () => {
  /* El punto 1 de la segunda vuelta (§8.7.1 del informe): con un departamento de una persona, «incluye 1 restricción» se leía como de
     esa persona, y es de toda la empresa. R19 · que los totales no siguen al filtro lo dice `hseqIntervCuenta`, que cuenta `bitacoraDe()`
     sin pasar por `dashEnAlcanceDe`; la nota la pide su `conFiltro`, con `hseqFiltroDeAlcance()`, la pregunta de la IDC. La familia es la
     demostración: la única donde la bitácora no viaja (`hseqBitEstado`, con `DASH.demoMode`). Con un seudónimo no hay inicio (caso 1): se
     mira la pestaña. */
  if (p442dirSaltea()) return;
  const fam = P442DIR_FAM.demo, nota = t('ini_dir_jor_empresa');
  const medir = () => { const a = p442dirLeer(), p = p442dirPestanas(); return { a: a, p: p, I: a.t.interv, r21: p442dirR21(a, p).mal, alc: hseqFiltroDeAlcance() }; };
  const conDep = () => { const v = p442dirFiltrar('dashDep', 'dep'); return Object.assign(medir(), { v: v }); };
  const conPer = () => { const v = p442dirFiltrar('dashPer', 'per'); return { v: v, p: p442dirPestanas(), alc: hseqFiltroDeAlcance() }; };
  const sin = p442Pintar(fam, {}, medir), dep = p442Pintar(fam, {}, conDep), per = p442Pintar(fam, {}, conPer);
  PRUEBAS.cierto(!!sin.p.interv && /^\d+$/.test(sin.p.interv.total) && sin.p.interv.bloques === 2,
    'guarda: la pestaña de la demostración cuenta intervenciones, en sus dos bloques · ' + (sin.p.interv && sin.p.interv.total));
  PRUEBAS.cierto(!!dep.v && dep.alc && !sin.alc, 'guarda: el menú ofrece un departamento («' + dep.v + '»), y con él el panel tiene un filtro');
  PRUEBAS.igual([dep.I.kv, dep.p.interv.total, dep.p.interv.restr], [sin.I.kv, sin.p.interv.total, sin.p.interv.restr],
    'medido · con el departamento, la tarjeta y la pestaña cuentan lo mismo que sin él: son de toda la empresa');
  PRUEBAS.igual([sin.I.antesKv, sin.p.interv.notas], [[], []], 'sin filtro, ninguna nota');
  PRUEBAS.igual(dep.I.antesKv, [nota], '🔴 con «' + dep.v + '», la tarjeta dice «' + nota + '» antes del número');
  PRUEBAS.igual([dep.p.interv.notas, dep.p.interv.notasAntes], [[nota, nota], true], '🔴 y la pestaña, en sus dos bloques, antes de sus números');
  PRUEBAS.igual([sin.r21, dep.r21], [[], []], 'R21 · con y sin filtro, la tarjeta y la pestaña dicen lo mismo');
  PRUEBAS.cierto(!!per.v && per.alc, 'guarda: el menú «Empleado» ofrece un seudónimo y quedó elegido · ' + per.v);
  PRUEBAS.igual([per.p.interv.notas, per.p.interv.total], [[nota, nota], sin.p.interv.total], '🔴 con un seudónimo, la pestaña también lo dice, y cuenta lo mismo');
  /* DISCRIMINADORES · sin la nota en la tarjeta, sin la nota en la pestaña, y con `conFiltro` en falso (ninguna de las dos): R21, que le
     pregunta al panel y no a la tarjeta, lo ve las tres veces. */
  const SAB = [
    ['inicioDireccionTarjeta', [["(V.conFiltro ? ref(t('ini_dir_jor_empresa')) : '') +", '']], 'sin la nota en la tarjeta', r => r.I.antesKv.length === 0],
    ['renderHseqIntervenciones', [['const notaAlc = I.conFiltro ?', 'const notaAlc = false ?']], 'sin la nota en la pestaña', r => r.p.interv.notas.length === 0],
    ['hseqIntervCuenta', [['conFiltro: hseqFiltroDeAlcance() };', 'conFiltro: false };']], 'con `conFiltro` en falso', r => r.I.antesKv.length === 0 && r.p.interv.notas.length === 0]
  ];
  SAB.forEach(([fn, pares, que, cumple]) => {
    const r = p442Sab(fn, pares, () => p442Pintar(fam, {}, conDep)), vio = r.r21.filter(x => /^intervenciones:/.test(x));
    PRUEBAS.cierto(cumple(r) && vio.length > 0, 'DISCRIMINADOR · ' + que + ': R21 lo ve · ' + vio.slice(0, 1).join(''));
  });
});

/* ── 18 · Un área con una sola persona medida ───────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔒 K17 · R19 · R21 · un área de `anonN` personas con UNA sola medida no se desglosa: va a las áreas pequeñas sin su porcentaje, la tira del inicio no la cuenta, y lo que se ve no cambia con el estado de esa persona; el porcentaje de un área que sí se desglosa sigue sobre todas sus personas', () => {
  /* El punto 2 de la segunda vuelta (§8.7.2): el piso del mapa contaba la gente del área (`n`), y un área de cinco con una sola medida
     decía el porcentaje de esa persona («20 %» con indicadores, «0 %» sin), en la celda y en la tira del inicio. R19 · el derecho a
     desglosar un área lo concede `hseqMrfoCuenta` (`grandes`: `cd >= anonN`, las personas con datos), como el porcentaje de la IDC
     (`hseqIdcCuenta`, `bajoPiso`); el del agregado de las áreas chicas, `renderHseqMrfo` con `cdChicos`. El porcentaje de cada celda lo
     da `hseqMrfoPct`: `mal / n`, sobre todas las personas del área. Las personas sin datos llegan con `auto: 'sin'`, como las manda el
     servidor (`p442dirAreaMedidas`). */
  if (p442dirSaltea()) return;
  const N = p442dirPiso(), G = p442dirGente(P442DIR_FAM.cuenta), libres = G.filter(p => p.e === 'ok' || p.e === 'seguimiento').length;
  PRUEBAS.cierto(N >= 2 && libres > N, 'guarda: el piso es de ' + N + ' y la cuenta tiene ' + libres + ' personas en condiciones o en seguimiento (hacen falta más de ' + N + ')');
  if (!(N >= 2 && libres > N)) return;
  const pisoMapa = t('ini_dir_mapa_piso', { n: N }), noDesgl = t('ini_dir_mapa_no_desgl', { n: N }), ninguna = t('hs_ninguna_area', { n: N });
  const leer = () => { const a = p442dirLeer(), p = p442dirPestanas(), ar = hseqGente(dashFiltered()).filter(x => x.dep === P442DIR_AREA);
    return Object.assign(p442dirVisto(), { a: a, p: p, r21: p442dirR21(a, p).mal, n: ar.length, cd: ar.filter(x => x.estado !== 'sindato').length,
      mal: ar.filter(x => x.estado !== 'ok' && x.estado !== 'aptomed' && x.estado !== 'sindato').length }); };
  const sinFiltro = fam => p442Pintar(fam, {}, leer);
  const conFiltro = fam => p442Pintar(fam, {}, () => { const v = p442dirElegir('dashDep', P442DIR_AREA, 'dep'); return Object.assign(leer(), { elegido: v }); });
  const celda = r => (r.p.mapa || []).find(c => c.a === P442DIR_AREA) || null;
  /* A · la empresa entera es el área: N personas, una medida, sin filtro. B · la misma área dentro de la empresa, con el filtro. */
  const A = ['ok', 'alto'].map(au => p442dirAreaMedidas(P442DIR_FAM.cuenta, G, N, 1, au, true));
  const B = ['ok', 'alto'].map(au => p442dirAreaMedidas(P442DIR_FAM.cuenta, G, N, 1, au, false));
  const pares = [['la empresa entera, ' + N + ' personas y una medida, sin filtro', A.map(sinFiltro)],
                 ['«' + P442DIR_AREA + '», ' + N + ' personas y una medida, con el filtro', B.map(conFiltro)]];
  pares.forEach(([q, rs]) => {
    PRUEBAS.igual(rs.map(r => [r.n, r.cd]), [[N, 1], [N, 1]], 'guarda: ' + q + ' · «' + P442DIR_AREA + '» tiene ' + N + ' personas y 1 con datos');
    PRUEBAS.cierto(rs.every(r => r.elegido === undefined || r.elegido === P442DIR_AREA), 'guarda: ' + q + ' · el filtro quedó puesto');
    PRUEBAS.cierto(rs[0].estados.join() !== rs[1].estados.join(), 'guarda: ' + q + ' · entre las dos respuestas cambia el estado de la persona medida');
    rs.forEach((r, i) => {
      const qq = q + ' (' + ['en condiciones', 'requiere atención'][i] + ')';
      PRUEBAS.igual([celda(r), (r.p.mapa || []).length], [null, 0], '🔒 ' + qq + ': el mapa no desglosa «' + P442DIR_AREA + '»');
      PRUEBAS.cierto(r.mapa.indexOf(ninguna) >= 0, '🔒 ' + qq + ': dice «' + ninguna + '»');
      PRUEBAS.cierto(r.agregado.indexOf(pisoMapa) >= 0 && r.agregado.indexOf(noDesgl) >= 0 && r.agregado.indexOf(t('hs_requiere_atencion')) < 0,
        '🔒 ' + qq + ': el agregado de las áreas chicas, sin porcentaje y con el piso con datos · «' + r.agregado.slice(0, 160) + '»');
      PRUEBAS.igual([r.a.t.mapa.kv, r.a.t.mapa.refs[0], r.a.t.mapa.tira], ['—', ninguna, []], '🔒 ' + qq + ': la tarjeta del mapa, «—» y por qué, sin tira');
      PRUEBAS.igual(r.r21, [], 'R21 · ' + qq);
    });
    ['inicio', 'franja', 'idc', 'mapa'].forEach(k => PRUEBAS.igual(rs[1][k], rs[0][k], '🔒 ' + q + ': «' + k + '» se ve igual con la persona en condiciones o no'));
  });
  /* C · la misma área dentro de la empresa, sin filtro: ni celda ni lugar en la tira del inicio, y R21 (el piso con datos) no ve nada. */
  const C = sinFiltro(B[1]);
  PRUEBAS.cierto(!celda(C) && String(C.a.t.mapa.tiraAria || '').indexOf(P442DIR_AREA + ':') < 0,
    '🔒 sin filtro, «' + P442DIR_AREA + '» no tiene celda ni lugar en la tira del inicio · ' + C.a.t.mapa.tiraAria);
  PRUEBAS.igual(C.r21, [], 'R21 · sin filtro, con «' + P442DIR_AREA + '» entre las demás');
  /* D · el borde: N + 1 personas, N con datos y la primera con indicadores: el área se desglosa, y su porcentaje es sobre las N + 1. */
  const DF = p442dirAreaMedidas(P442DIR_FAM.cuenta, G, N + 1, N, 'alto', false), D = sinFiltro(DF), cD = celda(D);
  PRUEBAS.igual([D.n, D.cd], [N + 1, N], 'guarda: el borde · «' + P442DIR_AREA + '» tiene ' + (N + 1) + ' personas y ' + N + ' con datos');
  PRUEBAS.cierto(!!cD && cD.n === N + 1 && D.mal > 0 && cD.p === hseqPctPersonas(D.mal, N + 1),
    '🔴 el borde: «' + P442DIR_AREA + '» se desglosa, con ' + (cD && cD.p) + ' % (' + D.mal + ' de ' + (N + 1) + ', sobre todas las personas del área)');
  PRUEBAS.igual(D.r21, [], 'R21 · el borde');
  /* DISCRIMINADORES · con el piso sobre la gente del área (`n`, lo de antes), «Archivo» sale con su porcentaje, el mapa cambia con la
     persona, y R21 lo ve; con el piso del agregado sobre todas (`totChicos`, el de la primera vuelta), el agregado dice el porcentaje de
     esa persona; con el porcentaje sobre las medidas (`cd`), el borde dice otro número, y R21 lo ve. */
  const PISO_N = [['const chicos = claves.filter(k => !(porDep[k].cd >= min));', 'const chicos = claves.filter(k => porDep[k].n < min);'],
                  ['const grandes = claves.filter(k => porDep[k].cd >= min);', 'const grandes = claves.filter(k => porDep[k].n >= min);']];
  const sobreN = p442Sab('hseqMrfoCuenta', PISO_N, () => A.map(sinFiltro));
  PRUEBAS.cierto(!!celda(sobreN[0]) && sobreN[0].mapa !== sobreN[1].mapa && sobreN[0].a.t.mapa.kv !== '—',
    'DISCRIMINADOR · con el piso sobre la gente del área, «' + P442DIR_AREA + '» sale con ' + (celda(sobreN[0]) || {}).p + ' % / ' + (celda(sobreN[1]) || {}).p + ' %, y el mapa cambia con la persona');
  PRUEBAS.cierto(sobreN[0].r21.some(x => /se desglosa con 1 con datos/.test(x)), 'y R21, que cuenta el piso con datos, lo ve · ' + sobreN[0].r21.slice(0, 1).join(''));
  const aggTot = p442Sab('renderHseqMrfo', [['cdChicos >= min ?', 'totChicos >= min ?']], () => A.map(sinFiltro));
  PRUEBAS.cierto(aggTot[0].agregado.indexOf(t('hs_requiere_atencion')) >= 0 && aggTot[0].mapa !== aggTot[1].mapa && aggTot[0].r21.some(x => /^el agregado/.test(x)),
    'DISCRIMINADOR · con el piso del agregado sobre todas, dice el porcentaje de esa persona («' + aggTot[0].agregado.slice(0, 70) + '» / «' + aggTot[1].agregado.slice(0, 70) + '»), y R21 lo ve');
  const baseCd = p442Sab('hseqMrfoPct', [['hseqPctPersonas(d.mal, d.n)', 'hseqPctPersonas(d.mal, d.cd)']], () => sinFiltro(DF));
  PRUEBAS.cierto(!!celda(baseCd) && celda(baseCd).p !== (cD || {}).p && baseCd.r21.some(x => /sus personas dan/.test(x)),
    'DISCRIMINADOR · con el porcentaje sobre las medidas, el borde dice ' + (celda(baseCd) || {}).p + ' % en lugar de ' + (cD || {}).p + ' %, y R21 lo ve');
});

/* ── 19 · El filtro por operación ───────────────────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔒 K17 · R24 · el filtro por operación: a Dirección no le llega en ninguna familia; con una respuesta que trajera una operación con gente, la IDC y el inicio la tratan como cualquier filtro, y con menos de `anonN` personas con datos no dicen el porcentaje', () => {
  /* El punto 3 de la segunda vuelta (§8.7.4): `hseqFiltroDeAlcance` cuenta `f.op`, la quinta dimensión de `dashEnAlcanceDe`, y ningún caso
     la medía en Dirección. Lo que dice el código: el servidor le manda a Dirección cada operación con `gente: []` (`opPayloadPara_`), el
     selector ofrece sólo las que traen gente (`buildDashFilters`), la demostración no trae operaciones y `onDashData` arma el filtro sin
     `op`. Primero se mide eso en las cuatro familias. Después, la respuesta de la cuenta con una operación que SÍ trae gente (como la que
     recibe un supervisor, con los seudónimos de Dirección), elegida por el camino del menú (`#dashOp` → `dashFilterChange('op')`).
     R19 · que con un filtro la cobertura no se conoce y el porcentaje es del filtro lo concede `hseqIdcCuenta` (`conFiltro`, de
     `hseqFiltroDeAlcance`); el piso, su `bajoPiso`. */
  if (p442dirSaltea()) return;
  P442DIR_CUATRO.forEach(k => {
    const fam = P442DIR_FAM[k];
    const r = p442Pintar(fam, {}, () => ({ sel: !!document.getElementById('dashOp'), op: DASH.f.op || '',
      ops: (DASH.operaciones || []).map(o => (o && o.nombre) + ': ' + ((o && o.gente) || []).length) }));
    PRUEBAS.igual([r.sel, r.op], [false, ''], '🔒 ' + fam.q + ': no hay selector de operación ni una puesta · operaciones que llegan (con su gente): ' + (r.ops.join(', ') || 'ninguna'));
  });
  const N = p442dirPiso(), G = p442dirGente(P442DIR_FAM.cuenta), libres = G.filter(p => p.e === 'ok' || p.e === 'seguimiento');
  PRUEBAS.cierto(N >= 2 && libres.length > N, 'guarda: el piso es de ' + N + ' y la cuenta tiene ' + libres.length + ' personas en condiciones o en seguimiento');
  if (!(N >= 2 && libres.length > N)) return;
  const OP = 'Operación K17';
  const conOp = (k, auto) => { const quien = libres.slice(0, k).map(p => p.n);
    return { q: 'cuenta · Dirección, con «' + OP + '» de ' + k + (auto ? ' (la primera: ' + auto + ')' : ''), x: () => {
      const x = P442DIR_FAM.cuenta.x(); if (!x || !x.d) return x;
      const d = JSON.parse(JSON.stringify(x.d));
      d.operaciones = (d.operaciones || []).concat([{ nombre: OP, gente: quien.map(n => ({ persona: n })), genteN: quien.length, genteHistN: quien.length }]);
      if (auto) (d.aptitud || []).forEach(a => { if (a && a.nombre === quien[0]) a.auto = auto; });
      return Object.assign({}, x, { d: d }); } }; };
  const elegir = () => { const v = p442dirElegir('dashOp', OP, 'op'), a = p442dirLeer(), p = p442dirPestanas();
    return Object.assign(p442dirVisto(), { v: v, op: DASH.f.op, n: hseqGente(dashFiltered()).length, a: a, p: p, r21: p442dirR21(a, p).mal,
      ayuda: p442dirTxt(document.querySelector('#dsec-idc details.dash-help .dh-body')) }); };
  const plano = (k, v) => p442dirPlano(t(k, v)).replace(/\s+/g, ' ').trim();
  const arriba = p442Pintar(conOp(N + 1), {}, elegir);
  PRUEBAS.igual([arriba.v, arriba.op, arriba.n], [OP, OP, N + 1], 'guarda: el menú ofrece «' + OP + '», quedó elegida, y el panel quedó con sus ' + (N + 1) + ' personas');
  PRUEBAS.igual([arriba.a.cab, arriba.a.etapa, arriba.a.t.cobertura.kv, arriba.a.t.cobertura.refs[0]], [t('ini_dir_cab_filtro'), 'con_filtro', '—', t('ini_dir_cob_filtro')],
    '🔴 con la operación, el inicio dice que hay un filtro: la franja atenuada y la cobertura que no se conoce');
  PRUEBAS.cierto(arriba.p.idc.solo && arriba.p.idc.pct !== '—' && arriba.ayuda === plano('hlp_idc_filtro', { n: N }),
    '🔴 y la pestaña IDC, el porcentaje del filtro sin cobertura, con la ⓘ del filtro · ' + arriba.p.idc.pct + ' · «' + String(arriba.ayuda).slice(0, 60) + '…»');
  PRUEBAS.igual(arriba.r21, [], 'R21 · con la operación');
  const bajo = ['ok', 'alto'].map(au => p442Pintar(conOp(N - 1, au), {}, elegir));
  PRUEBAS.cierto(bajo.every(r => r.v === OP && r.n === N - 1) && bajo[0].estados.join() !== bajo[1].estados.join(),
    'guarda: con «' + OP + '» de ' + (N - 1) + ', elegida, y entre las dos respuestas cambia el estado de una persona');
  bajo.forEach((r, i) => {
    const q = 'con «' + OP + '» de ' + (N - 1) + ' (' + ['en condiciones', 'requiere atención'][i] + ')';
    PRUEBAS.igual([r.a.palabra, r.a.t.encond.kv, r.a.t.encond.refs[0], r.p.idc.pct], [t('ini_dir_est_piso', { n: N }), '—', t('ini_dir_piso', { n: N }), '—'],
      '🔒 ' + q + ': ni la franja, ni la tarjeta, ni la pestaña dicen el porcentaje');
    PRUEBAS.igual(r.r21, [], 'R21 · ' + q);
  });
  ['inicio', 'franja', 'idc', 'mapa'].forEach(k => PRUEBAS.igual(bajo[1][k], bajo[0][k], '🔒 con «' + OP + '» de ' + (N - 1) + ': «' + k + '» se ve igual con la persona en condiciones o no'));
  /* DISCRIMINADOR · con `hseqFiltroDeAlcance` sin la operación, el inicio dice que no hay filtro y la pestaña muestra una cobertura que no
     es de la operación: la medición lo ve. El de la medición de las cuatro familias es `arriba`: con gente, el selector aparece. */
  const sinOp = p442Sab('hseqFiltroDeAlcance', [['f.nivel || f.op)', 'f.nivel)']], () => p442Pintar(conOp(N + 1), {}, elegir));
  PRUEBAS.cierto(sinOp.v === OP && sinOp.a.cab === t('ini_dir_cab') && !sinOp.p.idc.solo && sinOp.a.etapa !== 'con_filtro',
    'DISCRIMINADOR · sin la operación en `hseqFiltroDeAlcance`, el inicio dice «' + sinOp.a.cab + '», la franja «' + sinOp.a.etapa + '», y la pestaña muestra la cobertura');
});

/* ── 20 · Sin la nómina y sin porcentaje ────────────────────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K17 · sin la nómina y sin porcentaje (menos de `anonN` personas con datos, o ninguna), el aviso de la pestaña IDC no dice que la disponibilidad «va atenuada»: dice lo de la cobertura', () => {
  /* El punto 5 de la segunda vuelta (§8.7.7): `idc_cob_sin_nomina` dice «la cobertura no se muestra y la disponibilidad va atenuada», y
     sin porcentaje no hay disponibilidad que atenuar. R19 · el aviso lo elige `renderHseqIdc` con `sinNomina` y `pct`, los dos de
     `hseqIdcCuenta`. La respuesta es la del caso 15 (lo que manda el servidor cuando no puede abrir la nómina), sobre la empresa entera con
     `anonN - 1` personas con datos, y sobre la misma empresa con todas sin datos. */
  if (p442dirSaltea()) return;
  const N = p442dirPiso(), G = p442dirGente(P442DIR_FAM.cuenta);
  const sinNomina = fam => ({ q: fam.q + ', sin la nómina', x: () => { const x = fam.x(); if (!x || !x.d) return x;
    return Object.assign({}, x, { d: Object.assign(JSON.parse(JSON.stringify(x.d)), { nominaDeEjemplo: false, demo: false, nominaTotal: 0, nominaSinDato: [],
      nominaError: 'No se pudo leer la nómina' }) }); } });
  const medir = () => { const a = p442dirLeer(), p = p442dirPestanas();
    return { a: a, p: p, r21: p442dirR21(a, p).mal, txt: p442dirTxt(document.getElementById('dsec-idc')), err: DASH.nominaError,
      cd: hseqGente(dashFiltered()).filter(x => x.estado !== 'sindato').length }; };
  const viejo = p442dirPlano(t('idc_cob_sin_nomina')), nuevo = p442dirPlano(t('ini_dir_nomina_piso'));
  const BAJO = sinNomina(p442dirAreaMedidas(P442DIR_FAM.cuenta, G, N - 1, N - 1, null, true));
  const NADIE = sinNomina(p442dirAreaMedidas(P442DIR_FAM.cuenta, G, N - 1, 0, null, true));
  const b = p442Pintar(BAJO, {}, medir), z = p442Pintar(NADIE, {}, medir), u = p442Pintar(sinNomina(P442DIR_FAM.cuenta), {}, medir);
  PRUEBAS.cierto(!!b.err && b.cd === N - 1 && b.p.idc.datos === t('ini_dir_piso', { n: N }), 'guarda: sin la nómina y con ' + (N - 1) + ' personas con datos, bajo el piso · ' + b.cd + ' · ' + b.p.idc.datos);
  PRUEBAS.cierto(b.txt.indexOf(nuevo) >= 0 && b.txt.indexOf(viejo) < 0, '🔴 bajo el piso, el aviso dice «' + nuevo.slice(0, 70) + '…», sin «atenuada»');
  PRUEBAS.cierto(!!z.err && z.cd === 0 && z.txt.indexOf(nuevo) >= 0 && z.txt.indexOf(viejo) < 0, '🔴 sin nadie con datos, lo mismo · ' + z.cd + ' con datos');
  PRUEBAS.igual([b.a.palabra, b.a.t.encond.kv, b.a.t.cobertura.kv, b.a.t.cobertura.alertas[0]], [t('ini_dir_est_piso', { n: N }), '—', '—', t('ini_dir_nomina_err')],
    'y el inicio: la franja dice el piso; «En condiciones» y la cobertura, «—», y la cobertura dice por qué');
  PRUEBAS.igual(b.r21, [], 'R21 · bajo el piso y sin la nómina');
  /* CONTROL · la empresa entera, sobre el piso: el aviso de siempre (la disponibilidad sí va atenuada). */
  PRUEBAS.cierto(!!u.err && u.cd > N && u.txt.indexOf(viejo) >= 0 && u.txt.indexOf(nuevo) < 0, 'CONTROL · sobre el piso, el aviso de siempre («…va atenuada…») · ' + u.cd + ' con datos');
  /* DISCRIMINADOR · con el aviso de siempre en todos los casos (lo de antes), bajo el piso dice «atenuada». */
  const antes = p442Sab('renderHseqIdc', [["esc(t(pct == null ? 'ini_dir_nomina_piso' : 'idc_cob_sin_nomina'))", "esc(t('idc_cob_sin_nomina'))"]], () => p442Pintar(BAJO, {}, medir));
  PRUEBAS.cierto(antes.txt.indexOf(viejo) >= 0 && antes.txt.indexOf(nuevo) < 0, 'DISCRIMINADOR · con el aviso de siempre, bajo el piso dice «atenuada»: la medición lo ve');
});

/* ── 21 · ¿El semáforo de una persona, en otro lugar? ───────────────────────────────────────────────────────────── */
PRUEBAS.caso('🔒 K17 · R19 · medido · con un seudónimo elegido, NADA del panel de Dirección cambia con el estado de esa persona (en condiciones o con indicadores que requieren atención), en la cuenta, el visor y Helitec; sin filtro, cambian sólo los totales', () => {
  /* El punto 6 de la segunda vuelta: `rol_of_guia_hseq` decía «En Dirección, además, el semáforo de cada persona», y desde K17 la IDC con
     un seudónimo dice «—» (el piso). ¿Lo ve en algún otro lugar? El inventario del código dice que no: la pestaña de aptitud es del
     supervisor (`dashTabsFor`), el chip del ciclo pide `restPuede()` (`cicloAptitudChipHtml`) y el nivel del turno no le llega a la vista
     `hseq` (`cicloNivelChip`), y las anotaciones y la ficha son del servicio médico. Esto lo mide en la pantalla: el MISMO panel, con la
     misma persona en condiciones o con indicadores, leído entero (el texto, las clases y los estilos de cada sección, de la franja y de la
     botonera). Con su seudónimo elegido no puede cambiar nada; sin filtro, sólo lo que es un total (el inicio, la IDC y el mapa). */
  if (p442dirSaltea()) return;
  const leerEl = el => el ? p442dirTexto(el) + ' ‖ ' + [...el.querySelectorAll('*')].map(x => (x.getAttribute('class') || '') + '|' + (x.getAttribute('style') || '')).join(';') : '';
  const todo = () => { const secs = {}; document.querySelectorAll('#dashBody .dash-sec').forEach(s => { secs[s.dataset.tab] = leerEl(s); });
    return { secs: secs, franja: leerEl(document.getElementById('hseqEstadoFila')) + ' ‖ ' + leerEl(document.getElementById('hseqBar')) }; };
  const R = ['cuenta', 'visor', 'helitec'].map(k => {
    const fam = P442DIR_FAM[k], G = p442dirGente(fam), g = G.find(p => p.e === 'ok' || p.e === 'seguimiento');
    if (!g) return { fam: fam, g: null };
    const V = ['ok', 'alto'].map(au => p442dirAuto(fam, { [g.n]: au }, g.n + ': ' + au));
    const estado = () => (hseqGente(dashFiltered()).find(x => x.nombre === g.n) || {}).estado;
    const con = V.map(v => p442Pintar(v, {}, () => { const e = p442dirElegir('dashPer', g.n, 'per'); return Object.assign(todo(), { e: e, est: estado() }); }));
    const sin = V.map(v => p442Pintar(v, {}, () => Object.assign(todo(), { est: estado() })));
    return { fam: fam, g: g, V: V, con: con, sin: sin };
  });
  const TOTALES = ['inicio', 'idc', 'mrfo'];
  R.forEach(r => {
    PRUEBAS.cierto(!!r.g, 'guarda: ' + r.fam.q + ' tiene a alguien en condiciones o en seguimiento');
    if (!r.g) return;
    PRUEBAS.cierto(r.con.every(x => x.e === r.g.n) && r.con[0].est !== r.con[1].est && r.sin[0].est !== r.sin[1].est,
      'guarda: ' + r.fam.q + ' · «' + r.g.n + '» quedó elegido, y su estado cambia entre las dos respuestas (' + r.con.map(x => x.est).join(' / ') + ')');
    const secs = Object.keys(r.con[0].secs);
    PRUEBAS.cierto(secs.length >= 5, 'guarda: ' + r.fam.q + ' · se leyeron ' + secs.length + ' secciones: ' + secs.join(', '));
    const difCon = secs.filter(k => r.con[0].secs[k] !== r.con[1].secs[k]).concat(r.con[0].franja !== r.con[1].franja ? ['franja'] : []);
    PRUEBAS.igual(difCon, [], '🔒 ' + r.fam.q + ' · con «' + r.g.n + '» elegido, ninguna sección, ni la franja, ni la botonera cambian con su estado' +
      (difCon.length ? ': ' + difCon.map(k => k + ' ' + p442dirDif(k === 'franja' ? r.con[0].franja : r.con[0].secs[k], k === 'franja' ? r.con[1].franja : r.con[1].secs[k])).join(' | ') : ''));
    const difSin = Object.keys(r.sin[0].secs).filter(k => r.sin[0].secs[k] !== r.sin[1].secs[k]);
    PRUEBAS.igual(difSin.filter(k => TOTALES.indexOf(k) < 0), [], '🔒 ' + r.fam.q + ' · sin filtro, sólo pueden cambiar los totales (' + TOTALES.join(', ') + '); cambian: ' + (difSin.join(', ') || 'ninguna'));
  });
  /* DISCRIMINADOR · sin el piso de la IDC (`bajoPiso` en falso), con el seudónimo elegido la pestaña dice su porcentaje: la medición lo ve. */
  const r0 = R.find(r => r.g);
  PRUEBAS.cierto(!!r0, 'guarda: hay una familia para el discriminador');
  if (!r0) return;
  const sab = p442Sab('hseqIdcCuenta', [['const bajoPiso = conDato.length > 0 && !(conDato.length >= piso);', 'const bajoPiso = false;']],
    () => r0.V.map(v => p442Pintar(v, {}, () => { p442dirElegir('dashPer', r0.g.n, 'per'); return todo(); })));
  PRUEBAS.cierto(sab[0].secs.idc !== sab[1].secs.idc, 'DISCRIMINADOR · sin el piso de la IDC, con «' + r0.g.n + '» elegido, la pestaña IDC cambia con su estado: la medición lo ve · ' +
    p442dirDif(sab[0].secs.idc || '', sab[1].secs.idc || ''));
});

/* ── 22 · Las intervenciones con un filtro, en el panel de HSEQ ─────────────────────────────────────────────────── */
PRUEBAS.caso('🔴 K17 · R24 · R25 · en el panel de HSEQ, la pestaña de intervenciones también dice que sus totales son de toda la empresa cuando hay un filtro, y cuenta lo mismo', () => {
  /* R25 · quién llama a `renderHseqIntervenciones`: `renderDash`, en los dos paneles (`dashTabsFor`: HSEQ tiene «intervenciones»), y su
     `conFiltro` es la misma pregunta (`hseqFiltroDeAlcance`). HSEQ filtra por área, cargo, nivel, operación o persona (`hst_filtro`). Su
     bitácora viaja: se simula `bitPull`, la función que la trae, y lo demás es el camino de la app (`dashCargarBitacora` →
     `dashRepintar`), como en el caso 12. El discriminador va adentro de la cadena, sincrónico (`p442Sab` restaura en su `finally`), y la
     restauración del panel en el `.finally()` de la promesa (R18). */
  if (p442dirSaltea()) return;
  const fin = p440cArmar(P442DIR_FAM.hseq, {}), bp = window.bitPull, nota = t('ini_dir_jor_empresa'), res = {};
  let cadena;
  try {
    res.panel = DASH && DASH.panel;
    window.bitPull = () => Promise.resolve(true);
    DASH._bitPedida = false; dashCargarBitacora();
    cadena = new Promise(r => setTimeout(r, 0)).then(() => {
      res.sin = p442dirPestanas().interv;
      /* el primer menú que el panel de HSEQ ofrezca con alguna opción: departamento, persona o nivel */
      res.dep = [['dashDep', 'dep'], ['dashPer', 'per'], ['dashNivel', 'nivel']].reduce((v, [id, c]) => v || (p442dirFiltrar(id, c) && id + ' = ' + DASH.f[c]), null);
      res.alc = hseqFiltroDeAlcance();
      res.con = p442dirPestanas().interv;
      res.sab = p442Sab('renderHseqIntervenciones', [['const notaAlc = I.conFiltro ?', 'const notaAlc = false ?']], () => { dashRepintar(); return p442dirPestanas().interv; });
      dashRepintar();
    });
  } catch (e) { window.bitPull = bp; fin(); throw e; }
  return cadena.then(() => {
    PRUEBAS.igual(res.panel, 'hseq', 'guarda: es el panel de HSEQ');
    PRUEBAS.cierto(!!res.sin && res.sin.bloques === 2 && /^\d+$/.test(res.sin.total), 'guarda: con la bitácora bajada, la pestaña cuenta, en sus dos bloques · ' + (res.sin && res.sin.total));
    PRUEBAS.igual(res.sin && res.sin.notas, [], 'sin filtro, ninguna nota');
    PRUEBAS.cierto(!!res.dep && res.alc, 'guarda: un menú del panel de HSEQ ofrece una opción («' + res.dep + '»), y con ella hay un filtro');
    PRUEBAS.igual(res.con && [res.con.notas, res.con.notasAntes, res.con.total], [[nota, nota], true, res.sin && res.sin.total],
      '🔴 con el filtro, la pestaña de HSEQ dice «' + nota + '» en sus dos bloques, antes de los números, y cuenta lo mismo');
    PRUEBAS.cierto(!!res.sab && res.sab.notas.length === 0 && res.sab.bloques === 2, 'DISCRIMINADOR · sin la nota en la pestaña, la medición la extraña en el panel de HSEQ');
  }).finally(() => { window.bitPull = bp; fin(); });
});
