PRUEBAS.grupo('P144 · alcanzabilidad · lo que un grep no puede contestar');

/* ══════════════════════════════════════════════════════════════════════════════════════════════
   QUÉ VIGILA ESTE ARCHIVO

   P143 costó días: `nominaRetomar()` estuvo muerta en producción con su llamador escrito una línea
   más arriba, y su suite en verde. La causa no fue un descuido puntual — fue que **no había forma
   de preguntar si a una función se puede LLEGAR**. Un grep encuentra la llamada; la pregunta es
   otra.

   Acá vive el espejo liviano de `pruebas/alcanzabilidad.py`, que es la herramienta completa (esa
   imprime el informe y tiene la lista blanca con motivos). Este caso hace el mismo barrido sobre
   el fuente y falla si alguna función de la LISTA VIGILADA —el alta y el login, que es donde
   pasó— deja de tener camino desde una raíz real.

   La distinción que hace todo el trabajo: un `onclick` que vive dentro de un template literal no
   es una raíz, es una ARISTA desde la función que genera ese HTML. Si esa función está muerta, el
   botón no existe nunca. Ahí es donde se cayó el camino viejo del alta.
   ══════════════════════════════════════════════════════════════════════════════════════════════ */

/* Las que TIENEN que estar vivas. Son el camino que la persona recorre para entrar. */
var P144_VIGILADAS = [
  'nominaAbrir', 'nominaRetomar', 'nominaPasoCodigoInicial', 'nominaCodigoConfirmar',
  'nominaResolverCodigo', 'nominaPasoCedula', 'nominaCedulaBuscar', 'nominaPasoConfirmar',
  'nominaPiePintar', 'nominaVolver', 'nominaManual',
  'lgnAbrir', 'lgnEntrar', 'lgnCerrar', 'lgnPintarEmpresa', 'lgnOtraEmpresaSePuede',
  'splashIngresar', 'openSetup', 'saveProfile', 'setupCamposFaltantes', 'setupModoFaltantes',
  'perfilMerge', 'loadSetupLists', 'listasCacheGuardar', 'listasCacheAplicar'
];

