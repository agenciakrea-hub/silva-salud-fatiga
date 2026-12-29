
PRUEBAS.grupo('T3 · textos que se cortan y no se desplazan');

/* Antes de escribir el mecanismo, se MIDIÓ el panel real (splashVerDemo + demo de supervisor) a
   varios anchos, con el mismo script que usa el auditor. Sólo aparecieron TRES cortes de verdad,
   no cuatro: `#dashScope` (el nombre de la empresa/alcance arriba del panel — coincide con el
   "Empresa Demo · ejemplo" del plan, 140/203 acá contra 137/203 del plan), `#dashUpdated` ("toca ↻
   para actualizar") y `.inf-prev` (el título del informe ejecutivo colapsado — 265/333 acá contra
   280/333 del plan; la diferencia entre las dos medidas es de ancho de pantalla, no del texto).
   No se inventó un cuarto lugar para completar el número: se documenta la diferencia, como ya pasó
   con la premisa de Y1. */

/* ⚠️ Lección de M4, la misma que ya se aplicó en "Anotaciones de servicio médico": PRIMERO se
   intenta que el texto entre (acá: `dash_toca_actualizar` ya se omite entero en modo demo, y el
   preview del informe ya viene recortado a 90 caracteres en `informePreview`) y el desplazamiento
   es lo último — porque un texto en movimiento es más difícil de leer que uno quieto. Por eso
   `dashWireMarquees` sólo agrega `.marquee` cuando, aun con esos recortes, el texto sigue sin
   entrar en su caja. */

PRUEBAS.caso('⚠️ dashSetMq escapa el texto: pasó de textContent a innerHTML y eso es peligroso si se olvida', () => {
  /* Antes de T3, dashScope/dashUpdated se llenaban con `.textContent`, que es inherentemente
     seguro. Envolver el texto en un `<span class="mq-in">` para poder medirlo y deslizarlo obliga
     a pasar por `innerHTML` — y lo que llega ahí (nombre de empresa elegido por un admin, nombre
     de departamento) no es un literal de la app. Si alguna vez alguien saca el `esc()` de acá para
     "simplificar", esto tiene que fallar ruidosamente. */
  const div = document.createElement('div');
  div.id = '__t3_mq_test__';
  document.body.appendChild(div);
  try {
    dashSetMq('__t3_mq_test__', '<img src=x onerror=alert(1)>Empresa "Rara" & Cía');
    const inner = div.querySelector('.mq-in');
    PRUEBAS.cierto(!!inner, 'dashSetMq tiene que envolver el texto en .mq-in');
    PRUEBAS.igual(div.querySelectorAll('img').length, 0, '⚠️ ninguna etiqueta real: tiene que llegar escapada');
    PRUEBAS.cierto(inner.textContent.indexOf('Empresa "Rara" & Cía') >= 0,
      'pero el TEXTO tiene que seguir presente, legible: ' + inner.textContent);
  } finally { div.remove(); }
});

/* #dashScope y #dashUpdated viven adentro de #portalOverlay > .sheet.portal > #portalDash, y los
   dos contenedores de afuera están `display:none` hasta que se abre el panel — con eso oculto,
   TODO el subárbol mide 0 aunque se les fuerce un ancho en línea. Se los destapa un momento (guardando
   y devolviendo el `style` tal cual estaba, no sólo `display`) para poder medir de verdad. */
function t3ConPanelVisible(fn){
  const ovl = document.getElementById('portalOverlay'), dash = document.getElementById('portalDash');
  const antes = { ovl: ovl.getAttribute('style'), dash: dash.getAttribute('style') };
  try {
    ovl.style.display = 'block'; dash.style.display = 'flex';
    return fn();
  } finally {
    if (antes.ovl === null) ovl.removeAttribute('style'); else ovl.setAttribute('style', antes.ovl);
    if (antes.dash === null) dash.removeAttribute('style'); else dash.setAttribute('style', antes.dash);
  }
}

