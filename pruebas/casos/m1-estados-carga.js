/* ── M1 · Que la espera se vea y no se pueda romper ─────────────────────────────────────────────
   (2026-08-27)

   El piso de Apps Script es ~1,3 s y el login del supervisor tarda 2,5–5 s (medido contra
   producción). Eso no se puede optimizar. Lo que sí: que durante esos segundos la app no parezca
   rota y no se deje tocar.

   El pedido del usuario fue literal: "imposibilitar tocar botones o hacer otras cosas mientras
   carga… o esqueletos esos que usan las apps caras". */

PRUEBAS.grupo('M1 · esqueletos');

PRUEBAS.caso('el esqueleto ocupa el lugar de lo que va a llegar', () => {
  /* Un spinner dice "esperá"; un esqueleto dice "esto es lo que va a aparecer y dónde". Si no
     tuviera alto, la pantalla seguiría viéndose vacía y no serviría de nada. */
  const d = document.createElement('div');
  d.innerHTML = skeletonHtml('tarjeta', 3);
  document.body.appendChild(d);
  const piezas = d.querySelectorAll('.sk');
  const alto = piezas[0] ? piezas[0].getBoundingClientRect().height : 0;
  const oculto = d.querySelector('.sk-wrap').getAttribute('aria-hidden');
  d.remove();
  PRUEBAS.igual(piezas.length, 3, 'tiene que dibujar las piezas que se le piden');
  PRUEBAS.alMenos(alto, 40, 'y ocupar alto real: un esqueleto de 0 px no comunica nada');
  PRUEBAS.igual(oculto, 'true',
    'para un lector de pantalla es ruido: lo que anuncia la carga es aria-busy, no esto');
});

PRUEBAS.caso('sin animaciones el esqueleto sigue estando', () => {
  /* La app tiene un modo sin animaciones (pestaña oculta o `prefers-reduced-motion`). El brillo
     se apaga, pero el bloque tiene que quedar: es el que dice dónde va a aparecer el contenido. */
  const tenia = document.documentElement.classList.contains('sin-animaciones');
  document.documentElement.classList.add('sin-animaciones');
  const d = document.createElement('div');
  d.innerHTML = skeletonHtml('tarjeta', 2);
  document.body.appendChild(d);
  const pieza = d.querySelector('.sk');
  const alto = pieza.getBoundingClientRect().height;
  const brillo = getComputedStyle(pieza, '::after').animationName;
  d.remove();
  if (!tenia) document.documentElement.classList.remove('sin-animaciones');
  PRUEBAS.alMenos(alto, 40, 'el bloque sigue ocupando su lugar');
  PRUEBAS.igual(brillo, 'none', 'pero sin movimiento, respetando el modo que la app ya tenía');
});

PRUEBAS.grupo('M1 · bloqueo durante la carga');

PRUEBAS.caso('mientras carga, no se puede tocar ni tabular a la zona', () => {
  /* ⚠️ Se usa `inert` y no `pointer-events:none` a propósito: `inert` la saca del alcance del
     mouse, del TECLADO y del lector de pantalla a la vez. Con `pointer-events` alguien puede
     seguir tabulando hasta un botón que no ve y activarlo — que es exactamente lo que el usuario
     describe cuando dice que puede tocar otras cosas mientras carga. */
  /* ⚠️ P058 CAMBIÓ QUÉ ELEMENTO SE BLOQUEA, y este caso medía el de antes. Bloquear
     `#portalGate` entero dejaba la ✕ —que vive adentro— fuera de alcance durante hasta 120 s, sin
     ninguna forma de cancelar salvo el botón físico del teléfono. Ahora se bloquea
     `.portal-gate-card`, que tiene todo lo interactivo del formulario y NO la ✕.
     Lo que este caso sostiene sigue siendo lo mismo: que la zona del formulario queda fuera del
     alcance del mouse, del teclado y del lector de pantalla. Sólo cambió dónde mirarlo. */
  const gate = document.getElementById('portalGate');
  const zona = gate.querySelector('.portal-gate-card') || gate;
  PRUEBAS.cierto('inert' in HTMLElement.prototype, 'el navegador tiene que soportar inert');
  cargaBloquear(gate, true);
  PRUEBAS.igual(zona.getAttribute('aria-busy'), 'true',
    'aria-busy es lo que le anuncia la carga a quien no ve la pantalla');
  PRUEBAS.cierto(zona.hasAttribute('inert'), 'y inert es lo que impide tocarla de verdad');
  const btn = zona.querySelector('button');
  if (btn){ btn.focus(); PRUEBAS.falso(document.activeElement === btn, 'ni con el teclado se puede llegar a un botón de adentro'); }
  cargaBloquear(gate, false);
  PRUEBAS.falso(zona.hasAttribute('inert'), 'y al terminar se libera');
  PRUEBAS.igual(gate.getAttribute('aria-busy'), null, 'sin dejar el aria-busy pegado');
});

