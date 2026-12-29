/* ── M5 · Coherencia visual del inicio ──────────────────────────────────────────────────────────
   (2026-08-27)

   Todo lo que hay acá salió de MEDIR, no de mirar. Son propiedades que no rompen nada al
   romperse: nadie ve un error, sólo una pantalla que se siente hecha por partes distintas. Por eso
   quedan como prueba: es el tipo de cosa que se vuelve a desalinear sola con el próximo cambio. */

PRUEBAS.grupo('M5 · un solo radio para las tarjetas');

PRUEBAS.caso('las tarjetas del inicio comparten radio', () => {
  /* Antes había CUATRO valores para piezas que están una debajo de la otra: 18 (tile, rbtn,
     act-card), 16 (ini-estado), 14 (cic-mio-linea) y 12 en algunos íconos. Existiendo `--radius`,
     cada número escrito a mano es una decisión que nadie tomó. */
  CTX.resetear({ cargo: 'Piloto', esPiloto: true });
  const radios = {};
  document.querySelectorAll('#viewInicio .tile, #viewInicio .rbtn, #viewInicio .act-card, #viewInicio .ini-estado, #viewInicio .cic-mio-linea, #viewInicio .install')
    .forEach(e => {
      const r = getComputedStyle(e).borderRadius;
      (radios[r] = radios[r] || []).push(String(e.className).split(' ')[0]);
    });
  PRUEBAS.igual(Object.keys(radios).length, 1,
    'tarjetas del mismo rol con radios distintos hacen que la pantalla se vea hecha por partes: ' +
    Object.keys(radios).map(r => r + ' (' + [...new Set(radios[r])].join(',') + ')').join(' · '));
});

PRUEBAS.caso('el radio de un ícono es proporcional a su tamaño', () => {
  /* Acá me equivoqué al escribir la prueba antes que al escribir el CSS: había puesto que TODOS los
     íconos cuadrados compartieran radio, y falló mostrando 13 px y 9 px. Mirado de cerca, los de
     13 miden 42-44 px y los de 9 miden 30: 13/42 = 0.31 y 9/30 = 0.30. No era una inconsistencia,
     era una escala — y una escala es justamente lo que uno quiere.
     Lo que sí estaba mal es que el 9 no tenía nombre: aparecía escrito a mano en 15 reglas. Ahora
     es `--radius-xs`. Lo que se comprueba entonces es lo correcto: que dos íconos DEL MISMO TAMAÑO
     no tengan radios distintos, y que la proporción se mantenga entre escalones. */
  CTX.resetear({ cargo: 'Piloto', esPiloto: true });
  const porTam = {};
  document.querySelectorAll('#viewInicio .ic').forEach(e => {
    const r = getComputedStyle(e).borderRadius;
    if (r.indexOf('%') >= 0) return;                 // los círculos son otro rol
    const lado = Math.round(e.getBoundingClientRect().width);
    (porTam[lado] = porTam[lado] || new Set()).add(r);
  });
  const mezclados = Object.keys(porTam)
    .filter(lado => porTam[lado].size > 1)
    .map(lado => lado + ' px con radios ' + [...porTam[lado]].join(' y '));
  PRUEBAS.igual(mezclados, [], 'dos íconos del mismo tamaño con radios distintos sí es un descuido');

  const props = Object.keys(porTam).map(lado => parseFloat([...porTam[lado]][0]) / Number(lado));
  const dif = Math.max.apply(null, props) - Math.min.apply(null, props);
  PRUEBAS.comoMucho(dif, 0.05,
    'los escalones tienen que guardar la misma proporción, o el ícono chico se ve más cuadrado que el grande');
});

PRUEBAS.caso('el escalón chico de la escala tiene nombre', () => {
  /* 9 px estaba escrito a mano en 15 reglas. Un número repetido sin nombre es un número que la
     próxima persona cambia en 3 lugares de 15. */
  const fuente = [...document.querySelectorAll('style')].map(s => s.textContent).join('');
  PRUEBAS.cierto(/--radius-xs:\s*9px/.test(fuente), 'el token tiene que existir');
  PRUEBAS.igual((fuente.match(/border-radius:\s*9px/g) || []).length, 0,
    'y no tiene que quedar ninguno escrito a mano');
});

PRUEBAS.grupo('M5 · la entrada sigue el orden de la pantalla');

PRUEBAS.caso('nada entra antes que lo que tiene arriba', () => {
  /* Las animaciones ya eran coherentes (todas `fadeUp`, con una escalera 0 → .05 → .07 → .1), pero
     `.install` estaba en el primer escalón y en pantalla va DEBAJO del saludo: el banner aparecía
     antes que lo que está arriba de él. Se lee raro sin que se pueda señalar qué está mal. */
  CTX.resetear({ cargo: 'Piloto', esPiloto: true });
  const tenia = document.documentElement.classList.contains('sin-animaciones');
  document.documentElement.classList.remove('sin-animaciones');
  _iniYaEntro = false;
  renderSections();
  const orden = [];
  document.querySelectorAll('#viewInicio *').forEach(e => {
    if (e.closest('.cargador')) return;   // P190 · el cargador de cuadraditos late siempre: no es una animación de ENTRADA
    const cs = getComputedStyle(e);
    if (cs.animationName && cs.animationName !== 'none') {
      orden.push({ el: String(e.className).split(' ')[0], d: parseFloat(cs.animationDelay), y: e.getBoundingClientRect().top });
    }
  });
  if (tenia) document.documentElement.classList.add('sin-animaciones');
  orden.sort((a, b) => a.y - b.y);
  const fuera = [];
  for (let i = 1; i < orden.length; i++) {
    if (orden[i].d < orden[i - 1].d) fuera.push(orden[i].el + ' entra antes que ' + orden[i - 1].el + ', y va debajo');
  }
  PRUEBAS.igual(fuera, [], 'la entrada tiene que seguir el orden en que se lee la pantalla');
});

PRUEBAS.caso('todas usan la misma animación', () => {
  CTX.resetear({ cargo: 'Piloto', esPiloto: true });
  const tenia = document.documentElement.classList.contains('sin-animaciones');
  document.documentElement.classList.remove('sin-animaciones');
  _iniYaEntro = false;
  renderSections();
  const nombres = new Set();
  document.querySelectorAll('#viewInicio *').forEach(e => {
    if (e.closest('.cargador')) return;   // P190 · ídem: el cargador late, no entra
    const n = getComputedStyle(e).animationName;
    if (n && n !== 'none') nombres.add(n);
  });
  if (tenia) document.documentElement.classList.add('sin-animaciones');
  PRUEBAS.comoMucho(nombres.size, 1,
    'dos animaciones de entrada distintas en la misma pantalla se notan aunque nadie sepa decir por qué: ' + [...nombres].join(', '));
});

PRUEBAS.grupo('M5 · simetría y áreas de toque');

PRUEBAS.caso('las tarjetas de una misma fila miden lo mismo', () => {
  /* La grilla del inicio es de dos columnas. Si dos tarjetas de la misma fila tienen alturas
     distintas, la retícula se ve rota aunque cada tarjeta esté bien. */
  CTX.resetear({ cargo: 'Piloto', esPiloto: true });
  const filas = {};
  document.querySelectorAll('#sections .item').forEach(e => {
    const r = e.getBoundingClientRect();
    const y = Math.round(r.top);
    (filas[y] = filas[y] || []).push(Math.round(r.height));
  });
  const desparejas = Object.keys(filas)
    .filter(y => new Set(filas[y]).size > 1)
    .map(y => 'alturas ' + filas[y].join(' / '));
  PRUEBAS.igual(desparejas, [], 'una fila con tarjetas de distinto alto rompe la retícula');
});

