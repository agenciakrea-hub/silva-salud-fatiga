/* ══════════════════════════════════════════════════════════════════════════════════════════════
   P440 · LA CABECERA DEL PANEL (K03 de P441, 2026-12-28)

   Franco, F148a: «la barra superior es enorme, o sea Ana Juárez y la X con el recargar están en renglones distintos…
   horrible y ocupa un montón». D1, la recomendada:
   · arriba, [☰] [el nombre y, debajo, el panel] [↻] [✕]: el nombre comparte el renglón de la ✕ cuando entra entero y, si no,
     baja al suyo; nunca se corta, nunca se desliza, nunca termina en «…»;
   · abajo, «Actualizado … · toca ↻ para actualizar», entero (F089);
   · el estado de HSEQ (la franja) bajó al cuerpo, y la barra naranja «Menú y filtros» se fue: su menú es el ☰, en todos los
     paneles. La ← queda donde estaba: a la vista en la cabecera, y en HSEQ adentro del ☰ (lo que decida K10 con D3, después);
   · al abrir un panel no queda nada del anterior (V08), y la carga no lleva onda ni velo sobre el esqueleto (V11).

   R19 · lo que se ve lo conceden:
   · `dashCabTituloAjustar`: si el bloque del título entra entero al lado de la ✕; si no, `.cab-titulo-abajo` lo baja
     (`.dash-top.cab-titulo-abajo > .dash-titulo { order: 1; flex: 1 1 100% }`). La llaman `dashSetMq`, `dashPintarVista`,
     `dashCabAjustar` (al final de `renderDash` y al girar: `dashRemedirMarquees`), `aplicarTamanoTexto` y el `onload` del logo;
   · `.dash-updated { order: 2; flex: 1 1 100% }`, el segundo renglón;
   · `dashUpdateHseqUI` (el ☰ con un panel pintado) y `dashUpdateBackBtn` (la ←, en la cabecera o adentro del ☰);
   · `dashCabSoltar`, que llama `dashMostrarEsqueleto` antes del esqueleto; la regla
     `#dashScroll[aria-busy="true"]:has(> #dashBody > .dsk-block) { opacity: 1 }`; e `irAEstadisticas`, que ya no espera la onda;
   · `dashTituloNombrar`, el nombre accesible del bloque («{nombre}, panel {panel}»).
   R17 · los paneles entran por `onDashData` con la respuesta del `.gs` REAL: la demostración por `p418pPanel` (`accionDemo`), las
   cuentas con contraseña, el visor del administrador y sus caminos por `p391Caminos` (`accionSupervisor`), y otra empresa
   (Helitec) por `p309Datos`. La carga entra por `irAEstadisticas`, con `dashRequest` en espera.
   R24 · el inventario de cada cabecera sale de lo que se ve de verdad (`[...top.children]` con su caja), por familia: cómo se
   entra (demostración, cuenta, visor, otra empresa), el panel (Personal, Supervisor, Servicio médico, Dirección, HSEQ), con
   nombres largos y con logo.
   R18 · lo que un caso cambia vuelve en el `finally` de la función que lo cambió; en los asíncronos, en el de la función `async`.
   Va DESPUÉS de `p391-elenco.js`, `p309-inicio-hseq.js`, `p386-el-visor-y-los-estados.js` (`p386Sabotear`),
   `p418b-paneles-se-leen-enteros.js` (`p418pPanel`) y `p440-lo-que-se-ve-roto.js` (`p440kContraste`): está en `soloConGs`.
   ══════════════════════════════════════════════════════════════════════════════════════════════ */
PRUEBAS.grupo('P440 · la cabecera (K03): dos renglones, el nombre entero y el menú en el ☰');

function p440cSaltea() {
  if (typeof p418pDemo !== 'function' || typeof p391Caminos !== 'function' || typeof p418pPanel !== 'function' || !p418pDemo()) {
    PRUEBAS.cierto(false, '⚠️ sin la demostración del `.gs` (faltan `p391-elenco.js`, `p418b` o el emulador): la cabecera queda SIN MEDIR');
    return true;
  }
  return false;
}
/* Los caminos del `.gs` emulado, una vez por corrida (`p391Caminos`: cada uno es un `doPost` real). */
var P440C_CAM;
function p440cCaminos() {
  if (P440C_CAM !== undefined) return P440C_CAM;
  P440C_CAM = null;
  try { const demo = p418pDemo(); if (demo) P440C_CAM = p391Caminos(demo.m); } catch (e) {}
  return P440C_CAM;
}
/* El mismo nombre largo que `P418P_EMP_LARGA` (una `const` de `p418b`, que desde acá no se ve: cada archivo se evalúa aparte). */
const P440C_EMP_LARGA = 'Consorcio Aeroambulancias HELITEC de Venezuela';
const P440C_CUENTA = { action: 'supervisor', usuario: 'demo', empresa: 'demo', pass: 'tok-p440c', dispositivoId: 'p440c' };
const P440C_ADMIN = { action: 'supervisor', usuario: '*', empresa: '*', pass: 'tok-p440c-a', dispositivoId: 'p440c-a', verEmpresa: 'Empresa Demo' };
/* Las familias (R24). `demo` entra por `p418pPanel`; el resto, con `x()` = { d, label, params, vista }. */
const P440C_FAM = [
  { q: 'demo · Personal', demo: 'empleado' },
  { q: 'demo · Supervisor', demo: 'supervisor' },
  { q: 'demo · Servicio médico', demo: 'medico' },
  { q: 'demo · Dirección', demo: 'hseq' },
  { q: 'demo · HSEQ', demo: 'hseqPanel' },
  { q: 'demo · Supervisor, nombres largos', demo: 'supervisor', largo: true },
  { q: 'cuenta · Supervisor', x: () => ({ d: p440cCaminos()['contraseña de supervisor'], label: 'Empresa Demo', params: P440C_CUENTA, vista: 'supervisor' }) },
  { q: 'cuenta · Servicio médico', x: () => ({ d: p440cCaminos()['contraseña combinada, pestaña médica'], label: 'Empresa Demo',
      params: Object.assign({}, P440C_CUENTA, { pedida: 'medico' }), vista: 'medico' }) },
  { q: 'cuenta · Dirección', x: () => ({ d: p440cCaminos()['contraseña de Dirección'], label: 'Empresa Demo', params: P440C_CUENTA, vista: 'hseq' }) },
  { q: 'cuenta · HSEQ', x: () => ({ d: p440cCaminos()['contraseña de HSEQ'], label: 'Empresa Demo', params: P440C_CUENTA, vista: 'hseq' }) },
  { q: 'visor · Servicio médico', x: () => ({ d: p440cCaminos()['visor · Servicio médico'], label: 'Empresa Demo',
      params: Object.assign({}, P440C_ADMIN, { verVista: 'medico' }), vista: 'medico' }) },
  { q: 'visor · HSEQ, nombres largos', largo: true, x: () => ({ d: p440cCaminos()['visor · HSEQ'], label: 'Empresa Demo',
      params: Object.assign({}, P440C_ADMIN, { verVista: 'hseq' }), vista: 'hseq' }) },
  { q: 'Helitec · HSEQ', x: () => { const D = (typeof p309Datos === 'function') ? p309Datos() : {};
      return { d: D.faltan ? null : D.hseq, label: 'Helitec', params: { usuario: 'helitec' }, vista: 'hseq' }; } }
];
/* Pinta una familia por su camino real, con la letra, el ancho, el idioma y el logo pedidos, y devuelve lo que diga `fn`.
   Las cuentas no salen a la red: los cuatro caminos de red quedan en espera (nunca contestan, así nada escribe después del caso).
   Deja todo como estaba, el `localStorage` incluido. */
function p440cPintar(fam, opc, fn) {
  opc = opc || {};
  const extra = p => { if (opc.logo) p.marca = Object.assign({}, p.marca || {}, { logo: opc.logo }); return p; };
  if (fam.demo) {
    const lang0 = idiomaActual();
    try {
      return p418pPanel(fam.demo, { nivel: opc.nivel, ancho: opc.ancho, alto: opc.alto, largo: fam.largo, sabotaje: opc.sabotaje,
        transformar: p => { if (opc.lang) fijarIdioma(opc.lang); return extra(p); } }, fn);
    } finally { if (opc.lang) { try { fijarIdioma(lang0); localStorage.removeItem(K_LANG); aplicarIdioma(); } catch (e) {} } }
  }
  const fin = p440cArmar(fam, opc);
  try { return fn(document.getElementById('portalOverlay')); } finally { fin(); }
}
/* Las familias que no son la demostración: arma el panel por `onDashData` y devuelve con qué dejar todo como estaba (para los casos
   que tienen que esperar algo con el panel pintado, como el logo). Las cuentas no salen a la red: los cuatro caminos de red quedan
   en espera (nunca contestan, así nada escribe después del caso). */
