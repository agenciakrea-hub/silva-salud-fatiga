/* ══════════════════════════════════════════════════════════════════════════════════════════════
   P440 · LO QUE SE VE ROTO (K02 de P441, 2026-12-28)

   Siete arreglos de lo que se ve, cada uno con su caso y su discriminador:
   1 · Contraste a 4,5:1 o más (PV-H5, PV-N2, N1 y N2 de componentes): «Menú y filtros», la hora de «Actividad reciente», el
       semáforo personal (`.sf-t` lee la tinta de `APT_ESTADOS`), «Registrar» del resultado de un test, «Sí, quiero» de
       telemedicina y la marca del rol elegido en el alta.
   2 · «Enviar reporte rápido» ya no pisa su bajada (C04, V12, F015).
   3 · Palabras enteras (DEMO-10, PV-H8, V16): «SOMNOLENCIA» en el inicio de HSEQ, «contestada» y los nombres de «Actividad
       reciente», «Administración» en la tabla de calor; y la misma familia a 320 con letra grande: el tramo del ciclo
       («aeropuerto»), el nombre del ranking y el de la cola del médico, la cabecera de la persona (documento y empresa) y la
       confirmación del alta (el nombre salía letra por letra).
   4 · Con «Muy grande» y nombres largos el panel no se desliza de costado (V10, F021). Corrección del verificador (V2 y V5):
       cuando el nombre baja de renglón, la cuenta de «Departamento a mirar» va con su último renglón, y el valor del ranking
       apilado, debajo de su comienzo.
   5 · El test de reacción abre ARRIBA, también al reabrirlo (V09, F013), y una hoja de cada familia (R24). Corrección del
       verificador (V1): el foco abre en el primer control SI SE VE; si no, en el título, y la trampa de Tab lo sabe.
   6 · La × de cada filtro del contexto es un botón con nombre y 44 px de toque (C14). Corrección del verificador (V3 y V4):
       esa zona no pisa el chip de al lado ni cruza la de otra ×, con las cuatro letras; y la × de «Estado por persona», igual.
   7 · Los glifos del semáforo (✓ ! ✕): el cuadrito crece con la letra (16 px como mínimo) y el glifo no baja de 12 px.

   R17 · los paneles entran por `p418pPanel`: la demostración que arma el `.gs` REAL (`accionDemo` sobre el CH de `p391`) →
   `demoPayloadDeVista` → `onDashData`. Por eso este archivo está en `soloConGs` y va DESPUÉS de `p391-elenco.js`,
   `p386-el-visor-y-los-estados.js` (`p386Sabotear`) y `p418b-paneles-se-leen-enteros.js` (`p418pPanel` y sus ayudantes).
   El test de reacción entra por `openPVT` con el ítem de `seccionesApp()`; la marca del rol, por `openSetup` y
   `onPilotToggle`; el filtro, por `dashGoPerson`, y los tres del contexto, por sus menús (`dashFilterChange`); los chips de
   «Estado por persona», por `aptSetFiltro` y `aptToggleSoloAnot`; la cabecera, por el perfil guardado (`paintProfile`); la
   confirmación del alta, por `openSetup` con un perfil completo (como P136).
   R18 · lo que un caso cambia (un estilo, un sabotaje, `navPush`, el tamaño de la ventana) vuelve en el `finally` de la
   función que lo cambió; en los casos asíncronos, en el de la función `async`, que corre DESPUÉS de lo esperado.
   ══════════════════════════════════════════════════════════════════════════════════════════════ */
PRUEBAS.grupo('P440 · lo que se ve roto (K02): contraste, encimados, palabras enteras y la hoja que abre arriba');

/* ── Contraste: la tinta contra TODO lo que puede tener detrás ───────────────────────────────── */
function p440kCol(s) {
  let m = String(s || '').match(/^rgba?\(([^)]+)\)/);
  if (m) { const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; }
  m = String(s || '').match(/^color\(srgb ([^)]+)\)/);
  if (m) { const p = m[1].split(/[\s\/]+/).filter(Boolean).map(Number); return [p[0] * 255, p[1] * 255, p[2] * 255, p.length > 3 ? p[3] : 1]; }
  return null;
}
function p440kLum(c) {
  const s = c.slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * s[0] + 0.7152 * s[1] + 0.0722 * s[2];
}
function p440kSobre(a, b) { return [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])).concat([1]); }
function p440kRatio(a, b) { const x = p440kLum(a), y = p440kLum(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); }
/* Los fondos posibles: las capas desde el elemento hacia arriba hasta una opaca. Un degradado aporta TODAS sus paradas: se
   mide contra la peor (la barra de «Menú y filtros» es un degradado de la marca). */
function p440kFondos(el) {
  const capas = [];
  for (let p = el; p; p = p.parentElement) {
    const cs = getComputedStyle(p);
    if (cs.backgroundImage && /gradient/.test(cs.backgroundImage)) {
      const cc = (cs.backgroundImage.match(/(rgba?\([^)]+\)|color\(srgb [^)]+\))/g) || []).map(p440kCol).filter(Boolean);
      if (cc.length) { capas.push(cc); if (cc.every(c => c[3] >= 0.99)) break; continue; }
    }
    const c = p440kCol(cs.backgroundColor);
    if (c && c[3] > 0) { capas.push([c]); if (c[3] >= 0.99) break; }
  }
  let base = [[255, 255, 255, 1]];
  for (let i = capas.length - 1; i >= 0; i--) { const nb = []; base.forEach(b => capas[i].forEach(c => nb.push(p440kSobre(c, b)))); base = nb; }
  return base;
}
/* El peor contraste de la tinta de `el` (o de su `::before`), con la `opacity` del elemento y de sus ancestros hasta el
   primer fondo opaco: la de `.mov-hora` (.85) y la de la bajada de «Menú y filtros» (.88) eran el defecto. */
function p440kContraste(el, pseudo) {
  if (!el) return 0;
  let c = p440kCol(getComputedStyle(el, pseudo || null).color); if (!c) return 0;
  let op = 1;
  for (let p = el; p; p = p.parentElement) {
    const cs = getComputedStyle(p), o = +cs.opacity; if (o < 1) op *= o;
    const bc = p440kCol(cs.backgroundColor); if (p !== el && bc && bc[3] >= 0.99) break;
  }
  c = [c[0], c[1], c[2], c[3] * op];
  return Math.min(...p440kFondos(el).map(f => p440kRatio(p440kSobre(c, f), f)));
}

/* ── Palabras partidas: una palabra de cuatro letras o más cuya caja cae en dos renglones (el detector de P360) ───────── */
/* El elemento con su clase o, si no tiene, la del ancestro más cercano que la tenga: `div.cic-seg > span`. */
function p440kFamilia(el) {
  const nom = e => e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
  if (typeof el.className === 'string' && el.className.trim()) return nom(el);
  for (let p = el.parentElement; p; p = p.parentElement) if (typeof p.className === 'string' && p.className.trim()) return nom(p) + ' > ' + nom(el);
  return nom(el);
}
function p440kPartidas(raiz) {
  const out = new Set();
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  let t;
  while ((t = w.nextNode())) {
    const el = t.parentElement; if (!el || !p418pVisible(el)) continue;
    const s = t.textContent, re = /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9%]{4,}/g; let m;
    while ((m = re.exec(s))) {
      const rg = document.createRange(); rg.setStart(t, m.index); rg.setEnd(t, m.index + m[0].length);
      const tops = new Set([...rg.getClientRects()].filter(q => q.width > 0.5 && q.height > 0.5).map(q => Math.round(q.top / 3)));
      if (tops.size > 1) out.add(p440kFamilia(el) + ' «' + m[0] + '»');
    }
  }
  return [...out];
}

/* ── Lo asíncrono: la ventana, el tic del observador y `navPush` ────────────────────────────────
   `PRUEBAS.enVentana` es sincrónica: con un `await` adentro, devolvería el marco a su tamaño antes de medir. Ésta espera a la
   función y lo devuelve en su `finally`, que en una función `async` corre DESPUÉS de lo esperado (R18). */
async function p440kVentana(w, h, fn) {
  const marco = window.frameElement, antes = marco ? { w: marco.style.width, h: marco.style.height } : null;
  if (marco) { marco.style.width = w + 'px'; marco.style.height = h + 'px'; void document.body.offsetWidth; }
  try { return await fn(); }
  finally { if (marco) { marco.style.width = antes.w; marco.style.height = antes.h; void document.body.offsetWidth; } }
}
/* El observador de `.show` (el que llama a `ovFocoAbrir`) entrega sus cambios en una microtarea: un macrotic los deja pasar. */
function p440kTic() { return new Promise(r => setTimeout(r, 0)); }
/* La letra, el `sin-animaciones` y `navPush` como estaban (`openPVT` y `openSetup` suman una entrada al historial, y la
   pestaña de la suite tiene un tope: LEEME). */
async function p440kConLetra(nivel, fn) {
  let txt = null; try { txt = localStorage.getItem(K_TEXTO); } catch (e) {}
  const sinAnim = document.documentElement.classList.contains('sin-animaciones');
  const np = window.navPush;
  try {
    window.navPush = () => {};
    CTX.resetear(); fijarTamanoTexto(nivel);
    document.documentElement.classList.add('sin-animaciones');
    return await fn();
  } finally {
    window.navPush = np;
    document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show'));
    if (!sinAnim) document.documentElement.classList.remove('sin-animaciones');
    try { localStorage.clear(); if (txt !== null) localStorage.setItem(K_TEXTO, txt); } catch (e) {}
    aplicarTamanoTexto();
  }
}
/* La vista de la PERSONA, como la arma `portalVerDemoEmpleado`: el payload recortado a la persona de ejemplo. Sin el recorte,
   `p418pPanel('empleado')` pinta la empresa entera y no llega a `dashSemaforoPersonal` (sólo con `DASH.rol === 'empleado'` y una
   sola persona). */