PRUEBAS.caso('⚠️ el bloqueo se levanta TAMBIÉN cuando el pedido falla', () => {
  /* Un bloqueo que queda pegado por un error de red deja la pantalla muerta y sin explicación —
     peor que no bloquear. Se comprueba sobre el código: el `catch` del login tiene que soltarlo. */
  /* P183 · antes leía `.toString()` buscando `cargaBloquear` después del `.catch(`. Ahora se toca
     «Entrar» con la red FALLANDO y se mira el formulario después: tiene que volver a poder tocarse. */
  const oFetch = window.fetchConReloj, gate = document.getElementById('portalGate');
  window.fetchConReloj = () => Promise.reject(new Error('sin red'));
  document.getElementById('pEmpresa').value = 'helitec'; document.getElementById('pPass').value = 'una-clave';
  const zona = cargaZona(gate);
  portalLoginSupervisor(null);
  PRUEBAS.cierto(!!zona && zona.hasAttribute('inert'), 'guarda: mientras el pedido viaja, el formulario está bloqueado');
  /* `cargaConMinimo` sostiene el cargador un mínimo (CARGA_MIN_MS) antes de reaccionar: se espera la
     condición observable, no un tiempo fijo */
  return PRUEBAS.esperarA(() => !zona.hasAttribute('inert'), CARGA_MIN_MS + 3000).then(() => {
    PRUEBAS.falso(zona.hasAttribute('inert'), '⚠️ con el pedido FALLADO el bloqueo se levanta · si no, un corte de red dejaba el formulario inutilizable para siempre');
    PRUEBAS.cierto(!!document.getElementById('portalErr').textContent, 'y se explica el error');
  }).finally(() => {
    window.fetchConReloj = oFetch;
    try { cargaBloquear(gate, 'reset'); } catch(e){}
    document.getElementById('pEmpresa').value = ''; document.getElementById('pPass').value = ''; document.getElementById('portalErr').textContent = '';
  });
});

PRUEBAS.grupo('M1 · la lista de tareas');

PRUEBAS.caso('no dice "no tienes tareas" antes de haber preguntado', () => {
  /* `tareasAbrir()` llamaba a `tareasPintar()` con la lista todavía vacía, y eso escribe
     "no tienes tareas". O sea que la app afirmaba que no había nada ANTES de ir a preguntar —
     y con un pedido de 4 a 5 segundos, eso es lo primero que alguien lee.
     ⚠️ P186c · Antes esto leía `tareasAbrir.toString()` buscando la línea exacta, y se puso rojo
     el día que esa línea cambió para algo mejor (los avisos de la app también cuentan como «algo
     que pintar»). Ahora se ABRE la hoja con la red colgada y se mira lo que dice. `pushState` se
     neutraliza durante la llamada: la suite tiene tope de historial por pestaña (LEEME). */
  CTX.resetear({ nombre: 'Ana Prueba' });
  TAREAS.lista = []; TAREAS.pendientes = 0;
  try { localStorage.removeItem(K_NOTIF_LOCAL); } catch(e){}
  const cont = document.getElementById('tareasLista');
  const oFetch = window.fetch, oPush = history.pushState;
  const abrirSinRed = () => {
    window.fetch = () => new Promise(() => {});     // la red nunca contesta
    history.pushState = () => {};
    try { tareasAbrir(); }
    finally { window.fetch = oFetch; history.pushState = oPush; TAREAS.cargando = false; TAREAS._enVuelo = null; }
  };
  try {
    abrirSinRed();
    PRUEBAS.falso(cont.textContent.indexOf(t('tar_vacio')) >= 0, '⚠️ con la lista vacía NO afirma «no tienes tareas» antes de preguntar');
    PRUEBAS.alMenos(cont.querySelectorAll('.sk-wrap').length, 1, 'muestra el esqueleto mientras la red no contesta');
    /* discriminador: con algo que pintar, se pinta de entrada, sin esperar a la red */
    TAREAS.lista = [{ id: 'm1-x', titulo: 'Tarea de prueba', detalle: '', origen: 'supervisor', estado: 'sin_leer', vence: '' }];
    abrirSinRed();
    PRUEBAS.cierto(!!cont.querySelector('.tar-item') && !cont.querySelector('.sk-wrap'), 'DISCRIMINADOR · con algo en la lista se pinta de entrada');
  } finally {
    TAREAS.lista = []; TAREAS.pendientes = 0;
    try { tareasCerrar(); } catch(e){}
    /* la red nunca contestó: `conCarga` dejó la hoja con `inert` y el contador en 2. Se resetea
       como hace `p089Salir`, para no dejarle el bloqueo al caso siguiente. */
    try { cargaBloquear(document.querySelector('#tareasOv .sheet'), 'reset'); } catch(e){}
    if (cont) cont.innerHTML = '';
  }
});

PRUEBAS.caso('mientras carga muestra el esqueleto, no un texto', () => {
  CTX.resetear({ nombre: 'Ana Prueba' });
  TAREAS.lista = [];
  const oFetch = window.fetch;
  window.fetch = () => new Promise(() => {});     // la red nunca contesta
  try { tareasRefrescar(); } finally { window.fetch = oFetch; TAREAS.cargando = false; }
  const cont = document.getElementById('tareasLista');
  /* Se busca `.sk-wrap`, que es el envoltorio que ponen TODAS las formas de esqueleto, y no `.sk`:
     esa era la clase de los rectángulos genéricos, y tareas pasó a usar la forma `persona` (que
     dibuja `.skc`). Atar la prueba a la clase de UNA forma la hacía fallar por un cambio que en
     pantalla es una mejora. */
  PRUEBAS.alMenos(cont.querySelectorAll('.sk-wrap').length, 1,
    'con la red colgada tiene que verse el esqueleto, no una pantalla en blanco ni un "no hay nada" falso');
  PRUEBAS.alMenos(cont.querySelectorAll('.skc, .sk').length, 1, 'y con piezas adentro, no vacío');
});

PRUEBAS.grupo('N9 · cargador y bloqueo generalizado');