function p440cArmar(fam, opc) {
  opc = opc || {};
  const x = fam.x();
  if (!x || !x.d) throw new Error('p440c: la familia «' + fam.q + '» no tiene datos del `.gs`');
  const ovl = document.getElementById('portalOverlay'), dash = document.getElementById('portalDash'), marco = window.frameElement;
  const antes = { ovl: ovl.className, dash: dash.getAttribute('style'), DASH: (typeof DASH !== 'undefined') ? DASH : null,
                  sinAnim: document.documentElement.classList.contains('sin-animaciones'), ls: Object.assign({}, localStorage),
                  tam: marco ? { w: marco.style.width, h: marco.style.height } : null };
  const red = ['fetch', 'fetchConReloj', 'gestPost', 'dashRequest'].map(k => [k, window[k]]);
  const estilo = opc.sabotaje ? document.createElement('style') : null;
  const fin = () => {
    try { if (estilo) estilo.remove(); } catch (e) {}
    red.forEach(([k, v]) => { window[k] = v; });
    try { dfmClose(); glossClose(); hseqGuiaCerrar(); } catch (e) {}
    try { ovl.className = antes.ovl; } catch (e) {}
    try { if (antes.dash === null) dash.removeAttribute('style'); else dash.setAttribute('style', antes.dash); } catch (e) {}
    try { if (!antes.sinAnim) document.documentElement.classList.remove('sin-animaciones'); } catch (e) {}
    try { DASH = antes.DASH; dashApplyMarca(null); dashUpdateHseqUI(); } catch (e) {}
    try { localStorage.clear(); Object.keys(antes.ls).forEach(k => localStorage.setItem(k, antes.ls[k])); } catch (e) {}
    if (opc.lang) { try { aplicarIdioma(); } catch (e) {} }
    aplicarTamanoTexto(); syncScrollLock();
    if (marco) { marco.style.width = antes.tam.w; marco.style.height = antes.tam.h; void document.body.offsetWidth; }
  };
  try {
    CTX.resetear(); localStorage.clear(); syncScrollLock();
    if (opc.lang) fijarIdioma(opc.lang);
    fijarTamanoTexto(opc.nivel === undefined ? 1 : opc.nivel);
    document.documentElement.classList.add('sin-animaciones');
    red.forEach(([k]) => { window[k] = () => new Promise(() => {}); });
    if (marco) { marco.style.width = (opc.ancho || 375) + 'px'; marco.style.height = (opc.alto || 812) + 'px'; void document.body.offsetWidth; }
    ovl.classList.add('show'); syncScrollLock();
    const d = JSON.parse(JSON.stringify(x.d));
    if (opc.logo) d.marca = Object.assign({}, d.marca || {}, { logo: opc.logo });
    onDashData(fam.largo ? p418pLargo(d) : d, fam.largo ? P440C_EMP_LARGA : x.label, Object.assign({}, x.params), x.vista);
    try { dashWireMarquees(); } catch (e) {}
    if (estilo) { estilo.textContent = opc.sabotaje; document.head.appendChild(estilo); }
    void document.body.offsetWidth;
    return fin;
  } catch (e) { fin(); throw e; }
}

/* ── La medición ──────────────────────────────────────────────────────────────────────────────── */
function p440cVe(el) {
  if (!el || !el.getClientRects().length) return false;
  const r = el.getBoundingClientRect(); return r.width > 0.5 && r.height > 0.5;
}
function p440cCaja(el) { const r = el.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; }
const p440cMismaFila = (a, b) => a.t < b.b - 1 && b.t < a.b - 1;
/* ¿El bloque del título entra entero en el renglón de los botones? Se mide APARTE de la app (que decide con `.cab-midiendo` sobre
   el bloque de verdad): una copia sin ids, fuera del flujo y sin cortes, dentro de la misma cabecera (la misma letra). Lo que
   pide es el más ancho de sus dos renglones; lo que hay, la barra menos su relleno, cada botón que se ve y su separación.
   Devuelve también el margen: a menos de 3 px del borde la respuesta es dudosa y el caso no la usa para decidir. */
function p440cEntra() {
  const top = document.querySelector('#portalDash > .dash-top'), tit = document.getElementById('dashTitulo');
  const cs = getComputedStyle(top), gap = parseFloat(cs.columnGap) || 0;
  const libre0 = top.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
  let usado = 0, n = 0;
  [...top.children].forEach(el => { if (el === tit || el.id === 'dashUpdated' || !p440cVe(el)) return; usado += el.getBoundingClientRect().width; n++; });
  const copia = tit.cloneNode(true);
  copia.removeAttribute('id'); copia.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
  copia.setAttribute('aria-hidden', 'true');
  copia.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;width:max-content;max-width:none;white-space:nowrap;';
  copia.querySelectorAll('*').forEach(e => { e.style.whiteSpace = 'nowrap'; e.style.maxWidth = 'none'; });
  top.appendChild(copia);
  try {
    const ws = [...copia.children].map(e => e.getBoundingClientRect().width);
    const pide = Math.max(0, ...ws), hay = libre0 - usado - gap * n;
    return { entra: pide <= hay - 1, margen: Math.round(hay - pide), pide: Math.round(pide), hay: Math.round(hay) };
  } finally { copia.remove(); }
}
/* Lo que se ve de la cabecera: el alto, los renglones, dónde quedó el bloque del título, palabras partidas, «…», deslizamiento, lo
   que se sale o se pisa, y la línea «Actualizado». */