const P440K_PERSONA = { transformar: p => demoRecortarAPersona(p, demoPersonaEjemplo(p)) };
function p440kItemPvt() { return [].concat(...seccionesApp().map(s => s.items || [])).find(i => i.pvtFlow) || null; }

/* ═════ 1 · Contraste ═════════════════════════════════════════════════════════════════════════ */

/* Cada texto del paquete, medido donde lo pinta la app. `sab` es el CSS de antes de K02, para el discriminador. */
function p440kContrastes(tema, sab) {
  return PRUEBAS.enTema(tema, () => {
    const r = {};
    p418pPanel('supervisor', { sabotaje: sab }, ovl => {
      const uno = s => [...ovl.querySelectorAll(s)].find(p418pVisible);
      /* K03 · D1 · la barra naranja «Menú y filtros» se fue (su menú pasó al ☰ de la cabecera): su título, su bajada y su ícono (PV-H5)
         ya no existen. El contraste de la cabecera nueva lo mide `p440-la-cabecera.js`. */
      r['.mov-hora'] = p440kContraste(uno('#movHueco .mov-hora'));
      /* «Sí, quiero» de telemedicina: la tarjeta de verdad (`dashTelemedicinaCard`), con una sugerencia vigente. La demo no
         trae ninguna: `telemVigenteDe` (el lector del estado) se fija sólo mientras se pinta la tarjeta. */
      const tv = window.telemVigenteDe, caja = document.createElement('div');
      try {
        window.telemVigenteDe = () => ({ id: 'p440k', estado: 'sugerida', sugeridaPor: '' });
        caja.innerHTML = dashTelemedicinaCard([{ persona: 'Persona P440' }]);
        document.getElementById('dashBody').appendChild(caja);
        r['.tm-si'] = p440kContraste(caja.querySelector('.tm-si'));
      } finally { window.telemVigenteDe = tv; caja.remove(); }
    });
    /* El semáforo personal (`dashSemaforoPersonal`, en la vista de la persona): el estado de la demo y los otros, con el
       `estado` que devuelve `aptPersona` cambiado. La paleta la elige la app; acá sólo se le cambia la entrada. */
    p418pPanel('empleado', Object.assign({ sabotaje: sab }, P440K_PERSONA), ovl => {
      const uno = () => [...ovl.querySelectorAll('.sf-t')].find(p418pVisible);
      r['.sf-t · demo'] = p440kContraste(uno());
      const orig = window.aptPersona;
      try {
        ['noapto', 'condiciones', 'seguimiento', 'pendiente', 'sindato', 'ok'].forEach(est => {
          window.aptPersona = function () { return Object.assign({}, orig.apply(this, arguments), { estado: est, restriccion: null }); };
          renderDash();
          r['.sf-t · ' + est] = p440kContraste(uno());
        });
      } finally { window.aptPersona = orig; }
    });
    /* «Registrar» (`resultBtnHTML`): el perfil de `CTX.resetear` es piloto, y el botón va donde lo pone `finalizarTest`.
       ⚠️ La hoja entra con una transición de opacidad desde 0 que en la pestaña oculta no corre (LEEME): sin `sin-animaciones`
       la tinta se mide con opacidad 0 y da 1:1. Es lo que hace la app con la pestaña oculta (el script de arriba de todo). */
    CTX.resetear();
    const tov = document.getElementById('testOverlay'), opts = document.getElementById('testOptions'), antes = opts.innerHTML;
    const st = sab ? document.createElement('style') : null;
    const sinAnim = document.documentElement.classList.contains('sin-animaciones');
    try {
      document.documentElement.classList.add('sin-animaciones');
      if (st) { st.textContent = sab; document.head.appendChild(st); }
      tov.classList.add('show');
      opts.innerHTML = resultBtnHTML('void');
      const btn = opts.querySelector('button');
      r['resultBtnHTML'] = p440kContraste(btn);
      /* Y que sea EL lenguaje del botón principal (P052), no un naranja parecido: fondo, tinta, sombra y sin degradado, iguales
         a los que da la clase del rol sola. Va aparte de los números (no es un contraste): propiedad no enumerable. */
      const sonda = document.createElement('button');
      sonda.className = 'accion-principal'; sonda.textContent = 'x'; document.body.appendChild(sonda);
      try {
        const de = el => { const c = getComputedStyle(el); return [c.backgroundColor, c.color, c.boxShadow, c.backgroundImage].join(' · '); };
        Object.defineProperty(r, 'lenguaje', { value: { boton: de(btn), rol: de(sonda), clase: btn.classList.contains('accion-principal') }, enumerable: false });
      } finally { sonda.remove(); }
      /* La marca del rol elegido en el alta (`.pilot-check`), por `openSetup` y `onPilotToggle`. */
      tov.classList.remove('show');
      const np = window.navPush;
      try {
        window.navPush = () => {};
        openSetup(false);
        const cb = document.getElementById('inEsPiloto');
        cb.checked = true; onPilotToggle(cb);
        r['.pilot-check'] = p440kContraste(document.getElementById('pilotCheckIcon'));
        cb.checked = false; onPilotToggle(cb);
      } finally { window.navPush = np; document.getElementById('setup').classList.remove('show'); }
    } finally {
      opts.innerHTML = antes; tov.classList.remove('show'); if (st) st.remove();
      if (!sinAnim) document.documentElement.classList.remove('sin-animaciones');
      CTX.resetear();
    }
    return r;
  });
}

PRUEBAS.caso('🔴 K02 · cada texto del paquete se lee a 4,5:1 o más en los dos temas', () => {
  if (p418pSaltea()) return;
  ['claro', 'oscuro'].forEach(tema => {
    const r = p440kContrastes(tema);
    PRUEBAS.cierto(Object.keys(r).length >= 11, 'guarda: se midieron los once textos en «' + tema + '» · ' + Object.keys(r).join(', '));
    PRUEBAS.cierto(Object.keys(r).every(k => r[k] > 0), 'guarda: todos están en la pantalla (un 0 es «no está») · ' + Object.keys(r).filter(k => !(r[k] > 0)).join(', '));
    Object.keys(r).forEach(k => PRUEBAS.alMenos(r[k], 4.5, '🔴 «' + tema + '» · ' + k + ' · ' + r[k] + ':1'));
    const L = r.lenguaje || {};
    PRUEBAS.cierto(L.clase, '🔴 «' + tema + '» · «Registrar» (`resultBtnHTML`) lleva la clase del botón principal');
    PRUEBAS.igual(L.boton, L.rol, '🔴 «' + tema + '» · y se ve como él: fondo, tinta, sombra y sin degradado (P052)');
  });
  /* DISCRIMINADOR · el CSS de antes: la opacidad de la hora (la de la bajada de la barra naranja se fue con la barra, K03), `--sfc` en la tinta del semáforo, el naranja claro
     con blanco en «Registrar» y en la marca del rol, y el verde con blanco de telemedicina. Cada uno vuelve a quedar debajo. */
  const SAB = '.mov-hora { opacity: .85 !important; }' +
    ' .sf-t { color: var(--sfc) !important; }' +
    ' #testOptions .save-btn { background: var(--orange) !important; color: #fff !important; }' +
    ' .tm-si { background: var(--sem-verde-int) !important; color: #fff !important; }' +
    ' .pilot-banner.active .pilot-check { background: var(--orange) !important; border-color: var(--orange) !important; color: #fff !important; }';
  const claro = p440kContrastes('claro', SAB), oscuro = p440kContrastes('oscuro', SAB);
  ['.mov-hora', '.sf-t · ok', 'resultBtnHTML', '.pilot-check'].forEach(k =>
    PRUEBAS.comoMucho(claro[k], 4.49, '⚠️ discriminador · con el CSS de antes, ' + k + ' queda debajo en claro · ' + claro[k]));
  PRUEBAS.comoMucho(oscuro['.tm-si'], 4.49, '⚠️ discriminador · y «Sí, quiero» en oscuro (2,13:1 antes) · ' + oscuro['.tm-si']);
  PRUEBAS.cierto(claro.lenguaje && claro.lenguaje.boton !== claro.lenguaje.rol,
    '⚠️ discriminador · con el naranja en línea de antes, «Registrar» deja de verse como el botón principal · ' + JSON.stringify(claro.lenguaje));
});

/* ═════ 2 · «Enviar reporte rápido» y su bajada ═══════════════════════════════════════════════ */

function p440kAireReporte(ancho, nivel, sab) {
  return p418pPanel('empleado', Object.assign({ ancho: ancho, alto: 812, nivel: nivel, sabotaje: sab }, P440K_PERSONA), ovl => {
    const c = [...ovl.querySelectorAll('.sf-reporte-cerrado')].find(p418pVisible);
    if (!c) return null;
    const tinta = el => { const rg = document.createRange(); rg.selectNodeContents(el);
      const qs = [...rg.getClientRects()].filter(q => q.width > 0.5); return { top: Math.min(...qs.map(q => q.top)), bottom: Math.max(...qs.map(q => q.bottom)) }; };
    return +(tinta(c.querySelector('.db-sub')).top - tinta(c.querySelector('.sf-reporte-btn')).bottom).toFixed(1);
  });
}
PRUEBAS.caso('🔴 K02 · «Enviar reporte rápido» no pisa su bajada, con letra Normal y «Muy grande» (375 y 1366)', () => {
  if (p418pSaltea()) return;
  [375, 1366].forEach(w => [1, 3].forEach(n => {
    const a = p440kAireReporte(w, n);
    PRUEBAS.cierto(a !== null, 'guarda: la tarjeta del reporte está en la vista de la persona (' + w + ', letra ' + n + ')');
    PRUEBAS.alMenos(a, 0, '🔴 a ' + w + ' px, letra ' + n + ': entre el título y la bajada hay aire (antes −8 y −10,8 px) · ' + a);
  }));
  /* DISCRIMINADOR · sin el margen de abajo del título, la bajada (con su margen negativo) vuelve a montarse. */
  const s = p440kAireReporte(375, 3, '.sf-reporte-btn { margin-bottom: 0 !important; }');
  PRUEBAS.comoMucho(s, -0.5, '⚠️ discriminador · sin el margen, se encima · ' + s);
});