PRUEBAS.caso('el cargador hereda el color, no lo trae escrito', () => {
  /* R13, y además es lo que lo hace servir en todos lados con una sola regla: dentro de un botón
     naranja, sobre una tarjeta clara o sobre el navy del splash. Un color fijo habría necesitado
     una variante por contexto y por tema. */
  const fuente = [...document.querySelectorAll('style')].map(s => s.textContent).join('');
  const regla = (fuente.match(/\.cargador i \{[^}]*\}/) || [''])[0];
  PRUEBAS.cierto(/background:\s*currentColor/.test(regla),
    'los cuadraditos toman el color del contexto: ' + regla.slice(0, 90));
  PRUEBAS.falso(/#[0-9a-fA-F]{3,6}/.test(regla), 'y no traen ningún color escrito a mano');
});

PRUEBAS.caso('el cargador se queda quieto sin animaciones, pero sigue estando', () => {
  const d = document.createElement('div');
  d.innerHTML = cargandoHtml('probando');
  document.body.appendChild(d);
  const tenia = document.documentElement.classList.contains('sin-animaciones');
  document.documentElement.classList.add('sin-animaciones');
  const pieza = d.querySelector('.cargador i');
  const anim = getComputedStyle(pieza).animationName;
  const op = parseFloat(getComputedStyle(pieza).opacity);
  const alto = d.querySelector('.cargador').getBoundingClientRect().height;
  if (!tenia) document.documentElement.classList.remove('sin-animaciones');
  d.remove();
  PRUEBAS.igual(anim, 'none', 'sin movimiento');
  PRUEBAS.alMenos(op, 0.4, 'pero visible: un cargador en opacidad .3 fija parece apagado');
  PRUEBAS.alMenos(alto, 10, 'y ocupando su lugar');
});

PRUEBAS.caso('los esqueletos tienen la forma de lo que va a llegar', () => {
  /* La diferencia entre "algo está cargando" y "esto es lo que viene y acá va". Si el esqueleto
     no ocupa aproximadamente el lugar del contenido, al llegar salta todo. */
  const d = document.createElement('div');
  d.innerHTML = skeletonHtml('persona', 3);
  document.body.appendChild(d);
  const cajas = d.querySelectorAll('.skc');
  const circulo = d.querySelector('.skc-circulo');
  const alto = cajas[0] ? cajas[0].getBoundingClientRect().height : 0;
  d.remove();
  PRUEBAS.igual(cajas.length, 3, 'una caja por fila pedida');
  PRUEBAS.cierto(!!circulo, 'la forma "persona" tiene su redondel de avatar');
  PRUEBAS.alMenos(alto, 50, 'y la caja ocupa alto real');
});

PRUEBAS.caso('el hueco del gráfico se ve como un gráfico', () => {
  /* Un rectángulo plano dice "algo viene"; unas barras dicen "acá viene un gráfico". */
  const d = document.createElement('div');
  d.innerHTML = dashEsqueleto();
  document.body.appendChild(d);
  const barras = d.querySelectorAll('.dsk-barras > i');
  const distintas = new Set([...barras].map(b => b.getAttribute('style')));
  d.remove();
  PRUEBAS.alMenos(barras.length, 4, 'tiene que haber barras');
  PRUEBAS.alMenos(distintas.size, 3, 'de alto distinto, o se lee como una tabla y no como un gráfico');
});

PRUEBAS.caso('⚠️ el esqueleto no cambia entre pintadas', () => {
  /* Si las alturas salieran de Math.random(), la pantalla temblaría en cada repintado mientras
     espera — y el panel repinta varias veces. Tienen que ser fijas. */
  PRUEBAS.igual(dashEsqueleto(), dashEsqueleto(),
    'dos pintadas seguidas tienen que dar exactamente lo mismo');
});

PRUEBAS.caso('⚠️ conCarga suelta el bloqueo también cuando el pedido falla', async () => {
  /* Es la regla que permite bloquear sin miedo: un bloqueo pegado por un error de red deja la
     pantalla muerta y sin explicación, peor que no bloquear.
     ⚠️ La primera versión de esta prueba guardaba el resultado en una variable desde un `.then`
     suelto y fallaba por carrera de microtareas — no por el código. Con `await` el orden queda
     explícito y la prueba deja de depender de en qué tick corre cada callback. */
  const el = document.createElement('div');
  el.innerHTML = '<button>x</button>';
  document.body.appendChild(el);

  const p1 = conCarga(el, Promise.resolve('bien'));
  PRUEBAS.cierto(el.hasAttribute('inert'), 'mientras corre, la zona queda fuera de alcance');
  await p1;
  PRUEBAS.falso(el.hasAttribute('inert'), 'al terminar bien se libera');

  let tiro = false;
  try { await conCarga(el, Promise.reject(new Error('sin red'))); } catch(e){ tiro = true; }
  PRUEBAS.cierto(tiro, 'el error tiene que seguir propagándose: conCarga no se lo puede comer');
  PRUEBAS.falso(el.hasAttribute('inert'), 'y al fallar TAMBIÉN se libera, o la pantalla queda muerta');
  PRUEBAS.igual(el.getAttribute('aria-busy'), null, 'sin dejar el aria-busy pegado');
  el.remove();
});