function p440cFoto() {
  const top = document.querySelector('#portalDash > .dash-top'), tit = document.getElementById('dashTitulo');
  const sc = document.getElementById('dashScope'), vi = document.getElementById('dashVista');
  const x = document.getElementById('dashCerrarBtn'), upd = document.getElementById('dashUpdated');
  const cs = getComputedStyle(top), rt = top.getBoundingClientRect();
  const izq = rt.left + parseFloat(cs.paddingLeft), der = rt.right - parseFloat(cs.paddingRight);
  const piezas = [...top.children].filter(p440cVe).map(el => ({ el, id: el.id ? '#' + el.id : '.' + el.className.split(' ')[0], c: p440cCaja(el) }));
  const rx = p440cCaja(x), rtit = p440cCaja(tit), ru = p440cCaja(upd);
  /* renglones: los grupos de piezas que se superponen en vertical */
  const filas = [];
  piezas.slice().sort((a, b) => a.c.t - b.c.t).forEach(p => { const f = filas.find(f => f.some(q => p440cMismaFila(q.c, p.c))); if (f) f.push(p); else filas.push([p]); });
  const partidas = [];
  [sc, vi].forEach(el => {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let nodo = w.nextNode(); nodo; nodo = w.nextNode()) {
      const re = /\S+/g; let m;
      while ((m = re.exec(nodo.data))) {
        const rg = document.createRange(); rg.setStart(nodo, m.index); rg.setEnd(nodo, m.index + m[0].length);
        if (new Set([...rg.getClientRects()].filter(c => c.width > 0).map(c => Math.round(c.top))).size > 1) partidas.push(m[0]);
      }
    }
  });
  const encimadas = [];
  piezas.forEach((a, i) => piezas.slice(i + 1).forEach(b => {
    if (a.c.l < b.c.r - 1 && b.c.l < a.c.r - 1 && a.c.t < b.c.b - 1 && b.c.t < a.c.b - 1) encimadas.push(a.id + ' × ' + b.id);
  }));
  const rg = document.createRange(); rg.selectNodeContents(upd);
  const cajasUpd = [...rg.getClientRects()].filter(c => c.width > 0);
  const elipsis = [...top.querySelectorAll('*')].filter(el => p440cVe(el) && getComputedStyle(el).textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1)
    .map(el => el.id || el.className);
  return {
    alto: Math.round(rt.height), filas: filas.length,
    abajo: top.classList.contains('cab-titulo-abajo'), conLaX: p440cMismaFila(rtit, rx), debajoDeLosBotones: rtit.t >= rx.b - 1,
    tituloAlto: Math.round(rtit.h), tituloEsUno: tit.contains(sc) && tit.contains(vi),
    marquesina: top.querySelectorAll('.marquee').length, elipsis, sobraNombre: sc.scrollWidth - sc.clientWidth, partidas,
    fuera: piezas.filter(p => p.c.l < izq - 1 || p.c.r > der + 1).map(p => p.id), encimadas,
    upd: { texto: upd.textContent, cajas: cajasUpd.length, afuera: cajasUpd.filter(c => c.left < izq - 1 || c.right > der + 1).length,
           debajo: ru.t >= Math.max(rx.b, rtit.b) - 1, ancho: ru.w / Math.max(1, der - izq), letra: parseFloat(getComputedStyle(upd).fontSize) },
    piezas: piezas.map(p => p.id), nombre: sc.textContent.trim(), panel: vi.textContent.trim()
  };
}
/* Las afirmaciones de D1 sobre una foto, con la decisión que tomó el medidor de afuera (`p440cEntra`). */
function p440cAfirmar(q, f, e) {
  PRUEBAS.cierto(f.tituloEsUno && f.tituloAlto >= 44, q + ' · el bloque del título es UNO (nombre y panel) y mide 44 px o más: ' + f.tituloAlto);
  if (Math.abs(e.margen) >= 3) {
    if (e.entra) PRUEBAS.cierto(!f.abajo && f.conLaX, '🔴 ' + q + ' · el nombre entra (pide ' + e.pide + ' de ' + e.hay + ' px) y comparte el renglón de la ✕');
    else PRUEBAS.cierto(f.abajo && f.debajoDeLosBotones, '🔴 ' + q + ' · el nombre no entra (pide ' + e.pide + ' de ' + e.hay + ' px) y baja a su renglón, debajo de los botones');
  }
  PRUEBAS.igual(f.filas, f.abajo ? 3 : 2, q + ' · ' + (f.abajo ? 'tres renglones: los botones, el nombre y «Actualizado»' : 'dos renglones: los botones con el nombre, y «Actualizado»') + ' · ' + f.piezas.join(' '));
  PRUEBAS.igual(f.marquesina, 0, '🔴 ' + q + ' · nada se desliza');
  PRUEBAS.igual(f.elipsis, [], '🔴 ' + q + ' · nada termina en «…»');
  PRUEBAS.igual(f.partidas, [], '🔴 ' + q + ' · ninguna palabra partida en el nombre ni en el panel');
  PRUEBAS.comoMucho(f.sobraNombre, 1, q + ' · el nombre entra entero a lo ancho');
  PRUEBAS.igual(f.fuera, [], q + ' · nada se sale de la barra');
  PRUEBAS.igual(f.encimadas, [], q + ' · nada pisa a nada');
  PRUEBAS.cierto(f.upd.cajas > 0 && f.upd.afuera === 0, q + ' · «Actualizado» entero, dentro de la barra (' + f.upd.texto + ')');
  PRUEBAS.cierto(f.upd.debajo && f.upd.ancho >= 0.9, q + ' · y en su renglón, debajo de todo, a lo ancho: ' + Math.round(100 * f.upd.ancho) + ' %');
}
const P440C_ANCHOS = [[375, 812], [768, 1024], [1366, 768]];
const P440C_NIVELES = [[1, 'Normal'], [3, '«Muy grande»']];
/* Toda la matriz, una vez por corrida: familia × ancho × letra × tema. La usan los casos de la forma y de la meta. */
var P440C_MATRIZ;
function p440cMatriz() {
  if (P440C_MATRIZ) return P440C_MATRIZ;
  const filas = [];
  ['claro', 'oscuro'].forEach(tema => PRUEBAS.enTema(tema, () => P440C_FAM.forEach(fam => P440C_NIVELES.forEach(([nivel, letra]) =>
    P440C_ANCHOS.forEach(([an, al]) => p440cPintar(fam, { nivel, ancho: an, alto: al }, () => {
      const menu = document.getElementById('hseqMenuBtn'), back = document.getElementById('portalBackBtn'), dentro = document.getElementById('dfmVolverBtn');
      filas.push({ q: fam.q + ' · ' + an + ' · ' + letra + ' · ' + tema, fam: fam.q, an, nivel, tema, f: p440cFoto(), e: p440cEntra(),
                   menu: p440cVe(menu), barra: document.querySelectorAll('#portalDash .dfm-row, #portalDash .dfm-toggle').length,
                   hseq: hseqEsPanel(), backVe: p440cVe(back), dentroVe: !!dentro && !dentro.hidden });
    }))))));
  P440C_MATRIZ = filas;
  return filas;
}

PRUEBAS.caso('🔴 K03 · D1 · cada familia: [☰] [nombre y panel] [↻] [✕] arriba, «Actualizado» entero abajo, sin cortar ni deslizar (375, 768, 1366 · Normal y «Muy grande» · los dos temas)', () => {
  if (p440cSaltea()) return;
  const m = p440cMatriz();
  PRUEBAS.igual(m.length, P440C_FAM.length * 3 * 2 * 2, 'guarda: se midieron todas las combinaciones');
  m.forEach(r => p440cAfirmar(r.q, r.f, r.e));
  /* guardas de que la matriz mide las dos ramas: algún nombre entra al lado de la ✕ y alguno baja */
  PRUEBAS.cierto(m.some(r => r.e.entra && r.e.margen >= 3), 'guarda: en alguna combinación el nombre entra al lado de la ✕');
  PRUEBAS.cierto(m.some(r => !r.e.entra && r.e.margen <= -3), 'guarda: en alguna combinación el nombre no entra y baja');
});

PRUEBAS.caso('🔴 K03 · D1 · el menú es el ☰ en todos los paneles, la barra naranja ya no existe, y la ← queda donde estaba', () => {
  if (p440cSaltea()) return;
  /* R19 · el ☰ lo muestra `dashUpdateHseqUI` (`menu.hidden = !DASH`); la ←, `dashUpdateBackBtn`: en la cabecera, salvo en el panel de
     HSEQ, donde va adentro del ☰ (`#dfmVolverBtn`). Uno de los dos, nunca los dos. */
  const m = p440cMatriz();
  m.forEach(r => {
    PRUEBAS.cierto(r.menu, '🔴 ' + r.q + ' · el ☰ está a la vista');
    PRUEBAS.igual(r.barra, 0, '🔴 ' + r.q + ' · no queda la barra naranja «Menú y filtros»');
    PRUEBAS.falso(r.backVe && r.dentroVe, r.q + ' · la ← está en un solo lugar');
    if (r.hseq) PRUEBAS.falso(r.backVe, r.q + ' · en HSEQ la ← no va en la cabecera (adentro del ☰, como hoy)');
  });
  PRUEBAS.cierto(m.some(r => r.backVe), 'guarda: en alguna familia la ← está a la vista en la cabecera (el visor)');
  PRUEBAS.cierto(m.some(r => r.hseq && r.dentroVe), 'guarda: y en el visor de HSEQ, adentro del ☰');
});

PRUEBAS.caso('🔴 K03 · la meta del alto a 375 (visual.md §10): 76 px con letra Normal y 120 con «Muy grande», cuando el nombre entra al lado de la ✕', () => {
  if (p440cSaltea()) return;
  /* La meta vale para el renglón compartido. Cuando el nombre no entra, la cabecera tiene tres renglones y no puede llegar: lo
     que se afirma ahí es que no hay un cuarto (lo mide el caso de la forma) y el número va en el informe de K03. */
  const m = p440cMatriz().filter(r => r.an === 375 && !r.f.abajo);
  PRUEBAS.cierto(m.some(r => r.nivel === 1) && m.some(r => r.nivel === 3), 'guarda: hay familias con el nombre al lado de la ✕ con las dos letras');
  m.forEach(r => PRUEBAS.comoMucho(r.f.alto, r.nivel === 1 ? 76 : 120, '🔴 ' + r.q + ' · la cabecera mide ' + r.f.alto + ' px'));
});