PRUEBAS.caso('ningún objetivo de toque queda por debajo de 44 px', () => {
  /* Se usa con guantes, en un hangar, a veces de noche. Ya estaba bien; queda fijo para que un
     cambio de padding no lo baje sin que nadie lo note. */
  CTX.resetear({ cargo: 'Piloto', esPiloto: true });
  const chicos = [];
  document.querySelectorAll('#viewInicio button, #viewInicio a[href]').forEach(b => {
    const r = b.getBoundingClientRect();
    if (!r.width || !r.height) return;
    if (r.height < 44 || r.width < 44) chicos.push((String(b.className).split(' ')[0] || b.tagName) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
  });
  PRUEBAS.igual([...new Set(chicos)], [], 'con guantes, menos de 44 px es un toque que no entra');
});

PRUEBAS.grupo('M5 · lo que sólo se ve mirando');

PRUEBAS.caso('⚠️ en oscuro el mapa de actividad no está dado vuelta', () => {
  /* Esto no lo encontró ninguna medición: lo encontré MIRANDO la captura en tema oscuro, que era
     la primera vez que se miraba. Las cuatro intensidades estaban escritas a mano (R13), o sea
     iguales en los dos temas, y sobre fondo oscuro la escala quedaba invertida: l1 daba 13.02 de
     contraste y l4 daba 4.57. El día en que la persona más registró era el que MENOS se veía.
     Y el texto de ayuda, arriba de la grilla, dice "mientras más oscuro, más hiciste ese día". */
  const lum = c => { const m = (c.match(/[\d.]+/g) || [0,0,0]).map(Number);
    const f = x => { x = x/255; return x <= .03928 ? x/12.92 : Math.pow((x + .055)/1.055, 2.4); };
    return .2126*f(m[0]) + .7152*f(m[1]) + .0722*f(m[2]); };
  const ct = (a, b) => { const A = lum(a), B = lum(b);
    return (Math.max(A,B) + .05) / (Math.min(A,B) + .05); };

  const roto = [];
  /* P184 · `PRUEBAS.enTema` comprueba que el tema llegó a la resolución de estilos y restaura solo. */
  ['claro', 'oscuro'].forEach(tema => PRUEBAS.enTema(tema, () => {
    const card = document.querySelector('.act-card') || document.querySelector('#viewInicio .card');
    if (!card) return;
    const fondo = getComputedStyle(card).backgroundColor;
    const d = document.createElement('div'); card.appendChild(d);
    const esc = ['', 'l1', 'l2', 'l3', 'l4'].map(cl => {
      d.className = 'act-d' + (cl ? ' ' + cl : '');
      return ct(getComputedStyle(d).backgroundColor, fondo);
    });
    d.remove();
    for (let i = 1; i < esc.length; i++) {
      if (esc[i] <= esc[i - 1]) {
        roto.push(tema + ': el escalón ' + i + ' (' + esc[i].toFixed(2) +
          ') no resalta más que el anterior (' + esc[i - 1].toFixed(2) + ')');
      }
    }
  }));
  PRUEBAS.igual(roto, [],
    'más actividad tiene que verse MÁS, en los dos temas: si no, el gráfico dice lo contrario de lo que pasó');
});

PRUEBAS.caso('no quedan colores del mapa escritos a mano', () => {
  const fuente = [...document.querySelectorAll('style')].map(s => s.textContent).join('');
  const aMano = (fuente.match(/\.act-d\.l\d\s*\{[^}]*#[0-9a-fA-F]{3,6}/g) || []);
  PRUEBAS.igual(aMano, [], 'un color fijo es el mismo en los dos temas, y eso fue exactamente el bug (R13)');
});

PRUEBAS.caso('no dice "1 días seguidos"', () => {
  /* P183 · antes leía `rachaPintar.toString()`. Ahora se siembra UN día de actividad y se pinta
     la racha: tiene que decir la forma singular. Con dos, la plural. */
  PRUEBAS.igual(t('ini_racha_v_1'), '1 día seguido', 'tiene que existir la forma singular en español');
  const prevAct = localStorage.getItem(K_ACTIVIDAD);
  const cont = document.getElementById('actRacha');
  const raiz = cont ? null : (() => { const d = document.createElement('div'); d.id = 'actRacha'; document.body.appendChild(d); return d; })();
  try {
    localStorage.setItem(K_ACTIVIDAD, JSON.stringify({ [todayStr()]: 1 }));
    rachaPintar();
    const el = document.getElementById('actRacha');
    PRUEBAS.cierto(el.textContent.indexOf(t('ini_racha_v_1')) >= 0 && el.textContent.indexOf(t('ini_racha_v', { n: 1 })) < 0, 'con un día dice «' + t('ini_racha_v_1') + '», no «1 días seguidos»');
    localStorage.setItem(K_ACTIVIDAD, JSON.stringify({ [todayStr()]: 1, [fechaMasDias(todayStr(), -1)]: 1 }));
    rachaPintar();
    PRUEBAS.cierto(el.textContent.indexOf(t('ini_racha_v', { n: 2 })) >= 0, 'DISCRIMINADOR · con dos, la forma plural');
  } finally { if (prevAct == null) localStorage.removeItem(K_ACTIVIDAD); else localStorage.setItem(K_ACTIVIDAD, prevAct); if (raiz) raiz.remove(); else try { rachaPintar(); } catch(e){} }
});

PRUEBAS.caso('el texto de ayuda del mapa vale en los dos temas', () => {
  /* Consecuencia del arreglo anterior, y por poco se me pasa: la frase decía "mientras más oscuro,
     más hiciste ese día". En claro es cierta; en oscuro, con la rampa ya corregida, más actividad
     es más BRILLANTE, así que la frase pasó a decir exactamente lo contrario de lo que muestra el
     gráfico. Un arreglo que deja mintiendo al texto de al lado no es un arreglo. */
  const ayuda = t('act_ayuda') || '';
  PRUEBAS.falso(/más oscuro|darker/i.test(ayuda),
    'la explicación no puede hablar de claro/oscuro: eso cambia con el tema');
  PRUEBAS.cierto(/más fuerte|stronger/i.test(ayuda),
    'tiene que describir la intensidad, que es lo único cierto en los dos temas');
});

PRUEBAS.caso('⚠️ el contador de notificaciones se lee en los DOS temas', () => {
  /* Lo encontró el auditor de contraste al repasar M5, y es de los que más duelen: el globito usaba
     `--sem-rojo` de fondo, y en oscuro ese token vale #ff8a86 — un rojo CLARO, pensado para TEXTO
     sobre fondo oscuro. Usado como relleno con el número blanco encima daba 2.27:1, cuando con
     10.56 px y peso 900 hace falta 4.5. El contador que se agregó justamente para ver las tareas
     sin entrar, en tema oscuro no se leía.
     La lección es la de siempre acá: un token de TINTA no sirve como RELLENO. Por eso ahora es un
     par invariante (--badge-fill / --badge-ink), igual que --sev-fill-* y --entrada-chip. */
  const lum = c => { const m = (c.match(/[\d.]+/g) || [0,0,0]).map(Number);
    const f = x => { x = x/255; return x <= .03928 ? x/12.92 : Math.pow((x + .055)/1.055, 2.4); };
    return .2126*f(m[0]) + .7152*f(m[1]) + .0722*f(m[2]); };
  const ct = (a, b) => { const A = lum(a), B = lum(b);
    return (Math.max(A,B) + .05) / (Math.min(A,B) + .05); };

  const flojos = [];
  ['claro', 'oscuro'].forEach(tema => PRUEBAS.enTema(tema, () => {   // P184
    const b = document.getElementById('tareasBadge');
    if (!b) return;
    const cs = getComputedStyle(b);
    const c = ct(cs.color, cs.backgroundColor);
    if (c < 4.5) flojos.push(tema + ': ' + c.toFixed(2) + ':1');
  }));
  PRUEBAS.igual(flojos, [],
    'el número tiene que leerse sobre su propio relleno en los dos temas (10.56 px y peso 900 son texto chico: mínimo 4.5)');
});

PRUEBAS.caso('el globito no tiene colores escritos a mano', () => {
  const fuente = [...document.querySelectorAll('style')].map(s => s.textContent).join('');
  const regla = (fuente.match(/\.hh-badge\s*\{[^}]*\}/) || [''])[0];
  PRUEBAS.falso(/#[0-9a-fA-F]{3,6}/.test(regla),
    'un color fijo vale igual en los dos temas, y eso fue exactamente el bug (R13): ' + regla.slice(0, 120));
});

PRUEBAS.grupo('N8 · tira de presentación del splash');

/* Las cinco pantallas dejaron de ser videos y pasaron a estar hechas en CSS. Estas pruebas cuidan
   las tres razones por las que se hizo el cambio, más lo que ya se había aprendido con los videos. */

PRUEBAS.caso('⚠️ la tira no pide un solo byte a la red', () => {
  /* Era la razón más cara de los videos: 1,7 MB en la PRIMERA pantalla que ve alguien que todavía
     no sabe si le interesa la app. Hechas en CSS pesan 0. Si alguna vez alguien mete un <video> o
     una <img> acá adentro, esta prueba lo frena. */
  const cont = document.getElementById('splashAnim');
  PRUEBAS.igual(cont.querySelectorAll('video, img, iframe, object').length, 0,
    'nada que dispare un pedido de red: el splash es lo primero que se ve y tiene que ser instantáneo');
});

PRUEBAS.caso('⚠️ el arranque no rompe el script (TDZ)', () => {
  /* Esta prueba existe por un error que cometí: declaré el estado con `let`, y el arranque llama a
     `splashMostrar()` desde el nivel superior ANTES de llegar a esa línea. Un `let` leído en zona
     muerta tira "Cannot access before initialization", y eso corta la ejecución de TODO el script
     de ahí para abajo — no rompe una función, rompe media app.
     Se comprueba mirando algo declarado DESPUÉS: si sigue existiendo, no se cortó. */
  PRUEBAS.igual(typeof splashAnimArrancar, 'function', 'la tira tiene que existir');
  PRUEBAS.igual(typeof splashAnimFrenar, 'function', 'y su freno también');
  PRUEBAS.igual(typeof carruselPintar, 'function',
    'esta se declara DESPUÉS: si falta, el script se cortó en el medio y media app no existe');
});

PRUEBAS.caso('toda pantalla del recorrido tiene texto, gráfico y duración', () => {
  /* ⚠️ ANTES ESTE CASO FIJABA EL NÚMERO (`igual(slides.length, 5)`) y se puso en rojo el día que se
     agregaron dos láminas legítimas — SAFTE y cultura justa. Una prueba que fija un conteo obliga a
     editarla cada vez que el contenido crece, y una prueba que hay que editar para que pase se
     termina editando sin leer. Lo que importa no es cuántas son sino que **cada una** esté completa.
     Se deja un piso: si quedaran menos de tres, el carrusel dejó de ser un recorrido. */
  const slides = [...document.querySelectorAll('#splashAnimTrack .splash-anim-slide')];
  PRUEBAS.alMenos(slides.length, 3, 'tiene que haber un recorrido, no una sola lámina');
  const flojas = slides
    .map((sl, i) => {
      const b = sl.querySelector('.spl-p-tx b'), gr = sl.querySelector('.spl-p-gr');
      if (!b || !(b.textContent || '').trim()) return 'la ' + (i + 1) + ' no tiene título';
      if (!gr) return 'la ' + (i + 1) + ' no tiene gráfico';
      if (!sl.dataset.espera) return 'la ' + (i + 1) + ' no dice cuánto durar';
      return null;
    })
    .filter(Boolean);
  PRUEBAS.igual(flojas, [], 'cada pantalla necesita título, gráfico y duración');
});

PRUEBAS.caso('⚠️ el texto de las pantallas se traduce (R14)', () => {
  /* La ventaja grande de haberlas hecho en CSS en vez de video: el texto es texto. Con los clips
     el título estaba quemado en el pixel, así que en inglés —o en otro sector— habría seguido en
     español. Acá pasa por t() como todo lo demás. */
  const sinClave = [...document.querySelectorAll('#splashAnimTrack .spl-p-tx b, #splashAnimTrack .spl-p-tx span')]
    .filter(e => !e.getAttribute('data-i18n'))
    .map(e => '"' + (e.textContent || '').trim().slice(0, 24) + '"');
  PRUEBAS.igual(sinClave, [], 'todo texto visible necesita su clave de traducción');

  const idioma0 = idiomaActual();
  fijarIdioma('en');
  const enIngles = t('spl_p1_t');
  fijarIdioma(idioma0);
  PRUEBAS.falso(enIngles === 'La fatiga se mide', 'y la traducción tiene que existir de verdad');
});

PRUEBAS.caso('⚠️ ningún color escrito a mano en las pantallas (R13)', () => {
  /* La otra ventaja sobre el video: el modo oscuro sale gratis porque todo sale de los tokens.
     Con los clips el fondo era blanco fijo y por eso dos de ellos tenían el título ilegible sobre
     el navy del splash. */
  const fuente = [...document.querySelectorAll('style')].map(s => s.textContent).join('');
  const bloque = (fuente.match(/\.spl-p \{[\s\S]*?html\.sin-animaciones \.spl-activa/) || [''])[0];
  PRUEBAS.alMenos(bloque.length, 200, 'tiene que encontrar el bloque de las pantallas');
  /* ⚠️ SIN LOS COMENTARIOS. Un hex DENTRO de un comentario no pinta nada, y los comentarios de este
     archivo citan colores todo el tiempo para explicar por qué se cambió uno ("era #f47a1f y daba
     2.75:1"). Sin esta línea, el caso se ponía en rojo por una explicación bien escrita — y la
     salida obvia habría sido empobrecer el comentario para que la prueba pase, que es exactamente
     al revés de lo que hay que hacer.
     Lo que sigue vigilando es lo que importa: un color escrito a mano EN UNA DECLARACIÓN. */
  const sinComentarios = bloque.replace(/\/\*[\s\S]*?\*\//g, ' ');
  const aMano = (sinComentarios.match(/#[0-9a-fA-F]{3,6}\b/g) || []);
  PRUEBAS.igual(aMano, [], 'todo tiene que salir de tokens, o el modo oscuro se rompe');
  /* Y el discriminador: si el filtro de comentarios se comiera el CSS entero, el caso daría verde
     siempre. Con un color de mentira en una declaración, tiene que sonar. */
  PRUEBAS.alMenos((sinComentarios.match(/\{/g) || []).length, 5,
    'guarda: tras sacar los comentarios tiene que quedar CSS de verdad');
});

PRUEBAS.caso('en los dos temas el título de la pantalla se lee', () => {
  /* Es exactamente lo que fallaba en los videos: el título quedaba navy sobre navy. Acá el panel
     trae su propia superficie y el texto usa la tinta de esa superficie. */
  const lum = c => { const m = (c.match(/[\d.]+/g) || [0,0,0]).map(Number);
    const f = x => { x = x/255; return x <= .03928 ? x/12.92 : Math.pow((x + .055)/1.055, 2.4); };
    return .2126*f(m[0]) + .7152*f(m[1]) + .0722*f(m[2]); };
  const ct = (a, b) => { const A = lum(a), B = lum(b); return (Math.max(A,B) + .05) / (Math.min(A,B) + .05); };

  const ov = document.getElementById('splashOv');
  const yaAbierto = ov.classList.contains('show');
  ov.classList.add('show');
  const flojos = [];
  try {
    ['claro', 'oscuro'].forEach(tema => PRUEBAS.enTema(tema, () => {   // P184
      document.querySelectorAll('#splashAnimTrack .spl-p').forEach((p, i) => {
        const b = p.querySelector('.spl-p-tx b');
        const c = ct(getComputedStyle(b).color, getComputedStyle(p).backgroundColor);
        if (c < 4.5) flojos.push(tema + ' · pantalla ' + (i + 1) + ': ' + c.toFixed(2));
      });
    }));
  } finally {
    if (!yaAbierto) ov.classList.remove('show');
  }
  PRUEBAS.igual(flojos, [], 'el título sobre su propia tarjeta, en los dos temas');
});

PRUEBAS.caso('la secuencia se lee del DOM, no está escrita en el código', () => {
  /* Es lo que hace que agregar o reordenar una pantalla sea tocar el HTML y nada más. */
  const fuente = splashAnimArrancar.toString();
  PRUEBAS.cierto(/querySelectorAll\('\.splash-anim-slide'\)/.test(fuente), 'las pantallas se leen del DOM');
  PRUEBAS.cierto(/dataset\.espera/.test(fuente), 'y cada una dura lo que dice su data-espera');
  PRUEBAS.cierto(/onended/.test(fuente),
    'la rama de video se deja igual: si mañana vuelve un clip, espera a que TERMINE y no a un número');
});

PRUEBAS.caso('el freno sigue puesto donde el splash se oculta', () => {
  /* P183 · antes leía `.toString()` de las dos. Ahora se sale del splash por las dos puertas con
     el freno espiado (mismo molde que p174b, que cubre también la tercera). */
  const oFrenar = window.splashAnimFrenar, oNav = window.navConsumir, oPush = history.pushState, oHint = window.splashLangHintFrenar;
  let frenos = 0;
  try {
    window.splashAnimFrenar = () => { frenos++; }; window.splashLangHintFrenar = () => {}; window.navConsumir = () => {}; history.pushState = () => {};
    document.getElementById('splashOv').classList.add('show');
    splashAbrirPortal();
    PRUEBAS.alMenos(frenos, 1, 'salir por el portal / demo / admin la frena');
    frenos = 0; document.getElementById('splashOv').classList.add('show');
    carruselMostrar();
    PRUEBAS.alMenos(frenos, 1, 'y entrar al carrusel también');
  } finally {
    window.splashAnimFrenar = oFrenar; window.splashLangHintFrenar = oHint; window.navConsumir = oNav; history.pushState = oPush;
    ['splashOv', 'portalOverlay', 'carruselOv'].forEach(id => { const el = document.getElementById(id); if (el) el.classList.remove('show'); });
    try { syncScrollLock(); } catch(e){}
  }
});

PRUEBAS.caso('sin animaciones se queda quieta, pero se ve', () => {
  /* Regla de oro del proyecto: el estado en reposo es VISIBLE. Si al apagar el movimiento algo
     quedara en opacidad 0, la pantalla se vería vacía en vez de quieta. */
  const ov = document.getElementById('splashOv');
  const yaAbierto = ov.classList.contains('show');
  ov.classList.add('show');
  const tenia = document.documentElement.classList.contains('sin-animaciones');
  document.documentElement.classList.add('sin-animaciones');
  const invisibles = [...document.querySelectorAll('#splashAnimTrack .spl-mon span, #splashAnimTrack .spl-cola i, #splashAnimTrack .spl-barras i, #splashAnimTrack .spl-l-punto')]
    .filter(e => parseFloat(getComputedStyle(e).opacity) < 0.2)
    .map(e => (e.parentElement.className || '').split(' ')[1] || e.tagName);
  if (!tenia) document.documentElement.classList.remove('sin-animaciones');
  if (!yaAbierto) ov.classList.remove('show');
  PRUEBAS.igual([...new Set(invisibles)], [], 'sin movimiento las piezas siguen visibles, no en cero');
});

PRUEBAS.caso('⚠️ la regla que evita tapar el pie sigue en el CSS', () => {
  /* Regresión que encontré midiendo en un 320x568: sin la tira el splash entra JUSTO (568 de 568)
     y con ella se pasaba 97 px. Como el overlay es `overflow-y: visible`, eso no genera scroll: los
     tres enlaces del pie quedaban fuera de alcance. */
  const fuente = [...document.querySelectorAll('style')].map(s => s.textContent).join('').replace(/\s+/g, ' ');
  PRUEBAS.cierto(/@media \(max-height: ?640px\)[^}]*\{[^}]*\.splash-anim \{[^}]*display: ?none/.test(fuente),
    'por debajo de cierto alto la tira desaparece: no hay lugar y el pie importa más');
  PRUEBAS.cierto(/max-height: ?760px/.test(fuente), 'y se achica antes de desaparecer');
});

PRUEBAS.caso('el splash entra entero, sin nada cortado abajo', () => {
  const ov = document.getElementById('splashOv');
  const yaAbierto = ov.classList.contains('show');
  ov.classList.add('show');
  const wr = document.querySelector('.splash-wrap');
  const sobra = wr.scrollHeight - wr.clientHeight;
  if (!yaAbierto) ov.classList.remove('show');
  PRUEBAS.comoMucho(sobra, 0, 'nada del splash puede quedar fuera de la pantalla');
});

PRUEBAS.caso('entra en su lugar de la escalera', () => {
  /* El splash entra escalonado (logo 0 → título .08 → bajada .16 → botón .24) y la tira era lo
     único que aparecía de golpe. Se le dio .04, entre el logo y el título. */
  const fuente = [...document.querySelectorAll('style')].map(s => s.textContent).join('').replace(/\s+/g, ' ');
  /* La tira pasó a estar ABAJO DE TODO, debajo del acceso de administrador, así que ahora tiene
     que entrar la ÚLTIMA — después del botón (.24). La regla de fondo no cambió: nada entra antes
     que lo que tiene encima. Por eso la prueba compara contra el escalón del botón en vez de fijar
     un número, que fue lo que la hizo fallar cuando el bloque se movió. */
  const dTira = parseFloat((fuente.match(/\.splash-anim \{ animation-delay: ?([\d.]+)s/) || [0,0])[1]);
  const dBoton = parseFloat((fuente.match(/\.ent-texto-entra--4 \{ animation-delay: ?([\d.]+)s/) || [0,0])[1]);
  PRUEBAS.alMenos(dTira, dBoton,
    'la tira está abajo de todo: tiene que entrar después del botón (' + dTira + 's vs ' + dBoton + 's)');

  /* ⚠️ ANTES ESTO COMPROBABA EL SELECTOR `.splash-brand .splash-anim-slide`, y ESE SELECTOR NUNCA
     TOCÓ NADA: la tira no es descendiente de `.splash-brand` en el marcado —son hermanos dentro de
     la grilla, no padre e hijo—, así que la regla quedaba viva en el CSS sin alcanzar ningún
     elemento real. La prueba pasaba igual porque comprobaba que el TEXTO existiera en la hoja de
     estilos, no que se aplicara. Es el mismo error de fondo que ya está anotado en el LEEME:
     comprobar la implementación en vez del comportamiento.
     Se corrigió el selector (P4, cuando la tira pasó a la columna azul) y ahora se comprueba el
     estilo CALCULADO sobre la tarjeta real, con el splash abierto. */
  const ov2 = document.getElementById('splashOv');
  const yaAbierto2 = ov2.classList.contains('show');
  ov2.classList.add('show');
  /* La regla vive dentro de `@media (min-width:900px)`: hay que medir a un ancho de escritorio,
     no al tamaño fijo del iframe (390px), o la comprobación da falso siempre por el ancho y no por
     el CSS. */
  const alineado = PRUEBAS.enVentana(1366, 768, () => {
    const slide = document.querySelector('#splashAnimTrack .splash-anim-slide');
    return slide && getComputedStyle(slide).justifyContent === 'flex-start';
  });
  if (!yaAbierto2) ov2.classList.remove('show');
  PRUEBAS.cierto(alineado,
    'en escritorio la tira arranca donde arrancan el logo y el título, no centrada');
});

PRUEBAS.grupo('N10 · los tres bugs que reportó el usuario');

PRUEBAS.caso('⚠️ nada del arranque depende del ORDEN de una asignación', () => {
  /* Este archivo ya mordió TRES veces en el mismo lugar, y las tres las reportó el usuario o las
     encontré midiendo, nunca leyendo:
       1) `let _splAnim` → "Cannot access before initialization" y se cortaba medio script.
       2) `var SPLASH_ANIM_ACTIVA = true` declarado DESPUÉS del arranque → al cargar valía
          `undefined` y la tira no arrancaba; recién andaba si se salía a otra pantalla y se volvía.
          El usuario lo describió exactamente así.
       3) `var _splAnim = null` declarado después del arranque → la tira arrancaba, guardaba su
          estado, y esa línea lo PISABA con null: quedaba una cadena viva que ningún freno
          alcanzaba (batería gastada abajo de la app) y la tira se moría.
     La regla: lo que use el camino de arranque va como FUNCIÓN DECLARADA (se iza entera); si tiene
     que ser variable, se declara SIN asignar, porque `var x;` no pisa un valor existente. */
  PRUEBAS.igual(typeof splashAnimActiva, 'function',
    'el interruptor tiene que ser función: una variable asignada más abajo vale undefined al arrancar');

  /* La declaracion se busca a PRINCIPIO DE RENGLON. La primera version usaba \bvar _splAnim\s*=
     y fallaba sola: el comentario que explica este mismo bug, escrito arriba de esa linea en el
     index, contiene el texto 'var _splAnim = null' y la regex lo matcheaba. */
  const fuente = [...document.querySelectorAll('script')].map(s => s.textContent).join('');
  PRUEBAS.cierto(/^var _splAnim;\s*$/m.test(fuente),
    'el estado se declara SIN valor: con `= null` la linea pisa lo que el arranque ya habia puesto');
  PRUEBAS.falso(/^var _splAnim\s*=/m.test(fuente), 'y no puede volver a llevar asignacion');
});

PRUEBAS.caso('⚠️ la tira sobrevive a arrancar con el movimiento apagado', () => {
  /* P183 · antes leía `splashAnimArrancar.toString()`. Ahora se arranca la tira con el movimiento
     apagado (queda PARADA, no abandonada), se habilita el movimiento cambiando la clase del
     `<html>` y se espera a que la tira cambie de lámina sola: eso es el observador. */
  const html = document.documentElement, tenia = html.classList.contains('sin-animaciones'), oMM = window.matchMedia;
  return (async () => {
    try {
      window.matchMedia = q => ({ matches: false, media: q, addEventListener: () => {}, removeEventListener: () => {} });
      splashAnimFrenar();
      html.classList.add('sin-animaciones');
      splashAnimArrancar();
      PRUEBAS.cierto(!!_splAnim && _splAnim.parado === true, 'guarda: sin movimiento la tira arranca PARADA, no abandonada');
      const i0 = _splAnim.i;
      html.classList.remove('sin-animaciones');
      const paso = await PRUEBAS.esperarA(() => _splAnim && _splAnim.parado === false, 2500);
      PRUEBAS.cierto(paso, '⚠️ al habilitar el movimiento, la tira se pone en marcha sola (parado=false)');
      /* y una cadena vieja no sigue viva: frenar y arrancar de nuevo deja UNA */
      const vieja = _splAnim; splashAnimFrenar(); splashAnimArrancar();
      PRUEBAS.cierto(vieja.vivo === false && _splAnim !== vieja, 'una cadena frenada queda muerta y la nueva es otra (lámina inicial ' + i0 + ')');
    } finally { splashAnimFrenar(); window.matchMedia = oMM; if (tenia) html.classList.add('sin-animaciones'); else html.classList.remove('sin-animaciones'); }
  })();
});

PRUEBAS.caso('⚠️ el alto usa dvh y no vh (el pie no se puede cortar en el teléfono)', () => {
  /* El usuario reportó que en el celular no le aparecía "Administrador", el ÚLTIMO enlace del pie.
     No era color —medido: 5.74 de contraste, pasa— sino el alto: `min-height:100dvh` estaba escrito
     ANTES de `min-height:100vh`, así que ganaba el `vh`, que en un teléfono ignora la barra del
     navegador y estira el contenido por debajo de lo visible. Gana la última que el navegador
     entienda, así que el respaldo va primero. */
  const fuente = [...document.querySelectorAll('style')].map(s => s.textContent).join('').replace(/\s+/g, ' ');
  const malas = (fuente.match(/min-height: ?100dvh; ?min-height: ?100vh/g) || []);
  PRUEBAS.igual(malas, [], 'el orden invertido hace que mande vh y el pie quede fuera de pantalla');
  PRUEBAS.alMenos((fuente.match(/min-height: ?100vh; ?min-height: ?100dvh/g) || []).length, 2,
    'y tiene que estar bien en el splash y en el carrusel');
});

PRUEBAS.grupo('N10 · "Ver una demostración" deja elegir');

PRUEBAS.caso('⚠️ la demo no dispara el pedido sola', () => {
  /* P183 · antes leía `.toString()` de las dos. Ahora se abre la demostración por las dos puertas
     con el pedido del panel espiado: nada puede salir hasta que la persona elija una vista. */
  const oVer = window.portalVerDemo, oReq = window.dashRequest, oNav = window.navConsumir, oPush = history.pushState, oClave = window.demoClaveAbrir, prevPayload = DEMO_PAYLOAD;
  let pedidos = 0, clave = 0;
  try {
    window.portalVerDemo = () => { pedidos++; }; window.dashRequest = () => { pedidos++; return new Promise(() => {}); }; window.navConsumir = () => {}; history.pushState = () => {}; window.demoClaveAbrir = () => { clave++; };
    DEMO_PAYLOAD = null;
    splashVerDemo();
    PRUEBAS.igual(pedidos, 0, 'abrir la demo desde la portada no pide los datos');
    PRUEBAS.igual(clave, 1, 'primero pide la clave de la demostración');
    DEMO_PAYLOAD = { d: { ok: true } };
    splashVerDemo();
    PRUEBAS.igual(pedidos, 0, '⚠️ y con la clave ya validada tampoco: se abre el gate para que la persona ELIJA qué vista mirar');
    PRUEBAS.cierto(PORTAL_SOLO_DEMO === true, 'en modo sólo demostración');
  } finally {
    window.portalVerDemo = oVer; window.dashRequest = oReq; window.navConsumir = oNav; history.pushState = oPush; window.demoClaveAbrir = oClave; DEMO_PAYLOAD = prevPayload;
    try { portalDemoModo(false); } catch(e){}
    ['splashOv', 'portalOverlay', 'demoClaveOv'].forEach(id => { const el = document.getElementById(id); if (el) el.classList.remove('show'); });
    try { syncScrollLock(); } catch(e){}
  }
});

PRUEBAS.caso('en modo demostración no se puede entrar con credenciales', () => {
  /* "Ver demostración sólo debería dejar ver con datos simulados". Desde ahí no se entra a datos
     reales: no hay usuario ni contraseña, ni el acceso de administrador. */
  /* ⚠️ GUARDA. `openPortalGate()` esconde `ptabMed` con un `style.display` inline cuando el perfil
     no es de servicio médico, y ese inline sobrevive al caso que lo puso. Este caso comprueba que
     en la demo SÍ se puedan elegir las tres vistas: con la pestaña ya escondida por otro motivo,
     daba rojo sin que la demo tuviera nada malo. Se parte de un estado conocido. */
  ['ptabSup','ptabMed','ptabHseq'].forEach(id => {
    const b = document.getElementById(id); if (b) b.style.display = '';
  });
  DEMO_PAYLOAD = { d:{ ok:true, demo:true }, params:{ action:'demo' }, scope:'Empresa Demo' }; splashVerDemo();   // P171 · con la clave ya validada (sin payload, el botón abre la hoja de la clave)
  const vis = id => { const e = document.getElementById(id); return e && getComputedStyle(e).display !== 'none'; };
  const r = { creds: vis('portalCreds'), admin: vis('adminSep'), tabEmp: vis('ptabEmp'),
              sup: vis('ptabSup'), med: vis('ptabMed'), dir: vis('ptabHseq') };
  /* Antes esto miraba el largo de `dashBody` y daba falso positivo: quedaba contenido de una
     prueba anterior que si habia cargado la demo. Lo que importa es otra cosa: que siga a la vista
     la pantalla de eleccion y no el panel. */
  const gate = document.getElementById('portalGate');
  const panel = document.getElementById('portalDash');
  const pidio = !(gate && getComputedStyle(gate).display !== 'none')
             || !!(panel && getComputedStyle(panel).display !== 'none');
  closePortal();

  PRUEBAS.falso(r.creds, 'sin usuario ni contraseña');
  PRUEBAS.falso(r.admin, 'sin acceso de administrador');
  /* ⚠️ CAMBIO DE CONTRATO DELIBERADO (S1, 2026-09-02), no una regresión. Antes esta comprobación
     exigía que "Mis estadísticas" NO se viera en la demostración, con el razonamiento de que sin
     perfil no hay datos propios que mostrar. El razonamiento era correcto y la conclusión no: en la
     demostración justamente hay que enseñar cómo se ve la pantalla de una persona —es la primera
     pregunta que hace cualquiera que mira el producto—, así que ahora se muestra con una persona de
     EJEMPLO sacada de `Empresa Demo`.
     Lo que esta prueba sigue defendiendo, que es lo que de verdad importaba, está intacto y son las
     dos líneas de arriba: desde la demostración no se entra a datos reales (sin credenciales y sin
     acceso de administrador). El detalle de qué pestañas se ven vive ahora en
     `s1-demo-y-portal.js`, junto a la decisión que lo explica. */
  PRUEBAS.cierto(r.tabEmp,
    '"Mis estadísticas" SÍ va en la demostración: muestra una persona de ejemplo de Empresa Demo');
  PRUEBAS.cierto(r.sup && r.med && r.dir, 'pero SÍ se puede elegir entre las tres vistas');
  PRUEBAS.falso(pidio, 'y no se pide nada hasta que la persona elija');
});

PRUEBAS.caso('cada pestaña cambia la vista que se va a demostrar', () => {
  DEMO_PAYLOAD = { d:{ ok:true, demo:true }, params:{ action:'demo' }, scope:'Empresa Demo' }; splashVerDemo();   // P171 · con la clave ya validada (sin payload, el botón abre la hoja de la clave)
  const vistas = [];
  ['sup', 'med', 'hseq'].forEach(m => { portalMode(m); vistas.push(PORTAL_VISTA); });
  const etiqueta = (document.getElementById('portalDemoBtn') || {}).textContent || '';
  closePortal();
  PRUEBAS.igual(vistas, ['supervisor', 'medico', 'hseq'], 'la pestaña elegida manda');
  PRUEBAS.cierto(/dirección|HSEQ/i.test(etiqueta),
    'y el botón dice para qué vista es, así nadie toca a ciegas: "' + etiqueta + '"');
});

PRUEBAS.caso('al cerrar, el portal vuelve a la normalidad', () => {
  /* Si el modo demo quedara pegado, alguien que después quiere entrar de verdad no encontraría
     dónde poner su contraseña. */
  DEMO_PAYLOAD = { d:{ ok:true, demo:true }, params:{ action:'demo' }, scope:'Empresa Demo' }; splashVerDemo();   // P171 · con la clave ya validada (sin payload, el botón abre la hoja de la clave)
  closePortal();
  PRUEBAS.falso(PORTAL_SOLO_DEMO, 'el modo se apaga al cerrar');
  portalMode('sup');
  PRUEBAS.cierto(getComputedStyle(document.getElementById('portalCreds')).display !== 'none',
    'y las credenciales vuelven a estar disponibles');
});

PRUEBAS.grupo('N11 · orden de declaración y app de atrás');

PRUEBAS.caso('⚠️ el script llega entero hasta el final', () => {
  /* Es la red de seguridad de toda esta familia de bugs. Un `let`/`const` leído en zona muerta
     lanza y CORTA la ejecución del resto del archivo: no se rompe una función, se rompen todas las
     que venían después. Se comprueba con lo último que se declara. */
  PRUEBAS.igual(typeof appRevelar, 'function', 'una función declarada al final tiene que existir');
  PRUEBAS.igual(typeof splashAnimActiva, 'function', 'y las del arranque también');
  PRUEBAS.igual(typeof carruselPintar, 'function', 'y las del medio');
});

PRUEBAS.caso('⚠️ las dos lecturas riesgosas siguen protegidas', () => {
  /* Salieron de barrer el archivo entero buscando variables de nivel superior que se usen antes de
     su asignación, siguiendo las llamadas desde el arranque hasta tres niveles. De 226 variables
     quedaron dos alcanzables, y las dos ya estaban cubiertas. Esta prueba es para que sigan así.
     `typeof` NO sirve para esto: con `let`/`const` en zona muerta, `typeof` también lanza. La única
     protección es el try/catch. */
  PRUEBAS.cierto(/try \{ return TAREAS\.determinacion/.test(renderInicio.toString()),
    'renderInicio corre en el arranque y TAREAS es un const declarado mucho más abajo: va envuelto');
  PRUEBAS.cierto(/try \{[\s\S]*nominaListPintarDeptos\(\)/.test(aplicarIdioma.toString()),
    'aplicarIdioma alcanza NOMLIST; sólo pasa con el panel abierto, pero va protegido igual');
});

PRUEBAS.caso('⚠️ la app de atrás no se ve mientras no haya perfil', () => {
  /* Reportado: "cualquier botón que toco deja ver el panel de inicio unos microsegundos". Los
     overlays son translúcidos (86 % y desenfoque) y se cruzan con una transición de 220 ms: durante
     ese cruce los dos quedan a media opacidad. Si la app está pintada atrás, asoma.
     Era además el agujero del "empleado fantasma": la app quedaba TOCABLE detrás del splash de
     alguien que nunca completó su alta. */
  const fuente = appRevelar.toString();
  PRUEBAS.cierto(/getElementById\('app'\)/.test(fuente) && /bottomNav/.test(fuente),
    'tiene que ocultar la app y la barra inferior juntas');

  const app = document.getElementById('app');
  const antes = app.style.display;
  appRevelar(false);
  PRUEBAS.igual(getComputedStyle(app).display, 'none', 'sin perfil, nada que asome por atrás');
  appRevelar(true);
  PRUEBAS.falso(getComputedStyle(app).display === 'none', 'y con el alta hecha vuelve a estar');
  app.style.display = antes;
});

PRUEBAS.caso('las animaciones cuelgan de la clase, no del elemento suelto', () => {
  /* Reportado: "están medio flojas". Corrían todas en bucle a la vez, así que al llegar una
     pantalla su animación ya venía por la mitad.
     ⚠️ ESTE CASO SE ACHICÓ. Antes también exigía que el JS tuviera una constante llamada
     `DESLIZ_MS`, y falló cuando la espera se mudó al CSS — o sea, falló por una MEJORA. Es el
     síntoma clásico de una prueba atada a CÓMO está escrito algo en vez de a qué tiene que pasar.
     Lo que importa —que ninguna animación arranque antes de que la pantalla llegue— se comprueba
     midiendo, en el grupo P2, sobre las animaciones que de verdad hay puestas. */
  const css = [...document.querySelectorAll('style')].map(s => s.textContent).join('');
  PRUEBAS.cierto(/\.spl-activa \.spl-barras i \{[^}]*animation:/.test(css),
    'las animaciones tienen que colgar de la clase que se pone y se saca: es lo que las reinicia');
});

PRUEBAS.caso('⚠️ ninguna pantalla puede quedar en blanco', () => {
  /* La versión anterior ponía `opacity: 0` en la regla base y dejaba que la animación lo trajera.
     Cuando las reglas de "sin movimiento" quedaron desactualizadas, dos paneles enteros quedaron
     invisibles. Ahora el estado en reposo ES el visible y lo que oculta es el `from` del keyframe,
     que sólo rige mientras la animación está puesta. */
  const css = [...document.querySelectorAll('style')].map(s => s.textContent).join('');
  const bloque = (css.match(/\.spl-p \{[\s\S]*?html\.sin-animaciones \.spl-activa/) || [''])[0];
  const baseOculta = (bloque.match(/^\s*\.spl-(mon span|ojo|chip|cola i|l-punto)[^{]*\{[^}]*opacity: ?0;/gm) || []);
  PRUEBAS.igual(baseOculta, [],
    'ninguna pieza puede arrancar invisible: si la clase nunca llega, la pantalla queda vacía');

  const tira = document.getElementById('splashAnimTrack');
  const apagadas = [...tira.querySelectorAll('.spl-mon span, .spl-ojo, .spl-chip, .spl-cola i, .spl-l-punto')]
    .filter(e => !e.closest('.spl-activa'))
    .filter(e => parseFloat(getComputedStyle(e).opacity) < 0.2).length;
  PRUEBAS.igual(apagadas, 0, 'y medido: fuera de la pantalla activa tampoco hay nada invisible');
});

PRUEBAS.caso('"Mis estadísticas" sólo aparece si hay perfil', () => {
  /* P183 · antes leía `portalMode.toString()`. Ahora se pinta el selector sin perfil y con perfil
     completo, fuera de la demo, y se mira la pestaña. */
  const prevLS = Object.assign({}, localStorage), tab = document.getElementById('ptabEmp'), prevSolo = PORTAL_SOLO_DEMO;
  try {
    try { portalDemoModo(false); } catch(e){}
    localStorage.removeItem(K_PROFILE);
    portalMode('sup');
    PRUEBAS.cierto(!!tab && tab.style.display === 'none', 'sin perfil, «Mis estadísticas» NO aparece (no tiene nada que mostrar y llevaba a un error)');
    CTX.resetear({ nombre: 'Ana Prueba', sexo: 'F', edad: '34', telefono: '+58 412 0000000', email: 'ana@e.com', esPiloto: false });
    PRUEBAS.cierto(perfilCompleto(getProfile()), 'guarda: perfil completo');
    portalMode('sup');
    PRUEBAS.cierto(tab.style.display !== 'none', 'DISCRIMINADOR · con perfil, aparece · la condición es «hay perfil», no «estoy en demo»');
  } finally {
    try { portalDemoModo(prevSolo); } catch(e){}
    try { localStorage.clear(); Object.keys(prevLS).forEach(k => localStorage.setItem(k, prevLS[k])); } catch(e){}
    try { portalMode('sup'); } catch(e){}
  }
});

PRUEBAS.caso('el acceso con credenciales ofrece las tres vistas', () => {
  /* El enlace del splash nombra dirección, pero la pestaña de Dirección / HSEQ no se mostraba:
     no había forma de llegar. */
  splashPortal();
  const vis = id => { const e = document.getElementById(id); return !!e && getComputedStyle(e).display !== 'none'; };
  const r = { sup: vis('ptabSup'), med: vis('ptabMed'), dir: vis('ptabHseq'), creds: vis('portalCreds') };
  closePortal();
  PRUEBAS.cierto(r.sup && r.med && r.dir, 'supervisor, servicio médico y dirección');
  PRUEBAS.cierto(r.creds, 'y acá SÍ se puede entrar con credenciales, a diferencia de la demo');
});

PRUEBAS.caso('⚠️ los controles del panel se pueden tocar con guantes', () => {
  /* P183 · antes recortaba las reglas del CSS como texto («el panel necesita datos para
     dibujarse»). No hace falta el panel: se pintan los controles con sus clases y se mide lo que
     el navegador computa, al ancho que tenga la pestaña — la regla de pantallas chicas los bajaba
     a 30, justo donde más importa, así que el mínimo tiene que valer a cualquier ancho. */
  const raiz = document.createElement('div');
  raiz.innerHTML = '<button class="dtab" id="m5t">Pestaña</button><button class="pchip" id="m5c">Filtro</button><button class="dash-refresh" id="m5r">↻</button>';
  document.body.appendChild(raiz);
  try {
    const mh = id => parseFloat(getComputedStyle(document.getElementById(id)).minHeight) || 0;
    const r = document.getElementById('m5r').getBoundingClientRect();
    PRUEBAS.alMenos(mh('m5t'), 44, 'las pestañas miden al menos 44 px de alto (' + mh('m5t') + ')');
    PRUEBAS.alMenos(mh('m5c'), 44, 'los filtros también (' + mh('m5c') + ')');
    PRUEBAS.cierto(r.width >= 44 && r.height >= 44, 'y el botón de refrescar es de 44×44 o más (' + Math.round(r.width) + '×' + Math.round(r.height) + ') · a ' + innerWidth + ' px de ancho');
  } finally { raiz.remove(); }
});

PRUEBAS.grupo('P1 · los paneles del splash no se encima nada');

/* LO QUE SE REPORTÓ, con captura: en "Enfoque científico y analítico" la bajada quedaba encimada
   con las cuatro filas y el chip "Analizando…" pisaba SOMNOLENCIA.
   LA CAUSA: la tarjeta tiene alto FIJO y tres piezas adentro (texto, gráfico, chip). Si el texto
   crecía más de lo previsto, no cedía nada y el contenido se salía de la tarjeta.
   Reproducido a 320x800 con el tamaño de letra en "muy grande" —que la app deja elegir—: la
   pantalla 2 se pasaba 30 px y la 3, sesenta y nueve. */

/* ⚠️ Sin `setTimeout`: con la pestaña oculta el navegador los estrangula hasta uno por minuto y
   la suite se clava. `fijarTamanoTexto` cambia el tipo de la raíz en el acto; leer una medida
   fuerza el recálculo. Comprobado: mismos números que esperando 260 ms. */
function p1ConTexto(nivel, fn){
  const antes = (typeof nivelTextoActual === 'function') ? nivelTextoActual() : 1;
  fijarTamanoTexto(nivel);
  void document.body.offsetWidth;
  try { return fn(); } finally { fijarTamanoTexto(antes); void document.body.offsetWidth; }
}

PRUEBAS.caso('⚠️ ningún panel del splash se sale de su tarjeta, a NINGÚN tamaño', async () => {
  /* LO QUE SE REPORTÓ, con captura: en "Enfoque científico y analítico" la bajada quedaba encimada
     con las cuatro filas y el chip "Analizando…" pisaba SOMNOLENCIA.
     LA CAUSA: la tarjeta tiene alto FIJO y tres piezas adentro (texto, gráfico, chip). Si el texto
     crecía más de lo previsto, no cedía nada y el contenido se salía de la tarjeta.

     ⚠️ POR QUÉ ESTE CASO RECORRE TAMAÑOS, y es la lección cara del bloque.
     La primera versión medía al único tamaño del iframe (390x844). El arreglo se dio por terminado
     y quedó pusheado… pero el CSS tiene una rama para pantallas de menos de 760 px de alto que
     REDECLARA varias de esas mismas propiedades, y esa rama se quedó con los DOS errores originales:
     el título sin tope y un piso en el gráfico. A 375x667 con la letra al máximo se salían LAS CINCO
     pantallas, hasta 43 px. Se descubrió mirando a mano, que es justo lo que no hay que depender de
     que alguien se acuerde de hacer.
     Un arreglo que tapa un agujero y deja el de al lado abierto no es distracción: es que nada lo
     comprobaba. Esto lo comprueba. */
  const ov = document.getElementById('splashOv');
  const yaAbierto = ov.classList.contains('show');
  const nivelAntes = (typeof nivelTextoActual === 'function') ? nivelTextoActual() : 1;
  ov.classList.add('show');

  const desbordan = [], mudos = [], vistos = [];
  for (const v of PRUEBAS.VENTANAS) {
    PRUEBAS.enVentana(v.w, v.h, () => {
      for (const n of [0, 1, 2, 3]) {
        fijarTamanoTexto(n);
        void document.body.offsetWidth;
        const tira = document.getElementById('splashAnim');
        /* Que la tira NO se muestre es una respuesta válida y a veces la correcta: con la letra al
           máximo se saca entera, porque aplastada rompía el pie del splash (ver P2). */
        if (!tira || getComputedStyle(tira).display === 'none') continue;
        vistos.push(v.w + 'x' + v.h + ' letra ' + n);
        document.querySelectorAll('#splashAnimTrack .spl-p').forEach((c, i) => {
          const sobra = c.scrollHeight - c.clientHeight;
          if (sobra > 1) desbordan.push(v.w + 'x' + v.h + ' letra ' + n + ' n' + (i + 1) + ': ' + sobra + 'px');
        });
        document.querySelectorAll('#splashAnimTrack .spl-p-tx b').forEach((b, i) => {
          if (b.getBoundingClientRect().height < 10) mudos.push(v.w + 'x' + v.h + ' letra ' + n + ' n' + (i + 1));
        });
      }
    });
  }

  fijarTamanoTexto(nivelAntes);
  void document.body.offsetWidth;
  if (!yaAbierto) ov.classList.remove('show');

  PRUEBAS.alMenos(vistos.length, 8,
    'control: si la tira casi nunca se muestra, este barrido no está mirando nada');
  PRUEBAS.igual(desbordan, [],
    'un panel que se pasa de su tarjeta se ve encimado, que es lo que se reportó — y hay que ' +
    'comprobarlo a TODOS los tamaños, porque el CSS tiene ramas que redeclaran lo mismo');
  PRUEBAS.igual(mudos, [],
    'y el título nunca cede: si se aplasta a cero, la tarjeta ocupa lugar y no dice nada. El orden ' +
    'es gráfico, bajada, y el título último');
});

PRUEBAS.caso('⚠️ el gráfico es el primero en ceder, y puede llegar a cero', () => {
  /* Dos errores propios viven acá, y los dos costaron una medición:
     1) Le puse un piso de 26 px "para que el gráfico no desaparezca" y conseguí lo contrario: ese
        piso le quitaba justo la capacidad de encogerse que evitaba el desborde, y pasaron a salirse
        CUATRO pantallas en vez de dos.
     2) Después "arreglé" el reparto con `flex: 1 999 44px`, convencido de que el gráfico necesitaba
        una base distinta de cero para absorber el recorte antes que el texto. Medido a siete
        alturas contra `flex: 1 1 0`: idéntico en las siete. No hacía nada. Lo que de verdad
        protege al título es su propio `flex-shrink: 0`, y por eso es lo que se comprueba acá.
     ⚠️ Y ESTE CASO TAMBÉN ESTABA MAL ESCRITO: comparába la regla CSS letra por letra, así que dio
     rojo cuando la regla MEJORÓ. Ahora mira lo que el navegador aplica de verdad. La comprobación
     de que el orden se cumple al apretar está en el grupo P2, midiendo. */
  const ov = document.getElementById('splashOv');
  const yaAbierto = ov.classList.contains('show');
  ov.classList.add('show');
  const gr = document.querySelector('#splashAnimTrack .spl-p-gr');
  const card = document.querySelector('#splashAnimTrack .spl-p');
  const tit = document.querySelector('#splashAnimTrack .spl-p-tx b');
  const cg = getComputedStyle(gr), cc = getComputedStyle(card);
  if (!yaAbierto) ov.classList.remove('show');

  PRUEBAS.igual(cg.minHeight, '0px',
    'el gráfico tiene que poder encogerse hasta cero: es lo que evita que el texto se encime');
  PRUEBAS.igual(getComputedStyle(tit).flexShrink, '0',
    'y el TÍTULO no puede encoger: ahí —y no en el gráfico— es donde se protege de verdad. Sin ' +
    'esto cae de 23 px a entre 0 y 20, medido');
  PRUEBAS.igual(cc.overflow, 'hidden',
    'y la tarjeta recorta como última red: mejor recortado que encimado');
});

PRUEBAS.caso('el tipo de la tira tiene tope, para que la tarjeta no reviente', async () => {
  /* La app deja elegir el tamaño de letra y todo lo demás lo respeta. Acá no, y es a propósito: el
     alto de la tarjeta es fijo, la tira es ILUSTRACIÓN de portada, y el texto que sí importa —el
     titular y la bajada del splash— sigue escalando entero.
     ⚠️ Antes esto comparaba la regla CSS letra por letra y se rompió al agregarle una propiedad
     delante. Ahora mide el tamaño que el navegador aplica, que es lo que de verdad importa. */
  const ov = document.getElementById('splashOv');
  const yaAbierto = ov.classList.contains('show');
  ov.classList.add('show');
  const medido = await p1ConTexto(2, () => {
    const b = document.querySelector('#splashAnimTrack .spl-p-tx b');
    const raiz = parseFloat(getComputedStyle(document.documentElement).fontSize);
    return { tit: parseFloat(getComputedStyle(b).fontSize), raiz: raiz };
  });
  if (!yaAbierto) ov.classList.remove('show');
  PRUEBAS.alMenos(medido.raiz, 17,
    'control: en "Grande" la letra base tiene que haber crecido, o esta prueba no prueba nada');
  PRUEBAS.comoMucho(medido.tit, 17,
    'y aun así el título de la tira no puede pasar de 17 px: sin tope no entra en la tarjeta');
});

PRUEBAS.caso('⚠️ el punto de la línea cae sobre el final de la línea', async () => {
  /* Estaba en `right:-3px; top:2%`, o sea "cerca del borde" y no sobre el trazo: quedaba
     descoordinado y se salía de la caja. Ahora se ancla al último vértice de la polilínea.
     ⚠️ Son dos números que tienen que decir lo mismo y nada los ata: si se cambian los puntos de la
     polilínea hay que mover el `top` del punto al mismo porcentaje. Por eso esto se comprueba. */
  const ov = document.getElementById('splashOv');
  const yaAbierto = ov.classList.contains('show');
  ov.classList.add('show');
  void document.body.offsetWidth;   // forzar el recalculo, no esperar: los temporizadores estan estrangulados

  const gr = document.querySelector('.spl-linea');
  const pt = document.querySelector('.spl-l-punto');
  const poly = document.querySelector('.spl-l-viva');
  const svg = document.querySelector('.spl-linea svg');
  PRUEBAS.cierto(!!(gr && pt && poly && svg), 'tiene que existir el gráfico de línea con su punto');

  const gb = gr.getBoundingClientRect(), pb = pt.getBoundingClientRect();
  const pts = poly.getAttribute('points').trim().split(/\s+/);
  const ult = pts[pts.length - 1].split(',').map(Number);
  const vb = svg.viewBox.baseVal;
  const finX = gb.left + (ult[0] / vb.width) * gb.width;
  const finY = gb.top + (ult[1] / vb.height) * gb.height;
  const dx = Math.abs(finX - (pb.left + pb.width / 2));
  const dy = Math.abs(finY - (pb.top + pb.height / 2));

  const card = pt.closest('.spl-p');
  const cb = card.getBoundingClientRect();
  const dentro = pb.left >= cb.left && pb.right <= cb.right && pb.top >= cb.top && pb.bottom <= cb.bottom;
  if (!yaAbierto) ov.classList.remove('show');

  PRUEBAS.comoMucho(dx, 2, 'el punto tiene que caer sobre el final de la línea en horizontal');
  PRUEBAS.comoMucho(dy, 2, 'y en vertical (' + dy.toFixed(1) + ' px de desfase)');
  PRUEBAS.cierto(dentro, 'y no puede salirse de la tarjeta');
});

PRUEBAS.caso('⚠️ SAFTE va SEGUNDA, y la cultura justa está en el recorrido', () => {
  /* El orden no es estético. SAFTE va segunda porque es lo que nos pone en la misma conversación que
     los productos con los que nos van a comparar; enterrada al final, no la ve nadie.
     Y la cultura justa estaba SÓLO en el consentimiento, o sea que se leía después de decidir usar
     la app: quien todavía no confía no llegaba nunca. Es lo que decide si alguien reporta con
     honestidad, así que tiene que estar antes de pedirle nada. */
  const slides = [...document.querySelectorAll('#splashAnimTrack .splash-anim-slide')];
  const clave = i => { const b = slides[i] && slides[i].querySelector('.spl-p-tx b');
    return b ? (b.getAttribute('data-i18n') || '') : ''; };
  PRUEBAS.igual(clave(1), 'spl_safte_t', '⚠️ la SEGUNDA lámina tiene que ser la de SAFTE');
  PRUEBAS.cierto(slides.some((_, i) => clave(i) === 'spl_justa_t'),
    '⚠️ la de cultura justa tiene que estar en el recorrido');
});

PRUEBAS.caso('⚠️ los textos nuevos no prometen de más', () => {
  /* La regla que hace que el resto se pueda sostener: se dice "estima", no "mide"; se nombra el
     wearable como lo que mejora la precisión, no como requisito. Una promesa de más en la primera
     pantalla cuesta la credibilidad de todo lo demás — y es lo primero que un auditor va a mirar. */
  const safte = (t('spl_safte_d') || '').toLowerCase();
  PRUEBAS.cierto(/estima/.test(safte), 'SAFTE tiene que decir que ESTIMA, no que mide');
  PRUEBAS.falso(/\bmide\b|\bmedimos\b|\bexacta\b|\bprecis[oa]\b/.test(safte.replace('precisión','')),
    '⚠️ no puede afirmar medición ni exactitud: el modelo infiere, no mide');
  PRUEBAS.cierto(/wearable/.test(safte), 'y tiene que nombrar el wearable');

  /* Y ninguna lámina puede reclamar una certificación que no tenemos. */
  const todas = ['spl_p1_d','spl_safte_d','spl_p2_d','spl_p3_d','spl_p4_d','spl_justa_d','spl_p5_d']
    .map(k => (t(k) || '').toLowerCase()).join(' ');
  ['certificad', 'avalad', 'aprobado por', 'garantiza'].forEach(mala => {
    PRUEBAS.falso(todas.indexOf(mala) >= 0,
      '⚠️ no se puede afirmar "' + mala + '…": no tenemos esa certificación y es lo primero que se verifica');
  });
});

PRUEBAS.caso('los textos de las láminas nuevas están en los dos idiomas (R14, R1)', () => {
  ['spl_safte_t','spl_safte_d','spl_safte_chip','spl_justa_t','spl_justa_d','spl_p1_t','spl_p1_d']
    .forEach(k => { const v = t(k); PRUEBAS.cierto(!!v && v !== k, 'falta ' + k); });
  PRUEBAS.falso(/\b(tenés|podés|cuidarte vos|sos)\b/i.test(t('spl_justa_d') + ' ' + t('spl_safte_d')),
    'español neutro (R1)');
});

/* ══════════════════════════════════════════════════════════════════════════════════════════════
   K01 (P441 · C15, C21, H4 mínimo, H11) · TODO BOTÓN CUYO TEXTO ES UN SOLO SÍMBOLO TIENE NOMBRE ACCESIBLE (2026-12-28)
   Un «✕», una «←» o un ícono solo se anuncian como «botón» o «equis»: quien usa un lector de pantalla no sabe qué cierra ni
   adónde vuelve. Antes de K01 el inventario (`docs/specs/P441/paquetes/K01-instrumento/botones-simbolo.js`, R24: cada panel y
   cada hoja abierta, a 375 y a 1366) vio 56 así: la ✕ del panel y la del selector, la ←, la ✕ del documento y las de las dos
   guías de instalación.
   La regla es la del inventario: sin lo que va `aria-hidden`, sin SVG ni imágenes, el texto del botón no tiene ninguna letra
   ni número y tiene a lo sumo tres caracteres. Su nombre sale de `aria-labelledby`, si no de `aria-label`, si no de `title`,
   y tiene que tener al menos dos letras.
   ══════════════════════════════════════════════════════════════════════════════════════════════ */
PRUEBAS.grupo('M5 · todo botón de un símbolo tiene nombre');

/* Los botones de un símbolo sin nombre debajo de `raiz` (`doc` resuelve `aria-labelledby`). Devuelve cómo encontrarlos.
   `estatico`: `raiz` es el marcado tal como se sirve, y hay dos cosas que el arranque le pone antes de mostrar nada:
   · lo que traduce `aplicarIdioma()` (que corre al arrancar y barre todo el documento): `data-i18n` es el texto y
     `data-i18n-attr` el `aria-label` o el `title`;
   · lo que arma una función: un botón que en el marcado no tiene NADA adentro (ni texto ni ícono) es un hueco que llena su
     función antes de mostrarlo (los cuatro del visor, `visorPintar`). Ésos no se juzgan acá sino pintados: los mide el caso
     de abajo, con el panel del administrador abierto. */
function m5SimboloSinNombre(raiz, doc, estatico) {
  doc = doc || document;
  const fuera = [];
  const tr = (b, attr) => {   // lo que `i18nBarrer` le pone a `attr` («aria-label:clave;title:otra»)
    const par = String(b.getAttribute('data-i18n-attr') || '').split(';').map(s => s.split(':')).find(z => z.length === 2 && z[0].trim() === attr);
    const k = par ? par[1].trim() : '', s = k ? t(k) : '';
    return s === k ? '' : s;   // una clave sin traducción devuelve la clave: no es un nombre
  };
  raiz.querySelectorAll('button').forEach(b => {
    if (estatico && !(b.textContent || '').trim() && !b.querySelector('svg, img')) return;   // un hueco: lo llena su función
    const c = b.cloneNode(true);
    c.querySelectorAll('[aria-hidden="true"], svg, img').forEach(x => x.remove());
    const txt = (estatico && b.hasAttribute('data-i18n')) ? t(b.getAttribute('data-i18n')) : (c.textContent || '').replace(/\s+/g, '');
    if (/[\p{L}\p{N}]/u.test(txt) || txt.length > 3) return;   // con texto, el botón se nombra solo
    let nombre = '';
    const lb = b.getAttribute('aria-labelledby');
    if (lb) nombre = lb.split(/\s+/).map(id => { const e = doc.getElementById(id); return e ? e.textContent : ''; }).join(' ');
    if (!nombre.trim()) nombre = b.getAttribute('aria-label') || (estatico ? tr(b, 'aria-label') : '');
    if (!nombre.trim()) nombre = b.getAttribute('title') || (estatico ? tr(b, 'title') : '');
    if ((nombre.match(/\p{L}/gu) || []).length < 2) {
      fuera.push((b.id ? '#' + b.id : 'button' + (b.className ? '.' + String(b.className).trim().split(/\s+/).join('.') : '')) +
        ' «' + txt + '» ' + String(b.getAttribute('onclick') || '').slice(0, 40));
    }
  });
  return fuera;
}

PRUEBAS.caso('⚠️ DISCRIMINADOR · la regla ve el símbolo sin nombre, y no confunde lo que sí lo tiene', () => {
  /* Sin esto, un barrido que no mire nada da «0 sin nombre» (instrumentos que mienten). Un elemento suelto, fuera del documento. */
  const d = document.createElement('div');
  d.innerHTML = '<button id="m5a">✕</button><button aria-label="Cerrar">✕</button><button id="m5b"><svg aria-hidden="true"></svg></button>' +
    '<button id="m5c" aria-labelledby="m5nadie">←</button><button title="Volver">←</button><button>Guardar</button>' +
    '<span id="m5r">Ver más</span><button aria-labelledby="m5r">⋯</button><button id="m5d" aria-label="x">✕</button>' +
    '<button><span aria-hidden="true">✕</span>Cerrar</button><button id="m5e" data-i18n-attr="aria-label:cerrar">✕</button>' +
    '<button id="m5f"></button><button id="m5g" data-i18n-attr="aria-label:no_existe_m5">+</button>';
  const doc = { getElementById: id => d.querySelector('#' + id) };
  const ids = l => l.map(s => s.split(' ')[0]);
  PRUEBAS.igual(ids(m5SimboloSinNombre(d, doc)), ['#m5a', '#m5b', '#m5c', '#m5d', '#m5e', '#m5f', '#m5g'],
    'pintado: sin atributo, sólo un ícono, un `aria-labelledby` roto, un nombre de una letra, una clave que nadie tradujo y un botón vacío');
  PRUEBAS.igual(ids(m5SimboloSinNombre(d, doc, true)), ['#m5a', '#m5b', '#m5c', '#m5d', '#m5g'],
    'en el marcado: la clave de `data-i18n-attr` nombra (si existe: «no_existe_m5» no) y el botón vacío es un hueco de su función');
});

PRUEBAS.caso('ningún botón de un símbolo del marcado de la app queda sin nombre', async () => {
  /* El HTML de la app tal como se sirve, leído de la red y no del documento vivo: un caso anterior puede haber dejado botones
     suyos en el DOM, y lo que se mide es la app. `location.pathname`, para medir la copia que esté corriendo. */
  const html = await (await fetch(location.pathname + '?m5k01=' + Date.now())).text();
  const doc = new DOMParser().parseFromString(html, 'text/html');
  PRUEBAS.alMenos(doc.querySelectorAll('button').length, 50, 'guarda: el marcado se leyó entero');
  PRUEBAS.igual(m5SimboloSinNombre(doc, doc, true), [], '🔴 K01 · todo «✕», «←» o ícono solo tiene nombre accesible');
});

PRUEBAS.caso('y tampoco en lo que pinta un panel: el del administrador y el de la demostración', () => {
  /* Lo que el marcado no tiene: la cabecera, el flotante y los botones que arma `renderDash`. Por la entrada real (R17), con
     la forma que manda el servidor; la red queda sin contestar y todo se restaura al salir. */
  const prev = { dash: DASH, mov: MOV, payload: DEMO_PAYLOAD, fetch: window.fetch, reloj: window.fetchConReloj, req: window.dashRequest, toast: window.showToast };
  /* R18 · `onDashData` esconde la entrada (`#portalGate`) y muestra el panel, y `closePortal` no lo deshace: lo hace
     `openPortalGate` al volver a abrir. Sin devolverlo, el caso siguiente que abre el portal encuentra el panel y no la entrada
     (A1 medía 0 px de alto en el acceso de administrador, en la suite entera de la 7.88). */
  const vis = ['portalOverlay', 'portalGate', 'portalDash'].map(id => { const e = document.getElementById(id); return [e, e.className, e.getAttribute('style')]; });
  window.fetch = () => new Promise(() => {}); window.fetchConReloj = () => new Promise(() => {});
  window.dashRequest = () => new Promise(() => {}); window.showToast = () => {};
  const reg = n => ({ persona: n, empresa: 'Alfa', departamento: 'Operaciones', cargo: 'Piloto', fecha: todayStr(), kss: 3 });
  const base = { ok: true, referencia: { kss: 5 }, metricas: ['kss'], registros: [reg('ANA ALFA'), reg('LUIS ALFA')], comentarios: [], pvt: [],
    aptitud: [], turnos: [], ausencias: {}, duty: null, operacional: [], config: {}, marca: null, combinada: false,
    nominaTotal: 3, nominaSinDato: ['ZOE ALFA'], nominaError: null };
  try {
    CTX.resetear();
    onDashData(Object.assign({}, base, { rol: 'admin', vista: 'medico' }), 'Alfa', { usuario: '*', pass: 'x' }, 'medico');
    PRUEBAS.cierto(getComputedStyle(document.getElementById('admFab')).display !== 'none', 'guarda: el panel del administrador, con su flotante');
    PRUEBAS.igual(m5SimboloSinNombre(document.getElementById('portalOverlay')), [], '🔴 el panel del administrador');
    DEMO_PAYLOAD = { d: Object.assign({}, base, { demo: true, rol: 'supervisor', vista: 'supervisor' }), params: { action: 'demo' }, scope: 'Empresa Demo' };
    onDashData(DEMO_PAYLOAD.d, 'Empresa Demo', DEMO_PAYLOAD.params, 'supervisor');
    PRUEBAS.cierto(!!(DASH && DASH.demoMode), 'guarda: la demostración');
    PRUEBAS.igual(m5SimboloSinNombre(document.getElementById('portalOverlay')), [], '🔴 el panel de la demostración');
  } finally {
    window.fetch = prev.fetch; window.fetchConReloj = prev.reloj; window.dashRequest = prev.req; window.showToast = prev.toast;
    try { closePortal(true); } catch (e) {}
    DEMO_PAYLOAD = prev.payload; DASH = prev.dash; MOV = prev.mov;
    try { dashUpdateAdmFab(); dashUpdateCerrarNombre(); localStorage.clear(); } catch (e) {}
    vis.forEach(([e, c, s]) => { try { e.className = c; if (s === null) e.removeAttribute('style'); else e.setAttribute('style', s); } catch (x) {} });
    try { syncScrollLock(); } catch (e) {}
  }
});