PRUEBAS.caso('las pantallas que traen listas quedan bloqueadas mientras cargan', () => {
  /* El reclamo era poder "tocar botones o hacer otras cosas mientras carga". `cargaBloquear`
     existía desde M1 pero se usaba en UN solo lugar de 34 llamadas de red. */
  /* P183 · antes leía `.toString()` buscando `conCarga(`. Ahora se disparan las dos cargas con la
     red colgada y se mira si su hoja queda fuera de alcance (`inert`) mientras tanto. */
  const oFetch = window.fetchConReloj, oDash = window.dashRequest, prevDash = DASH;
  const prevLS = Object.assign({}, localStorage);
  const hojaTar = cargaZona(document.querySelector('#tareasOv .sheet')), hojaNom = cargaZona(document.querySelector('#nominaListOv .sheet') || document.getElementById('nominaListOv'));
  try {
    CTX.resetear({ nombre: 'Ana Prueba' });
    TAREAS.lista = []; TAREAS.cargando = false; TAREAS._enVuelo = null;
    window.fetchConReloj = () => new Promise(() => {});
    tareasRefrescar();
    PRUEBAS.cierto(hojaTar && hojaTar.hasAttribute('inert'), 'la hoja de tareas queda bloqueada mientras carga: no se puede tocar «Actualizar» tres veces y encimar pedidos');
    window.dashRequest = () => new Promise(() => {});
    DASH = { vista: 'supervisor', params: { usuario: 'helitec', empresa: 'Helitec', pass: 'x' }, f: { emp: 'Helitec' } };
    NOMLIST.datos = []; NOMLIST.cargando = false;
    nominaListCargar();
    PRUEBAS.cierto(hojaNom && hojaNom.hasAttribute('inert'), 'y la nómina también: no se puede escribir en el buscador sobre una lista que no existe todavía');
  } finally {
    window.fetchConReloj = oFetch; window.dashRequest = oDash; DASH = prevDash;
    TAREAS.cargando = false; TAREAS._enVuelo = null; NOMLIST.cargando = false; NOMLIST.datos = [];
    try { cargaBloquear(document.querySelector('#tareasOv .sheet'), 'reset'); } catch(e){}
    try { cargaBloquear(document.querySelector('#nominaListOv .sheet') || document.getElementById('nominaListOv'), 'reset'); } catch(e){}
    try { localStorage.clear(); Object.keys(prevLS).forEach(k => localStorage.setItem(k, prevLS[k])); } catch(e){}
  }
});

PRUEBAS.grupo('N9 · campos del formulario');

PRUEBAS.caso('⚠️ la flecha del desplegable sigue al tema', async () => {
  /* Estaba dibujada dentro del data-URI con `stroke='%23aab'`: un gris fijo, el mismo en los dos
     temas (R13). Medido, ese gris daba **2.21 sobre el campo claro** — por debajo del mínimo de 3
     que pide un elemento no textual — y 6.84 sobre el oscuro. O sea que el bug estaba en el tema
     por defecto, que es el que ve casi todo el mundo.
     No se puede resolver con `mask` sobre el propio `<select>`: la máscara recorta el elemento
     entero y se lleva puesto el texto de la opción. Por eso el token es la imagen completa, una
     por tema. */
  const lum = c => { const m = (c.match(/[\d.]+/g) || [0,0,0]).map(Number);
    const f = x => { x = x/255; return x <= .03928 ? x/12.92 : Math.pow((x + .055)/1.055, 2.4); };
    return .2126*f(m[0]) + .7152*f(m[1]) + .0722*f(m[2]); };
  const hex = h => { h = h.replace('#',''); if (h.length === 3) h = h.split('').map(c => c+c).join('');
    return 'rgb(' + parseInt(h.slice(0,2),16) + ',' + parseInt(h.slice(2,4),16) + ',' + parseInt(h.slice(4,6),16) + ')'; };
  const ct = (a, b) => { const A = lum(a), B = lum(b); return (Math.max(A,B) + .05) / (Math.min(A,B) + .05); };

  const ov = document.getElementById('setup');
  const yaAbierto = ov.classList.contains('show');
  ov.classList.add('show');
  const sel = document.querySelector('.field select');
  PRUEBAS.cierto(!!sel, 'tiene que haber al menos un desplegable para medir');
  if (!sel) { if (!yaAbierto) ov.classList.remove('show'); return; }

  /* ⚠️⚠️ P182 · NO SE LEE `backgroundImage` COMPUTADO. MEDIDO: en este entorno, cambiar el tema
     actualiza la VARIABLE en el elemento pero NO la propiedad que la usa. Rastro de la corrida:
     con `data-tema="oscuro"` puesto, `--flecha-select` computaba `9fb0c8` en el propio `#inSexo`
     —y en cada uno de sus ancestros hasta `<html>`— mientras `backgroundImage` seguía devolviendo
     `667`, el valor del tema claro, tras 81 lecturas en 2.022 ms. No es falta de tiempo: Chrome no
     re-resuelve `var()` en un documento que no se está pintando, y `getComputedStyle` sirve el
     valor cacheado. Lo mismo vale para `backgroundColor`, que seguía en el fondo claro.
     Antes esto no se notaba porque el caso esperaba 120 ms fijos que, con los timers
     estrangulados, eran ~1.000 reales y algún ciclo de render se colaba: pasaba por el entorno,
     no por el código. Se leen entonces los TOKENS, que sí se resuelven, y en el ELEMENTO, no en la
     raíz — así se comprueba que el tema llega hasta el campo y no sólo hasta `<html>`. */
  const tokenEn = (el, nombre) => getComputedStyle(el).getPropertyValue(nombre).trim();
  const strokeDe = v => ((v || '').match(/stroke='%23([0-9a-fA-F]{3,6})'/) || [])[1] || '';

  const flojas = [], vistas = new Set(), rastro = [];
  try {
    /* P184 · `PRUEBAS.enTema` restaura solo y comprueba que el tema llegó al propio `sel` (la sonda
       es el campo: es justo el nodo donde P182 vio el `var()` cacheado). */
    for (const tema of ['claro', 'oscuro']) {
      const corte = PRUEBAS.enTema(tema, () => {
        const flecha = strokeDe(tokenEn(sel, '--flecha-select'));
        const campo  = tokenEn(sel, '--sup-campo');
        if (!flecha) { flojas.push(tema + ': no se encontró la flecha en --flecha-select'); return true; }
        if (!campo)  { flojas.push(tema + ': no se encontró el fondo del campo en --sup-campo'); return true; }
        vistas.add(flecha);
        const c = ct(hex(flecha), campo.charAt(0) === '#' ? hex(campo) : campo);
        rastro.push(tema + ' ' + flecha + ' sobre ' + campo + ' = ' + c.toFixed(2) + ':1');
        if (c < 3) flojas.push(tema + ': ' + c.toFixed(2) + ':1');
        return false;
      }, sel);
      if (corte) break;
    }
  } finally {
    /* Restaurar SIEMPRE, pase lo que pase: un `return` o un tiro acá dejaba el splash abierto para
       todos los casos que siguen (R18). */
    if (!yaAbierto) ov.classList.remove('show');
  }

  PRUEBAS.igual(flojas, [], 'la flecha tiene que verse sobre el campo en los dos temas · ' + rastro.join(' · '));
  PRUEBAS.igual(vistas.size, 2,
    'y ser DISTINTA en cada tema: si es la misma, vuelve a estar escrita a mano y uno de los dos ' +
    'pierde · vio [' + [...vistas].join(', ') + ']');
  /* R17 · medir el token no alcanza: hay que comprobar que el campo lo USA. Si mañana alguien le
     escribe el data-URI a mano en la regla, los tokens seguirían bien y la flecha estaría rota.
     Esta mitad va contra la regla porque el computado, como dice el bloque de arriba, miente. */
  const css = [...document.querySelectorAll('style')].map(e => e.textContent).join('').replace(/\s+/g, ' ');
  PRUEBAS.cierto(/\.field select \{[^}]*background-image: var\(--flecha-select\)/.test(css),
    '⚠️ el campo tiene que sacar la flecha del token, no de un data-URI escrito en la regla');
  PRUEBAS.cierto(/\.field input, \.field select \{[^}]*background: var\(--sup-campo\)/.test(css),
    '⚠️ y el fondo contra el que se mide tiene que ser el que el campo usa de verdad');
});