/* ═════ 3 · Palabras enteras ═══════════════════════════════════════════════════════════════════ */

PRUEBAS.caso('🔴 K02 · ninguna palabra se parte a 320 ni a 375, con letra Normal, Grande y «Muy grande» (HSEQ, supervisor y médico)', () => {
  if (p418pSaltea()) return;
  /* ⚠️ FUERA, POR NOMBRE Y SÓLO CON «MUY GRANDE»: el rótulo de la barra proporcional del ciclo (`.cic-seg`). A 320 y 340 el
     tramo de «Descanso» mide 76 a 85 px y la palabra no entra en su segmento; achicarla rompe el piso de 12 px y esconderla, que
     todo se vea. Es una decisión de diseño, no un arreglo: queda anotada en el informe de K02. Con Normal y Grande, se mide. */
  const FUERA = /cic-seg/, NADA = /(?!)/;
  const vistas = ['hseqPanel', 'supervisor', 'medico'];
  let medidas = 0;
  vistas.forEach(v => [320, 375].forEach(w => [1, 2, 3].forEach(n => {
    const r = p418pPanel(v, { ancho: w, alto: 812, nivel: n }, ovl => ({ p: p440kPartidas(ovl),
      km: ovl.querySelectorAll('.hsi .kpi .km').length, mov: ovl.querySelectorAll('#movHueco .mov-que').length,
      hname: ovl.querySelectorAll('.heat td.hname').length, tramos: ovl.querySelectorAll('.cic-tr-desde').length,
      rank: ovl.querySelectorAll('.rank-name').length }));
    medidas += r.km + r.mov + r.hname + r.tramos + r.rank;
    const excluir = n === 3 ? FUERA : NADA;
    PRUEBAS.igual(r.p.filter(x => !excluir.test(x)), [], '🔴 «' + v + '» a ' + w + ' px con letra ' + n + ': ninguna palabra partida');
  })));
  PRUEBAS.alMenos(medidas, 50, 'guarda: se midieron las tarjetas de HSEQ, la actividad, la tabla de calor, los tramos y el ranking · ' + medidas);
  /* La cola del médico con personas «pendientes» (cada test dos veces: `p440kDoble`, más abajo): insignia y nombre comparten
     el renglón (`.an-res-col`), y con el piso de la insignia al nombre le quedaban 33 px a 320. */
  const colaMed = (w, n, sab) => p418pPanel('medico', { ancho: w, alto: 812, nivel: n, transformar: p440kDoble, sabotaje: sab },
    ovl => ({ p: p440kPartidas(ovl), col: [...ovl.querySelectorAll('.an-res-col .an-res-name')].filter(p418pVisible).length }));
  [320, 340].forEach(w => [2, 3].forEach(n => {
    const r = colaMed(w, n);
    PRUEBAS.alMenos(r.col, 1, 'guarda: la cola del médico tiene filas «pendientes» (' + w + ', letra ' + n + ') · ' + r.col);
    PRUEBAS.igual(r.p.filter(x => !(n === 3 ? FUERA : NADA).test(x)), [], '🔴 «medico» con pendientes a ' + w + ' px con letra ' + n + ': ninguna palabra partida');
  }));
  /* DISCRIMINADORES · lo de antes, una familia por vez. */
  const sab = (v, w, n, css) => p418pPanel(v, { ancho: w, alto: 812, nivel: n, sabotaje: css }, ovl => p440kPartidas(ovl));
  const km = sab('hseqPanel', 375, 1, '.hsi-fila { display: grid !important; grid-template-columns: repeat(3, minmax(0, 1fr)) !important; }' +
    ' .hsi .kpi { min-width: 0 !important; padding: .6rem .45rem .55rem !important; } .hsi .kpi .km { overflow-wrap: anywhere !important; letter-spacing: .03em !important; font-size: .75rem !important; }');
  PRUEBAS.cierto(km.some(x => /div\.km/.test(x)), '⚠️ discriminador · con la grilla de tres y `anywhere`, «SOMNOLENCIA» se parte a 375 · ' + km.join(' | '));
  const mov = sab('supervisor', 375, 3, '.mov-it { grid-template-columns: 7.1rem minmax(0, 1fr) !important; }');
  PRUEBAS.cierto(mov.some(x => /mov-que/.test(x)), '⚠️ discriminador · con la fecha al lado a la fuerza, «contestada» se parte · ' + mov.join(' | '));
  const hn = sab('medico', 375, 3, '.heat td.hname, .heat th.hname { max-width: 132px !important; }');
  PRUEBAS.cierto(hn.some(x => /hname/.test(x)), '⚠️ discriminador · con la columna de 132 px fijos, la tabla de calor parte el nombre · ' + hn.join(' | '));
  const tr = sab('supervisor', 320, 3, '.cic-tramo { grid-template-columns: 1fr auto !important; } .cic-tr-top { grid-area: 1/1 !important; } .cic-tr-val { grid-area: 1/2 !important; }');
  PRUEBAS.cierto(tr.some(x => /cic-tr-desde/.test(x)), '⚠️ discriminador · con el valor al lado a la fuerza, el tramo parte «aeropuerto» · ' + tr.join(' | '));
  const rk = sab('medico', 320, 3, '.rank-item { grid-template-columns: 24px 1fr auto 16px !important; } .rank-item > * { grid-column: auto !important; grid-row: auto !important; }');
  PRUEBAS.cierto(rk.some(x => /rank-name/.test(x)), '⚠️ discriminador · con el valor al lado a la fuerza, el ranking parte el nombre · ' + rk.join(' | '));
  const cm = colaMed(320, 3, '.an-res-col .an-res-top { flex-wrap: nowrap !important; }').p;
  PRUEBAS.cierto(cm.some(x => /an-res-name/.test(x)), '⚠️ discriminador · con la insignia y el nombre en un renglón a la fuerza, la cola del médico parte el nombre · ' + cm.join(' | '));
});

/* La cabecera de la persona (`.hh-card`): el círculo del rol y, al lado, nombre, documento y empresa. Entra por `CTX.resetear`
   (el perfil guardado → `paintProfile`), con un nombre y una empresa largos como los de verdad («Aeroambulancias»). */
