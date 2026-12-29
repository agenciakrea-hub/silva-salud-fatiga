/* ══════════ K03b · EL PERÍODO, A LA VISTA EN EL CUERPO (P441) ══════════════════════════════════════════════════════
   K03 sacó la barra naranja (D1), que decía «pestaña · período» («Resumen · Mes», `dfmUpdateLabel`): el período quedó sólo
   adentro del ☰ (`#dashRango`), y quien elegía «Mes» y cerraba el menú ya no veía de qué período eran los números. Desde K03b
   es un chip más del contexto, con su ×, cuando el período no es el de apertura del panel.
   Qué se prueba, y qué función lo concede (R19):
     · el chip en el cuerpo con «Mes», y nada con el de apertura: `dashPeriodoChipTexto` (cuándo) y `dashContext` (dónde y
       cómo). El de apertura es el de `dashPeriodoPorDefecto` con la entrada del servidor, la misma que usa `onDashData` (R21);
     · la × vuelve al de apertura y suelta la elección: `dashPeriodoQuitar` → `dashSetPeriod(…, true)`;
     · nunca en Supervisor, ni con un período que llegó de otro panel: `dashPeriodoAplica`;
     · en el panel de HSEQ no se repite lo que el inicio ya dice (`.hsi-cab`, mirado por `renderDash`); con «Personalizado» o con
       los totales en error el inicio no nombra el período, y el chip va;
     · el período no pasa a contar como filtro para la ← ni para el «atrás» (`dashHayFiltro`, `dashFiltrosPuestos`): eso es K10;
     · R12: entra entero a 375, 768 y 1366, con letra Normal y «Muy grande», en los dos temas, y su × de 44 px no pisa nada.
   Todo entra por el camino real (R17): el `.gs` del emulador y `onDashData` (`p440cPintar`, de `p440-la-cabecera.js`), y el
   período se elige tocando su chip en el ☰, como la persona. Usa ayudantes de `p309-inicio-hseq.js`, `p311-auditoria-hseq.js`,
   `p391-elenco.js`, `p418b-paneles-se-leen-enteros.js`, `p440-lo-que-se-ve-roto.js` y `p440-la-cabecera.js`: va en `soloConGs`.
   ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════ */
PRUEBAS.grupo('P440 · el período a la vista (K03b): un chip más del contexto, con su ×');

/* Las mismas credenciales de mentira de `p440-la-cabecera.js` (sus `const` no se ven desde acá). La red queda en espera en
   `p440cArmar`: nada sale. */
const P440P_CUENTA = { action: 'supervisor', usuario: 'demo', empresa: 'demo', pass: 'tok-p440p', dispositivoId: 'p440p' };
const P440P_ADMIN = { action: 'supervisor', usuario: '*', empresa: '*', pass: 'tok-p440p-a', dispositivoId: 'p440p-a', verEmpresa: 'Empresa Demo' };
/* Las familias (R24): cada panel donde el período se aplica, armado como lo arma la app, más Supervisor, donde no. */
const P440P_FAM = {
  medico: { q: 'cuenta · Servicio médico', x: () => ({ d: p440cCaminos()['contraseña combinada, pestaña médica'], label: 'Empresa Demo',
    params: Object.assign({}, P440P_CUENTA, { pedida: 'medico' }), vista: 'medico' }) },
  visor: { q: 'visor · Servicio médico', x: () => ({ d: p440cCaminos()['visor · Servicio médico'], label: 'Empresa Demo',
    params: Object.assign({}, P440P_ADMIN, { verVista: 'medico' }), vista: 'medico' }) },
  demo: { q: 'demo · Servicio médico', demo: 'medico' },
  persona: { q: 'la persona («Mis estadísticas»)', x: () => p440pPersona() },
  direccion: { q: 'cuenta · Dirección', x: () => ({ d: p440cCaminos()['contraseña de Dirección'], label: 'Empresa Demo', params: P440P_CUENTA, vista: 'hseq' }) },
  hseq: { q: 'Helitec · HSEQ', x: () => p440pHseq(false) },
  hseqCuenta: { q: 'cuenta · HSEQ', x: () => ({ d: p440cCaminos()['contraseña de HSEQ'], label: 'Empresa Demo', params: P440P_CUENTA, vista: 'hseq' }) },
  hseqError: { q: 'Helitec · HSEQ, con los totales en error', x: () => p440pHseq(true) },
  supervisor: { q: 'cuenta · Supervisor', x: () => ({ d: p440cCaminos()['contraseña de supervisor'], label: 'Empresa Demo', params: P440P_CUENTA, vista: 'supervisor' }) }
};
/* El panel de HSEQ de P309 (Helitec, con sus totales sellados). Con `conError`, los totales como los manda el `.gs` cuando no
   los pudo armar: el `catch` de `totalesHseqDeEmpresa_` devuelve `{ error }` (la misma forma que usa `p393-segunda-vuelta.js`). */