function p144Segmentar(src){
  /* P441 (2026-12-29) · EL LEXER DE `pruebas/despojador.py`, PORTADO. Parte el JS en tramos
     [tipo, ini, fin, prof] (codigo, linea, bloque, cadena, plantilla, regex) y junta en `sinCerrar`
     los literales que encontró sin cerrar. Lo decisivo es si una `/` abre un REGEX o DIVIDE, y eso
     sale del último token significativo: regex después de un operador o puntuador, de un `}` de
     BLOQUE, de un `)` que cierra la cabeza de un if/while/for/with y de return, typeof, case… ;
     división después de un identificador, un número, una cadena, un template, `]`, `)` común o
     `}` de objeto. Si cambia una regla acá, cambia igual en el .py: son el mismo lexer, y
     `comparar-espejo.py` (de P441) falla si el espejo se despega en un solo tramo. */
  const EXPR = new Set(['await', 'case', 'default', 'delete', 'do', 'else', 'extends', 'in',
                        'instanceof', 'new', 'return', 'throw', 'typeof', 'void', 'yield']);
  const CONTROL = new Set(['if', 'while', 'for', 'with']);
  const BLOQUE = new Set(['else', 'do', 'try', 'finally']);
  const reId = /[\p{L}\p{Nl}_$#][\p{L}\p{Nl}\p{Mn}\p{Mc}\p{Nd}\p{Pc}$\u200c\u200d]*/uy;
  const reNum = /\.?\d(?:[eE][+-]|[\w.])*/y;
  const reEsp = /[ \t\r\f\v\u00a0\ufeff\u2028\u2029]+/y;
  const rePunt = />>>=|\.\.\.|===|!==|\*\*=|<<=|>>=|>>>|&&=|\|\|=|\?\?=|=>|==|!=|<=|>=|&&|\|\||\?\?|\?\.|\+\+|--|\+=|-=|\*=|%=|&=|\|=|\^=|\*\*|<<|>>/y;
  const reFlags = /[\w$]*/y;
  const out = [], sinCerrar = [], n = src.length;
  const V = ['v', '', false], PUNTO = ['punto', '', false];
  let prev = null, prof = 0, cod = 0, k = 0;
  const parens = [], llaves = [];
  const emitir = (tipo, a, b, p) => { if (b > a) out.push([tipo, a, b, p]); };
  const en = (re, i) => { re.lastIndex = i; const m = re.exec(src); return m ? m[0] : null; };
  const regexPermitido = () => {
    if (prev === null) return true;
    const t = prev[0];
    if (t === 'e') return true;
    if (t === 'id') return EXPR.has(prev[1]) && !prev[2];
    if (t === ')') return prev[2];
    if (t === '}') return prev[1] === 'bloque';
    return false;
  };
  const tipoDeLlave = () => {
    if (prev === null) return 'bloque';
    const t = prev[0];
    if (t === ')' || t === '}') return 'bloque';
    if (t === 'id') {
      if (prev[2]) return 'obj';
      if (BLOQUE.has(prev[1])) return 'bloque';
      if (EXPR.has(prev[1])) return 'obj';
      return 'bloque';
    }
    if (t === 'e' && (prev[1] === '=>' || prev[1] === ';' || prev[1] === '{')) return 'bloque';
    return 'obj';
  };
  const cadena = j => {          // [fin, cerrada]
    const q = src[j]; let i = j + 1;
    while (i < n) {
      const c = src[i];
      if (c === '\\') { i += 2; continue; }
      if (c === q) return [i + 1, true];
      if (c === '\n') return [i, false];
      i++;
    }
    return [n, false];
  };
  const regex = j => {           // [fin, cerrado]
    let i = j + 1, clase = false;
    while (i < n) {
      const c = src[i];
      if (c === '\\') { if (src[i + 1] === '\n') return [i + 1, false]; i += 2; continue; }
      if (c === '\n') return [i, false];
      if (clase) { if (c === ']') clase = false; }
      else if (c === '[') clase = true;
      else if (c === '/') { reFlags.lastIndex = i + 1; reFlags.exec(src); return [reFlags.lastIndex, true]; }
      i++;
    }
    return [n, false];
  };
  const plantilla = i => {       // [fin, 'cierra' | 'sustitucion' | 'corto']
    while (i < n) {
      const c = src[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '`') return [i + 1, 'cierra'];
      if (c === '$' && src[i + 1] === '{') return [i + 2, 'sustitucion'];
      i++;
    }
    return [n, 'corto'];
  };
  while (k < n) {
    const c = src[k];
    if (c === '\n') { k++; continue; }
    let m = en(reEsp, k);
    if (m) { k += m.length; continue; }
    if (c === '/' && src[k + 1] === '/') {
      emitir('codigo', cod, k, prof);
      let e = src.indexOf('\n', k); if (e < 0) e = n;
      emitir('linea', k, e, prof); cod = k = e; continue;
    }
    if (c === '/' && src[k + 1] === '*') {
      emitir('codigo', cod, k, prof);
      let e = src.indexOf('*/', k + 2);
      if (e < 0) { sinCerrar.push(['bloque', k]); e = n; } else e += 2;
      emitir('bloque', k, e, prof); cod = k = e; continue;
    }
    if (c === "'" || c === '"') {
      emitir('codigo', cod, k, prof);
      const [e, ok] = cadena(k);
      if (!ok) sinCerrar.push(['cadena', k]);
      emitir('cadena', k, e, prof); cod = k = e; prev = V; continue;
    }
    if (c === '`') {
      emitir('codigo', cod, k, prof);
      const [e, como] = plantilla(k + 1);
      emitir('plantilla', k, e, prof + 1); cod = k = e;
      if (como === 'sustitucion') { llaves.push('tpl'); prof++; prev = ['e', '${', false]; }
      else { if (como === 'corto') sinCerrar.push(['plantilla', k]); prev = V; }
      continue;
    }
    if (c === '/') {
      if (regexPermitido()) {
        const [e, ok] = regex(k);
        if (ok) { emitir('codigo', cod, k, prof); emitir('regex', k, e, prof); cod = k = e; prev = V; continue; }
        sinCerrar.push(['regex', k]);
      }
      if (src[k + 1] === '=') { k += 2; prev = ['e', '/=', false]; } else { k++; prev = ['e', '/', false]; }
      continue;
    }
    m = en(reId, k);
    if (m) { prev = ['id', m, prev !== null && prev[0] === 'punto']; k += m.length; continue; }
    if ((c >= '0' && c <= '9') || (c === '.' && src[k + 1] >= '0' && src[k + 1] <= '9')) {
      k += en(reNum, k).length; prev = V; continue;
    }
    if (c === '{') { llaves.push(tipoDeLlave()); k++; prev = ['e', '{', false]; continue; }
    if (c === '}') {
      if (llaves.length && llaves[llaves.length - 1] === 'tpl') {
        llaves.pop(); prof--;
        emitir('codigo', cod, k, prof + 1);
        const [e, como] = plantilla(k + 1);
        emitir('plantilla', k, e, prof + 1); cod = k = e;
        if (como === 'sustitucion') { llaves.push('tpl'); prof++; prev = ['e', '${', false]; }
        else { if (como === 'corto') sinCerrar.push(['plantilla', k]); prev = V; }
        continue;
      }
      prev = ['}', llaves.length ? llaves.pop() : 'bloque', false]; k++; continue;
    }
    if (c === '(') {
      parens.push(prev !== null && prev[0] === 'id' && !prev[2] && CONTROL.has(prev[1]));
      k++; prev = ['e', '(', false]; continue;
    }
    if (c === ')') { prev = [')', '', parens.length ? parens.pop() : false]; k++; continue; }
    if (c === ']') { k++; prev = V; continue; }
    m = en(rePunt, k);
    if (m) {
      k += m.length;
      if (m === '?.') {
        if (src[k] >= '0' && src[k] <= '9') { k--; prev = ['e', '?', false]; } else prev = PUNTO;
      } else if (m === '++' || m === '--') prev = V;
      else prev = ['e', m, false];
      continue;
    }
    if (c === '.') { k++; prev = PUNTO; continue; }
    k++; prev = ['e', c, false];
  }
  emitir('codigo', cod, n, prof);
  if (prof) sinCerrar.push(['plantilla', n]);
  return { tramos: out, sinCerrar: sinCerrar };
}

function p144SinComentarios(txt){
  /* Los comentarios de este archivo CITAN funciones muertas para explicar que lo están: contarlos
     como aristas sería medir la propia prosa. Y de `//` sólo se quita el que abre la línea, para
     no comerse las URLs. */
  // ⚠️ P441 (2026-12-29) · QUÉ ES COMENTARIO LO DECIDE `p144Segmentar`, NO DOS REGEX. (Esta nota va
  // en comentarios de línea a propósito: nombra la secuencia que cierra un comentario de bloque, y
  // adentro de uno lo cortaría.) Antes era
  //   .replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^[ \t]*\/\/.*$/gm, '')
  // ciego a cadenas, templates y regex: un `/*` dentro de un literal (`'image/*'`, `/[/*]/`) o
  // dentro de un `//` abría un comentario que no existía y se comía el código hasta el próximo
  // `*/`; una línea de template que empezara con `//` se borraba. Es el mismo punto ciego que el de
  // `orden-declaracion.py` (R16).
  // Lo que NO cambió, a propósito: la POLÍTICA de este espejo. El comentario de bloque sigue siendo
  // UN espacio (sin sus saltos: las líneas se juntan, como antes, y `L` se arma sobre eso) y el `//`
  // se quita sólo si abre la línea, con su sangrado. Medido sobre la 7.87 y la 7.88: la salida no
  // cambia (no había disparadores vivos). Devuelve el texto; los literales sin cerrar quedan en
  // `p144SinComentarios.sinCerrar` y `p144Grafo` los pasa en `sinCerrar`.
  const s = String(txt), seg = p144Segmentar(s), out = [];
  let lineaVacia = true;     // lo emitido desde el último salto es sólo espacio o tabulador
  seg.tramos.forEach(tr => {
    const tipo = tr[0], a = tr[1], b = tr[2];
    if (tipo === 'bloque') { out.push(' '); return; }
    if (tipo === 'linea' && lineaVacia) {
      // `^[ \t]*\/\/.*$` → '': se va el comentario y el sangrado ya emitido, sin pasar el salto.
      while (out.length && /[ \t]$/.test(out[out.length - 1])) {
        const r = out[out.length - 1].replace(/[ \t]+$/, '');
        if (r) { out[out.length - 1] = r; break; }
        out.pop();
      }
      return;
    }
    const x = s.slice(a, b);
    out.push(x);
    const nl = x.lastIndexOf('\n');
    const resto = nl < 0 ? x : x.slice(nl + 1);
    if (nl >= 0) lineaVacia = !/[^ \t]/.test(resto);
    else if (/[^ \t]/.test(resto)) lineaVacia = false;
  });
  p144SinComentarios.sinCerrar = seg.sinCerrar;
  return out.join('');
}

function p144Grafo(src){
  /* El JS son los <script> sin `src`; el resto es el HTML ESTÁTICO, de donde salen las raíces de
     verdad (los `onclick=` que ya están escritos en el archivo, no los que alguien genera). */
  const js = [], htmlPartes = [];
  let ultimo = 0;
  const re = /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(src))){
    htmlPartes.push(src.slice(ultimo, m.index));
    js.push(m[1]);
    ultimo = re.lastIndex;
  }
  htmlPartes.push(src.slice(ultimo));
  const jsTxt = p144SinComentarios(js.join('\n'));
  const html = htmlPartes.join('\n');

  // Cuerpos de las funciones declaradas en columna 0, cerrando por conteo de llaves.
  const L = jsTxt.split('\n');
  const fns = {}, cubiertas = {};
  for (let i = 0; i < L.length; i++){
    const mm = /^function\s+([A-Za-z_$][\w$]*)\s*\(/.exec(L[i]);
    if (!mm) continue;
    let prof = 0, j = i, cuerpo = [];
    while (j < L.length){
      prof += (L[j].split('{').length - 1) - (L[j].split('}').length - 1);
      cuerpo.push(L[j]);
      cubiertas[j] = 1;
      j++;
      if (prof <= 0 && j > i) break;
    }
    fns[mm[1]] = cuerpo.join('\n');
    i = j - 1;
  }
  const nombres = Object.keys(fns);
  const esFn = {}; nombres.forEach(n => esFn[n] = 1);

  /* Aristas: CUALQUIER mención del identificador, no sólo `nombre(`. Tiene que ser así — hay
     funciones que se alcanzan por referencia (`vis.map(gestCard)`), y darlas por muertas haría
     que alguien borre código que sí se usa. */
  const llama = {};
  nombres.forEach(n => {
    const vistos = fns[n].match(/[A-Za-z_$][\w$]*/g) || [];
    const s = {};
    vistos.forEach(v => { if (esFn[v] && v !== n) s[v] = 1; });
    llama[n] = Object.keys(s);
  });

  const raices = {};
  // 1 · atributos de evento del HTML estático
  const rea = /\bon[a-z]+\s*=\s*"([^"]*)"/g;
  let ma;
  while ((ma = rea.exec(html))){
    (ma[1].match(/[A-Za-z_$][\w$]*/g) || []).forEach(v => { if (esFn[v]) raices[v] = 1; });
  }
  // 2 · todo el JS que no vive dentro de una función declarada: el arranque, y también los
  //     cuerpos de los listeners inline y las IIFE de nivel superior.
  for (let i = 0; i < L.length; i++){
    if (cubiertas[i] || !L[i].trim()) continue;
    (L[i].match(/[A-Za-z_$][\w$]*/g) || []).forEach(v => { if (esFn[v]) raices[v] = 1; });
  }
  return { llama: llama, raices: Object.keys(raices), nombres: nombres,
           sinCerrar: p144SinComentarios.sinCerrar || [] };
}