PRUEBAS.caso('el campo enfocado se distingue de un vistazo', () => {
  /* ⚠️ No se puede comprobar sobre `:focus` en este entorno: la ventana nunca tiene el foco
     (`document.hasFocus()` da false), así que el selector no engancha aunque `activeElement` sea
     el campo. Se me fue un rato averiguando eso. Se comprueba entonces sobre la regla.
     Por qué importa: son doce campos en un teléfono, y saber en cuál estás parado tiene que
     costar cero. */
  const fuente = [...document.querySelectorAll('style')].map(s => s.textContent).join('').replace(/\s+/g, ' ');
  PRUEBAS.cierto(/\.field input:focus, \.field select:focus \{[^}]*box-shadow: 0 0 0 3px var\(--orange-bg\)/.test(fuente),
    'el campo enfocado necesita un halo, no sólo un cambio de borde de 1.5 px');
  PRUEBAS.cierto(/\.field:has\(input:focus\) label[^{]*\{[^}]*color: var\(--orange-legible\)/.test(fuente),
    'y su etiqueta acompaña, para no tener que buscar dónde estás parado');
  PRUEBAS.falso(/box-shadow: 0 0 0 3px #[0-9a-f]/i.test(fuente), 'sin colores escritos a mano (R13)');
});

PRUEBAS.grupo('Q1 · mientras carga, no se puede tocar nada');

/* EL RECLAMO, TEXTUAL: "doy a entrar a... y puedo tocar salir, o moverme de supervisor cargando a
   médico y le doy a entrar también".
   Se lo devolví "arreglado" DOS VECES antes de entender por qué se escapaba: `cargaBloquear` existía
   desde M1, pero había que ACORDARSE de llamarlo en cada sitio de red. Medido: se usaba en 2 de 31
   funciones. No era descuido de una persona; era un diseño que dependía de la memoria.
   Por eso el arreglo no fue agregar llamadas sueltas sino `conBloqueo()`, que bloquea en la misma línea
   del pedido — y estas pruebas, que fallan si aparece un sitio nuevo sin bloqueo. */

/* ⚠️ CÓMO SE COMPRUEBA QUE ALGO ESTÁ BLOQUEADO, porque me equivoqué dos veces antes de acertar:
   · `elementFromPoint()` NO sirve: es una consulta geométrica y devuelve el elemento igual, esté
     `inert` o no.
   · `elemento.click()` TAMPOCO: un click programático atraviesa `inert`. Sólo lo frena el input real.
   · Lo que SÍ funciona es el FOCO: `inert` saca a todos los descendientes del alcance del teclado.
     Es además lo que más importa, porque es el agujero que `pointer-events:none` deja abierto. */
function q1Alcanza(el){
  if (!el) return null;
  document.body.focus();
  el.focus();
  return document.activeElement === el;
}

PRUEBAS.caso('⚠️ con el login cargando, nada de la pantalla recibe el foco', () => {
  /* ⚠️ Hay que ABRIR el portal antes de medir: un elemento dentro de un overlay cerrado no es
     enfocable, así que sin esto la comprobación de control daría rojo por el motivo equivocado.
     ⚠️ Y se abre A MANO, no con `splashPortal()`: esa función cambia media app (esconde el splash,
     reordena pestañas, toca el bloqueo de scroll y apila historial) y ese estado se filtra a los
     casos que corren después. Me pasó: rompió CUATRO pruebas ajenas que no tenían nada que ver.
     Un caso toca lo mínimo y devuelve todo como estaba. */
  const ov = document.getElementById('portalOverlay');
  const yaAbierto = ov.classList.contains('show');
  const gateAntes = document.getElementById('portalGate').style.display;
  const supAntes = document.getElementById('portalSup').style.display;
  ov.classList.add('show');
  document.getElementById('portalGate').style.display = '';
  document.getElementById('portalSup').style.display = '';
  const gate = document.getElementById('portalGate');
  const campo = document.getElementById('pEmpresa');
  const cerrar = document.querySelector('#portalGate .portal-x');
  const pestana = document.getElementById('ptabMed');
  PRUEBAS.cierto(!!(gate && campo && cerrar && pestana), 'tienen que existir los controles a probar');
  /* ⚠️ GUARDA DE MEDIBILIDAD. `openPortalGate()` esconde `ptabMed` con un `style.display` inline
     cuando el perfil no es de servicio médico —correcto en la app—, y ese inline SOBREVIVE a que el
     caso anterior cierre el overlay. Este caso mide "¿este control recibe foco?", así que con la
     pestaña escondida no estaba midiendo el bloqueo de carga: estaba midiendo que un elemento
     oculto no se enfoca, que es cierto siempre.
     Se destapan acá, no en el caso que las escondió: cualquier caso futuro que llame a
     `openPortalGate()` sin perfil médico volvería a dejarlas así. */
  ['ptabSup','ptabMed','ptabHseq'].forEach(id => {
    const b = document.getElementById(id); if (b) b.style.display = '';
  });

  /* ⚠️ EL CRITERIO SOBRE LA ✕ SE INVIRTIÓ EN P058, y vale contar por qué en vez de sólo cambiar
     el número. Este caso nació exigiendo que durante la carga NADA recibiera foco, la ✕ incluida:
     el miedo era que alguien cerrara a mitad de un login y dejara estado a medias.
     Pero ese miedo ya lo cubre otro mecanismo: `closePortal()` llama a `cargaCancelar()`, que
     invalida la carga en vuelo y restaura la interfaz — o sea que cerrar durante la carga es
     seguro, y lo era desde antes.
     Lo que NO era aceptable es lo otro: con `DASH_TIMEOUT_MS` en 120 000 ms, la persona podía
     quedarse dos minutos frente a una pantalla que no responde, sin más salida que el botón
     físico del teléfono. En escritorio, ninguna.
     Así que ahora la ✕ tiene que seguir viva y todo lo demás bloqueado. */
  cargaBloquear(gate, true);
  const bloqueado = { campo: q1Alcanza(campo), pestana: q1Alcanza(pestana) };
  const cerrarVivo = q1Alcanza(cerrar);
  cargaBloquear(gate, false);
  const suelto = { campo: q1Alcanza(campo), cerrar: q1Alcanza(cerrar), pestana: q1Alcanza(pestana) };

  PRUEBAS.cierto(cerrarVivo,
    '⚠️ P058 · la ✕ SIGUE alcanzable con el pedido en vuelo · es la única salida durante hasta 120 s');
  const siguenVivos = Object.keys(bloqueado).filter(k => bloqueado[k]);
  PRUEBAS.igual(siguenVivos, [],
    'con el pedido en vuelo no se puede cambiar de pestaña ni reenviar · cerrar SÍ, ver arriba');

  /* El control que hace que la prueba valga: si sin bloqueo TAMPOCO se llega, la comprobación de
     arriba pasaría por el motivo equivocado y no estaría probando nada. */
  const muertos = Object.keys(suelto).filter(k => !suelto[k]);
  if (!yaAbierto) ov.classList.remove('show');
  document.getElementById('portalGate').style.display = gateAntes;
  document.getElementById('portalSup').style.display = supAntes;
  document.body.focus();
  PRUEBAS.igual(muertos, [],
    'sin bloqueo los mismos controles SÍ reciben foco: si no, la comprobación de arriba no prueba nada');
});

PRUEBAS.caso('⚠️ el bloqueo se suelta también cuando el pedido falla', async () => {
  /* Un bloqueo pegado por un error de red deja la pantalla muerta y sin explicación: peor que no
     bloquear. Es la razón por la que existe `conCarga` en vez de dos llamadas sueltas. */
  const el = document.createElement('div');
  el.innerHTML = '<button>x</button>';
  document.body.appendChild(el);

  await conBloqueo(el, Promise.resolve('bien'));
  PRUEBAS.falso(el.hasAttribute('inert'), 'al terminar bien se libera');

  let tiro = false;
  try { await conBloqueo(el, Promise.reject(new Error('sin red'))); } catch(e){ tiro = true; }
  PRUEBAS.cierto(tiro, 'el error tiene que seguir propagándose: conBloqueo no se lo puede comer');
  PRUEBAS.falso(el.hasAttribute('inert'), 'y al fallar TAMBIÉN se libera');
  PRUEBAS.igual(el.getAttribute('aria-busy'), null, 'sin dejar el aria-busy pegado');
  el.remove();
});

PRUEBAS.caso('⚠️ ninguna acción de red que dispara la persona quedó sin bloquear', () => {
  /* ESTE es el caso que evita que vuelva a pasar. Recorre el código fuente buscando las funciones
     que llaman al servidor y comprueba que las que arranca la persona bloqueen su zona.
     La lista de EXCEPCIONES es explícita a propósito: son las que corren solas en segundo plano y
     que bloquear sería un error (la cola de envíos tiene que poder vaciarse mientras la persona
     usa la app). Si alguien agrega una función de red nueva, o no está acá o tiene que bloquear. */
  const FONDO = [
    'fetchConReloj', 'dashRequest',          // la cañería misma
    'enviarConCola', 'empFlush', 'gestPost', 'gestPush', 'misSincronizar', 'consentSync',
    'flushPending',                          // colas que se vacían solas: bloquear sería el bug
    'dashRefresh', 'tareasCargar', 'tareasFichaCargar', 'empresaPerfilCargar',
    'loadSetupLists', 'nominaAbrir', 'recuperarAbrir', 'dashLoadInformes',
    /* ⚠️ P124 · `nominaAbrirListaEmpresas` es lo que era `nominaAbrir` hasta el cambio de
       orden del alta: pide la lista de empresas al ABRIR una pantalla, no por una acción con
       consecuencia. Está acá por el mismo motivo que su antecesora, y aparece en la lista
       porque renombrar una función la saca de esta lista sin que nadie lo decida — que es
       exactamente lo que este caso acaba de cazar. */
    'nominaAbrirListaEmpresas',
    'validarSupervisorCreds', 'simEntrar', 'sectorRefrescar', 'cicloTick',
    /* S4: cambia la contraseña guardada por un token, sola, después de un auto-login que ya
       funcionó. La persona no la pidió ni sabe que existe — congelarle el panel recién abierto por
       una migración invisible sería justo lo contrario de lo que este caso protege. Y si falla no
       pasa nada: queda como estaba y se reintenta la próxima vez.
       ⚠️ `sesionAvisarCierre` NO está en esta lista y no tiene que estar: no bloquea porque la
       pantalla se está yendo igual (`cerrarSesion` recarga), y no espera respuesta a propósito
       para que cerrar sesión funcione también sin señal. */
    'dashMigrarCredsAToken',
    /* ⚠️ P223 · `movCargar` PINTA LO QUE PASÓ, no hace nada. Carga el panel de «Actividad
       reciente» cuando se abre el panel o cuando cambia el filtro de empresa, y su propia sección
       muestra «Cargando la actividad…» mientras viaja — así que ni bloquea la pantalla ni deja a la
       persona sin señal de que algo está en curso. Bloquear el panel entero por una lista
       informativa de diez filas sería justo el defecto que este caso persigue al revés: congelar
       una pantalla recién abierta por una consulta que nadie pidió. Si falla, la sección muestra
       su error con un botón «Reintentar» y el resto del panel sigue funcionando. */
    'movCargar',
    /* ⚠️ ZD · `demoSondearClave` PREGUNTA, no hace. Al abrir la demostración averigua si el
       servidor pide clave, para poner el campo antes de que la persona elija vista en vez de
       después de un falso arranque. Bloquear el gate mientras eso viaja sería justo el defecto
       que este caso persigue al revés: congelar una pantalla recién abierta por una consulta que
       nadie pidió. Si tarda o falla, no pasa nada — el botón vuelve a preguntar y ese sí bloquea
       (`portalVerDemo` va con `conBloqueo`). */
    'demoSondearClave',
    /* Aparecieron al incluir `async function` en el barrido: corren solas, no las dispara nadie. */
    'sincronizarRegistro',
    /* ⚠️ Y5 · `ausTocar` SÍ la dispara la persona, y aun así no bloquea — es la única de la lista
       con esa forma, y por eso la justificación tiene que ser explícita.
       Es una acción OPTIMISTA: la pantalla ya respondió (la fila se repinta en el acto) y el pedido
       viaja detrás. El supervisor marca a varias personas seguidas, y bloquear la pantalla los 3-5 s
       que tarda el endpoint por CADA una lo haría abandonar a la tercera — y un dato que nadie carga
       es peor que no tenerlo, porque los porcentajes quedan iguales y uno cree que están corregidos.
       Lo que la hace segura no es el bloqueo sino la REVERSIÓN: si el servidor falla, el cambio se
       deshace y se avisa. Hay un caso que lo verifica en `y5-de-guardia.js` ("si el guardado FALLA,
       la pantalla se revierte"). Si esa reversión se rompe, esta excepción deja de ser válida.
       P189 · el envío se separó en `ausEnviar` (candado, cola con paridad y reversión): misma excepción. */
    'ausTocar', 'ausEnviar',
    /* P427 · `relojPedir` es la cañería del módulo de relojes, como `dashRequest`: nadie la dispara directamente. Por eso cuenta como
       pedido de red para quien la llama (`RED`, abajo), y las acciones de la persona —`relojAceptar`, `relojDesconectar` y
       `relojComprobar` con su botón— bloquean la hoja y encienden el cargador en el botón.
       `relojCargar` trae lo que la hoja y el inicio muestran: al abrir la app, al volver de la página del fabricante, después de
       desconectar. Es como `tareasCargar`: bloquear el inicio por una lectura que nadie pidió sería el defecto al revés. Cuando la pide
       la persona («Actualizar», `relojRefrescar`), el cargador va en su botón. */
    'relojPedir', 'relojCargar'
  ];
  /* Qué cuenta como pedido de red: la cañería común y la de cada módulo que esté en FONDO como tal. Sin `relojPedir` acá, este caso no
     veía ninguna acción de los relojes: ninguna llama a `fetchConReloj` directamente. */
  const RED = /\b(dashRequest|fetchConReloj|relojPedir)\s*\(/;

  const fuente = [...document.querySelectorAll('script')].map(s => s.textContent).join('\n');
  const lineas = fuente.split('\n');

  // rangos de las funciones declaradas en columna 0
  const rangos = [];
  for (let i = 0; i < lineas.length; i++) {
    /* ⚠️ `async` INCLUIDO. El patrón exigía que la línea empezara con `function`, así que este
       trinquete no veía NINGUNA función declarada `async function` — hoy hay dos y una pide a la
       red. O sea que alcanzaba con escribir `async` adelante para que una acción sin bloqueo
       pasara desapercibida: el mismo defecto que este caso agarró el 2026-09-03, reintroducible
       con una palabra. */
    const m = /^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/.exec(lineas[i]);
    if (!m) continue;
    let prof = 0, j = i;
    while (j < lineas.length) {
      prof += (lineas[j].split('{').length - 1) - (lineas[j].split('}').length - 1);
      j++;
      if (prof <= 0 && j > i) break;
    }
    rangos.push({ nombre: m[1], desde: i, hasta: j });
    i = j - 1;
  }

  const sinBloqueo = [];
  rangos.forEach(r => {
    const cuerpo = lineas.slice(r.desde, r.hasta).join('\n');
    if (!RED.test(cuerpo)) return;
    if (FONDO.indexOf(r.nombre) >= 0) return;
    if (/\b(conBloqueo|conCarga|cargaBloquear)\s*\(/.test(cuerpo)) return;
    sinBloqueo.push(r.nombre);
  });

  /* ⚠️ GUARDA: el barrido tiene que haber encontrado algo. Si la regex deja de enganchar —o si el
     conteo de llaves se desincroniza y el recorrido salta hasta el final del archivo—, `sinBloqueo`
     queda vacío y el caso da VERDE sin haber mirado una sola función. */
  PRUEBAS.alMenos(rangos.length, 700,
    'el barrido tiene que encontrar las funciones del archivo; si encontró ' + rangos.length +
    ', la detección se rompió y este caso no está midiendo nada');
  PRUEBAS.igual(sinBloqueo, [],
    'estas funciones piden al servidor por una acción de la persona y no bloquean su pantalla: ' +
    'o se envuelven con conBloqueo(), o se agregan a la lista de las que corren en segundo plano');

  /* ⚠️ P190 · EL SEGUNDO TRINQUETE: QUE SE VEA. Este caso garantizaba sólo el bloqueo (`inert` + atenuación a .72),
     que es justo lo que Franco NO cuenta como feedback («la animación de cargando que te di, la de los cuadraditos»).
     Por eso «Actualizar» de Tus tareas estaba en verde sin cargador (auditoría de uso real, barrido A). Ahora toda
     función de red disparada por la persona tiene que mostrar algo en su cuerpo —el cargador en el botón, el esqueleto,
     la caja de cuadraditos, la franja de relectura, el esqueleto del panel, el giro del ↻— o estar en DELEGAN con la
     justificación de dónde vive su feedback. Una función nueva sin nada de esto pone el caso en rojo. */
  /* `btnSpin(x, true` y no `btnSpin(`: apagarlo en un `.finally` no es feedback. Y se mide el código sin comentarios:
     una función que sólo MENCIONA el cargador en la prosa no lo muestra (instrumentos-que-mienten). Las que corren
     de fondo (`FONDO`) no entran: su feedback, si lo tienen, vive en quien las pinta (`renderInforme`, `tareasFichaHtml`,
     la fila optimista de `ausTocar`). */
  const VISIBLE = /\bbtnSpin\s*\([^,]+,\s*true|\b(skeletonHtml|cargandoHtml|cargaConMinimo|dashMostrarEsqueleto|franjaCargando)\s*\(|classList\.add\('spin'\)/;
  const sinComentarios = c => c.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  const sinFeedback = [];
  rangos.forEach(r => {
    const cuerpo = sinComentarios(lineas.slice(r.desde, r.hasta).join('\n'));
    if (!RED.test(cuerpo)) return;
    if (FONDO.indexOf(r.nombre) >= 0) return;
    if (VISIBLE.test(cuerpo)) return;
    sinFeedback.push(r.nombre);
  });
  PRUEBAS.igual(sinFeedback, [],
    'estas funciones piden al servidor por una acción de la persona y NO MUESTRAN NADA mientras viaja (sólo la ' +
    'atenuación): btnSpin en el botón, esqueleto, cargandoHtml o franjaCargando — o DELEGAN, con el porqué');
  /* DISCRIMINADOR del trinquete: una función inventada con fetch y sin feedback tiene que caer */
  const falsa = 'function p190Falsa(){ /* btnSpin(b, true) */ return conBloqueo(el, fetchConReloj(url)).finally(() => btnSpin(b, false)); }';
  PRUEBAS.cierto(/\b(dashRequest|fetchConReloj)\s*\(/.test(sinComentarios(falsa)) && !VISIBLE.test(sinComentarios(falsa)), 'DISCRIMINADOR · una función con fetch, que sólo apaga el cargador y lo menciona en un comentario, cae en el trinquete');
  PRUEBAS.cierto(VISIBLE.test('function x(){ btnSpin(b, true); return fetchConReloj(u); }'), 'y una que lo enciende pasa');
  PRUEBAS.cierto(RED.test('function x(){ return relojPedir("wearable_estado"); }'), 'DISCRIMINADOR · llamar a la cañería de los relojes cuenta como pedido de red');
});