PRUEBAS.caso('DISCRIMINADOR · K03 · con el título siempre en su renglón (lo de antes, `flex: 1 1 100%`) o sin quien decida, la forma se pone roja', () => {
  if (p440cSaltea()) return;
  /* 1 · `flex: 1 1 100%`: el bloque baja aunque entre. A 1366 el nombre de la demostración entra con 900 px de sobra. */
  const fam = P440C_FAM[1];
  const sab = p440cPintar(fam, { ancho: 1366, alto: 768, sabotaje: '#portalDash .dash-titulo { flex: 1 1 100% !important; }' }, () => ({ f: p440cFoto(), e: p440cEntra() }));
  PRUEBAS.cierto(sab.e.entra && sab.e.margen >= 3, 'guarda: a 1366 el nombre entra (' + sab.e.pide + ' de ' + sab.e.hay + ' px)');
  PRUEBAS.falso(sab.f.conLaX, 'DISCRIMINADOR · con `flex: 1 1 100%` el nombre NO comparte el renglón de la ✕, y la medición lo ve');
  const bien = p440cPintar(fam, { ancho: 1366, alto: 768 }, () => p440cFoto());
  PRUEBAS.cierto(bien.conLaX, 'CONTROL · sin el sabotaje, sí');
  /* 2 · sin quien decida (`dashCabTituloAjustar` vacía): a 375 el nombre largo se queda en el renglón de los botones y se parte. */
  const top = document.querySelector('#portalDash > .dash-top');
  const largo = P440C_FAM[5];
  try {
    p386Sabotear('dashCabTituloAjustar', [['if (!top || !tit) return;', 'return;']]);
    top.classList.remove('cab-titulo-abajo');
    const r = p440cPintar(largo, { ancho: 375, alto: 812 }, () => ({ f: p440cFoto(), e: p440cEntra() }));
    PRUEBAS.cierto(!r.e.entra && r.e.margen <= -3, 'guarda: a 375 el nombre largo no entra (' + r.e.pide + ' de ' + r.e.hay + ' px)');
    PRUEBAS.cierto(!r.f.abajo && !r.f.debajoDeLosBotones, 'DISCRIMINADOR · sin `dashCabTituloAjustar` no baja: se queda apretado en el renglón de los botones (' + r.f.tituloAlto + ' px de alto), que es lo que la forma afirma que no pasa');
  } finally { p386Volver(); }
  const ok = p440cPintar(largo, { ancho: 375, alto: 812 }, () => p440cFoto());
  PRUEBAS.cierto(ok.abajo && ok.partidas.length === 0, 'CONTROL · con la función de verdad baja entero');
});

PRUEBAS.caso('🔴 K03 · §6.1 · al girar el teléfono y al cambiar la letra, el nombre vuelve a decidir dónde va', () => {
  if (p440cSaltea()) return;
  /* El `resize` real llama a `dashRemedirMarquees`, que mide en el cuadro siguiente: acá ese cuadro se corre al toque (la pestaña
     oculta no lo corre sola), como en el giro de F089. La letra: `fijarTamanoTexto` → `aplicarTamanoTexto`. */
  const girar = () => {
    const raf = window.requestAnimationFrame, pend = window._marqueePendiente;
    try { window.requestAnimationFrame = cb => { cb(performance.now()); return 0; }; window._marqueePendiente = false; dashRemedirMarquees(); }
    finally { window.requestAnimationFrame = raf; window._marqueePendiente = pend; }
  };
  const fam = P440C_FAM[1];   // demo · Supervisor: «Empresa Demo · ejemplo» con «Supervisor» no entra a 375 y entra acostado
  const correr = () => p440cPintar(fam, { ancho: 375, alto: 812 }, () => {
    const out = { pie: p440cFoto(), ePie: p440cEntra() };
    PRUEBAS.enVentana(812, 375, () => { girar(); out.acostado = p440cFoto(); out.eAcostado = p440cEntra(); });
    girar(); out.vuelta = p440cFoto();
    return out;
  });
  const g = correr();
  PRUEBAS.cierto(!g.ePie.entra && g.eAcostado.entra, 'guarda: de pie no entra (' + g.ePie.pide + ' de ' + g.ePie.hay + ') y acostado sí (' + g.eAcostado.hay + ')');
  PRUEBAS.cierto(g.pie.abajo, 'de pie, el nombre va en su renglón');
  PRUEBAS.cierto(!g.acostado.abajo && g.acostado.conLaX, '🔴 al girar, sube al renglón de la ✕');
  PRUEBAS.cierto(g.vuelta.abajo, 'y al volver, baja otra vez');
  try {
    p386Sabotear('dashCabAjustar', [['try { dashCabTituloAjustar(); } catch (e) {}', ';']]);
    const s = correr();
    PRUEBAS.falso(!s.acostado.abajo && s.acostado.conLaX, 'DISCRIMINADOR · sin la llamada de `dashCabAjustar`, al girar no sube');
  } finally { p386Volver(); }
  /* La letra: la primera familia cuyo nombre entra a 375 con letra Normal y no con «Muy grande» (los nombres salen del `.gs`). */
  const letraDe = fam => p440cPintar(fam, { ancho: 375, alto: 812, nivel: 1 }, () => {
    const out = { normal: p440cFoto(), eNormal: p440cEntra() };
    fijarTamanoTexto(3); out.grande = p440cFoto(); out.eGrande = p440cEntra();
    fijarTamanoTexto(1); out.otra = p440cFoto();
    return out;
  });
  let per = null, l = null;
  for (const fam of P440C_FAM) {
    const x = letraDe(fam);
    if (x.eNormal.entra && x.eNormal.margen >= 3 && !x.eGrande.entra && x.eGrande.margen <= -3) { per = fam; l = x; break; }
  }
  PRUEBAS.cierto(!!per, 'guarda: hay una familia que entra con Normal y no con «Muy grande»' + (per ? ' (' + per.q + ': ' + l.eNormal.pide + ' de ' + l.eNormal.hay +
    ' y ' + l.eGrande.pide + ' de ' + l.eGrande.hay + ')' : ''));
  if (!per) return;
  const letra = () => letraDe(per);
  PRUEBAS.cierto(!l.normal.abajo && l.grande.abajo && !l.otra.abajo, '🔴 con la letra grande baja, y al volver a Normal sube');
  try {
    p386Sabotear('aplicarTamanoTexto', [['try { dashCabTituloAjustar(); } catch(e){}', ';']]);
    const s = letra();
    PRUEBAS.falso(s.grande.abajo, 'DISCRIMINADOR · sin la llamada de `aplicarTamanoTexto`, con la letra grande no baja');
  } finally { p386Volver(); aplicarTamanoTexto(); }
});

PRUEBAS.caso('🔴 K03 · al volver al selector y abrir otro panel, el nombre decide su renglón en el acto, con el panel ya a la vista (no queda el del anterior)', () => {
  if (p440cSaltea()) return;
  /* R17 · el camino real: un panel cuyo nombre no entra al lado de la ✕ (el Supervisor de la demostración a 375: baja) → la ← del panel
     (`openPortalGate`: esconde `#portalDash` y suelta el panel) → `onDashData` del panel siguiente (Personal), que pinta con
     `#portalDash` escondido y lo muestra al final. R19 · lo decide `dashCabTituloAjustar`: con el panel escondido no mide, y la llamada
     que corre ya con el panel a la vista es la de `dashCabReiniciar` (K03 · 11g). Se mide dos veces: en el acto (lo que lee cualquier
     código que corra después de `onDashData` en la misma tarea, como `dashCabMedir`) y después de una vuelta (lo que llega a pintarse).
     ⚠️ Medido al escribirlo: sin la llamada, en el acto queda la decisión del panel anterior, pero después de una vuelta el observador
     de la cabecera (`_cabTitMO`) ya la corrigió, porque el ☰ se esconde al soltar el panel y vuelve al pintar el siguiente. O sea: el
     discriminador mide la decisión en el acto, que es lo que no depende de que algún botón cambie; lo que se pinta ya salía bien. */
  const demo = p418pDemo();
  const otra = () => onDashData(demoPayloadDeVista(JSON.parse(JSON.stringify(demo.d)), 'empleado'), 'Empresa Demo', { action: 'demo' },
    demoVistaReal('empleado'));
  const vuelta = () => new Promise(res => setTimeout(res, 0));
  const medir = () => {
    const r = {};
    return p418pPanelAsync('supervisor', { ancho: 375, alto: 812, nivel: 1 }, async () => {
      const top = document.querySelector('#portalDash > .dash-top'), pd = document.getElementById('portalDash');
      r.antes = top.classList.contains('cab-titulo-abajo');
      openPortalGate();
      r.escondido = pd.style.display === 'none'; r.quedo = top.classList.contains('cab-titulo-abajo');
      otra();
      r.aLaVista = pd.style.display === '' && top.getClientRects().length > 0;
      r.f = p440cFoto(); r.e = p440cEntra();
      await vuelta();
      r.g = p440cFoto();
    }).then(() => r);
  };
  return medir().then(r => {
    PRUEBAS.cierto(r.antes, 'guarda: en Supervisor el nombre baja a su renglón (no entra al lado de la ✕)');
    PRUEBAS.cierto(r.escondido && r.quedo, 'guarda: con el selector delante, el panel está escondido y la marca del anterior sigue puesta');
    PRUEBAS.cierto(r.aLaVista, 'guarda: el panel siguiente quedó a la vista');
    PRUEBAS.cierto(r.e.entra && r.e.margen >= 3, 'guarda: el nombre de Personal entra al lado de la ✕ (' + r.e.pide + ' de ' + r.e.hay + ')');
    PRUEBAS.falso(r.f.abajo, '🔴 en el acto, el nombre de Personal sube al renglón de la ✕');
    PRUEBAS.cierto(r.f.conLaX && r.f.filas === 2, '🔴 y comparte el renglón con la ✕: dos renglones (' + r.f.filas + ')');
    PRUEBAS.cierto(!r.g.abajo && r.g.conLaX && r.g.filas === 2, '🔴 y así queda después de una vuelta (' + r.g.filas + ' renglones)');
    p386Sabotear('dashCabReiniciar', [['try { dashCabTituloAjustar(); } catch (e) {}', ';']]);
    return medir().finally(() => p386Volver());
  }).then(s => {
    PRUEBAS.cierto(s.antes && s.quedo, 'guarda del discriminador: el mismo punto de partida');
    PRUEBAS.cierto(s.f.abajo && s.f.filas === 3, 'DISCRIMINADOR · sin la llamada de `dashCabReiniciar`, en el acto queda la decisión del panel anterior (el nombre ' +
      'abajo, ' + s.f.filas + ' renglones)');
  });
});