function p144Vivas(g, quitar){
  const fuera = {}; (quitar || []).forEach(n => fuera[n] = 1);
  const vivas = {}, cola = [];
  g.raices.forEach(n => { if (!fuera[n]) { vivas[n] = 1; cola.push(n); } });
  while (cola.length){
    const a = cola.pop();
    (g.llama[a] || []).forEach(b => { if (!vivas[b] && !fuera[b]) { vivas[b] = 1; cola.push(b); } });
  }
  return vivas;
}

var P144_SRC = null;
function p144Fuente(){
  if (P144_SRC) return Promise.resolve(P144_SRC);
  return fetch('/index.html', { cache:'no-store' }).then(r => r.text()).then(t => (P144_SRC = t));
}

PRUEBAS.caso('🔴 el camino del alta y el login es ALCANZABLE, no sólo está escrito', async () => {
  const src = await p144Fuente();
  const g = p144Grafo(src);
  PRUEBAS.alMenos(g.nombres.length, 800, 'guarda: el grafo se armó (si el parser falla, todo daría muerto)');
  PRUEBAS.alMenos(g.raices.length, 50, 'guarda: hay raíces reales');
  PRUEBAS.igual(g.sinCerrar.map(x => x[0] + '@' + x[1]).join(', '), '',
    'guarda (P441): el despojador no perdió la fase · un literal sin cerrar en JS válido quiere decir que leyó mal una `/`');
  const vivas = p144Vivas(g);
  const muertas = P144_VIGILADAS.filter(n => g.llama[n] !== undefined && !vivas[n]);
  PRUEBAS.igual(muertas.join(', '), '',
    '⚠️ ninguna función del alta/login quedó sin camino · así estuvo `nominaRetomar` durante días');
  const faltan = P144_VIGILADAS.filter(n => g.llama[n] === undefined);
  PRUEBAS.igual(faltan.join(', '), '',
    'y todas las vigiladas siguen existiendo con ese nombre · si se renombra una, esta lista se actualiza');
});