function p440kCabecera(w, n, sab) {
  let txt = null; try { txt = localStorage.getItem(K_TEXTO); } catch (e) {}
  const sinAnim = document.documentElement.classList.contains('sin-animaciones');
  const st = sab ? document.createElement('style') : null;
  try {
    CTX.resetear({ nombre: 'María Alejandra Rodríguez Fernández', empresa: 'Consorcio Aeroambulancias HELITEC de Venezuela' });
    fijarTamanoTexto(n);
    document.documentElement.classList.add('sin-animaciones');
    if (st) { st.textContent = sab; document.head.appendChild(st); }
    return PRUEBAS.enVentana(w, 812, () => {
      mostrarVista('inicio');
      void document.body.offsetWidth;
      const card = document.querySelector('.hh-card'), rango = card && card.querySelector('.hh-rango'), data = card && card.querySelector('.hh-data');
      return { hay: !!(card && p418pVisible(card)), p: card ? p440kPartidas(card) : ['sin tarjeta'],
        apilado: !!(rango && data && data.getBoundingClientRect().top >= rango.getBoundingClientRect().bottom - 1),
        desliza: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
  } finally {
    if (st) st.remove();
    if (!sinAnim) document.documentElement.classList.remove('sin-animaciones');
    CTX.resetear();
    try { localStorage.clear(); if (txt !== null) localStorage.setItem(K_TEXTO, txt); } catch (e) {}
    aplicarTamanoTexto();
  }
}
PRUEBAS.caso('🔴 K02 · la cabecera de la persona no parte el nombre, el documento ni la empresa (320 a 390, con las tres letras)', () => {
  [320, 340, 360, 375, 390].forEach(w => [1, 2, 3].forEach(n => {
    const r = p440kCabecera(w, n);
    PRUEBAS.cierto(r.hay, 'guarda: la cabecera está a la vista (' + w + ', letra ' + n + ')');
    PRUEBAS.igual(r.p, [], '🔴 a ' + w + ' px con letra ' + n + ': ninguna palabra partida en la cabecera');
    PRUEBAS.comoMucho(r.desliza, 0, '🔴 a ' + w + ' px con letra ' + n + ': la página no se desliza de costado · ' + r.desliza);
  }));
  /* Con letra Normal los datos siguen al lado del círculo: el arreglo no cambia lo que ya entraba. */
  PRUEBAS.falso(p440kCabecera(375, 1).apilado, 'a 375 con letra Normal, los datos siguen al lado del círculo');
  PRUEBAS.falso(p440kCabecera(390, 3).apilado, 'a 390 con «Muy grande», también');
  /* DISCRIMINADOR · los datos al lado del círculo a la fuerza, como antes de K02. */
  const s = p440kCabecera(360, 3, '.hh-card { flex-wrap: nowrap !important; } .hh-data { flex: 1 1 0 !important; }');
  PRUEBAS.cierto(s.p.length > 0, '⚠️ discriminador · con los datos al lado a la fuerza, a 360 con «Muy grande» la empresa se parte · ' + s.p.join(' | '));
});

/* La confirmación del alta (`setupResumenPintar`, cuando la nómina ya trae todo): etiqueta y dato en un renglón. Entra como
   P136, por `openSetup` con un perfil completo, con valores largos como los de verdad. Con letra grande, al dato le quedaban de
   0 a 38 px al lado de la etiqueta y el nombre salía letra por letra. El correo es UNA palabra sin cortes posibles: su fila no
   cuenta para las palabras (se parte a propósito: si no, se cortaría, que es lo que cerró P136) y sí para las filas cortadas. */
function p440kResumenAlta(w, n, sab) {
  const previo = Object.assign({}, localStorage);
  const emp = SETUP_LISTS.empresas, cargadas = SETUP_LISTS_LOADED, np = window.navPush;
  const st = sab ? document.createElement('style') : null;
  /* La hoja del alta entra con una transición de opacidad desde 0 que en la pestaña oculta no corre (LEEME): sin esto, nada de
     adentro está «a la vista» y la cuenta de palabras daría 0 sin medir. La guarda de abajo lo vigila. */
  const sinAnim = document.documentElement.classList.contains('sin-animaciones');
  try {
    localStorage.clear();
    fijarTamanoTexto(n);
    document.documentElement.classList.add('sin-animaciones');
    SETUP_LISTS.empresas = ['Consorcio Aeroambulancias HELITEC de Venezuela']; SETUP_LISTS_LOADED = true;
    ALTA_EN_CURSO = true;
    setProfile({ nombre: 'María Alejandra Rodríguez Fernández', cedula: '00000000',
      empresa: 'Consorcio Aeroambulancias HELITEC de Venezuela', departamento: 'Operaciones Aéreas y Mantenimiento de Flota',
      cargo: 'Coordinadora de Mantenimiento', sexo: 'Femenino', edad: '44', telefono: '04120000000', email: 'persona.de.prueba@ejemplo.com' });
    if (st) { st.textContent = sab; document.head.appendChild(st); }
    window.navPush = () => {};
    openSetup(false);
    return PRUEBAS.enVentana(w, 812, () => {
      void document.body.offsetWidth;
      const caja = document.getElementById('setupResumen');
      if (!caja) return { hay: false, filas: 0, p: ['sin resumen'], cortadas: [], abajo: 0 };
      const filas = [...caja.children];
      return { hay: p418pVisible(caja), filas: filas.length,
        p: [].concat(...filas.filter(f => f.textContent.indexOf('@') < 0).map(p440kPartidas)),
        cortadas: filas.filter(f => f.scrollWidth > f.clientWidth + 1).map(f => f.textContent.slice(0, 24)),
        abajo: filas.filter(f => { const b = f.querySelector('b'), s = f.querySelector('span');
          return b && s && s.getBoundingClientRect().top >= b.getBoundingClientRect().bottom - 1; }).length,
        desliza: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
  } finally {
    window.navPush = np;
    if (st) st.remove();
    if (!sinAnim) document.documentElement.classList.remove('sin-animaciones');
    try { ALTA_EN_CURSO = false; closeSetup(); } catch (e) {}
    SETUP_LISTS.empresas = emp; SETUP_LISTS_LOADED = cargadas;
    try { syncScrollLock(); } catch (e) {}
    try { localStorage.clear(); Object.keys(previo).forEach(k => localStorage.setItem(k, previo[k])); } catch (e) {}
    aplicarTamanoTexto();
  }
}
PRUEBAS.caso('🔴 K02 · la confirmación del alta no parte el nombre ni la empresa (320 a 390, con las tres letras)', () => {
  [320, 340, 360, 375, 390].forEach(w => [1, 2, 3].forEach(n => {
    const r = p440kResumenAlta(w, n);
    PRUEBAS.cierto(r.hay && r.filas >= 7, 'guarda: el resumen está a la vista, con sus siete filas (' + w + ', letra ' + n + ') · ' + r.filas);
    PRUEBAS.igual(r.p, [], '🔴 a ' + w + ' px con letra ' + n + ': ninguna palabra partida (fuera del correo)');
    PRUEBAS.igual(r.cortadas, [], '🔴 a ' + w + ' px con letra ' + n + ': ninguna fila cortada (P136), tampoco la del correo');
  }));
  /* Con letra Normal a 375 el resumen queda como antes: etiqueta y dato en el mismo renglón. */
  PRUEBAS.igual(p440kResumenAlta(375, 1).abajo, 0, 'a 375 con letra Normal, ningún dato baja de renglón');
  /* DISCRIMINADOR · la fila de antes: la etiqueta sin encogerse y el dato con lo que sobre, en un solo renglón. */
  const s = p440kResumenAlta(375, 3, '.setup-resumen div { flex-wrap: nowrap !important; } .setup-resumen b { flex: 0 0 auto !important; }' +
    ' .setup-resumen span { flex: 0 1 auto !important; }');
  PRUEBAS.cierto(s.p.length > 0, '⚠️ discriminador · con la fila de antes, a 375 con «Muy grande» el nombre se parte · ' + s.p.slice(0, 4).join(' | '));
});

PRUEBAS.caso('🔴 K02 · a 768 con letra Grande y «Muy grande», la actividad no parte los nombres (las cuatro columnas sólo si entran)', () => {
  if (p418pSaltea()) return;
  [2, 3].forEach(n => ['supervisor', 'medico'].forEach(v => {
    const r = p418pPanel(v, { ancho: 768, alto: 1024, nivel: n }, ovl => ({ p: p440kPartidas(ovl), filas: ovl.querySelectorAll('#movHueco .mov-it').length }));
    PRUEBAS.alMenos(r.filas, 1, 'guarda: «' + v + '» tiene filas en «Actividad reciente»');
    PRUEBAS.igual(r.p, [], '🔴 «' + v + '» a 768 con letra ' + n + ': ninguna palabra partida');
  }));
  /* Con letra Normal, a 768, siguen las cuatro columnas: el arreglo no cambia lo que ya entraba. */
  const cols = p418pPanel('supervisor', { ancho: 768, alto: 1024, nivel: 1 }, ovl => {
    const it = [...ovl.querySelectorAll('#movHueco .mov-it')].find(p418pVisible);
    return it ? getComputedStyle(it).gridTemplateColumns.split(' ').length : 0; });
  PRUEBAS.igual(cols, 4, 'a 768 con letra Normal, la fila de la actividad sigue en cuatro columnas');
  /* DISCRIMINADOR · las cuatro columnas a la fuerza, como antes de K02 (`@media (min-width: 620px)` sin mirar la letra). */
  const s = p418pPanel('supervisor', { ancho: 768, alto: 1024, nivel: 3, sabotaje:
    '.mov-it { grid-template-columns: 7.4rem minmax(9rem, auto) minmax(0, 1fr) auto !important; } .mov-who { display: contents !important; } .mov-emp { white-space: nowrap !important; }' },
    ovl => p440kPartidas(ovl));
  PRUEBAS.cierto(s.some(x => /mov-quien/.test(x)), '⚠️ discriminador · con las cuatro columnas a 768 y «Muy grande», los nombres se parten · ' + s.join(' | '));
});

/* ═════ 4 · «Muy grande» con nombres largos: nada se sale ni desliza el panel ═════════════════════ */

/* Cada persona con su test DOS veces (la copia, un día antes). Con dos valores seguidos sobre el corte, `aptNivelMetrica` da
   «alto» y la persona queda «pendiente»: recién ahí el bloque del equipo pinta «Departamento a mirar», la fila del nombre
   largo que se salía 144 px. La demo de la suite trae un test por persona y no llega a esa fila. Es una salida del servidor con
   más filas, que entra por `onDashData` (R17), no un estado armado a mano. */
function p440kDoble(p) {
  const extra = (p.registros || []).map(r => { const c = JSON.parse(JSON.stringify(r));
    if (typeof c.ts === 'number') c.ts -= 86400000;
    if (c.fecha) c.fecha = new Date(Date.parse(c.fecha + 'T12:00:00Z') - 86400000).toISOString().slice(0, 10);
    return c; });
  p.registros = (p.registros || []).concat(extra);
  return p;
}
/* Lo que se sale con «Muy grande», a 375 y con nombres largos: el desplazamiento de costado del panel, lo que pasa del borde
   de cada fila del equipo y el texto de cada insignia de estado que pasa de su caja. */
function p440kSeSale(v, opc) {
  opc = opc || {};
  return p418pPanel(v, { ancho: 375, alto: 812, nivel: 3, largo: true, sabotaje: opc.sab, visor: !!opc.visor,
    transformar: opc.doble ? p440kDoble : undefined }, ovl => {
    const ds = document.getElementById('dashScroll');
    const filas = [...ovl.querySelectorAll('.apt-eq-row')].filter(p418pVisible);
    const fuera = filas.map(rw => { const R = rw.getBoundingClientRect();
      return Math.max(0, ...[...rw.querySelectorAll('*')].filter(p418pVisible).map(x => x.getBoundingClientRect().right - R.right)); }).filter(x => x > 1);
    const ins = [...ovl.querySelectorAll('.apt-badge, .an-res-badge')].filter(p418pVisible);
    const insFuera = ins.filter(b => { const R = b.getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents(b);
      return [...rg.getClientRects()].filter(q => q.width > 0.5).some(q => q.right > R.right + 1 || q.left < R.left - 1); })
      .map(b => b.className.split(' ')[0] + ' «' + b.textContent.trim() + '»');
    return { desliza: ds.scrollWidth - ds.clientWidth, filas: filas.length, fuera: fuera.map(Math.round),
      dep: filas.some(f => f.textContent.indexOf(t('apt_dep_mirar')) >= 0), ins: ins.length, insFuera: [...new Set(insFuera)] };
  });
}
PRUEBAS.caso('🔴 K02 · con «Muy grande» y nombres largos, el panel del supervisor y el del médico no se deslizan de costado (375)', () => {
  if (p418pSaltea()) return;
  /* El supervisor, con cada test dos veces (`p440kDoble`): es el que pinta «Departamento a mirar» con el departamento largo. */
  const sup = p440kSeSale('supervisor', { doble: true });
  PRUEBAS.cierto(sup.dep, 'guarda: el bloque del equipo pinta «Departamento a mirar», la fila del nombre largo · filas ' + sup.filas);
  PRUEBAS.comoMucho(sup.desliza, 1, '🔴 supervisor: el panel no se desliza (antes, 108 px) · ' + sup.desliza);
  PRUEBAS.igual(sup.fuera, [], '🔴 supervisor: nada de la fila del equipo pasa de su borde');
  PRUEBAS.alMenos(sup.ins, 1, 'guarda: el supervisor tiene insignias de estado · ' + sup.ins);
  PRUEBAS.igual(sup.insFuera, [], '🔴 supervisor: ninguna insignia se sale de su caja (antes «Seguimiento», 12 px)');
  /* El médico por su demostración (las insignias del análisis) y por el visor del administrador (el bloque del equipo: la demo
     del médico abre en «Resumen», que no lo pinta). */
  const med = p440kSeSale('medico');
  PRUEBAS.comoMucho(med.desliza, 1, '🔴 médico: el panel no se desliza · ' + med.desliza);
  PRUEBAS.alMenos(med.ins, 1, 'guarda: el médico tiene insignias de estado · ' + med.ins);
  PRUEBAS.igual(med.insFuera, [], '🔴 médico: ninguna insignia se sale de su caja (antes «Con condiciones», 18 px)');
  const vis = p440kSeSale('medico', { visor: true });
  PRUEBAS.alMenos(vis.filas, 1, 'guarda: el visor del médico pinta el bloque del equipo · ' + vis.filas);
  PRUEBAS.comoMucho(vis.desliza, 1, '🔴 médico por el visor: el panel no se desliza · ' + vis.desliza);
  PRUEBAS.igual(vis.fuera, [], '🔴 médico por el visor: nada de la fila del equipo pasa de su borde');
  /* DISCRIMINADORES · el valor sin encogerse, como antes (`.apt-eq-v { flex-shrink: 0 }`); y las insignias sin su piso. */
  const s = p440kSeSale('supervisor', { doble: true, sab: '.apt-eq-v { flex-shrink: 0 !important; max-width: none !important; display: inline !important; }' });
  PRUEBAS.cierto(s.desliza > 1 && s.fuera.length > 0, '⚠️ discriminador · con el valor rígido, la fila se sale y el panel se desliza · ' + JSON.stringify(s));
  const SB = '.apt-badge, .an-res-badge { min-width: 0 !important; }';
  const b = p440kSeSale('supervisor', { doble: true, sab: SB }).insFuera.concat(p440kSeSale('medico', { sab: SB }).insFuera);
  PRUEBAS.cierto(b.length > 0, '⚠️ discriminador · sin el piso de su palabra más larga, alguna insignia se sale · ' + b.join(' | '));
});

/* K02 · corrección (verificador, V2 y V5) · CUANDO EL NOMBRE BAJA DE RENGLÓN, lo que va con él queda donde se lee con él: la
   cuenta de «Departamento a mirar» («· 1»), con su ÚLTIMO renglón, y la fila alineada con su etiqueta por el primero; el valor
   del ranking apilado (la tarjeta de menos de 12rem), debajo del comienzo del nombre y no contra la flecha. */
function p440kCuenta(w, n, sab) {
  return p418pPanel('supervisor', { ancho: w, alto: 812, nivel: n, largo: true, transformar: p440kDoble, sabotaje: sab }, ovl => {
    const fila = [...ovl.querySelectorAll('.apt-eq-row')].filter(p418pVisible).find(f => f.textContent.indexOf(t('apt_dep_mirar')) >= 0);
    const v = fila && fila.querySelector('.apt-eq-v'), sm = v && v.querySelector('small'), k = fila && fila.querySelector('.apt-eq-k');
    const txt = v ? [...v.childNodes].filter(x => x.nodeType === 3 && x.textContent.trim()) : [];
    if (!sm || !k || !txt.length) return { hay: false };
    const rects = rg => [...rg.getClientRects()].filter(q => q.width > 0.5);
    const rn = document.createRange(); rn.setStart(txt[0], 0); rn.setEnd(txt[txt.length - 1], txt[txt.length - 1].length);
    const fondos = [...new Set(rects(rn).map(q => Math.round(q.bottom)))].sort((a, b) => a - b);
    const rk = document.createRange(); rk.selectNodeContents(k);
    const rs = document.createRange(); rs.selectNodeContents(sm);
    return { hay: true, renglones: fondos.length, primero: fondos[0], ultimo: fondos[fondos.length - 1],
      cuenta: Math.round(rects(rs)[0].bottom), etiqueta: Math.round(rects(rk)[0].bottom) };
  });
}
function p440kRanking(w, n, sab) {
  return p418pPanel('medico', { ancho: w, alto: 812, nivel: n, largo: true, sabotaje: sab }, ovl => {
    const it = [...ovl.querySelectorAll('.rank-item')].find(p418pVisible); if (!it) return { hay: false };
    const val = it.querySelector('.rank-val'), nom = it.querySelector('.rank-name');
    const tinta = e => { const rg = document.createRange(); rg.selectNodeContents(e); const q = [...rg.getClientRects()].filter(x => x.width > 0.5)[0]; return q ? Math.round(q.left) : null; };
    return { hay: true, apilado: val.getBoundingClientRect().top >= nom.getBoundingClientRect().bottom - 1, val: tinta(val), nom: tinta(nom) };
  });
}
PRUEBAS.caso('🔴 K02 · corrección · cuando el nombre baja de renglón, la cuenta va con su último renglón y el valor del ranking, debajo de su comienzo', () => {
  if (p418pSaltea()) return;
  [[320, 3], [320, 2], [360, 3], [375, 3], [375, 2], [390, 3], [375, 1], [1366, 1]].forEach(([w, n]) => {
    const r = p440kCuenta(w, n);
    const d = 'a ' + w + ' px con letra ' + n;
    PRUEBAS.cierto(r.hay, 'guarda: el bloque del equipo pinta «Departamento a mirar» con su cuenta (' + d + ')');
    if (!r.hay) return;
    PRUEBAS.alMenos(r.renglones, 2, 'guarda: ' + d + ' el departamento largo va en dos renglones o más · ' + r.renglones);
    PRUEBAS.comoMucho(Math.abs(r.cuenta - r.ultimo), 2, '🔴 ' + d + ': la cuenta va con el último renglón del nombre (antes, con el primero) · ' + JSON.stringify(r));
    PRUEBAS.comoMucho(Math.abs(r.etiqueta - r.primero), 2, '🔴 ' + d + ': y la etiqueta sigue con el primero, como antes · ' + JSON.stringify(r));
  });
  [[320, 3], [320, 2]].forEach(([w, n]) => {
    const r = p440kRanking(w, n);
    PRUEBAS.cierto(r.hay && r.apilado, 'guarda: a ' + w + ' con letra ' + n + ' el ranking del médico apila el valor debajo del nombre');
    if (!r.hay) return;
    PRUEBAS.comoMucho(Math.abs(r.val - r.nom), 2, '🔴 a ' + w + ' con letra ' + n + ': el valor empieza donde el nombre (antes, contra la flecha) · ' + JSON.stringify(r));
  });
  const ctl = p440kRanking(375, 1);
  PRUEBAS.cierto(ctl.hay && !ctl.apilado && ctl.val > ctl.nom + 40, 'con letra Normal a 375, el valor sigue al lado del nombre, como antes · ' + JSON.stringify(ctl));
  /* DISCRIMINADORES · la cuenta alineada como antes (`baseline`) y con `last baseline`, que baja la etiqueta al último renglón;
     el valor apilado alineado a la derecha, como lo dejaba la regla de afuera. */
  const b = p440kCuenta(320, 3, '.apt-eq-v { align-items: baseline !important; }');
  PRUEBAS.cierto(b.hay && Math.abs(b.cuenta - b.ultimo) > 2, '⚠️ discriminador · con `baseline`, la cuenta va con el primer renglón · ' + JSON.stringify(b));
  const lb = p440kCuenta(320, 3, '.apt-eq-v { align-items: last baseline !important; }');
  PRUEBAS.cierto(lb.hay && Math.abs(lb.etiqueta - lb.primero) > 2, '⚠️ discriminador · con `last baseline`, la etiqueta baja al último renglón del nombre · ' + JSON.stringify(lb));
  const rk = p440kRanking(320, 3, '.rank-item .rank-val { text-align: right !important; }');
  PRUEBAS.cierto(rk.hay && rk.val > rk.nom + 20, '⚠️ discriminador · con el valor a la derecha, queda contra la flecha · ' + JSON.stringify(rk));
});

/* ═════ 5 · La hoja abre arriba ════════════════════════════════════════════════════════════════ */

/* K02 · corrección (verificador, V1) · ¿SE VE lo que tiene el foco? Geometría propia y no la de `ovFocoSeVe`, que es lo que
   se prueba: la caja entera adentro de la ventana y de cada ancestro que recorta, y el punto del medio es suyo. */
function p440kSeVe(el) {
  if (!el || el === document.body || el === document.documentElement) return false;
  const r = el.getBoundingClientRect();
  if (!(r.width > 0 && r.height > 0)) return false;
  if (r.top < -1 || r.left < -1 || r.bottom > innerHeight + 1 || r.right > innerWidth + 1) return false;
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const cs = getComputedStyle(p);
    if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
    const q = p.getBoundingClientRect();
    if (r.top < q.top - 1 || r.bottom > q.bottom + 1 || r.left < q.left - 1 || r.right > q.right + 1) return false;
  }
  const c = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return !!c && (c === el || el.contains(c));
}
/* Tab y Shift+Tab con el evento que escucha la trampa (`keydown` en el documento → `ovFocoTab`). Un evento sintético no mueve
   el foco por su cuenta: lo que cambie, lo cambió la trampa. */
function p440kTecla(shift) {
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: !!shift, bubbles: true, cancelable: true }));
}
/* Abre el test de reacción por su camino (`openPVT`): adónde fue el foco y si se ve, y Tab y Shift+Tab desde ahí. Después lo
   desplaza, lo cierra y lo vuelve a abrir. */
function p440kPvt(w, h, nivel) {
  return p440kVentana(w, h, () => p440kConLetra(nivel, async () => {
    const it = p440kItemPvt(); if (!it) return null;
    const ov = document.getElementById('pvtOverlay'), sh = ov.querySelector('.sheet');
    openPVT(it); await p440kTic();
    const h2 = [...sh.querySelectorAll('h2')].find(p418pVisible), sr = sh.getBoundingClientRect(), hr = h2 ? h2.getBoundingClientRect() : null;
    const enf = ovFocoEnfocables(ov), a = document.activeElement;
    const quien = e => e === enf[0] ? 'primero' : e === enf[enf.length - 1] ? 'ultimo' : e === h2 ? 'titulo' : e ? (e.id || e.tagName) : 'nada';
    const abre = { top: Math.round(sh.scrollTop), hay: sh.scrollHeight - sh.clientHeight,
      titulo: !!(hr && hr.top >= Math.max(0, sr.top) - 1 && hr.bottom <= Math.min(innerHeight, sr.bottom) + 1),
      primeroSeVe: p440kSeVe(enf[0]), foco: quien(a), seVe: p440kSeVe(a), dentro: ov.contains(a),
      parada: enf.indexOf(a) >= 0, tabIndex: a ? a.tabIndex : null };
    p440kTecla(false);
    const tab = { foco: quien(document.activeElement), seVe: p440kSeVe(document.activeElement) };
    sh.scrollTop = 0; if (a) a.focus({ preventScroll: true });
    p440kTecla(true);
    const shiftTab = { foco: quien(document.activeElement) };
    sh.scrollTop = 120; const puesto = Math.round(sh.scrollTop);
    closePVT(); await p440kTic();
    openPVT(it); await p440kTic();
    const reabre = { top: Math.round(sh.scrollTop), puesto: puesto };
    closePVT(); await p440kTic();
    return { abre: abre, tab: tab, shiftTab: shiftTab, reabre: reabre };
  }));
}
/* La trampa con el foco en algo que no es parada y queda DESPUÉS del último control (un título al pie): ahí era Tab el que
   salía de la hoja. Ninguna hoja de hoy lo tiene, así que se agrega un párrafo con `tabindex="-1"` al pie de la del test, se
   le da el foco y se saca en el `finally`. Prueba la trampa sola, no una pantalla. */
function p440kPvtPie() {
  return p440kVentana(375, 812, () => p440kConLetra(1, async () => {
    const it = p440kItemPvt(); if (!it) return null;
    const ov = document.getElementById('pvtOverlay'), sh = ov.querySelector('.sheet');
    const pie = document.createElement('p'); pie.tabIndex = -1; pie.textContent = '·';
    try {
      openPVT(it); await p440kTic();
      sh.appendChild(pie);
      const enf = ovFocoEnfocables(ov);
      pie.focus({ preventScroll: true }); p440kTecla(false);
      const tab = document.activeElement === enf[0];
      pie.focus({ preventScroll: true }); p440kTecla(true);
      const shiftTab = document.activeElement === enf[enf.length - 1];
      return { tab: tab, shiftTab: shiftTab };
    } finally {
      pie.remove();
      try { closePVT(); } catch (e) {}
      await p440kTic();
    }
  }));
}
const P440K_TAPA = "try { [ov].concat([...ov.querySelectorAll('*')]).forEach(el => { if (el.scrollTop > 0) el.scrollTop = 0; }); } catch(e){}";
/* Las dos piezas de la decisión de `ovFocoAbrir`, para los discriminadores: «si no se ve, el título» y «sin mover nada». */
const P440K_SI_SE_VE = "try { if (!ovFocoSeVe(primero, ov)) destino = ovFocoTitulo(ov, primero); } catch(e){ destino = primero; }";
const P440K_SIN_MOVER = 'destino.focus({ preventScroll: true })';
PRUEBAS.caso('🔴 K02 · el test de reacción abre ARRIBA, también al reabrirlo, con el foco donde SE VE: su primer control o, si ése no se ve, el título (360 a 1366)', () => (async () => {
  /* Las pantallas del verificador (V1): con letra Normal, a 375×812, 360×780 y 375×667 la casilla «No volver a mostrar» —el
     primer control— queda debajo del borde de la hoja, y el foco quedaba ahí sin verse (Espacio la marcaba). A 390×844 se ve:
     es el control, donde el foco sigue en la casilla como antes. Con «Muy grande», queda debajo en todas. */
  const CONFS = [[375, 812, 1, false], [360, 780, 1, false], [375, 667, 1, false], [390, 844, 1, true], [375, 812, 3, false], [1366, 768, 3, false]];
  for (const [w, h, n, seVe] of CONFS) {
    const r = await p440kPvt(w, h, n);
    if (!r) { PRUEBAS.cierto(false, 'guarda: el perfil de prueba tiene el test de reacción en sus secciones'); return; }
    const d = 'a ' + w + '×' + h + ' con letra ' + n;
    PRUEBAS.alMenos(r.abre.hay, n === 3 ? 100 : 0, 'guarda: ' + d + ' la hoja tiene para desplazarse · ' + r.abre.hay);
    PRUEBAS.igual(r.abre.primeroSeVe, seVe, 'guarda: ' + d + ', la casilla del pie ' + (seVe ? 'se ve' : 'queda fuera de la vista') + ' al abrir');
    PRUEBAS.igual(r.abre.top, 0, '🔴 ' + d + ': abre arriba (antes, 189 a 375 Normal y 837 con «Muy grande»)');
    PRUEBAS.cierto(r.abre.titulo, '🔴 y el título se ve');
    PRUEBAS.cierto(r.abre.dentro && r.abre.seVe, '🔴 ' + d + ': el foco queda adentro de la hoja y SE VE (antes, en la casilla fuera de la vista) · ' + r.abre.foco);
    PRUEBAS.igual(r.abre.foco, seVe ? 'primero' : 'titulo', '🔴 ' + d + ': en el primer control si se ve, como antes; si no, en el título');
    if (r.abre.foco === 'titulo') {
      PRUEBAS.igual(r.abre.tabIndex, -1, '🔴 el título toma el foco sin ser una parada de Tab (`tabindex="-1"`)');
      PRUEBAS.cierto(!r.abre.parada, '🔴 y la trampa no lo cuenta entre sus paradas (`ovFocoEnfocables`)');
    }
    PRUEBAS.igual(r.tab.foco, 'primero', '🔴 ' + d + ': Tab lleva al primer control, la casilla');
    PRUEBAS.cierto(r.tab.seVe, '🔴 y la trae a la vista');
    PRUEBAS.igual(r.shiftTab.foco, 'ultimo', '🔴 ' + d + ': Shift+Tab va al último control, sin salir de la hoja');
    PRUEBAS.alMenos(r.reabre.puesto, 1, 'guarda: la hoja se había desplazado antes de cerrarla · ' + r.reabre.puesto);
    PRUEBAS.igual(r.reabre.top, 0, '🔴 ' + d + ': al reabrirla vuelve arriba (antes, donde había quedado)');
  }
  const pie = await p440kPvtPie();
  PRUEBAS.cierto(!!pie && pie.tab, '🔴 con el foco en algo que no es parada, al pie de la hoja, Tab vuelve al primer control y no sale de la hoja');
  PRUEBAS.cierto(!!pie && pie.shiftTab, '🔴 y Shift+Tab va al último');
  /* DISCRIMINADORES · `ovFocoAbrir` y `ovFocoTab` con una pieza menos por vez. */
  try {   // el defecto de V1: el foco al primer control aunque no se vea
    p386Sabotear('ovFocoAbrir', [[P440K_SI_SE_VE, '']]);
    const s = await p440kPvt(375, 812, 1);
    PRUEBAS.cierto(s.abre.foco === 'primero' && !s.abre.seVe, '⚠️ discriminador · sin mirar si se ve, a 375×812 con Normal el foco queda en la casilla, fuera de la vista · ' + JSON.stringify(s.abre));
  } finally { p386Volver(); }
  try {   // lo de antes de K02: el foco al primer control, desplazando
    p386Sabotear('ovFocoAbrir', [[P440K_SI_SE_VE, ''], [P440K_SIN_MOVER, 'destino.focus()']]);
    const s = await p440kPvt(375, 812, 3);
    PRUEBAS.alMenos(s.abre.top, 100, '⚠️ discriminador · con el foco que desplaza, abre corrida · ' + s.abre.top);
  } finally { p386Volver(); }
  try {
    p386Sabotear('ovFocoAbrir', [[P440K_TAPA, '']]);
    const s = await p440kPvt(375, 812, 3);
    PRUEBAS.alMenos(s.reabre.top, 100, '⚠️ discriminador · sin volver a cero, reabre donde quedó · ' + s.reabre.top);
  } finally { p386Volver(); }
  try {   // la trampa sin la rama del título: Tab y Shift+Tab no hacen nada (con el teclado de verdad, Shift+Tab salía)
    p386Sabotear('ovFocoTab', [['(primero.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_PRECEDING) ||', 'false ||']]);
    const s = await p440kPvt(375, 812, 1);
    PRUEBAS.cierto(s.tab.foco !== 'primero' && s.shiftTab.foco !== 'ultimo', '⚠️ discriminador · sin la rama del título, Tab y Shift+Tab se quedan en el título · ' + JSON.stringify([s.tab, s.shiftTab]));
  } finally { p386Volver(); }
  try {   // y sin la rama del pie
    p386Sabotear('ovFocoTab', [['(ultimo.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING)', 'false']]);
    const s = await p440kPvtPie();
    PRUEBAS.cierto(!!s && !s.tab, '⚠️ discriminador · sin la rama del pie, Tab desde el pie no vuelve al primer control · ' + JSON.stringify(s));
  } finally { p386Volver(); }
})());

/* R24 · todas las capas `.overlay` pasan por el mismo observador. Se abre cada una por su clase (lo que hace cada apertura),
   se desplaza lo que desplaza, se cierra y se reabre: nada queda corrido. Las familias que tienen algo para desplazar con
   «Muy grande» a 375 son la hoja común (`.sheet`: alta, login, ajustes del texto), la del test de reacción y el carrusel. */
function p440kTodasLasCapas(w, h, nivel) {
  return p440kVentana(w || 375, h || 812, () => p440kConLetra(nivel === undefined ? 3 : nivel, async () => {
    const res = [];
    for (const ov of document.querySelectorAll('.overlay')) {
      document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show')); await p440kTic();
      ov.classList.add('show'); await p440kTic();
      const scr = [ov, ...ov.querySelectorAll('*')].filter(e => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 2);
      scr.forEach(e => { e.scrollTop = 200; });
      const puestos = scr.filter(e => e.scrollTop > 0).length;
      ov.classList.remove('show'); await p440kTic();
      ov.classList.add('show'); await p440kTic();
      res.push({ id: ov.id, puestos: puestos, corridos: scr.filter(e => e.scrollTop > 0).map(e => (e.id || String(e.className).split(' ')[0]) + ' ' + Math.round(e.scrollTop)),
        foco: ov.contains(document.activeElement), focoSeVe: p440kSeVe(document.activeElement) });
      ov.classList.remove('show'); await p440kTic();
    }
    return res;
  }));
}
PRUEBAS.caso('🔴 K02 · R24 · ninguna de las capas reabre corrida, y el foco entra en cada una (375, «Muy grande»)', () => (async () => {
  const r = await p440kTodasLasCapas();
  PRUEBAS.alMenos(r.length, 25, 'guarda: el inventario tiene las capas de la app · ' + r.length);
  const medidas = r.filter(x => x.puestos > 0);
  PRUEBAS.alMenos(medidas.length, 3, 'guarda: al menos tres capas tenían algo para desplazar · ' + medidas.map(x => x.id).join(', '));
  r.forEach(x => {
    PRUEBAS.igual(x.corridos, [], '🔴 «' + x.id + '» reabre arriba');
    PRUEBAS.cierto(x.foco, '🔴 el foco entra en «' + x.id + '»');
  });
  /* DISCRIMINADOR · sin volver a cero en `ovFocoAbrir`, las mismas capas reabren donde quedaron. */
  try {
    p386Sabotear('ovFocoAbrir', [[P440K_TAPA, '']]);
    const s = await p440kTodasLasCapas();
    PRUEBAS.alMenos(s.filter(x => x.corridos.length).length, 3, '⚠️ discriminador · sin la vuelta a cero, reabren corridas · ' +
      s.filter(x => x.corridos.length).map(x => x.id).join(', '));
  } finally { p386Volver(); }
})());
PRUEBAS.caso('🔴 K02 · corrección · R24 · cada capa abre con el foco donde se ve (375×812 y 360×780 con letra Normal; 375×812 con «Muy grande»)', () => (async () => {
  /* El mismo inventario, por clase: lo que cambió en `ovFocoAbrir` (el título cuando el primer control no se ve) vale para
     todas las capas. Medido antes de corregir: sólo el test de reacción abría con el foco fuera de la vista. */
  for (const [w, h, n] of [[375, 812, 1], [360, 780, 1], [375, 812, 3]]) {
    const r = await p440kTodasLasCapas(w, h, n);
    PRUEBAS.alMenos(r.length, 25, 'guarda: el inventario tiene las capas de la app · ' + r.length);
    PRUEBAS.igual(r.filter(x => !x.foco).map(x => x.id), [], '🔴 a ' + w + '×' + h + ' con letra ' + n + ': el foco entra en todas');
    PRUEBAS.igual(r.filter(x => !x.focoSeVe).map(x => x.id), [], '🔴 a ' + w + '×' + h + ' con letra ' + n + ': ninguna abre con el foco fuera de la vista');
  }
  /* DISCRIMINADOR · sin mirar si se ve, el test de reacción vuelve a abrir con el foco en la casilla del pie. */
  try {
    p386Sabotear('ovFocoAbrir', [[P440K_SI_SE_VE, '']]);
    const s = await p440kTodasLasCapas(375, 812, 1);
    PRUEBAS.cierto(s.some(x => x.id === 'pvtOverlay' && !x.focoSeVe), '⚠️ discriminador · sin mirar si se ve, el test de reacción abre con el foco fuera de la vista · ' +
      s.filter(x => !x.focoSeVe).map(x => x.id).join(', '));
  } finally { p386Volver(); }
})());

/* ═════ 6 · La × del filtro ════════════════════════════════════════════════════════════════════ */

/* El filtro por persona, por `dashGoPerson` (lo que hace tocar un nombre), y la × que lo quita. */
function p440kChip(nivel, sab) {
  return p418pPanel('supervisor', { ancho: 375, alto: 812, nivel: nivel, sabotaje: sab }, ovl => {
    const nombre = (DASH.registros || []).map(x => x.persona).find(Boolean);
    dashGoPerson(nombre); void document.body.offsetWidth;
    const x = [...ovl.querySelectorAll('.ctx-chip .ctx-x')].find(p418pVisible);
    if (!x) return { nombre: nombre, hay: false };
    x.scrollIntoView({ block: 'center' });
    const r = x.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    /* El toque: cuatro puntos a 21 px del centro (un cuadrado de 42 que cae adentro de los 44). `elementFromPoint` le
       atribuye al botón lo que cae en su `::after`. */
    const toca = [[cx - 21, cy], [cx + 21, cy], [cx, cy - 21], [cx, cy + 21]].map(([a, b]) => { const e = document.elementFromPoint(a, b); return !!e && (e === x || x.contains(e)); });
    const out = { nombre: nombre, hay: true, tag: x.tagName, tab: x.tabIndex, etiqueta: x.getAttribute('aria-label') || '', w: r.width, toca: toca };
    x.click(); void document.body.offsetWidth;
    out.quitado = !DASH.f.per && ![...ovl.querySelectorAll('.ctx-chip .ctx-x')].some(p418pVisible);
    return out;
  });
}
PRUEBAS.caso('🔴 K02 · la × de un filtro es un botón con nombre, se alcanza con el teclado y su toque mide 44 px (Normal y «Muy grande»)', () => {
  if (p418pSaltea()) return;
  [1, 3].forEach(n => {
    const r = p440kChip(n);
    PRUEBAS.cierto(r.hay, 'guarda: el filtro por persona pinta su chip con la × · ' + r.nombre);
    if (!r.hay) return;
    PRUEBAS.igual(r.tag, 'BUTTON', '🔴 es un botón (antes, un <b> con onclick)');
    PRUEBAS.igual(r.tab, 0, '🔴 entra en el orden del teclado');
    PRUEBAS.cierto(/Quitar filtro/.test(r.etiqueta) && r.etiqueta.indexOf(r.nombre) >= 0, '🔴 dice qué quita: «' + r.etiqueta + '»');
    PRUEBAS.igual(r.toca, [true, true, true, true], '🔴 con letra ' + n + ', el toque llega a 21 px del centro en las cuatro direcciones (antes, 11×17 px)');
    PRUEBAS.cierto(r.quitado, 'y tocarla quita el filtro, como antes (`dashClear`)');
  });
  /* DISCRIMINADOR · sin el área de toque agrandada, a 21 px del centro ya no se toca. */
  const s = p440kChip(1, '.ctx-x::after { inset: 0 !important; }');
  PRUEBAS.cierto(s.hay && s.toca.some(t => !t), '⚠️ discriminador · sin el `::after`, el toque se achica al dibujo · ' + JSON.stringify(s.toca));
});

/* K02 · corrección (verificador, V3 y V4) · LA ZONA DE CADA × ES SUYA SOLA. Cada × agranda su toque a 44 px con un `::after`
   transparente que sale de su chip. La zona es la caja de la × más lo que sale el `::after`, y se compara con la caja de cada
   OTRO chip, la de cada control de alrededor y la zona de cada otra ×: si se tocan, el dedo que apunta al borde de un chip
   quita el filtro de al lado (y en un cruce, el de la × que el navegador pinte arriba). Todas las cajas se toman en el mismo
   momento, sin desplazar en el medio; el toque a 21 px del centro, después, × por ×.
   ⚠️ De cada chip y cada control cuenta lo que SE VE: su caja recortada por cada ancestro que recorta. Los menús de «Menú y
   filtros» viven en un panel cerrado (`.dfm-panel-inner`, alto 0 y `overflow: hidden`) que cae encima del contexto: su caja
   entera lo tocaba, y el dedo no los alcanza (medido: en ese punto, el navegador da la ×). */
function p440kZonasX(ovl, selX, selChip) {
  const xs = [...ovl.querySelectorAll(selX)].filter(p418pVisible);
  if (!xs.length) return { n: 0, filas: 0, min: 0, invade: [], cruza: [], toca: [] };
  xs[0].scrollIntoView({ block: 'center' }); void document.body.offsetWidth;
  const caja = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
  const seVe = e => { let b = caja(e);
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
      const cs = getComputedStyle(p); if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
      const q = caja(p); b = { l: Math.max(b.l, q.l), t: Math.max(b.t, q.t), r: Math.min(b.r, q.r), b: Math.min(b.b, q.b) };
      if (b.r - b.l <= 0.05 || b.b - b.t <= 0.05) return null;
    }
    return b; };
  const zona = x => { const c = caja(x), s = getComputedStyle(x, '::after');
    if (s.content === 'none' || s.position !== 'absolute') return c;
    return { l: c.l + parseFloat(s.left), t: c.t + parseFloat(s.top), r: c.r - parseFloat(s.right), b: c.b - parseFloat(s.bottom) }; };
  const pisa = (a, b) => !!a && !!b && Math.min(a.r, b.r) - Math.max(a.l, b.l) > 0.05 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 0.05;
  const chips = [...ovl.querySelectorAll(selChip)].filter(p418pVisible);
  const controles = [...ovl.querySelectorAll('button, a[href], input, select, textarea, [onclick], [tabindex]:not([tabindex="-1"])')]
    .filter(c => p418pVisible(c) && !chips.some(ch => ch.contains(c)));
  const zs = xs.map(zona), cc = chips.map(seVe), kc = controles.map(seVe);
  const nom = e => (e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 24);
  const out = { n: xs.length, filas: new Set(xs.map(x => Math.round(caja(x).t))).size,
    min: Math.min(...xs.map(x => { const q = x.getBoundingClientRect(); return Math.min(q.width, q.height); })), invade: [], cruza: [], toca: [] };
  xs.forEach((x, i) => {
    const propio = x.closest(selChip);
    chips.forEach((c, j) => { if (c !== propio && pisa(zs[i], cc[j])) out.invade.push('«' + nom(propio) + '» → chip «' + nom(c) + '»'); });
    controles.forEach((c, j) => { if (!c.contains(x) && pisa(zs[i], kc[j])) out.invade.push('«' + nom(propio) + '» → ' + p418pNombre(c)); });
    xs.forEach((y, j) => { if (j > i && pisa(zs[i], zs[j])) out.cruza.push('«' + nom(propio) + '» ↔ «' + nom(y.closest(selChip)) + '»'); });
  });
  xs.forEach(x => {
    x.scrollIntoView({ block: 'center' }); void document.body.offsetWidth;
    const r = x.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    out.toca.push([[cx - 21, cy], [cx + 21, cy], [cx, cy - 21], [cx, cy + 21]].every(([a, b]) => { const e = document.elementFromPoint(a, b); return !!e && (e === x || x.contains(e)); }));
  });
  return out;
}
/* Los filtros del contexto por su camino: los menús de departamento, persona y nivel (`dashFilterChange`), cada uno con su valor
   más largo. La demostración no trae operaciones: el menú de operación no existe. */
function p440kPonerFiltros() {
  [['dashDep', 'dep'], ['dashPer', 'per'], ['dashNivel', 'nivel']].forEach(([id, k]) => {
    const s = document.getElementById(id); if (!s) return;
    const o = [...s.options].filter(x => x.value).sort((a, b) => b.value.length - a.value.length)[0];
    if (o) { s.value = o.value; dashFilterChange(k); }
  });
  void document.body.offsetWidth;
}
function p440kZonasCtx(w, n, largo, sab) {
  return p418pPanel('supervisor', { ancho: w, alto: 812, nivel: n, largo: largo, sabotaje: sab }, ovl => {
    p440kPonerFiltros();
    return p440kZonasX(ovl, '.ctx-chip .ctx-x', '.ctx-chip');
  });
}
/* «Estado por persona» con sus dos chips, por su camino: el contador de un estado (`aptSetFiltro`, el de rótulo más largo) y
   «con indicación» (`aptToggleSoloAnot`). */
function p440kZonasApt(w, n, sab) {
  return p418pPanel('supervisor', { ancho: w, alto: 812, nivel: n, sabotaje: sab }, ovl => {
    aptSetFiltro('medico'); aptToggleSoloAnot(); void document.body.offsetWidth;
    return p440kZonasX(ovl, '.apt-filtro-x', '.apt-filtro-chip');
  });
}
PRUEBAS.caso('🔴 K02 · corrección · la zona de 44 px de cada × no pisa el chip de al lado, ni otro control, ni la zona de otra × (las cuatro letras, 320 a 1366)', () => {
  if (p418pSaltea()) return;
  /* El contexto (`.ctx-x`): con «Pequeño», 2 px del chip siguiente eran de la × de antes; con los chips en renglones, también el
     de arriba y el de abajo, ya con letra Normal. */
  let vistos = 0, partidos = 0;
  const ctx = (w, n, largo) => {
    const r = p440kZonasCtx(w, n, largo);
    const d = 'el contexto con nombres ' + (largo ? 'largos' : 'cortos') + ', a ' + w + ' px con letra ' + n;
    PRUEBAS.alMenos(r.n, 3, 'guarda: ' + d + ' tiene sus tres × (departamento, persona y nivel) · ' + r.n);
    vistos++; if (r.filas > 1) partidos++;
    PRUEBAS.igual(r.invade, [], '🔴 ' + d + ': ninguna zona pisa otro chip ni otro control');
    PRUEBAS.igual(r.cruza, [], '🔴 ' + d + ': ninguna zona cruza la de otra ×');
    PRUEBAS.igual(r.toca, r.toca.map(() => true), '🔴 ' + d + ': el toque de cada × llega a 21 px de su centro');
  };
  [false, true].forEach(largo => { [320, 375].forEach(w => [0, 1, 2, 3].forEach(n => ctx(w, n, largo))); [0, 1, 3].forEach(n => ctx(768, n, largo)); });
  [0, 1].forEach(n => ctx(1366, n, false));
  PRUEBAS.alMenos(partidos, 4, 'guarda: en varias pantallas las × van en dos renglones o más, donde se pisaban de arriba abajo · ' + partidos + ' de ' + vistos);
  /* R24 · la otra familia de «Quitar filtro» del panel: la × de «Estado por persona» (`.apt-filtro-x`), con sus dos chips. */
  [[320, [0, 1, 2, 3]], [375, [0, 1, 3]], [768, [0, 1]]].forEach(([w, ns]) => ns.forEach(n => {
    const r = p440kZonasApt(w, n);
    const d = '«Estado por persona» a ' + w + ' px con letra ' + n;
    PRUEBAS.igual(r.n, 2, 'guarda: ' + d + ' tiene sus dos chips con ×');
    PRUEBAS.alMenos(r.min, 19.5, '🔴 ' + d + ': la × se dibuja entera, 20 px (con «Muy grande» a 320, el chip la aplastaba a 12) · ' + r.min);
    PRUEBAS.igual(r.invade, [], '🔴 ' + d + ': ninguna zona pisa el otro chip ni otro control');
    PRUEBAS.igual(r.cruza, [], '🔴 ' + d + ': las dos zonas no se cruzan');
    PRUEBAS.igual(r.toca, [true, true], '🔴 ' + d + ': el toque llega a 21 px del centro (antes, los 20 px del dibujo)');
  }));
  /* DISCRIMINADORES · el espacio de antes entre los chips, la zona del tamaño del dibujo y la × que se encoge. */
  const s0 = p440kZonasCtx(375, 0, false, '.ctx-chips { gap: .35rem !important; }');
  PRUEBAS.cierto(s0.invade.length > 0, '⚠️ discriminador · con el espacio de antes y letra «Pequeño», la zona pisa el chip de al lado · ' + s0.invade.join(' | '));
  const s1 = p440kZonasCtx(320, 1, true, '.ctx-chips { gap: .35rem !important; }');
  PRUEBAS.cierto(s1.invade.length + s1.cruza.length > 0, '⚠️ discriminador · con el espacio de antes, letra Normal y los chips en renglones, las zonas se pisan · ' + s1.invade.concat(s1.cruza).join(' | '));
  const s2 = p440kZonasApt(320, 1, '.apt-chips-row { gap: .5rem !important; }');
  PRUEBAS.cierto(s2.invade.length + s2.cruza.length > 0, '⚠️ discriminador · «Estado por persona» con el espacio de antes: las zonas se pisan · ' + s2.invade.concat(s2.cruza).join(' | '));
  const s3 = p440kZonasApt(375, 1, '.apt-filtro-x::after { content: none !important; }');
  PRUEBAS.cierto(s3.toca.some(x => !x), '⚠️ discriminador · sin el `::after`, el toque se achica al dibujo · ' + JSON.stringify(s3.toca));
  const s4 = p440kZonasApt(320, 3, '.apt-filtro-x { flex-shrink: 1 !important; }');
  PRUEBAS.cierto(s4.min < 19.5, '⚠️ discriminador · con la × que se encoge, a 320 con «Muy grande» se aplasta · ' + s4.min);
});

/* ═════ 7 · Los glifos del semáforo ════════════════════════════════════════════════════════════ */

function p440kGlifos(tema, nivel, sab) {
  return PRUEBAS.enTema(tema, () => p418pPanel('supervisor', { ancho: 375, alto: 812, nivel: nivel, sabotaje: sab }, ovl =>
    ['apt-ok', 'apt-medio', 'apt-alto'].map(k => {
      const i = [...ovl.querySelectorAll('.apt-box.' + k + ' i')].find(p418pVisible); if (!i) return { k: k, hay: false };
      const r = i.getBoundingClientRect();
      return { k: k, hay: true, w: +r.width.toFixed(1), h: +r.height.toFixed(1), fs: parseFloat(getComputedStyle(i, '::before').fontSize),
               c: p440kContraste(i, '::before') };
    })));
}
PRUEBAS.caso('🔴 K02 · los glifos del semáforo (✓ ! ✕) van en un cuadrito de 16 px o más, a 12 px o más, en los dos temas', () => {
  if (p418pSaltea()) return;
  ['claro', 'oscuro'].forEach(tema => [0, 1, 3].forEach(n => {
    const g = p440kGlifos(tema, n);
    PRUEBAS.cierto(g.some(x => x.hay), 'guarda: hay cuadritos del semáforo en el panel («' + tema + '», letra ' + n + ')');
    g.filter(x => x.hay).forEach(x => {
      PRUEBAS.alMenos(Math.min(x.w, x.h), 15.9, '🔴 «' + tema + '», letra ' + n + ', ' + x.k + ': el cuadrito mide 16 px o más (antes, 12 fijos) · ' + x.w + '×' + x.h);
      PRUEBAS.alMenos(x.fs, 11.95, '🔴 y el glifo, 12 px o más (antes, de 7,5 a 9,9) · ' + x.fs);
      PRUEBAS.alMenos(x.c, 3, '🔴 y se distingue de su fondo (3:1, un gráfico) · ' + x.c);
    });
  }));
  /* El cuadrito crece con la letra: con «Muy grande» es más grande que con la Normal. */
  const n1 = p440kGlifos('claro', 1).find(x => x.hay), n3 = p440kGlifos('claro', 3).find(x => x.hay);
  PRUEBAS.cierto(n1 && n3 && n3.w > n1.w + 2, 'el cuadrito crece con la letra · ' + (n1 && n1.w) + ' → ' + (n3 && n3.w));
  /* DISCRIMINADOR · el cuadrito de 12 px fijos y el glifo a .62rem, como antes. */
  const s = p440kGlifos('claro', 1, '.apt-box i { width: 12px !important; height: 12px !important; font-size: .62rem !important; }');
  PRUEBAS.cierto(s.some(x => x.hay && (x.w < 15.9 || x.fs < 11.95)), '⚠️ discriminador · con el cuadrito de antes, no llega · ' + JSON.stringify(s));
});