PRUEBAS.caso('🔴 K03 · el logo que llega tarde no deja el nombre cortado ni encimado: el renglón se vuelve a decidir (375 y 1366)', async () => {
  if (p440cSaltea()) return;
  /* Camino real: el logo viaja en la `marca` del payload (`onDashData` → `dashApplyMarca`) y su `onload` vuelve a llamar a
     `dashCabTituloAjustar`. Los cuadros no corren (la pestaña oculta): lo único que puede volver a decidir es ese `onload`. El
     `?p440=` evita la caché, para que llegue DESPUÉS del pintado. */
  const fam = P440C_FAM[6];   // cuenta · Supervisor
  for (const [an, al] of [[375, 812], [1366, 768]]) {
    const logo = location.origin + '/icon-192.png?p440=' + Date.now() + '-' + an;
    const fin = p440cArmar(fam, { ancho: an, alto: al, logo });
    try {
      const img = document.getElementById('dashBrandLogo');
      const antes = { cargado: !!(img.complete && img.naturalWidth), onload: typeof img.onload === 'function' };
      await new Promise(res => { if (img.complete && img.naturalWidth) res(); else { img.addEventListener('load', res, { once: true });
        img.addEventListener('error', res, { once: true }); setTimeout(res, 15000); } });
      await null; await null;
      PRUEBAS.falso(antes.cargado, an + ' px · guarda: el logo llegó DESPUÉS del pintado');
      PRUEBAS.cierto(antes.onload, an + ' px · el logo trae quien vuelva a decidir el renglón al cargar (`onload`)');
      PRUEBAS.cierto(p440cVe(img), an + ' px · guarda: el logo cargó y se ve');
      p440cAfirmar(an + ' px con logo', p440cFoto(), p440cEntra());
    } finally { fin(); }
  }
});

PRUEBAS.caso('🔴 K03 · V08 · al tocar Estadísticas después de HSEQ, la carga no muestra nada del panel anterior', async () => {
  if (p440cSaltea()) return;
  /* F024 · F028: tras HSEQ, la carga mostraba la insignia, la hora vieja, la franja con su estado y su chip, el ☰, las iniciales y la
     botonera de HSEQ. R19 · lo suelta `dashCabSoltar`, que llama `dashMostrarEsqueleto` (por donde pasan todas las cargas). El
     camino: `irAEstadisticas` → `abrirDestinoEstadisticas` → `portalAutoLoginEmpleado` (el perfil de prueba no tiene paneles), con
     `dashRequest` en espera hasta que el caso lo suelta. */
  const correr = async () => {
    let soltar = null, pedido = null;
    const pend = new Promise((res, rej) => { soltar = rej; });
    const req = window.dashRequest, push = window.navPush, apilo = window._portalApilo;
    const gate = document.getElementById('portalGate'), gateSt = gate.getAttribute('style');
    try {
      window.navPush = () => {};   // R18 · sin entradas de historial (el tope de 50 de Chrome)
      const r = p440cPintar(P440C_FAM[4], {}, () => {
        const antes = { franja: p440cVe(document.getElementById('hseqEstadoFila')), vista: document.getElementById('dashVista').textContent };
        window.dashRequest = p => { pedido = p; return pend; };
        irAEstadisticas();
        const ve = id => p440cVe(document.getElementById(id));
        const sc = document.getElementById('dashScroll');
        const out = { antes, pedido: pedido && pedido.action,
          viejos: ['hseqEstadoFila', 'dashEstado', 'hseqChip', 'hseqMenuBtn', 'dashIni', 'hseqBar', 'hseqGlosBtn'].filter(ve),
          vista: document.getElementById('dashVista').textContent, hora: document.getElementById('dashUpdated').textContent,
          claseHseq: document.getElementById('portalDash').classList.contains('dash-hseq'),
          esqueleto: document.querySelectorAll('#dashBody > .dsk-block').length, ocupado: sc.getAttribute('aria-busy'),
          opacidad: getComputedStyle(sc).opacity, nombre: document.getElementById('dashScope').textContent.trim(),
          rotulo: document.getElementById('dashTitulo').getAttribute('aria-label') };
        cargaCancelar();   // la carga deja de valer: lo que conteste ya no pinta nada (`cargaVigente`)
        return out;
      });
      soltar(new Error('p440c'));
      await pend.catch(() => {}); await null; await null;
      return r;
    } finally {
      window.dashRequest = req; window.navPush = push; window._portalApilo = apilo;
      try { marcarStatsActivo(false); } catch (e) {}
      if (gateSt === null) gate.removeAttribute('style'); else gate.setAttribute('style', gateSt);
    }
  };
  const r = await correr();
  PRUEBAS.cierto(r.antes.franja && r.antes.vista, 'guarda: HSEQ estaba pintado (la franja y la insignia «' + r.antes.vista + '»)');
  PRUEBAS.igual(r.pedido, 'empleado', 'guarda: la carga es la de «Estadísticas» de la persona');
  PRUEBAS.cierto(r.esqueleto > 0 && r.ocupado === 'true', 'guarda: está cargando, con el esqueleto');
  PRUEBAS.igual(r.viejos, [], '🔴 nada de HSEQ queda a la vista mientras carga');
  PRUEBAS.igual([r.vista, r.hora, r.claseHseq], ['', '', false], '🔴 ni la insignia, ni la hora vieja, ni el modo HSEQ');
  PRUEBAS.igual(r.rotulo, r.nombre, 'el bloque del título se llama sólo por lo que dice ahora («' + r.nombre + '»)');
  try {
    p386Sabotear('dashMostrarEsqueleto', [['try { dashCabSoltar(); } catch (e) {}', ';']]);
    const s = await correr();
    PRUEBAS.cierto(s.viejos.indexOf('hseqEstadoFila') >= 0 && s.vista !== '', 'DISCRIMINADOR · sin `dashCabSoltar` la franja y la insignia de HSEQ se quedan: ' + JSON.stringify(s.viejos));
  } finally { p386Volver(); }
});

/* El administrador trabajando sobre una empresa (no el visor): la entrada de `dashEmpresaAdminCambiar`. */
const P440C_ADMIN_EMP = { q: 'administrador · Empresa Demo', x: () => ({ d: p440cCaminos()['administrador con Empresa Demo'], label: 'Empresa Demo',
  params: { action: 'supervisor', usuario: '*', empresa: 'Empresa Demo', pass: 'tok-p440c-a', dispositivoId: 'p440c-a' }, vista: 'supervisor' }) };