function p440pHseq(conError) {
  const D = (typeof p309Datos === 'function') ? p309Datos() : null;
  if (!D || D.faltan) return null;
  const d = JSON.parse(JSON.stringify(D.hseq));
  if (conError) d.totalesHseq = { error: 'x' };
  return { d: d, label: 'Helitec', params: { usuario: 'helitec' }, vista: 'hseq' };
}
/* «Mis estadísticas» de una persona del padrón: `accionEmpleado` del `.gs` real sobre el mundo de P311, con la cédula que ese
   mundo le puso en la Nómina (se lee de la hoja: ninguna cédula escrita acá). Entra a `onDashData` sin vista, como
   `portalLoginEmpleado`. */
var P440P_PERSONA;
function p440pPersona() {
  if (P440P_PERSONA !== undefined) return P440P_PERSONA;
  P440P_PERSONA = null;
  try {
    const w = p311MundoEmpleado();
    if (w.faltan) return null;
    const filas = w.env.SpreadsheetApp.openById('maestro').getSheetByName('Nómina').getDataRange().getValues();
    const fila = filas.find(f => f[1] === 'Rosa Mena');
    const r = fila ? w.emp({ persona: 'Rosa Mena', empresa: 'Helitec', cedula: String(fila[2]) }) : null;
    if (r && r.ok && r.rol === 'empleado') {
      P440P_PERSONA = { d: r, label: 'Rosa Mena', params: { action: 'empleado', empresa: 'Helitec', persona: 'Rosa Mena' }, vista: undefined };
    }
  } catch (e) {}
  return P440P_PERSONA;
}
function p440pSaltea() {
  if (typeof p440cSaltea !== 'function' || typeof p440cPintar !== 'function' || typeof p309Datos !== 'function' ||
      typeof p311MundoEmpleado !== 'function' || typeof p440kZonasX !== 'function' || typeof p440kContraste !== 'function') {
    PRUEBAS.cierto(false, '⚠️ faltan los archivos de los que depende (p309, p311, p440-lo-que-se-ve-roto, p440-la-cabecera): el período queda SIN MEDIR');
    return true;
  }
  return p440cSaltea();
}

/* Elegir un período como la persona: abre el ☰, toca su chip (`dashSetPeriod`) y lo cierra. Con «Personalizado» escribe las dos
   fechas en sus campos (su `onchange` es `dashFilterChange`). */
function p440pElegir(k, desde, hasta) {
  dfmToggle();
  try {
    const chip = document.querySelector('#dashFilters .pchip[onclick*="dashSetPeriod(\'' + k + '\')"]');
    if (!chip) throw new Error('p440p: el ☰ no ofrece el período «' + k + '»');
    chip.click();
    if (k === 'custom' && (desde || hasta)) {
      [['dashDesde', desde], ['dashHasta', hasta]].forEach(([id, v]) => {
        const el = document.getElementById(id);
        if (!el) throw new Error('p440p: sin el campo ' + id);
        el.value = v || ''; el.dispatchEvent(new Event('change'));
      });
    }
  } finally { dfmClose(); void document.body.offsetWidth; }
}
/* R18 · `p440cPintar` devuelve el panel como estaba, pero los campos de fecha de «Personalizado» quedan escritos en el DOM
   del panel escondido (`#dashFilters` vive en `#portalOverlay`). `appOcupada` cuenta todo campo con valor adentro de una capa
   abierta, así que el caso siguiente que abría el portal encontraba la app «ocupada»: P322, en la suite entera de la 7.88
   (medido: sin este archivo, P322 en verde con el mismo prefijo). Se vacían al terminar cada pintado. */
