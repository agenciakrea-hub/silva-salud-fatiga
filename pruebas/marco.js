/* ══════════════════════════════════════════════════════════════════════════════════════════════
   MARCO DE PRUEBAS · Silva Salud Fatiga                                            (L2a, 2026-08-27)

   Qué es: lo mínimo para escribir un caso de prueba y que el resultado se entienda sin abrir nada.

   POR QUÉ ASÍ Y NO CON UNA HERRAMIENTA DE VERDAD
   En esta máquina NO hay Node (verificado: `node --version` no existe ni en bash ni en PowerShell),
   así que Jest/Vitest/Playwright quedan descartados. Python sí hay, pero Python no ejecuta
   JavaScript, y TODO lo que hay que probar es JavaScript: la app es un `index.html` con el script
   inline, y el endpoint es un `.gs` que también es JavaScript.
   Queda una sola opción real: correr las pruebas EN EL NAVEGADOR, contra la app de verdad.
   Eso además es una ventaja, no un consuelo: las pruebas que más falta hacen acá (que un botón no
   quede tapado, que un desplegable no corte contenido, que un color tenga contraste) sólo se pueden
   comprobar sobre el DOM real, con medidas reales. Un DOM simulado justamente no las agarraría.
   Ver `LEEME.md`.

   REGLA DE ORO DEL REPORTE: si un caso falla, el reporte tiene que decir **qué esperaba, qué
   obtuvo y por qué importa**, sin que nadie tenga que abrir el código para entenderlo. Un `false`
   suelto no sirve: la mitad de los bugs de esta sesión aparecieron porque una medición mía daba un
   valor raro y hubo que investigar de dónde salía.
   ══════════════════════════════════════════════════════════════════════════════════════════════ */