PRUEBAS.caso('el DISCRIMINADOR: sacando su única puerta, el retome cae', async () => {
  /* Sin esto, un barrido que diera "todo vivo" por un error de parseo pasaría verde arriba. Se
     saca `nominaAbrir` —el punto de entrada del alta— y se comprueba que `nominaRetomar` deja de
     tener camino: exactamente lo que le pasó cuando P132 dejó sin llamador a la otra puerta. */
  const g = p144Grafo(await p144Fuente());
  const vivas = p144Vivas(g, ['nominaAbrir']);
  PRUEBAS.igual(!!vivas['nominaRetomar'], false,
    'sin nominaAbrir, nominaRetomar queda sin camino · el barrido SÍ detecta el defecto de P143');
  PRUEBAS.igual(!!p144Vivas(g)['nominaRetomar'], true, 'y con ella puesta, vive');
});

PRUEBAS.caso('🔴 la caché de listas se ESCRIBE · el trío tenía dos patas', async () => {
  /* Lo encontró el barrido: `listasCacheAplicar()` leía y `listasCacheLimpiar()` borraba, pero
     `listasCacheGuardar()` no la llamaba nadie. La clave nunca se escribía, así que el lector
     devolvía false siempre y el alta pedía los departamentos a la red en cada intento, también
     sin señal (R7). Se entra por `loadSetupLists()`, que es quien recibe la respuesta.

     ⚠️ SE ESPÍA `listasCacheGuardar` EN VEZ DE LEER `localStorage` AL FINAL, y el motivo es una
     carrera real que hizo fallar este caso tres veces. La suite no recarga la página y hay otros
     `loadSetupLists()` en vuelo —de la app y de otros casos— cuyo fetch REAL resuelve tarde y pisa
     tanto `SETUP_LISTS` como la clave de la caché. Leer el resultado global mide lo que dejó el
     último en llegar; espiar la llamada mide lo que ESTE camino guardó, que es lo que se vigila. */
  const previo = Object.assign({}, localStorage);
  const prevFetch = fetchConReloj, prevLoaded = SETUP_LISTS_LOADED, prevEmp = SETUP_LISTS_EMP;
  const prevGuardar = window.listasCacheGuardar;
  const guardados = [];
  try {
    localStorage.removeItem(K_LISTAS_CACHE);
    setProfile({ nombre:'Ana', cedula:'12345678', empresa:'Empresa De Prueba P144', departamento:'Ops',
                 cargo:'Piloto', sexo:'F', edad:'34', telefono:'0412', email:'a@a.com' });
    SETUP_LISTS_LOADED = false; SETUP_LISTS_EMP = undefined;
    SETUP_LISTS.empresas = []; SETUP_LISTS.departamentos = [];
    window.listasCacheGuardar = function(){
      guardados.push({ emp: SETUP_LISTS_EMP, deps: (SETUP_LISTS.departamentos || []).join(',') });
      return prevGuardar.apply(this, arguments);
    };
    fetchConReloj = () => Promise.resolve({ json: () => Promise.resolve(
      { ok:true, departamentos:['Operaciones','Mantenimiento'] }) });
    loadSetupLists();
    for (let i = 0; i < 20 && !guardados.length; i++) await new Promise(r => setTimeout(r, 25));
    PRUEBAS.alMenos(guardados.length, 1,
      '⚠️ `loadSetupLists` llama a `listasCacheGuardar` · antes no la llamaba nadie y la clave no se creaba nunca');
    const g = guardados[0];
    PRUEBAS.igual(g.deps, 'Operaciones,Mantenimiento',
      'con los departamentos de la respuesta adentro, que es lo que el alta necesita sin señal');
    PRUEBAS.igual(g.emp, 'Empresa De Prueba P144', 'y de quién son (P134)');
  } finally {
    fetchConReloj = prevFetch; SETUP_LISTS_LOADED = prevLoaded; SETUP_LISTS_EMP = prevEmp;
    window.listasCacheGuardar = prevGuardar;
    try { localStorage.clear(); Object.keys(previo).forEach(k => localStorage.setItem(k, previo[k])); } catch(e){}
  }
});