function p440pPintar(fam, opc, fn) {
  try { return p440cPintar(fam, opc, fn); }
  finally { ['dashDesde', 'dashHasta'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; }); }
}
/* Lo que se ve y lo que queda, leído del DOM que pintó `renderDash` y del estado que leen los demás. */
function p440pLeer() {
  const body = document.getElementById('dashBody');
  const chips = [...body.querySelectorAll(':scope > .dash-context .ctx-chip')];
  const chip = chips.find(c => c.classList.contains('ctx-period')) || null;
  const x = chip ? chip.querySelector('.ctx-x') : null;
  const cab = body.querySelector('#dsec-inicio .hsi-cab');
  const activo = document.querySelector('#dashFilters .pchip.active');
  return {
    chip: chip, hay: !!chip, visible: !!chip && p418pVisible(chip), primero: !!chip && chips[0] === chip,
    texto: chip ? [...chip.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim() : '',
    x: x ? { tag: x.tagName, tipo: x.getAttribute('type'), etiqueta: x.getAttribute('aria-label') || '', teclado: x.tabIndex >= 0 } : null,
    periodo: DASH.f.period, apertura: dashPeriodoPorDefecto(DASH.panel, DASH.totalesHseq), elegido: !!DASH.f.periodoElegido,
    viaja: Object.prototype.hasOwnProperty.call(dashFiltrosDelPanelNuevo(''), 'period'),
    back: !!body.querySelector(':scope > .dash-context .ctx-back'), hayFiltro: !!dashHayFiltro(), puestos: dashFiltrosPuestos().slice(),
    cab: cab && p418pVisible(cab) ? cab.textContent.trim() : null,
    menu: activo ? (((activo.getAttribute('onclick') || '').match(/dashSetPeriod\('(\w+)'\)/) || [])[1] || '') : '',
    rango: (document.getElementById('dashRango') || {}).textContent || ''
  };
}
/* La geometría del chip: entero adentro del cuerpo, sin desbordar ni «…», sin palabras partidas, con la × dibujada entera adentro
   del chip, la letra y el contraste del texto y de la ×. */
function p440pMedirChip() {
  const l = p440pLeer();
  if (!l.chip) return { hay: false, texto: '', periodo: l.periodo };
  const chip = l.chip, body = document.getElementById('dashBody'), sc = document.getElementById('dashScroll');
  chip.scrollIntoView({ block: 'center' }); void document.body.offsetWidth;
  const rb = body.getBoundingClientRect(), rs = sc.getBoundingClientRect(), r = chip.getBoundingClientRect();
  const x = chip.querySelector('.ctx-x'), rx = x.getBoundingClientRect(), cs = getComputedStyle(chip);
  return {
    hay: true, texto: l.texto, periodo: l.periodo,
    dentro: r.left >= Math.max(rb.left, rs.left) - 0.5 && r.right <= Math.min(rb.right, rs.right) + 0.5,
    /* El texto, por sus cajas, adentro de la del chip. NO `scrollWidth > clientWidth`: medido, lo que sobra es la zona de toque de
       la × (su `::after`, que pasa el borde del chip a propósito: K02). Con letra Normal, 113 contra 107 px; con «Muy grande», 145 y
       145; y con el `::after` apagado los dos anchos son iguales en las cuatro letras. */
    textoFuera: [...chip.childNodes].filter(nd => nd.nodeType === 3 && nd.textContent.trim()).some(nd => {
      const rg = document.createRange(); rg.selectNodeContents(nd);
      return [...rg.getClientRects()].filter(q => q.width > 0.5).some(q => q.left < r.left - 0.5 || q.right > r.right + 0.5 || q.top < r.top - 0.5 || q.bottom > r.bottom + 0.5);
    }),
    elipsis: [chip].concat([...chip.querySelectorAll('*')]).some(e => getComputedStyle(e).textOverflow === 'ellipsis'),
    letra: parseFloat(cs.fontSize),
    x: { w: rx.width, h: rx.height, dentro: rx.left >= r.left - 0.5 && rx.right <= r.right + 0.5 && rx.top >= r.top - 0.5 && rx.bottom <= r.bottom + 0.5 },
    partidas: p440kPartidas(chip),
    contraste: p440kContraste(chip), contrasteX: p440kContraste(x),
    tinta: cs.getPropertyValue('--sem-azul-int').trim(), fondo: cs.getPropertyValue('--sem-azul-bg').trim()
  };
}
/* Un sabotaje por evaluación del texto de la función viva (como `p386Sabotear`), devuelto en el `finally`. Nunca toca el archivo. */
function p440pConSabotaje(nombre, pares, fn) {
  const orig = window[nombre];
  if (typeof orig !== 'function') throw new Error('p440p: no existe la función ' + nombre);
  let src = orig.toString();
  pares.forEach(([v, n]) => {
    const c = src.split(v).length - 1;
    if (c !== 1) throw new Error('p440p: el sabotaje de ' + nombre + ' no aplica: «' + v.slice(0, 70) + '» aparece ' + c + ' veces');
    src = src.replace(v, () => n);
  });
  try {
    (0, eval)(src);
    if (window[nombre] === orig) throw new Error('p440p: el sabotaje no reemplazó ' + nombre);
    return fn();
  } finally { window[nombre] = orig; }
}
/* El «Personalizado» de las medidas: dos fechas de dos cifras, el texto más largo que puede llevar el chip. */
const P440P_DESDE = '2026-10-26', P440P_HASTA = '2026-11-28';
function p440pTextoPersonalizado(desde, hasta) {
  return periodoLabel('custom') + ': ' + t('rng_del_al', { a: dashFechaLinda(desde), b: dashFechaLinda(hasta) });
}

PRUEBAS.caso('🔴 K03b · con «Mes» el período se ve en el cuerpo, como un chip más con su ×; con el de apertura no hay ninguno (Servicio médico, el visor, la demostración, la persona y Dirección)', () => {
  /* R19 · el chip lo deciden `dashPeriodoChipTexto` (el período vigente no es el de `dashPeriodoPorDefecto`) y `dashContext` (lo
     pinta primero, con la × de K02); la × es `dashPeriodoQuitar`, que vuelve por `dashSetPeriod(…, true)`. */
  if (p440pSaltea()) return;
  let comparados = 0, sinFecha = 0;
  ['medico', 'visor', 'demo', 'persona', 'direccion'].forEach(k => {
    const fam = P440P_FAM[k], q = fam.q;
    let r;
    try {
      r = p440pPintar(fam, { ancho: 375, alto: 812, nivel: 1 }, () => {
        const abre = p440pLeer();
        p440pElegir('mes');
        const mes = p440pLeer();
        if (mes.chip) mes.chip.querySelector('.ctx-x').click();
        void document.body.offsetWidth;
        const fin = p440pLeer();
        p440pElegir('custom', P440P_DESDE, P440P_HASTA);
        const linea = document.querySelector('#dashRango .ctx-range');
        return { abre: abre, mes: mes, fin: fin, pers: p440pLeer(), lineaMenu: linea ? linea.textContent : null,
                 esperado: linea ? p440pTextoPersonalizado(P440P_DESDE, P440P_HASTA) : periodoLabel('custom'),
                 rango: t('rng_del_al', { a: dashFechaLinda(P440P_DESDE), b: dashFechaLinda(P440P_HASTA) }), rol: DASH.rol, vista: DASH.vista };
      });
    } catch (e) { PRUEBAS.cierto(false, '🔴 ' + q + ': no se pudo armar · ' + (e && e.message)); return; }
    PRUEBAS.igual(r.abre.periodo, r.abre.apertura, 'guarda: ' + q + ' abre en el de apertura («' + r.abre.apertura + '»), el que dice `dashPeriodoPorDefecto`');
    if (k === 'persona') PRUEBAS.igual(r.rol, 'empleado', 'guarda: es el panel de la persona (`DASH.rol`)');
    PRUEBAS.falso(r.abre.hay, '🔴 R6 · ' + q + ': con el de apertura no hay chip del período');
    PRUEBAS.igual(r.mes.periodo, 'mes', 'guarda: ' + q + ': «Mes» se eligió en el ☰');
    PRUEBAS.cierto(r.mes.hay && r.mes.visible, '🔴 ' + q + ': con «Mes» y el ☰ cerrado, el período se ve en el cuerpo (`#dashBody > .dash-context`)');
    PRUEBAS.igual(r.mes.texto, 'Mes', '🔴 ' + q + ': el chip dice «Mes»');
    PRUEBAS.cierto(r.mes.primero, q + ': y va primero, antes de los otros filtros');
    PRUEBAS.igual(r.mes.x && [r.mes.x.tag, r.mes.x.tipo, r.mes.x.etiqueta, r.mes.x.teclado], ['BUTTON', 'button', 'Quitar filtro · Mes', true],
      '🔴 ' + q + ': su × es un botón con nombre que el teclado alcanza, como las de K02');
    PRUEBAS.igual([r.mes.hayFiltro, r.mes.back, r.mes.puestos], [r.abre.hayFiltro, r.abre.back, r.abre.puestos],
      q + ': el período no cuenta como filtro: no cambia lo que hacen la ← y el «atrás», ni pone «‹ Quitar filtro» (K10)');
    PRUEBAS.igual(r.fin.periodo, r.abre.apertura, '🔴 ' + q + ': la × vuelve al de apertura');
    PRUEBAS.falso(r.fin.hay, '🔴 ' + q + ': y el chip se va');
    PRUEBAS.igual(r.fin.menu, r.abre.apertura, q + ': el ☰ marca el de apertura');
    PRUEBAS.igual([r.fin.elegido, r.fin.viaja], [false, false], '🔴 ' + q + ': y suelta la elección: el panel siguiente abre en el suyo (P393)');
    PRUEBAS.cierto(r.pers.hay, '🔴 ' + q + ': con «Personalizado» también hay chip');
    PRUEBAS.igual(r.pers.texto, r.esperado, '🔴 R21 · ' + q + ': y dice lo mismo que el ☰: su rango donde las filas traen fecha, sólo «Personalizado» donde no (`dashFilasSinFecha`)');
    if (k === 'direccion') PRUEBAS.igual(r.lineaMenu, null, 'guarda: en Dirección las filas no traen fecha y el ☰ no nombra fechas (P386 D6)');
    if (r.lineaMenu === null) sinFecha++;
    /* R21 · donde la línea del ☰ nombra fechas (las filas las traen), el chip dice el mismo rango. En Dirección no hay línea: sus
       filas son una por persona, sin fecha (P386 D6), y el ☰ muestra sólo «Personalizado». */
    if (r.lineaMenu !== null) { comparados++; PRUEBAS.cierto(r.lineaMenu.indexOf(r.rango) >= 0, 'R21 · ' + q + ': el mismo rango que la línea del ☰ (`dashContextRango`) · «' + r.lineaMenu.trim().slice(0, 90) + '»'); }
  });
  PRUEBAS.alMenos(comparados, 3, 'guarda: el rango del chip se comparó con la línea del ☰ en tres familias o más · ' + comparados);
  PRUEBAS.alMenos(sinFecha, 1, 'guarda: y al menos una familia sin fecha en las filas, donde el chip no nombra fechas · ' + sinFecha);
});

PRUEBAS.caso('🔴 K03b · en el panel de HSEQ el inicio ya dice el período con sus fechas y no se repite; con «Personalizado» o con los totales en error no lo dice, y el chip va', () => {
  /* R19 · la exclusión la decide `renderDash` mirando lo que pintó `renderHseqInicio` (`.hsi-cab`), no el panel. Medido antes de
     escribirla (informe de K03b): con un período fijo, `.hsi-cab` nombra el período y sus fechas arriba de los números, y en las
     tres cuentas queda en la primera pantalla a 375, 768 y 1366 con letra Normal y «Muy grande». */
  if (p440pSaltea()) return;
  ['hseq', 'hseqCuenta'].forEach(k => {
    const fam = P440P_FAM[k], q = fam.q;
    let r;
    try {
      r = p440pPintar(fam, { ancho: 375, alto: 812, nivel: 1 }, () => {
        const abre = p440pLeer();
        p440pElegir('mes'); const mes = p440pLeer();
        p440pElegir('custom', P440P_DESDE, P440P_HASTA); const pers = p440pLeer();
        const lineaMenu = document.querySelector('#dashRango .ctx-range');
        pers.lineaMenu = lineaMenu ? lineaMenu.textContent : null;
        if (pers.chip) pers.chip.querySelector('.ctx-x').click();
        void document.body.offsetWidth;
        return { abre: abre, mes: mes, pers: pers, fin: p440pLeer(), esperado: periodoLabel('custom'),
                 rango: t('rng_del_al', { a: dashFechaLinda(P440P_DESDE), b: dashFechaLinda(P440P_HASTA) }), panel: hseqEsPanel() };
      });
    } catch (e) { PRUEBAS.cierto(false, '🔴 ' + q + ': no se pudo armar · ' + (e && e.message)); return; }
    PRUEBAS.cierto(r.panel, 'guarda: ' + q + ' es el panel de HSEQ (`hseqEsPanel`)');
    PRUEBAS.igual(r.abre.periodo, r.abre.apertura, 'guarda: ' + q + ' abre en el suyo («' + r.abre.apertura + '»)');
    PRUEBAS.falso(r.abre.hay, 'R6 · ' + q + ': con el de apertura, nada');
    PRUEBAS.cierto(!!r.mes.cab, 'guarda: ' + q + ': con «Mes» el inicio nombra el período: «' + r.mes.cab + '»');
    PRUEBAS.falso(r.mes.hay, '🔴 ' + q + ': y el chip no lo repite');
    PRUEBAS.igual(r.pers.cab, null, 'guarda: ' + q + ': con «Personalizado» el inicio no nombra ningún período');
    PRUEBAS.cierto(r.pers.hay && r.pers.visible, '🔴 ' + q + ': y entonces el chip va');
    PRUEBAS.igual(r.pers.lineaMenu, null, 'guarda: ' + q + ': las filas de HSEQ no traen fecha y el ☰ no nombra fechas (P386 D6)');
    PRUEBAS.igual(r.pers.texto, r.esperado, '🔴 R21 · ' + q + ': y el chip dice lo mismo que el ☰, «Personalizado», sin fechas que ahí no filtran nada (`dashFilasSinFecha`)');
    PRUEBAS.igual(r.pers.x && r.pers.x.etiqueta, 'Quitar filtro · ' + r.esperado, q + ': su × dice qué quita');
    PRUEBAS.igual(r.fin.periodo, r.abre.apertura, '🔴 ' + q + ': la × vuelve al de apertura de HSEQ, no a «Todo»');
    PRUEBAS.cierto(!!r.fin.cab && !r.fin.hay, q + ': y vuelve el período del inicio, sin chip');
    PRUEBAS.igual([r.fin.elegido, r.fin.viaja], [false, false], q + ': y suelta la elección');
  });
  let e;
  try {
    e = p440pPintar(P440P_FAM.hseqError, { ancho: 375, alto: 812, nivel: 1 }, () => {
      const abre = p440pLeer(); p440pElegir('mes'); return { abre: abre, mes: p440pLeer() };
    });
  } catch (x) { PRUEBAS.cierto(false, '🔴 HSEQ con los totales en error: no se pudo armar · ' + (x && x.message)); return; }
  PRUEBAS.igual(e.abre.apertura, 'semana', 'guarda: sin totales, HSEQ abre en «Semana» (`hseqPeriodoDeApertura`)');
  PRUEBAS.igual([e.abre.periodo, e.abre.hay], ['semana', false], '🔴 R6 · HSEQ sin totales: con su apertura, nada (la de HSEQ no es «Todo»)');
  PRUEBAS.igual(e.mes.cab, null, 'guarda: con los totales en error el inicio no nombra el período');
  PRUEBAS.igual([e.mes.hay, e.mes.texto], [true, 'Mes'], '🔴 HSEQ sin totales: con «Mes» el chip va');
});

PRUEBAS.caso('🔴 K03b · en Supervisor nunca hay chip del período: ni al abrir, ni con un «Mes» que llegó de Servicio médico', () => {
  /* R19 · `dashPeriodoChipTexto` pregunta `dashPeriodoAplica` (P232: en Supervisor el período no filtra nada). El período que viaja
     lo arma `dashFiltrosDelPanelNuevo`, que es lo que las puertas de cambio de panel le pasan a `onDashData` como `fInicial` (D10). */
  if (p440pSaltea()) return;
  const sup = P440P_FAM.supervisor.x();
  PRUEBAS.cierto(!!(sup && sup.d), 'guarda: el panel de Supervisor del emulador');
  if (!sup || !sup.d) return;
  const r = p440pPintar(P440P_FAM.medico, { ancho: 375, alto: 812, nivel: 1 }, () => {
    p440pElegir('mes');
    const fi = dashFiltrosDelPanelNuevo('');
    onDashData(JSON.parse(JSON.stringify(sup.d)), sup.label, Object.assign({}, sup.params), 'supervisor', fi);
    void document.body.offsetWidth;
    return { fi: fi, l: p440pLeer(), vista: DASH.vista, ofrece: document.querySelectorAll('#dashFilters .pchip[onclick*="dashSetPeriod"]').length };
  });
  PRUEBAS.igual(r.fi.period, 'mes', 'guarda: «Mes» viaja, porque lo eligió la persona');
  PRUEBAS.igual([r.vista, r.l.periodo], ['supervisor', 'mes'], 'guarda: Supervisor abrió con el «Mes» que llegó');
  PRUEBAS.igual(r.ofrece, 0, 'guarda: el ☰ de Supervisor no ofrece períodos (P232)');
  PRUEBAS.falso(r.l.hay, '🔴 Supervisor no muestra un período que ahí no filtra nada');
  const s = p440pPintar(P440P_FAM.supervisor, { ancho: 375, alto: 812, nivel: 1 }, () => p440pLeer());
  PRUEBAS.falso(s.hay, '🔴 Supervisor, al abrir: sin chip del período');
});

PRUEBAS.caso('🔴 K03b · R12 · el chip entra entero, sin cortes ni «…», a 375, 768 y 1366, con letra Normal y «Muy grande», en los dos temas', () => {
  /* El texto más largo que puede llevar: «Personalizado: del 26 Oct 2026 al 28 Nov 2026». Y uno fijo. En la persona, en Servicio médico
     y en HSEQ (ahí sólo «Personalizado», y sin fechas: con un período fijo el inicio ya lo nombra, y sus filas no traen fecha). Los colores, por los tokens del tema (LEEME,
     trampa 1: se lee el TOKEN sobre el elemento, y aparte que la regla lo usa). */
  if (p440pSaltea()) return;
  let medidos = 0;
  const tokens = {};
  ['claro', 'oscuro'].forEach(tema => PRUEBAS.enTema(tema, () => ['persona', 'medico', 'hseq'].forEach(k => [[375, 812], [768, 1024], [1366, 768]].forEach(([w, h]) => [[1, 'Normal'], [3, '«Muy grande»']].forEach(([n, letra]) => {
    const q = P440P_FAM[k].q + ' a ' + w + ' px, letra ' + letra + ', tema ' + tema;
    let ms;
    try {
      ms = p440pPintar(P440P_FAM[k], { ancho: w, alto: h, nivel: n }, () => {
        const out = [];
        if (k !== 'hseq') { p440pElegir('semestre'); out.push(p440pMedirChip()); }
        p440pElegir('custom', P440P_DESDE, P440P_HASTA); out.push(p440pMedirChip());
        return out;
      });
    } catch (e) { PRUEBAS.cierto(false, '🔴 ' + q + ': no se pudo armar · ' + (e && e.message)); return; }
    ms.forEach(m => {
      const d = q + ' · «' + m.texto + '»';
      PRUEBAS.cierto(m.hay, 'guarda: ' + q + ' · el chip de «' + m.periodo + '» está');
      if (!m.hay) return;
      medidos++;
      tokens[tema] = tokens[tema] || {}; tokens[tema][m.tinta + ' sobre ' + m.fondo] = 1;
      PRUEBAS.cierto(m.dentro, '🔴 ' + d + ': entra entero, adentro del cuerpo');
      PRUEBAS.falso(m.textoFuera, '🔴 ' + d + ': su texto queda adentro del chip');
      PRUEBAS.falso(m.elipsis, '🔴 ' + d + ': sin «…»');
      PRUEBAS.igual(m.partidas, [], '🔴 ' + d + ': ninguna palabra partida en dos renglones');
      PRUEBAS.alMenos(m.letra, 12, d + ': letra de 12 px o más (la gente de 40 para arriba) · ' + m.letra);
      PRUEBAS.cierto(m.x.dentro && m.x.w >= 19.5 && m.x.h >= 19.5, '🔴 ' + d + ': la × se dibuja entera adentro del chip · ' + Math.round(m.x.w) + '×' + Math.round(m.x.h));
      PRUEBAS.alMenos(m.contraste, 4.5, '🔴 ' + d + ': el texto se lee · ' + m.contraste + ':1');
      PRUEBAS.alMenos(m.contrasteX, 4.5, '🔴 ' + d + ': la × se lee · ' + m.contrasteX + ':1');
    });
  })))));
  PRUEBAS.alMenos(medidos, 60, 'guarda: se midieron los chips de las tres familias, en los tres anchos, las dos letras y los dos temas · ' + medidos);
  PRUEBAS.cierto(!!tokens.claro && !!tokens.oscuro && JSON.stringify(tokens.claro) !== JSON.stringify(tokens.oscuro),
    'guarda: los tokens del chip cambian con el tema · ' + JSON.stringify(tokens));
  /* R13 · la regla del chip del período usa los tokens, en los dos temas (no un color a mano). */
  const regla = [...document.styleSheets].map(s => { try { return [...s.cssRules]; } catch (e) { return []; } }).flat()
    .find(x => x.selectorText === '.ctx-chip.ctx-period');
  PRUEBAS.igual(regla ? [regla.style.getPropertyValue('background').trim() || regla.style.getPropertyValue('background-color').trim(), regla.style.getPropertyValue('color').trim()] : null,
    ['var(--sem-azul-bg)', 'var(--sem-azul-int)'], 'R13 · `.ctx-chip.ctx-period` pinta con `--sem-azul-bg` y `--sem-azul-int`');
});

PRUEBAS.caso('🔴 K03b · la × del período mide 44 px de toque y no pisa el chip de al lado, otro control ni otra × (con departamento, persona y nivel puestos; 320 a 1366, las cuatro letras)', () => {
  /* La medición de K02 (`p440kZonasX`), con el período primero y los tres filtros que pone `p440kPonerFiltros` por sus menús. En
     Servicio médico, que tiene los tres menús y el período. */
  if (p440pSaltea()) return;
  let vistos = 0, partidos = 0;
  [[320, [0, 1, 2, 3]], [375, [0, 1, 2, 3]], [768, [0, 1, 3]], [1366, [0, 1]]].forEach(([w, ns]) => ns.forEach(n => {
    const d = 'Servicio médico a ' + w + ' px con letra ' + n;
    let r;
    try {
      r = p440pPintar(P440P_FAM.medico, { ancho: w, alto: 812, nivel: n }, ovl => {
        p440pElegir('custom', P440P_DESDE, P440P_HASTA);
        p440kPonerFiltros();
        const l = p440pLeer();
        return { z: p440kZonasX(ovl, '.ctx-chip .ctx-x', '.ctx-chip'), hay: l.hay, primero: l.primero };
      });
    } catch (e) { PRUEBAS.cierto(false, '🔴 ' + d + ': no se pudo armar · ' + (e && e.message)); return; }
    PRUEBAS.cierto(r.hay && r.primero, 'guarda: ' + d + ': el chip del período está, primero');
    PRUEBAS.alMenos(r.z.n, 3, 'guarda: ' + d + ': el período y al menos dos filtros más, cada uno con su × · ' + r.z.n);
    vistos++; if (r.z.filas > 1) partidos++;
    PRUEBAS.igual(r.z.invade, [], '🔴 ' + d + ': ninguna zona pisa otro chip ni otro control');
    PRUEBAS.igual(r.z.cruza, [], '🔴 ' + d + ': ninguna zona cruza la de otra ×');
    PRUEBAS.igual(r.z.toca, r.z.toca.map(() => true), '🔴 ' + d + ': el toque de cada × llega a 21 px de su centro');
  }));
  PRUEBAS.alMenos(partidos, 4, 'guarda: en varias pantallas los chips van en dos renglones o más, donde las zonas se podían pisar de arriba abajo · ' + partidos + ' de ' + vistos);
});

PRUEBAS.caso('K03b · en inglés el chip dice «Month» y su × «Remove filter · Month» (textos que ya existían: `per_mes` y `quitar_filtro`)', () => {
  if (p440pSaltea()) return;
  const r = p440pPintar(P440P_FAM.medico, { ancho: 375, alto: 812, nivel: 1, lang: 'en' }, () => {
    p440pElegir('mes'); const mes = p440pLeer();
    p440pElegir('custom', P440P_DESDE, P440P_HASTA); const pers = p440pLeer();
    return { mes: mes, pers: pers, esperado: p440pTextoPersonalizado(P440P_DESDE, P440P_HASTA) };
  });
  PRUEBAS.igual([r.mes.texto, r.mes.x && r.mes.x.etiqueta], ['Month', 'Remove filter · Month'], '🔴 en inglés, «Mes» es «Month»');
  PRUEBAS.cierto(/^Custom: from \d+ \S+ 2026 to \d+ \S+ 2026$/.test(r.pers.texto), '🔴 y «Personalizado», «Custom: from … to …» · «' + r.pers.texto + '»');
  PRUEBAS.igual(r.pers.texto, r.esperado, 'con las mismas claves que la línea del ☰');
});

PRUEBAS.caso('DISCRIMINADOR · K03b · sin el chip, sin la exclusión de HSEQ, con la exclusión por panel, sin soltar, sin la guarda de Supervisor o con «Todo» como apertura de todos, lo de arriba se pone rojo', () => {
  /* Cada sabotaje cambia una línea de la función viva (`p440pConSabotaje`), nunca el archivo, y la devuelve al terminar. */
  if (p440pSaltea()) return;
  const pintar = (k, fn, opc) => p440pPintar(P440P_FAM[k], Object.assign({ ancho: 375, alto: 812, nivel: 1 }, opc || {}), fn);
  const s1 = p440pConSabotaje('dashContext', [['if (per) chips +=', 'if (false) chips +=']],
    () => pintar('medico', () => { p440pElegir('mes'); return p440pLeer(); }));
  PRUEBAS.falso(s1.hay, '⚠️ discriminador · sin el chip, con «Mes» y el ☰ cerrado el cuerpo no dice el período: el 🔴 de arriba lo ve');
  const s2 = p440pConSabotaje('dashContext', [["const per = periodoEnElCuerpo ? '' : dashPeriodoChipTexto();", 'const per = dashPeriodoChipTexto();']],
    () => pintar('hseq', () => { p440pElegir('mes'); return p440pLeer(); }));
  PRUEBAS.cierto(s2.hay && !!s2.cab, '⚠️ discriminador · sin la exclusión, HSEQ dice el período dos veces: «' + s2.cab + '» y el chip «' + s2.texto + '»');
  const s3 = p440pConSabotaje('dashContext', [["const per = periodoEnElCuerpo ? '' : dashPeriodoChipTexto();", "const per = hseqEsPanel() ? '' : dashPeriodoChipTexto();"]],
    () => pintar('hseq', () => { p440pElegir('custom', P440P_DESDE, P440P_HASTA); return p440pLeer(); }));
  PRUEBAS.cierto(!s3.hay && s3.cab === null, '⚠️ discriminador · si se excluyera el panel de HSEQ entero, con «Personalizado» el cuerpo no diría el período en ningún lado');
  const s4 = p440pConSabotaje('dashPeriodoQuitar', [['dashSetPeriod(dashPeriodoDeApertura(), true);', 'dashSetPeriod(dashPeriodoDeApertura());']],
    () => pintar('medico', () => { p440pElegir('mes'); const l = p440pLeer(); if (l.chip) l.chip.querySelector('.ctx-x').click(); return p440pLeer(); }));
  PRUEBAS.cierto(s4.periodo === 'all' && s4.elegido && s4.viaja, '⚠️ discriminador · sin soltar, el «Todo» de la × queda como elegido y viajaría a HSEQ (P310): el 🔴 de arriba lo ve');
  const sup = P440P_FAM.supervisor.x();
  const s5 = p440pConSabotaje('dashPeriodoChipTexto', [["if (!DASH || !DASH.f || !dashPeriodoAplica()) return '';", "if (!DASH || !DASH.f) return '';"]],
    () => pintar('medico', () => {
      p440pElegir('mes');
      onDashData(JSON.parse(JSON.stringify(sup.d)), sup.label, Object.assign({}, sup.params), 'supervisor', dashFiltrosDelPanelNuevo(''));
      void document.body.offsetWidth;
      return p440pLeer();
    }));
  PRUEBAS.cierto(s5.hay, '⚠️ discriminador · sin `dashPeriodoAplica`, Supervisor mostraría un «Mes» que ahí no filtra nada');
  const s6 = p440pConSabotaje('dashPeriodoChipTexto', [['p === dashPeriodoDeApertura()', "p === 'all'"]],
    () => pintar('hseqError', () => p440pLeer()));
  PRUEBAS.cierto(s6.hay && s6.periodo === 'semana', '⚠️ discriminador · con «Todo» como apertura de todos, HSEQ abriría con un chip «' + s6.texto + '» que nadie eligió (R6, R21)');
  const s7 = p440pConSabotaje('dashPeriodoChipTexto', [["(p === 'custom' && !dashFilasSinFecha())", "p === 'custom'"]],
    () => pintar('direccion', () => { p440pElegir('custom', P440P_DESDE, P440P_HASTA); return p440pLeer(); }));
  PRUEBAS.cierto(s7.hay && s7.texto !== periodoLabel('custom'), '⚠️ discriminador · sin `dashFilasSinFecha`, Dirección nombraría fechas que no filtran nada: «' + s7.texto + '» (K03b-obs1)');
  /* Y el control: sin sabotaje, lo mismo da lo de arriba (si no, los discriminadores medirían el armado y no el código). */
  const c = pintar('medico', () => { p440pElegir('mes'); return p440pLeer(); });
  PRUEBAS.cierto(c.hay, 'CONTROL · sin sabotaje, con «Mes» el chip está');
  const c7 = pintar('direccion', () => { p440pElegir('custom', P440P_DESDE, P440P_HASTA); return p440pLeer(); });
  PRUEBAS.igual(c7.texto, periodoLabel('custom'), 'CONTROL · sin sabotaje, Dirección con «Personalizado» dice sólo «Personalizado»');
});