PRUEBAS.caso('🔴 K03 · V08 · si el cambio del visor o de la empresa del administrador falla, vuelve el panel de antes con su insignia y su hora', async () => {
  if (p440cSaltea()) return;
  /* R17 · el camino real: el visor (`visorCambiar`) o la empresa del administrador (`dashEmpresaAdminCambiar`) piden otro panel; la
     carga suelta la cabecera (`dashMostrarEsqueleto` → `dashCabSoltar`: la insignia y la hora quedan vacías) y el pedido falla.
     R19 · lo que las devuelve es el `volverAlDeAntes` de cada una, que desde K03 repinta la insignia (`dashPintarVista`) y la hora
     (`updateDashUpdated`); `renderDash` no las toca. El pedido no sale: `dashRequest` devuelve una promesa que el caso rechaza. Al
     final, el aviso «sin conexión» se cierra (`hideToast`): un aviso vivo tapa cosas en los casos que siguen.
     El tercer camino que suelta y vuelve (el idioma de la demostración, `demoIdiomaCambio`) no tiene caso propio: ver el informe. */
  const txt = id => ((document.getElementById(id) || {}).textContent || '').trim();
  const correr = async (fam, cambiar) => {
    const fin = p440cArmar(fam, { ancho: 375, alto: 812, nivel: 1 });
    const dr = window.dashRequest; let rechazar = null;
    const r = {};
    try {
      hideToast(); document.getElementById('toastMsg').textContent = '';
      r.vista0 = txt('dashVista'); r.upd0 = txt('dashUpdated'); r.nom0 = txt('dashScope');
      window.dashRequest = () => new Promise((res, rej) => { rechazar = rej; });
      cambiar();
      r.pidio = !!rechazar; r.vistaCarga = txt('dashVista'); r.updCarga = txt('dashUpdated');
      if (rechazar) rechazar(new Error('p440c: sin conexión'));
      r.llego = await PRUEBAS.esperarA(() => document.getElementById('toast').classList.contains('show') &&
        txt('toastMsg').indexOf(t('sin_conexion')) === 0, 3000);
      r.vista1 = txt('dashVista'); r.upd1 = txt('dashUpdated'); r.nom1 = txt('dashScope');
    } finally { window.dashRequest = dr; hideToast(); fin(); }
    return r;
  };
  const caminos = [
    ['el visor', 'visorCambiar', P440C_FAM[10], () => visorCambiar()],
    ['la empresa del administrador', 'dashEmpresaAdminCambiar', P440C_ADMIN_EMP, () => dashEmpresaAdminCambiar()]
  ];
  for (const [q, fn, fam, cambiar] of caminos) {
    const r = await correr(fam, cambiar);
    PRUEBAS.cierto(!!r.vista0 && !!r.upd0, q + ' · guarda: el panel tiene insignia y hora («' + r.vista0 + '»)');
    PRUEBAS.cierto(r.pidio && r.vistaCarga === '' && r.updCarga === '', q + ' · guarda: mientras carga, la cabecera soltó la insignia y la hora');
    PRUEBAS.cierto(r.llego, q + ' · guarda: el pedido falló y la app lo dijo');
    PRUEBAS.igual(r.vista1, r.vista0, '🔴 ' + q + ' · vuelve la insignia del panel de antes');
    PRUEBAS.cierto(r.upd1.length > 0, '🔴 ' + q + ' · y vuelve la hora («' + r.upd1.slice(0, 40) + '»)');
    PRUEBAS.igual(r.nom1, r.nom0, q + ' · y el nombre');
    let s = null;
    try {
      p386Sabotear(fn, [['dashPintarVista(DASH.vista); updateDashUpdated(); ', '']]);
      s = await correr(fam, cambiar);
    } finally { p386Volver(); }
    PRUEBAS.cierto(s.llego && s.vistaCarga === '', q + ' · guarda del discriminador: el mismo camino');
    PRUEBAS.cierto(s.vista1 === '' && s.upd1 === '', 'DISCRIMINADOR · ' + q + ' · sin las dos llamadas de `volverAlDeAntes`, el panel de antes queda sin insignia y sin hora');
  }
});

/* K03 · verificador, V1 · el visor de HSEQ sin nombres largos (lo que se mide es la ←, no el nombre). */
const P440C_VISOR_HSEQ = { q: 'visor · HSEQ', x: () => ({ d: p440cCaminos()['visor · HSEQ'], label: 'Empresa Demo',
  params: Object.assign({}, P440C_ADMIN, { verVista: 'hseq' }), vista: 'hseq' }) };
/* ¿Lo toca el dedo? A la vista, sin `inert` arriba, y el toque en su centro le llega a él (como `alcanza` de p431). */
function p440cTocable(el) {
  if (!p440cVe(el) || el.closest('[inert]')) return false;
  const r = el.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return !!h && (h === el || el.contains(h));
}
PRUEBAS.caso('🔴 K03 · V1 · la carga que arranca en el panel de HSEQ conserva la ←: mientras carga va en la cabecera, y si falla vuelve al ☰', async () => {
  if (p440cSaltea()) return;
  /* Verificador de K03, V1. P187 (`cargaZona`): mientras carga se pueden usar la ✕, la ← y el ↻. En el panel de HSEQ la ← va adentro
     del ☰ (`dashUpdateBackBtn`), y desde K03 la carga esconde el ☰ (`dashMostrarEsqueleto` → `dashCabSoltar`, V08). Medido antes del
     arreglo, por los tres caminos de abajo, a 375 y a 1366: ninguna ← se podía tocar. Antes de K03, sí (el ☰ se quedaba).
     R19 · quien la pone en la cabecera es `dashCabSoltar` (K03, verificador); quien la devuelve al ☰ si la carga falla,
     `volverAlDeAntes` → `renderDash` → `dashUpdateBackBtn`. El toque se prueba con `portalBackToGate` sustituido: es el `onclick` de
     la ← de la cabecera y el destino de `dfmVolver`. El pedido no sale: `dashRequest` devuelve una promesa que el caso rechaza. */
  const correr = async (fam, cambiar, an, al) => {
    const fin = p440cArmar(fam, { ancho: an, alto: al, nivel: 1 });
    const dr = window.dashRequest, pbg = window.portalBackToGate;
    let rechazar = null, tocada = 0;
    const r = {};
    try {
      hideToast();
      const menu = document.getElementById('hseqMenuBtn'), atras = document.getElementById('portalBackBtn'), dentro = document.getElementById('dfmVolverBtn');
      r.hseq = hseqEsPanel();
      r.antes = { menu: p440cTocable(menu), atras: p440cTocable(atras), dentro: !dentro.hidden };
      window.dashRequest = () => new Promise((res, rej) => { rechazar = rej; });
      cambiar();
      r.pidio = !!rechazar;
      r.esqueleto = document.querySelectorAll('#dashBody > .dsk-block').length;
      r.carga = { menu: p440cTocable(menu), atras: p440cTocable(atras), dentro: !dentro.hidden,
                  x: p440cTocable(document.getElementById('dashCerrarBtn')), ref: p440cTocable(document.getElementById('dashRefreshBtn')) };
      window.portalBackToGate = () => { tocada++; };
      if (r.carga.atras) atras.click();
      window.portalBackToGate = pbg;
      r.tocada = tocada;
      if (rechazar) rechazar(new Error('p440c: sin conexión'));
      r.volvio = await PRUEBAS.esperarA(() => !document.querySelector('#dashBody > .dsk-block'), 3000);
      r.despues = { hseq: hseqEsPanel(), menu: p440cTocable(menu), atras: p440cTocable(atras), dentro: !dentro.hidden };
    } finally {
      window.dashRequest = dr; window.portalBackToGate = pbg;
      try { cargaCancelar(); } catch (e) {}
      hideToast(); fin();
    }
    return r;
  };
  const empresa = () => { const s = document.getElementById('dashEmpAdmin'); if (s && s.options.length > 1) s.value = s.options[1].value; dashEmpresaAdminCambiar(); };
  const caminos = [
    ['el visor', () => visorCambiar(), 375, 812],
    ['la empresa del administrador', empresa, 375, 812],
    ['«Volver a todas»', () => visorVolverTodas(), 375, 812],
    ['el visor, en escritorio', () => visorCambiar(), 1366, 768]
  ];
  for (const [q, cambiar, an, al] of caminos) {
    const r = await correr(P440C_VISOR_HSEQ, cambiar, an, al);
    PRUEBAS.cierto(r.hseq && r.antes.menu && r.antes.dentro && !r.antes.atras, q + ' · guarda: el panel de HSEQ, con la ← adentro del ☰ y no en la cabecera');
    PRUEBAS.cierto(r.pidio && r.esqueleto > 0, q + ' · guarda: está cargando, con el esqueleto');
    PRUEBAS.cierto(!r.carga.menu, q + ' · guarda: mientras carga el ☰ no está (V08)');
    PRUEBAS.cierto(r.carga.atras, '🔴 ' + q + ' · mientras carga, la ← está en la cabecera y se puede tocar');
    PRUEBAS.falso(r.carga.dentro, q + ' · y la de adentro del ☰ queda apagada: uno de los dos lugares, nunca los dos');
    PRUEBAS.igual(r.tocada, 1, q + ' · y tocarla va adonde iba la de adentro (`portalBackToGate`)');
    PRUEBAS.cierto(r.carga.x && r.carga.ref, q + ' · y también se tocan la ✕ y el ↻ (P187)');
    PRUEBAS.cierto(r.volvio && r.despues.hseq, q + ' · guarda: el pedido falló y volvió el panel de HSEQ');
    PRUEBAS.cierto(r.despues.menu && r.despues.dentro && !r.despues.atras, '🔴 ' + q + ' · y la ← volvió adentro del ☰: uno de los dos lugares, nunca los dos');
  }
  /* CONTROL · un panel que no es de HSEQ ya tenía la ← en la cabecera, y la carga no la mueve. */
  const c = await correr(P440C_FAM[10], () => visorCambiar(), 375, 812);
  PRUEBAS.cierto(!c.hseq && c.antes.atras && c.carga.atras && c.despues.atras && !c.carga.dentro && !c.despues.dentro,
    'CONTROL · el visor de Servicio médico: la ← en la cabecera antes, durante y después de la carga');
  let s = null;
  try {
    p386Sabotear('dashCabSoltar', [["if (atras && dentro && !dentro.hidden){ dentro.hidden = true; atras.style.display = ''; }", ';']]);
    s = await correr(P440C_VISOR_HSEQ, () => visorCambiar(), 375, 812);
  } finally { p386Volver(); }
  PRUEBAS.cierto(s.pidio && s.esqueleto > 0 && !s.carga.menu, 'guarda del discriminador: el mismo camino, cargando y sin el ☰');
  PRUEBAS.cierto(!s.carga.atras && s.tocada === 0, 'DISCRIMINADOR · sin pasarla a la cabecera, mientras carga no queda ninguna ← que se pueda tocar');
});