PRUEBAS.caso('🔒 pero una lista VACÍA no se cachea — el discriminador', async () => {
  /* Guardar la respuesta vacía dejaría pegado el peor estado posible: el alta se abriría sin
     departamentos y sin volver a preguntar. */
  const previo = Object.assign({}, localStorage);
  const prevFetch = fetchConReloj;
  const prevLoaded = SETUP_LISTS_LOADED;
  try {
    localStorage.removeItem(K_LISTAS_CACHE);
    /* ⚠️ UNA EMPRESA QUE NO EXISTE EN PRODUCCIÓN, a propósito. La suite no recarga la página y la
       app real ya cacheó las áreas de «Consorcio HELITEC» al arrancar: con esa empresa,
       `listasCacheAplicar()` traía las de verdad y el caso medía lo que dejó otro. */
    setProfile({ nombre:'Ana', cedula:'12345678', empresa:'Empresa De Prueba P144', departamento:'Ops',
                 cargo:'Piloto', sexo:'F', edad:'34', telefono:'0412', email:'a@a.com' });
    SETUP_LISTS_LOADED = false; SETUP_LISTS_EMP = undefined;
    SETUP_LISTS.empresas = []; SETUP_LISTS.departamentos = [];
    localStorage.setItem(K_LISTAS_CACHE, JSON.stringify(
      { empresa:'Empresa De Prueba P144', empresas:[], departamentos:['CENTINELA'] }));
    fetchConReloj = () => Promise.resolve({ json: () => Promise.resolve({ ok:true, departamentos:[] }) });
    loadSetupLists();
    await new Promise(r => setTimeout(r, 80));
    /* ⚠️ SE MIDE CON CENTINELA, no con `null`. La suite no recarga la página y la app real ya
       corrió su propio `loadSetupLists` al arrancar, así que exigir que la clave NO EXISTA mide
       también lo que dejó otro. Lo que este caso vigila es que la respuesta VACÍA no la pise. */
    const dejado = JSON.parse(localStorage.getItem(K_LISTAS_CACHE) || 'null');
    PRUEBAS.igual(!!(dejado && dejado.departamentos && dejado.departamentos.length === 0), false,
      '🔒 la lista vacía NO se guarda · cachearla sería dejar pegado el peor estado');
  } finally {
    fetchConReloj = prevFetch;
    SETUP_LISTS_LOADED = prevLoaded; SETUP_LISTS_EMP = undefined;
    try { localStorage.clear(); Object.keys(previo).forEach(k => localStorage.setItem(k, previo[k])); } catch(e){}
  }
});