PRUEBAS.caso('⚠️ #dashScope SALIÓ del deslizamiento (P418): en una caja de 90 px baja de renglón, sin `.marquee`', () => {
  /* Hasta la 7.73 este caso afirmaba lo contrario: que el nombre se deslizaba cuando no entraba. P418 (Franco, F121b: nada
     con «…» ni deslizándose, para gente de 40 para arriba) lo hizo envolver: el derecho lo da el CSS de `.dash-scope`
     (`white-space: normal`) y `.dash-scope .mq-in` en línea, que deja a `dashMedirMq` midiendo que entra. Lo que se ve
     en el teléfono (su propia fila) está en `f087-actualizado-en-celular.js`. */
  /* Usa el elemento REAL (es único en toda la página, vive siempre en el shell de #portalDash,
     esté o no abierto el panel) en vez de duplicar el id: un `#dashScope` repetido rompería
     cualquier otra prueba que corra después y consulte `document.getElementById('dashScope')`. */
  const el = document.getElementById('dashScope');
  PRUEBAS.cierto(!!el, 'tiene que existir #dashScope en el shell del panel');
  const antes = { html: el.innerHTML, cls: el.className, dist: el.style.getPropertyValue('--marquee-dist'), w: el.style.width };
  try {
    t3ConPanelVisible(() => {
      dashSetMq('dashScope', 'Empresa con un nombre bastante largo · ejemplo');
      el.style.width = '90px';                 // la caja angosta, sin depender del ancho de la ventana
      dashWireMarquees();
      PRUEBAS.cierto(el.clientWidth > 0 && el.clientWidth <= 95, 'guarda: la caja mide de verdad unos 90 px (' + el.clientWidth + ')');
      PRUEBAS.falso(el.classList.contains('marquee'), '🔴 con la caja angosta NO se activa el desplazamiento');
      PRUEBAS.comoMucho(el.scrollWidth - el.clientWidth, 1, '🔴 y el texto entra a lo ancho: baja de renglón');
      PRUEBAS.cierto(el.getBoundingClientRect().height > 40, 'en varios renglones (' + Math.round(el.getBoundingClientRect().height) + ' px de alto)');
      /* DISCRIMINADOR: el mismo texto en una caja neutra (sin `.dash-scope`) sí se marca: el mecanismo sigue vivo. */
      const neutra = document.createElement('div'); neutra.id = '__t3_neutra__'; neutra.style.cssText = 'width:90px;overflow:hidden';
      document.body.appendChild(neutra);
      try { dashSetMq('__t3_neutra__', 'Empresa con un nombre bastante largo · ejemplo');
            PRUEBAS.cierto(neutra.classList.contains('marquee'), 'DISCRIMINADOR · en una caja neutra el mismo texto se desliza'); }
      finally { neutra.remove(); }
    });
  } finally {
    el.innerHTML = antes.html; el.className = antes.cls; el.style.width = antes.w;
    if (antes.dist) el.style.setProperty('--marquee-dist', antes.dist); else el.style.removeProperty('--marquee-dist');
  }
});

PRUEBAS.caso('⚠️ #dashUpdated SALIÓ del deslizamiento (F089): ni con una caja de 40 px se desliza', () => {
  /* Hasta la 7.58 este caso afirmaba lo contrario: que la línea entraba al mecanismo de T3 y que
     `updateDashUpdated()` disparaba la medición por su cuenta. F089 (Franco, 2026-11-02: «todo debe
     verse y leer, y pensá que es para gente 40 plus») la sacó: un texto que se mueve se lee peor que
     uno quieto, y la línea ahora va entera en su propia fila del celular y baja de renglón si no
     entra. Lo que se ve está en `f087-actualizado-en-celular.js`; acá queda que T3 ya no la toca. */
  const el = document.getElementById('dashUpdated');
  const antes = { html: el.innerHTML, cls: el.className, w: el.style.width, flex: el.style.flex };
  const previoDash = (typeof DASH !== 'undefined') ? DASH : null;
  try {
    /* La línea va en su propio renglón con `flex: 1 1 100%`, que le gana al `width`, y la «caja de 40 px» mediría el ancho
       de la cabecera (verificador de F089, T3). Hasta K03 eso pasaba sólo en el celular y este caso medía a 1366; desde K03
       (F148a: «Actualizado» abajo, entero, en todos los anchos) pasa también en escritorio, así que la caja se pide con
       `flex` además del `width`. La guarda lo dice si vuelve a pasar. */
    PRUEBAS.enVentana(1366, 768, () => t3ConPanelVisible(() => {
      DASH = { updated: Date.now(), f:{}, _cfg:{} };
      el.style.width = '40px'; el.style.flex = '0 0 40px';
      updateDashUpdated();
      dashWireMarquees();
      PRUEBAS.cierto(el.clientWidth <= 45, 'guarda: la caja mide de verdad 40 px (' + el.clientWidth + ')');
      PRUEBAS.falso(el.classList.contains('marquee'), 'con 40px tampoco se marca para deslizar');
      PRUEBAS.falso(!!el.querySelector('.mq-in'), 'ni lleva el contenedor del deslizamiento');
    }));
  } finally {
    el.innerHTML = antes.html; el.className = antes.cls; el.style.width = antes.w; el.style.flex = antes.flex;
    DASH = previoDash;
  }
});