PRUEBAS.caso('🔴 K03 · al girar con el ☰ abierto, si el nombre cambia de renglón el menú se vuelve a medir con la cabecera nueva', () => {
  if (p440cSaltea()) return;
  /* Verificador de K03, V2: la llamada a `dashDesplegablesAjustar` dentro de `dashCabTituloAjustar` no la vigilaba ningún caso (el N1
     de F089 dejó de medirla cuando el estado de HSEQ bajó al cuerpo). R17 · el camino real: con el ☰ abierto se gira el teléfono, y
     el `resize` llama a `dashRemedirMarquees`, que en el cuadro siguiente mide el menú (`dashDesplegablesAjustar`) y DESPUÉS decide
     el renglón del nombre (`dashCabAjustar` → `dashCabTituloAjustar`). Si el nombre cambia de renglón, la cabecera cambia de alto y
     la única medida nueva del menú es la de adentro. El cuadro se corre al toque (la pestaña oculta no lo corre sola), como en §6.1.
     Lo que se afirma: el alto que guarda el menú (`--dfm-alto`) es el lugar que le deja la cabecera NUEVA (`dashAltoHastaElPiso`,
     medido después del giro); con más contenido que lugar («Rango»), termina donde termina ese lugar; y antes del borde de la hoja.
     Medido al escribirlo (de 568×320 a 320×568, «Muy grande»): sin la llamada, el menú de cuenta · Dirección queda 11 px más corto
     que su lugar (se midió con el nombre apretado al lado de la ✕, en varios renglones) y el de cuenta · Servicio médico, 4 px más
     largo (se come la mitad del margen de 8 px del piso). Ninguno pasa el borde: en ningún camino real medido el menú sale de la
     pantalla sin la llamada (ver el informe de K03, «Verificación y correcciones»), así que el borde solo no discrimina. */
  const girar = () => {
    const raf = window.requestAnimationFrame, pend = window._marqueePendiente;
    try { window.requestAnimationFrame = cb => { cb(performance.now()); return 0; }; window._marqueePendiente = false; dashRemedirMarquees(); }
    finally { window.requestAnimationFrame = raf; window._marqueePendiente = pend; }
  };
  const correr = fam => {
    const fin = p440cArmar(fam, { ancho: 568, alto: 320, nivel: 3 });   // acostado
    try {
      dashSetPeriod('custom');   // «Rango»: el menú trae las fechas y su contenido pasa el lugar
      dfmToggle();
      const top = document.querySelector('#portalDash > .dash-top'), m = document.getElementById('dfmPanel');
      const abajo0 = top.classList.contains('cab-titulo-abajo');
      return PRUEBAS.enVentana(320, 568, () => {   // de pie
        girar();
        const b = m.getBoundingClientRect(), hay = dashAltoHastaElPiso(m);
        return { abajo0, abajo: top.classList.contains('cab-titulo-abajo'), abierto: m.classList.contains('open'),
                 desplaza: m.classList.contains('dfm-con-scroll'), alto: Math.round(parseFloat(m.style.getPropertyValue('--dfm-alto')) || 0),
                 hay, fondo: Math.round(b.bottom), lugar: Math.round(b.top + hay), borde: Math.round(f089Piso(m)) };
      });
    } finally { fin(); }
  };
  const FAMS = [P440C_FAM[8], P440C_FAM[7]];   // cuenta · Dirección y cuenta · Servicio médico: de pie el nombre baja
  const CTL = P440C_FAM[12];                   // Helitec · HSEQ: de pie el nombre sigue al lado de la ✕
  for (const fam of FAMS) {
    const r = correr(fam);
    PRUEBAS.cierto(r.abierto && r.desplaza, fam.q + ' · guarda: el ☰ sigue abierto y su contenido no entra (se desplaza por dentro)');
    PRUEBAS.cierto(!r.abajo0 && r.abajo, fam.q + ' · guarda: acostado el nombre va al lado de la ✕, y de pie baja a su renglón');
    PRUEBAS.cierto(Math.abs(r.alto - r.hay) <= 1, '🔴 ' + fam.q + ' · el menú guarda el lugar que le deja la cabecera nueva: ' + r.alto + ' de ' + r.hay + ' px');
    PRUEBAS.cierto(Math.abs(r.fondo - r.lugar) <= 1, fam.q + ' · y termina donde termina ese lugar: ' + r.fondo + ' de ' + r.lugar);
    PRUEBAS.cierto(r.fondo <= r.borde + 1, fam.q + ' · y antes del borde de la hoja: ' + r.fondo + ' de ' + r.borde);
  }
  const c = correr(CTL);
  PRUEBAS.cierto(c.abierto && !c.abajo0 && !c.abajo && Math.abs(c.alto - c.hay) <= 1,
    'CONTROL · ' + CTL.q + ': el nombre no cambia de renglón y el menú guarda su lugar (' + c.alto + ' de ' + c.hay + ' px)');
  try {
    p386Sabotear('dashCabTituloAjustar', [['try { dashCabMedir(); dashDesplegablesAjustar(); } catch(e){}', 'try { dashCabMedir(); } catch(e){}']]);
    for (const fam of FAMS) {
      const s = correr(fam);
      PRUEBAS.cierto(s.abierto && !s.abajo0 && s.abajo, 'guarda del discriminador · ' + fam.q + ': el mismo giro, y el nombre baja');
      PRUEBAS.cierto(Math.abs(s.alto - s.hay) > 1, 'DISCRIMINADOR · ' + fam.q + ' · sin la llamada de adentro, el menú se queda con el alto de antes de decidir el renglón: ' + s.alto + ' de ' + s.hay + ' px');
    }
    const sc = correr(CTL);
    PRUEBAS.cierto(Math.abs(sc.alto - sc.hay) <= 1, 'CONTROL del discriminador · sin cambio de renglón, el sabotaje no se nota (' + sc.alto + ' de ' + sc.hay + ' px)');
  } finally { p386Volver(); }
});