(function (global) {
  'use strict';

  const PRUEBAS = {
    _grupo: '(sin grupo)',
    _casos: [],
    _actual: null,
  };

  /* Agrupa los casos que siguen. Es sólo para leer el reporte. */
  PRUEBAS.grupo = function (nombre) {
    PRUEBAS._grupo = String(nombre);
  };

  /* Declara un caso. `fn` puede ser async. NO se corre acá: se junta y se corre todo junto en
     `correr()`, así un caso que explota no impide que corran los demás. */
  PRUEBAS.caso = function (nombre, fn) {
    PRUEBAS._casos.push({ grupo: PRUEBAS._grupo, nombre: String(nombre), fn: fn });
  };

  /* ── Comprobaciones ────────────────────────────────────────────────────────────────────────
     Todas reciben `porque`: la razón por la que el caso existe. Es obligatorio de hecho (si no se
     pasa, el reporte queda cojo). Es lo que hace que dentro de seis meses se entienda si el caso
     sigue teniendo sentido o quedó viejo. */

  function anotar(ok, esperaba, obtuvo, porque) {
    PRUEBAS._actual.comprobaciones.push({ ok: ok, esperaba: esperaba, obtuvo: obtuvo, porque: porque || '' });
    if (!ok) PRUEBAS._actual.ok = false;
  }

  /* Comparación profunda por valor. Se usa JSON y no `===` porque casi todo lo que se compara acá
     son objetos (un plan de ciclo, una respuesta del endpoint) y `===` daría falso siempre. */
  function mismo(a, b) {
    if (a === b) return true;
    if (typeof a !== typeof b) return false;
    if (a === null || b === null) return a === b;
    if (typeof a !== 'object') return false;
    /* ⚠️ LO QUE NO ES UN OBJETO PLANO SE COMPARA POR IDENTIDAD, Y ESTO DEJABA CINCO CASOS EN VACÍO.
       Un elemento del DOM tiene TODAS sus propiedades en el prototipo, así que `Object.keys(el)` es
       `[]` y `orden(el)` da `{}`. O sea que dos elementos CUALESQUIERA serializaban los dos a "{}"
       y `mismo()` devolvía true. Las cinco comprobaciones del atrapado de foco de L4 son de la
       forma `PRUEBAS.igual(document.activeElement, otroElemento)`: pasaban siempre, aunque se
       sacara el manejador de Tab del overlay entero. Lo mismo con Map, Set, Date y funciones.
       Sólo se comparan por valor los objetos planos y los arrays; para el resto, `===`. */
    if (!esPlano(a) || !esPlano(b)) return false;
    try { return JSON.stringify(orden(a)) === JSON.stringify(orden(b)); } catch (e) { return false; }
  }
  /* Objeto plano = literal o `Object.create(null)`. Un nodo del DOM, un Map, un Set, una Date o una
     instancia de una clase NO lo son, y compararlos por sus claves propias es comparar nada. */
  function esPlano(v) {
    if (Array.isArray(v)) return true;
    if (!v || typeof v !== 'object') return false;
    const proto = Object.getPrototypeOf(v);
    return proto === Object.prototype || proto === null;
  }
  /* Ordena las claves para que {a:1,b:2} y {b:2,a:1} se consideren iguales: en un objeto el orden
     de las claves no es información, y sin esto un caso fallaría por algo que no es un error. */
  function orden(v) {
    if (Array.isArray(v)) return v.map(orden);
    if (v && typeof v === 'object') {
      const o = {};
      Object.keys(v).sort().forEach(k => { o[k] = orden(v[k]); });
      return o;
    }
    return v;
  }

  PRUEBAS.igual = function (obtuvo, esperaba, porque) {
    anotar(mismo(obtuvo, esperaba), esperaba, obtuvo, porque);
  };

  PRUEBAS.cierto = function (cond, porque) {
    anotar(!!cond, true, !!cond, porque);
  };

  PRUEBAS.falso = function (cond, porque) {
    anotar(!cond, false, !!cond, porque);
  };

  /* Para números que no tienen que ser exactos sino estar por encima de un piso: contraste,
     área de toque, etc. Guarda el número real en el reporte, no sólo si pasó — cuando algo queda
     apenas arriba del mínimo conviene verlo. */
  PRUEBAS.alMenos = function (obtuvo, minimo, porque) {
    const n = Number(obtuvo);
    anotar(isFinite(n) && n >= minimo, '>= ' + minimo, n, porque);
  };

  PRUEBAS.comoMucho = function (obtuvo, maximo, porque) {
    const n = Number(obtuvo);
    anotar(isFinite(n) && n <= maximo, '<= ' + maximo, n, porque);
  };

  /* Para lo que existe o no existe en el DOM. `sel` es un selector; el mensaje sale solo. */
  PRUEBAS.existe = function (sel, porque) {
    anotar(!!document.querySelector(sel), 'existe ' + sel, !!document.querySelector(sel), porque);
  };

  /* ── Medir a OTRO tamaño de pantalla ───────────────────────────────────────────────────────
     ⚠️ POR QUÉ EXISTE ESTO, que es el agujero más caro que tuvo la suite.
     La app corre en un iframe de 390x844 FIJO, así que TODA la suite media siempre a ese tamaño.
     Los defectos que sólo aparecen en otro tamaño eran invisibles acá y sólo salían si a alguien
     se le ocurría ir a mirarlos a mano. Y pasó exactamente eso: el arreglo de P1 tocó una regla
     base, midió a dos anchos —los dos con más de 760 px de alto— y dio el trabajo por terminado.
     La rama de "pantalla baja" del CSS, que redeclara varias de esas mismas propiedades, siguió
     con los DOS errores originales. Se descubrió a mano, midiendo a 375x667, y para entonces ya
     estaba pusheado como resuelto.
     Que un arreglo tape un agujero y deje el de al lado abierto no es distracción: es que nada lo
     comprobaba. Con esto, un caso puede recorrer los tamaños de verdad.

     Se le cambia el tamaño al PROPIO iframe, así que las media queries responden como en un
     teléfono real — no es una simulación. Y se devuelve como estaba pase lo que pase.

     ⚠️ SIN ESPERAS, Y NO ES UNA OPTIMIZACIÓN: es lo único que funciona acá.
     La primera versión esperaba 120 ms después de redimensionar, "para que el navegador rehiciera
     el layout". Con la pestaña oculta —que acá lo está siempre— el navegador ESTRANGULA los
     temporizadores: primero a uno por segundo y, pasados unos minutos, a uno por MINUTO. La suite
     quedó clavada media hora en un solo caso.
     Leer una medida (`offsetWidth`) obliga al navegador a recalcular estilo y layout en el acto,
     que es justo lo que se necesitaba. Comprobado midiendo las dos formas en tres tamaños por dos
     tamaños de letra: los doce resultados, idénticos.
     REGLA GENERAL PARA ESTA SUITE: nada de `setTimeout` para "esperar a que se acomode". Forzar el
     recálculo y medir. */
  /* ⚠️ P182 · ESPERAR LA CONDICIÓN, NUNCA EL RELOJ. Varios casos medían layout después de un
     `setTimeout` fijo —350 ms, 450 ms— elegido a ojo porque «alcanzaba». Alcanzaba mientras la
     pestaña de pruebas estuviera oculta y Chrome estrangulara los timers a ~1 s: esos «450 ms» eran
     en realidad mil. El día que el entorno dejó de estrangularlos, siete casos empezaron a medir a
     destiempo y la suite pasó a dar ocho rojos que NO eran de la app. Uno de ellos ya lo decía en
     su propio comentario: «esta prueba pasaba POR SUERTE DE TIEMPOS».
     `esperarA` resuelve la clase entera: espera a que la condición se cumpla, con un tope generoso,
     y devuelve si se cumplió. Un caso que la use mide lo mismo con los timers estrangulados y sin
     estrangular — que es la única forma de que un verde signifique algo.
     ⚠️ Devuelve `false` en vez de lanzar: el caso decide si eso es una falla o un salteo honesto. */
  PRUEBAS.esperarA = async function (cond, tope, paso) {
    const t0 = Date.now(), lim = tope || 3000, p = paso || 25;
    for (;;) {
      let ok = false;
      try { ok = !!cond(); } catch (e) { ok = false; }
      if (ok) return true;
      if (Date.now() - t0 >= lim) return false;
      await new Promise(r => setTimeout(r, p));
    }
  };

  /* Fuerza `document.hidden` durante `fn` y lo restaura al salir. Varios casos miden qué hace la app
     al pasar a segundo plano y HEREDABAN el estado del entorno —uno hasta lo decía: «en este entorno
     el documento está oculto»—, así que el resultado dependía de si la pestaña estaba en foco.
     Lo que un caso necesita lo fuerza; lo que hereda, lo condiciona. */
  PRUEBAS.conOculto = async function (oculto, fn) {
    const desc = Object.getOwnPropertyDescriptor(Document.prototype, 'hidden');
    let val = !!oculto;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => val });
    try { return await fn(function (v) { val = !!v; }); }
    finally { if (desc) Object.defineProperty(document, 'hidden', desc); else { try { delete document.hidden; } catch (e) {} } }
  };

  /* ⚠️ P182 · MEDIR CON LAS ANIMACIONES APAGADAS. Los casos de layout abren un overlay con
     `classList.add('show')` y miden enseguida — pero eso dispara la transición de `.overlay`
     (220 ms de opacidad) y, si hay `transform`, el rectángulo que devuelve `getBoundingClientRect`
     durante esa ventana no es el final. Con la pestaña oculta las animaciones no corren y la
     medición sale estable por casualidad; con la pestaña visible sí corren y el mismo caso mide a
     mitad de camino. Cinco de los siete rojos «de entorno» eran exactamente eso.
     Apagar transición y animación durante la medición la vuelve determinista en los dos entornos.
     No cambia el layout final: sólo saca el camino hacia él. */
  PRUEBAS.sinAnimaciones = function (fn) {
    const st = document.createElement('style');
    st.textContent = '*,*::before,*::after{transition:none !important;animation:none !important}';
    document.head.appendChild(st);
    void document.body.offsetWidth;
    try { return fn(); }
    finally { st.remove(); }
  };

  /* ⚠️ EL HISTORIAL ES ESTADO GLOBAL Y SUS EVENTOS LLEGAN TARDE. `history.back()` no entrega su
     `popstate` en el acto: lo entrega en una tarea posterior, así que el `back()` de un caso puede
     aterrizar en el medio del caso SIGUIENTE. En esta app eso no es inocuo: el manejador de
     `popstate` baja `_navConsumiendo` —un booleano, no un contador— y corre `silvaAtras()`, que
     cierra overlays y vuelve a apilar. Un caso que mide el historial sin esperar a que se vacíe lo
     pendiente está midiendo una carrera contra los casos que corrieron antes.
     Eso es lo que hacía intermitentes a los tres casos de historial de la suite, con un
     diagnóstico distinto cada vez. Devuelve `false` si se agotó el tope y el historial sigue
     moviéndose: el caso que la use tiene que fallar POR ESO, y decirlo, en vez de acusar al código. */
  PRUEBAS.historialQuieto = async function (calma, tope) {
    const c = calma || 90, t = tope || 1200;
    let ultimo = Date.now();
    const h = function () { ultimo = Date.now(); };
    window.addEventListener('popstate', h);
    try {
      const t0 = Date.now();
      while (Date.now() - ultimo < c && Date.now() - t0 < t) {
        await new Promise(r => setTimeout(r, 20));
      }
      return Date.now() - ultimo >= c;
    } finally { window.removeEventListener('popstate', h); }
  };

  /* ⚠️ P184 · MEDIR EN UN TEMA, CON LA PRUEBA DE QUE EL TEMA SE APLICÓ. Los casos de contraste
     hacían `setAttribute('data-tema', tema)` y medían enseguida con `getComputedStyle`. P182 encontró
     una vez a Chrome sirviendo el color final CACHEADO después del cambio (81 lecturas en 2 s con el
     valor del tema anterior): un auditor que mide así puede estar comparando un tema consigo mismo y
     dar «0 defectos» sobre un tema que nunca miró. Hoy no se reproduce, y justamente por eso no se
     puede confiar: el auditor tiene que COMPROBARLO cada vez.
     Cómo: una sonda (un div con `var(--card)`/`var(--text)`) leída en el tema pedido y en el otro. Si el color
     final no difiere entre los dos, el tema no llegó a la resolución y se lanza —el caso se pone rojo
     POR ESO, y lo dice— en vez de medir aire. Devuelve lo que devuelva `fn`, restaura el tema. */
  PRUEBAS.enTema = function (tema, fn, sondaPropia) {
    const html = document.documentElement;
    const previo = html.getAttribute('data-tema');
    const poner = function (t) { if (t) html.setAttribute('data-tema', t); else html.removeAttribute('data-tema'); };
    /* La sonda por defecto es un div fuera de pantalla pintado con `var(--card)` y `var(--text)`: una
       PROPIEDAD que depende de los tokens, que es justo lo que P182 vio cacheado (los tokens sí
       cambiaban; la propiedad que los usaba, no). No sirve una `.card` suelta: esa clase no existe
       global y medía transparente en los dos temas. Un caso puede pasar el elemento que va a medir
       (`sondaPropia`, elemento o selector) para que el centinela lea EXACTAMENTE ese nodo. */
    let sonda = (typeof sondaPropia === 'string') ? document.querySelector(sondaPropia) : sondaPropia;
    let creada = false;
    if (!sonda) {
      sonda = document.createElement('div');
      sonda.style.cssText = 'position:absolute;left:-9999px;top:0;width:10px;height:10px;' +
        'background:var(--card);color:var(--text);';
      document.body.appendChild(sonda);
      creada = true;
    }
    const leer = function () {
      const cs = getComputedStyle(sonda);
      return cs.backgroundColor + '|' + cs.color + '|' + cs.backgroundImage;
    };
    try {
      const otro = (tema === 'oscuro') ? 'claro' : 'oscuro';
      poner(otro);   void sonda.offsetWidth;
      const enOtro = leer();
      poner(tema);   void sonda.offsetWidth;
      const enEste = leer();
      if (enEste === enOtro) {
        throw new Error('el tema «' + tema + '» no se aplicó a la resolución de estilos (la sonda mide ' +
          enEste + ' en los dos temas): medir ahora sería comparar un tema consigo mismo');
      }
      return fn(tema);
    } finally {
      if (creada) sonda.remove();
      poner(previo);
    }
  };

  PRUEBAS.enVentana = function (ancho, alto, fn) {
    const marco = window.frameElement;
    /* Sin iframe (alguien corriendo la suite a mano en la app) se mide al tamaño que haya, en vez
       de fallar: es preferible una comprobación menos exigente que una falla que no es del código. */
    if (!marco) return fn(innerWidth, innerHeight);
    const antes = { w: marco.style.width, h: marco.style.height };
    marco.style.width = ancho + 'px';
    marco.style.height = alto + 'px';
    void document.body.offsetWidth;
    try { return fn(innerWidth, innerHeight); }
    finally {
      marco.style.width = antes.w;
      marco.style.height = antes.h;
      void document.body.offsetWidth;
    }
  };

  /* Los tamaños de referencia del proyecto (R12) más los dos que hicieron falta para encontrar
     defectos reales: 320 de ancho, que es el teléfono más angosto que sigue en uso, y 375x667, que
     es el que entra en la rama de pantalla baja del CSS y ninguna prueba miraba. */
  PRUEBAS.VENTANAS = [
    { w: 320,  h: 800, q: 'teléfono angosto' },
    { w: 375,  h: 667, q: 'teléfono bajo (rama de pantalla baja)' },
    { w: 390,  h: 844, q: 'teléfono típico' },
    { w: 768,  h: 1024, q: 'tableta' },
    { w: 1366, h: 768, q: 'computadora' }
  ];

  /* ── Correr todo ───────────────────────────────────────────────────────────────────────────
     Devuelve el reporte. Un caso que LANZA no rompe la corrida: se marca como fallado con el
     error como "obtuvo". Eso importa porque un `TypeError` en el caso 2 no debe ocultar que los
     casos 3 a 40 estaban bien. */
  /* ⚠️ TOPE POR CASO. Sin esto, un caso que nunca resuelve cuelga la SUITE ENTERA: el panel se
     queda en "corriendo…" para siempre y no reporta ni los 300 casos que ya habían pasado. Me pasó
     dos veces el 2026-09-03, las dos por lo mismo — un `throw` adentro de un `setTimeout` no
     rechaza la promesa del caso, así que el `await` espera un `resolve()` que ya nunca va a llegar.
     Un caso colgado ahora se reporta como falla y la corrida sigue. El caso puede seguir vivo en
     segundo plano y ensuciar a los que vienen, y eso es feo — pero infinitamente menos feo que
     perder el reporte completo. 10 s es holgado: el más lento de la suite (A2c, que rasteriza seis
     tamaños) no pasa de 1,5 s. */
  const TOPE_POR_CASO = 10000;
  function conTope(promesa, tope){
    const ms = tope || TOPE_POR_CASO;
    let reloj;
    return Promise.race([
      Promise.resolve(promesa).finally(() => clearTimeout(reloj)),
      new Promise((_, rechazar) => {
        reloj = setTimeout(() => rechazar(new Error(
          'el caso no terminó en ' + (ms/1000) + ' s y se dio por colgado. Casi siempre ' +
          'es una promesa que nunca resuelve: un `throw` adentro de un setTimeout, o un `await` de ' +
          'requestAnimationFrame (acá la pestaña está oculta y rAF NO dispara nunca — ver LEEME.md)'
        )), ms);
      })
    ]);
  }
  /* Se expone para que el propio marco pueda probarse: ver el caso del tope en `humo-marco.js`. */
  PRUEBAS._conTope = conTope;

  /* ══════════════════════════════════════════════════════════════════════════════════════════
     P234 · LOS STUBS SE RESTAURAN ENTRE CASO Y CASO, pase lo que pase
     ══════════════════════════════════════════════════════════════════════════════════════════
     ⚠️ UN CASO QUE MUERE POR EL TOPE NUNCA LLEGA A SU `finally`, así que el `fetch` falso que
     instaló queda vivo y lo heredan TODOS los que vienen. Medido dos veces el 2026-10-07: una
     corrida dio **74 casos en rojo** con el mismo código que minutos antes había dado 0, y de esos
     74, **25 eran el timeout y 25 el mismo `r.text is not a function`** — un solo defecto contado
     veinticinco veces. Treinta y cinco mensajes idénticos no son treinta y cinco defectos.
     Va ACÁ y no en el `finally` de cada caso, por la misma razón que el `sincronizarInert` de abajo:
     puesto en cada uno, el próximo caso que alguien escriba nace con el problema. R18 pide que cada
     caso restaure en el `.finally()` de su promesa, y sigue pidiéndolo — esto es la red de abajo,
     para que un caso mal escrito arruine UN resultado y no doscientos.
     ⚠️ La lista sale de MEDIR qué stubean los casos, no de adivinar:
         grep -ohE "window\.[a-zA-Z_]+ = " pruebas/casos/*.js | sed 's/window\.//; s/ = //' | sort | uniq -c | sort -rn
     El 2026-10-07 daba: fetchConReloj 207 · fetch 195 · showToast 125 · dashRequest 65 · gestPost 59
     · confirm 49 · offHayConexion 44 · haptic 28 · navConsumir 26 · y siete más con ~10.
     Si aparece uno nuevo y no está acá, esto no lo protege: por eso el reporte DICE cuál quedó
     sucio, en vez de restaurarlo en silencio. */
  const STUBEABLES = ['fetch', 'fetchConReloj', 'showToast', 'dashRequest', 'gestPost', 'confirm',
                      'offHayConexion', 'haptic', 'navConsumir', 'tareasCargar', 'sesPersonaToken',
                      'misSincronizar', 'bitacoraRegistrar', 'empEncolar', 'listasCacheLimpiar',
                      'alert', 'prompt',
                      /* K07 · la recarga de «Salir a la entrada» y del cambio de persona: la reemplazan los casos de K07, y la foto
                         limpia es el candado de `correr.js` (un caso que muriera por el tope dejaría puesta la suya) */
                      'personaRecargar'];
  function stubsFoto(){
    const f = Object.create(null);
    STUBEABLES.forEach(k => { try { f[k] = window[k]; } catch(e){} });
    return f;
  }
  function stubsRestaurar(foto){
    const sucios = [];
    STUBEABLES.forEach(k => {
      try { if (window[k] !== foto[k]) { sucios.push(k); window[k] = foto[k]; } } catch(e){}
    });
    return sucios;
  }
  PRUEBAS._stubsFoto = stubsFoto;
  PRUEBAS._stubsRestaurar = stubsRestaurar;
  PRUEBAS._stubeables = STUBEABLES;

  PRUEBAS.correr = async function () {
    /* ⚠️ La foto se toma UNA vez, antes del primer caso: es el estado limpio de la app. Tomarla
       antes de cada caso congelaría el stub que dejó el anterior como si fuera lo normal. */
    const limpio = stubsFoto();
    /* P234 · se expone para que un caso pueda preguntar «¿arranqué limpio?». NO es tautológico:
       la foto es de ANTES del primer caso, así que comparar contra ella responde «¿alguien lo
       cambió desde el arranque?». Tautológico sería que el caso tomara su propia foto. */
    PRUEBAS._stubsLimpio = limpio;
    for (const c of PRUEBAS._casos) {
      PRUEBAS._actual = { grupo: c.grupo, nombre: c.nombre, ok: true, comprobaciones: [], error: null };
      try {
        await conTope(c.fn());
      } catch (e) {
        PRUEBAS._actual.ok = false;
        PRUEBAS._actual.error = (e && e.message) ? e.message : String(e);
      }
      /* ⚠️ EL `inert` DE LOS OVERLAYS SE PONE AL DÍA ENTRE CASO Y CASO. La app lo sincroniza con un
         MutationObserver, que es ASÍNCRONO: un caso que abre o cierra un overlay y mide en el mismo
         tick ve el estado que dejó el caso anterior, no el suyo. Eso hacía que dos casos ajenos
         —uno de M1 y uno del portal— pasaran o fallaran según el ORDEN en que corrieran, que es lo
         peor que le puede pasar a una suite: el resultado deja de depender del código.
         Va acá, una vez, y no en el `finally` de cada caso que abra un overlay: puesto en cada uno,
         el próximo caso que alguien escriba nace con el problema. */
      try { if (typeof app !== 'undefined' && app.sincronizarInert) app.sincronizarInert(); } catch(e){}
      try { if (window.sincronizarInert) window.sincronizarInert(); } catch(e){}

      /* ⚠️ P392 · Y LOS OVERLAYS CERRADOS TERMINAN DE CERRARSE. `.overlay` cierra con una transición de `display` con
         `allow-discrete` (P048): al sacarle `.show` sigue en `display:flex` hasta que la transición termina, y con la
         pestaña sin pintar no termina nunca. El overlay «cerrado» quedaba pintado, y lo que vive adentro medía como
         visible en los casos siguientes. Así se explicó U2c: midió el cartel de recordar 33 casos después de que `s4b`
         cerrara el portal —ningún caso lo dejaba abierto, medido con la pila de cada cambio de clase—, y daba rojo o
         verde según cuánto había avanzado el deslizamiento del cartel (2 de 4 corridas en rojo el 2026-11-04).
         Con la pestaña a la vista eso pasa solo, en 0,22 s; acá se adelanta entre caso y caso. Sólo las transiciones
         del overlay mismo: al quedar en `display:none`, lo de adentro se apaga solo. */
      try {
        document.querySelectorAll('.overlay:not(.show)').forEach(o => {
          o.getAnimations().forEach(a => { try { if (a instanceof CSSTransition) a.finish(); } catch(e){} });
        });
      } catch(e){}

      /* P234 · y los stubs vuelven a lo que eran. Si el caso PASÓ y dejó algo puesto, es un defecto
         del caso (R18) y se dice; si ya falló, se restaura callado — el error que importa es el otro. */
      const sucios = stubsRestaurar(limpio);
      if (sucios.length) {
        PRUEBAS._actual.stubsSucios = sucios;
        if (PRUEBAS._actual.ok) {
          PRUEBAS._actual.ok = false;
          /* ⚠️ EL MENSAJE DICE EL HECHO, NO LA CAUSA. La primera versión afirmaba
             «restaurar en el `.finally()` de la promesa» — y el primer caso que esto cazó de
             verdad (`a3`, la cédula inválida) no tenía nada asíncrono: tenía un SEGUNDO bloque
             que volvía a pisar `prompt` y no lo restauraba nunca. Un diagnóstico que elige una
             de dos causas manda a buscar al lugar equivocado. */
          PRUEBAS._actual.error = 'el caso terminó dejando puestos ' + sucios.join(', ') +
            ' — o no los restaura (¿un segundo bloque sin `finally`?), o los restaura en el ' +
            '`finally` SINCRÓNICO de un caso que dispara trabajo asíncrono (R18)';
        }
      }

      /* Un caso sin ninguna comprobación es un caso que no prueba nada. Pasa si alguien escribe
         el caso y se olvida de comprobar: se marca como falla para que no dé verde en falso. */
      if (!PRUEBAS._actual.comprobaciones.length && !PRUEBAS._actual.error) {
        PRUEBAS._actual.ok = false;
        PRUEBAS._actual.error = 'el caso no comprobó nada (¿falta un PRUEBAS.igual/cierto/...?)';
      }
      c.resultado = PRUEBAS._actual;
    }
    return PRUEBAS.reporte();
  };

  PRUEBAS.reporte = function () {
    const casos = PRUEBAS._casos.map(c => c.resultado).filter(Boolean);
    const fallados = casos.filter(c => !c.ok);
    const fallas = [];
    fallados.forEach(c => {
      if (c.error) {
        fallas.push({ grupo: c.grupo, caso: c.nombre, error: c.error });
        return;
      }
      c.comprobaciones.filter(x => !x.ok).forEach(x => {
        fallas.push({
          grupo: c.grupo, caso: c.nombre,
          esperaba: x.esperaba, obtuvo: x.obtuvo, porque: x.porque
        });
      });
    });
    /* ══════════════════════════════════════════════════════════════════════════════════════
       P234 · EL MISMO MENSAJE N VECES ES UN DEFECTO, NO N
       ══════════════════════════════════════════════════════════════════════════════════════
       ⚠️ Medido el 2026-10-07: una corrida dio 74 casos en rojo y leerla de a uno costó media hora
       para descubrir que eran DOS causas —25 timeouts y 25 veces el mismo `r.text is not a
       function`, que era la cascada de los primeros—. El reporte listaba 74 líneas y ninguna decía
       que 50 de ellas eran lo mismo.
       `porCausa` agrupa por el texto del error (o de la primera comprobación fallada), ordenado por
       cuántos casos comparte. Dos reglas para leerlo, que están en `pruebas/LEEME.md`:
         · una causa con muchos casos y un `TypeError` sobre un stub es CASCADA, no N defectos;
         · si aparece `se dio por colgado`, todo lo que vino después es sospechoso. */
    const porCausa = {};
    fallados.forEach(c => {
      const prim = (c.comprobaciones || []).filter(x => !x.ok)[0];
      const clave = String(c.error || (prim && prim.porque) || '(sin mensaje)').slice(0, 90);
      (porCausa[clave] = porCausa[clave] || { casos: 0, ejemplos: [] }).casos++;
      if (porCausa[clave].ejemplos.length < 3) porCausa[clave].ejemplos.push(c.nombre);
    });
    const causas = Object.keys(porCausa).map(k => ({ causa: k, casos: porCausa[k].casos,
                                                     ejemplos: porCausa[k].ejemplos }))
                         .sort((a, b) => b.casos - a.casos);
    const colgados = fallados.filter(c => String(c.error || '').indexOf('se dio por colgado') >= 0).length;
    const conStubsSucios = fallados.filter(c => c.stubsSucios).map(c => c.nombre);
    return {
      ok: fallados.length === 0,
      total: casos.length,
      pasaron: casos.length - fallados.length,
      fallaron: fallados.length,
      /* P234 · cuántas CAUSAS distintas hay detrás de los casos fallados */
      causas: causas,
      causasDistintas: causas.length,
      /* P234 · si esto es > 0, la corrida está sospechada de cascada: un caso que muere por el tope
         no llega a su `finally` y deja sus stubs puestos. La corrida no sirve como verde. */
      colgados: colgados,
      stubsSucios: conStubsSucios,
      /* Cuántas comprobaciones corrieron en total. Sirve para detectar el caso silencioso de
         "todo verde porque en realidad no se ejecutó casi nada" — que ya nos pasó con una suite
         que daba verde sin probar nada (ver la memoria de tests en base limpia). */
      comprobaciones: casos.reduce((n, c) => n + c.comprobaciones.length, 0),
      fallas: fallas,
      /* TODOS los casos, no sólo los que fallaron: es lo que le permite al panel mostrar la lista
         completa con su tilde o su cruz. Ver la lista entera importa — si un caso desaparece
         porque alguien lo borró sin querer, en un reporte que sólo lista fallas no se nota. */
      detalle: casos,
      /* El detalle por grupo, para ver de un vistazo qué área está roja. */
      porGrupo: (function () {
        const g = {};
        casos.forEach(c => {
          if (!g[c.grupo]) g[c.grupo] = { pasaron: 0, fallaron: 0 };
          g[c.grupo][c.ok ? 'pasaron' : 'fallaron']++;
        });
        return g;
      })()
    };
  };

  /* Se limpia entre corridas: la página no se recarga entre una corrida y otra, así que sin esto
     los casos se irían acumulando y el total mentiría. */
  PRUEBAS.limpiar = function () {
    PRUEBAS._casos = [];
    PRUEBAS._grupo = '(sin grupo)';
    PRUEBAS._actual = null;
  };

  global.PRUEBAS = PRUEBAS;
})(window);