PRUEBAS.caso('⚠️ el informe ejecutivo plegado SALIÓ del deslizamiento (P418): en una columna de 150 px baja de renglón', () => {
  /* El derecho lo da el CSS de `.inf-prev` (`white-space: normal`) y `.inf-prev .mq-in` en línea. Hasta la 7.73 se deslizaba. */
  /* `.inf-prev` sí se puede duplicar sin riesgo (es una clase, no un id): se arma un fixture propio,
     como en Y6/T1, montado en el documento de verdad (clientWidth da 0 en un nodo desconectado). */
  const caja = document.createElement('div');
  caja.style.width = '150px';
  caja.innerHTML = '<div class="inf-prev"><span class="mq-in">Informe Ejecutivo de Análisis de Riesgo Psicosocial y Fatiga</span></div>';
  document.body.appendChild(caja);
  try {
    const el = caja.querySelector('.inf-prev');
    dashWireMarquees();
    PRUEBAS.falso(el.classList.contains('marquee'), '🔴 el título, más largo que 150 px, ya no se desliza');
    PRUEBAS.comoMucho(el.scrollWidth - el.clientWidth, 1, '🔴 entra a lo ancho');
    PRUEBAS.cierto(el.getBoundingClientRect().height > 30, 'porque baja de renglón (' + Math.round(el.getBoundingClientRect().height) + ' px de alto)');
  } finally { caja.remove(); }
});

PRUEBAS.caso('con la columna ancha, el informe no se desliza (no hay animación de sobra)', () => {
  const caja = document.createElement('div');
  caja.style.width = '900px';
  caja.innerHTML = '<div class="inf-prev"><span class="mq-in">Informe corto</span></div>';
  document.body.appendChild(caja);
  try {
    const el = caja.querySelector('.inf-prev');
    dashWireMarquees();
    PRUEBAS.falso(el.classList.contains('marquee'), 'un título que entra de sobra no tiene que activar nada');
  } finally { caja.remove(); }
});

PRUEBAS.caso('⚠️ ningún color escrito a mano en el bloque del desplazamiento (R13)', () => {
  const css = [...document.querySelectorAll('style')].map(s => s.textContent).join('');
  const i = css.indexOf('.mq-in { display');
  const bloque = i >= 0 ? css.slice(i, i + 400) : '';
  PRUEBAS.cierto(bloque.length > 0, 'tiene que encontrarse el bloque CSS del desplazamiento genérico');
  PRUEBAS.falso(/#[0-9a-fA-F]{3,8}/.test(bloque), 'nada de color en crudo: este bloque no dibuja nada, sólo mueve texto');
});

PRUEBAS.caso('la elipsis de CSS se sacó de los tres elementos: compite con la animación de deslizar', () => {
  /* P183 · antes buscaba `text-overflow: ellipsis` en las reglas como texto. Ahora se pintan los
     tres elementos y se lee lo que el navegador computa: si quedara la elipsis, el texto se
     recortaría ANTES de que la animación pudiera mostrarlo completo («Empresa Dem…» deslizándose
     sobre sí mismo). */
  const raiz = document.createElement('div'); raiz.style.cssText = 'position:absolute;left:0;top:0;width:200px;';
  raiz.innerHTML = '<span class="dash-scope">Empresa Demostración larga</span><span class="dash-updated">Actualizado hace un rato largo</span><span class="inf-prev">Vista previa de un informe largo</span>';
  document.body.appendChild(raiz);
  try {
    const con = ['dash-scope', 'dash-updated', 'inf-prev'].filter(c => getComputedStyle(raiz.querySelector('.' + c)).textOverflow === 'ellipsis');
    PRUEBAS.igual(con, [], 'ninguno de los tres computa text-overflow:ellipsis: ' + con.join(' | '));
  } finally { raiz.remove(); }
});