PRUEBAS.caso('🔴 K03 · V11 · sin onda ni velo: Estadísticas abre en el acto, y el esqueleto no se atenúa (la señal de carga sigue en lo demás)', () => {
  if (p440cSaltea()) return;
  /* La onda (`#statsReveal`) tapaba la pantalla de 150 a 320 ms y el panel abría a los 180 ms (`setTimeout`). R19 · `irAEstadisticas`
     llama ya a `abrirDestinoEstadisticas`. El velo: `[aria-busy="true"] { opacity: .72 }` se queda, salvo sobre el esqueleto del
     panel (`#dashScroll[aria-busy="true"]:has(> #dashBody > .dsk-block)`). */
  PRUEBAS.falso(!!document.getElementById('statsReveal'), '🔴 la onda ya no existe');
  const abrir = window.abrirDestinoEstadisticas;
  let llamado = 0;
  try { window.abrirDestinoEstadisticas = () => { llamado++; }; irAEstadisticas(); }
  finally { window.abrirDestinoEstadisticas = abrir; }
  PRUEBAS.igual(llamado, 1, '🔴 Estadísticas abre en el acto, sin esperar ninguna onda');
  const regla = () => { for (const h of document.styleSheets) { let rs; try { rs = h.cssRules; } catch (e) { continue; }
    for (let i = 0; i < rs.length; i++) if (rs[i].selectorText && rs[i].selectorText.indexOf('.dsk-block') >= 0 && rs[i].selectorText.indexOf('aria-busy') >= 0) return [h, i, rs[i].cssText]; }
    return null; };
  const medir = conEsqueleto => p440cPintar(P440C_FAM[1], {}, () => {
    const sc = document.getElementById('dashScroll'), pd = document.getElementById('portalDash');
    if (conEsqueleto) dashMostrarEsqueleto();
    cargaBloquear(pd, true);
    try { return { op: parseFloat(getComputedStyle(sc).opacity), busy: sc.getAttribute('aria-busy'), esq: document.querySelectorAll('#dashBody > .dsk-block').length }; }
    finally { cargaBloquear(pd, 'reset'); }
  });
  const esq = medir(true), contenido = medir(false);
  PRUEBAS.cierto(esq.busy === 'true' && esq.esq > 0, 'guarda: cargando, con el esqueleto');
  PRUEBAS.igual(esq.op, 1, '🔴 el esqueleto se ve entero: ya dice «cargando» solo');
  PRUEBAS.igual(contenido.op, 0.72, 'CONTROL · un panel con sus datos que se actualiza sigue atenuado (la señal general, R25)');
  const r = regla();
  PRUEBAS.cierto(!!r, 'guarda: la regla del esqueleto está en el CSS');
  if (!r) return;
  try {
    r[0].deleteRule(r[1]);
    PRUEBAS.igual(medir(true).op, 0.72, 'DISCRIMINADOR · sin la regla, el esqueleto vuelve al velo de .72');
  } finally { r[0].insertRule(r[2], r[1]); }
});

PRUEBAS.caso('🔴 K03 · el bloque del título se llama «{nombre}, panel {panel}», en español y en inglés, y cambia con el panel', () => {
  if (p440cSaltea()) return;
  /* R19 · `dashTituloNombrar` (lo llaman `dashSetMq` y `dashPintarVista`), con la clave `cab_titulo` (R14). */
  const leer = () => { const tit = document.getElementById('dashTitulo');
    return { rol: tit.getAttribute('role'), rotulo: tit.getAttribute('aria-label'), nombre: document.getElementById('dashScope').textContent.trim(),
             panel: document.getElementById('dashVista').textContent.trim() }; };
  const es = p440cPintar(P440C_FAM[7], {}, leer);   // cuenta · Servicio médico: el panel cambia de nombre en inglés
  PRUEBAS.igual(es.rol, 'group', 'es un grupo: el nombre y el panel se leen juntos');
  PRUEBAS.cierto(!!es.nombre && !!es.panel, 'guarda: hay nombre y panel (' + es.nombre + ' · ' + es.panel + ')');
  PRUEBAS.igual(es.rotulo, es.nombre + ', panel ' + es.panel, '🔴 en español');
  const en = p440cPintar(P440C_FAM[7], { lang: 'en' }, leer);
  PRUEBAS.igual(en.rotulo, en.nombre + ', ' + en.panel + ' panel', '🔴 en inglés');
  PRUEBAS.cierto(en.panel !== es.panel, 'guarda: el panel está traducido (' + en.panel + ')');
  /* cambia con el panel: con el de Supervisor a la vista llega la respuesta de Dirección (`onDashData` → `dashPintarVista`) */
  const otra = () => onDashData(JSON.parse(JSON.stringify(p440cCaminos()['contraseña de Dirección'])), 'Empresa Demo', Object.assign({}, P440C_CUENTA), 'hseq');
  const cambio = p440cPintar(P440C_FAM[6], {}, () => { const a = leer(); otra(); return [a, leer()]; });
  PRUEBAS.cierto(cambio[0].panel !== cambio[1].panel, 'guarda: el panel cambió (' + cambio[0].panel + ' → ' + cambio[1].panel + ')');
  PRUEBAS.igual(cambio[1].rotulo, cambio[1].nombre + ', panel ' + cambio[1].panel, '🔴 y el nombre accesible lo sigue');
  try {
    p386Sabotear('dashTituloNombrar', [['tit.setAttribute(', 'void (']]);
    document.getElementById('dashTitulo').setAttribute('aria-label', '—');   // el de arranque: sin quien lo nombre, se queda
    const s = p440cPintar(P440C_FAM[6], {}, () => { otra(); return leer(); });
    PRUEBAS.cierto(s.rotulo !== s.nombre + ', panel ' + s.panel, 'DISCRIMINADOR · sin `dashTituloNombrar` el nombre accesible no sigue al panel (' + s.rotulo + ')');
  } finally { p386Volver(); }
});

PRUEBAS.caso('🔴 K03 · los botones de la cabecera salen de tokens y se leen en los dos temas', () => {
  if (p440cSaltea() || typeof p440kContraste !== 'function') { if (typeof p440kContraste !== 'function') PRUEBAS.cierto(false, '⚠️ falta `p440-lo-que-se-ve-roto.js` (`p440kContraste`)'); return; }
  /* R13 · `--cab-boton`, `--cab-boton-borde` y `--cab-insignia`, en los dos bloques de temas. Se lee el TOKEN sobre el elemento
     (LEEME, trampa 1) y, aparte, que la regla lo usa. El contraste, con `p440kContraste` (la tinta contra todo lo que tiene detrás). */
  const ids = ['hseqMenuBtn', 'portalBackBtn', 'dashRefreshBtn', 'dashCerrarBtn', 'dashScope', 'dashVista', 'dashUpdated'];
  const medir = (tema, sab) => PRUEBAS.enTema(tema, () => p440cPintar(P440C_FAM[10], { sabotaje: sab }, () => {
    const out = {};
    ids.forEach(id => { const el = document.getElementById(id); if (p440cVe(el)) out[id] = p440kContraste(el); });
    const b = document.getElementById('dashRefreshBtn'), cs = getComputedStyle(b);
    out._token = cs.getPropertyValue('--cab-boton').trim(); out._borde = cs.getPropertyValue('--cab-boton-borde').trim();
    out._insignia = getComputedStyle(document.getElementById('dashVista')).getPropertyValue('--cab-insignia').trim();
    out._usa = [cs.backgroundColor, CTX.token('var(--cab-boton)')];
    return out;
  }));
  ['claro', 'oscuro'].forEach(tema => {
    const r = medir(tema);
    PRUEBAS.cierto(!!r._token && !!r._borde && !!r._insignia, tema + ' · los tres tokens están definidos');
    PRUEBAS.igual(r._usa[0], r._usa[1], tema + ' · el fondo del ↻ es el token `--cab-boton`');
    PRUEBAS.cierto(Object.keys(r).filter(k => k[0] !== '_').length >= 6, 'guarda: se midieron los botones, el nombre, el panel y la hora · ' + Object.keys(r).join(', '));
    Object.keys(r).filter(k => k[0] !== '_').forEach(k => PRUEBAS.alMenos(r[k], 4.5, '🔴 «' + tema + '» · #' + k + ' · ' + r[k] + ':1'));
  });
  /* que la regla usa el token: con el token cambiado en la cabecera, el fondo del botón cambia (y el contraste se cae) */
  const s = medir('claro', '#portalDash .dash-top { --cab-boton: rgba(255, 255, 255, .9) !important; }');
  PRUEBAS.cierto(s.dashRefreshBtn < 3, 'DISCRIMINADOR · con `--cab-boton` casi blanco, ↻ deja de leerse (' + s.dashRefreshBtn + ':1): el botón sale del token');
  PRUEBAS.cierto(s.hseqMenuBtn < 3, 'DISCRIMINADOR · y el ☰ (' + s.hseqMenuBtn + ':1)');
});
