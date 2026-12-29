#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Inventario de instrumentos de la suite (P182 / P183).

Cuenta, caso por caso, dos cosas que un grep no distingue:

  · LEE LA FUENTE: el caso mira el código como TEXTO — los <script> de index.html, la fuente del
    .gs (`CTX.gs` con .match/.test/.indexOf/…, no con `cargarGs`), el CSS como texto, o el cuerpo
    de una función con `fn.toString()` / los helpers `p174bFuente` / `p174bDentro`.
  · TOCA ALGO VIVO: llama a una función real de index.html, mide el DOM, entra por el emulador
    del .gs, siembra localStorage, espera una condición, hace click.

Un caso que lee la fuente Y NO toca nada vivo es un instrumento de texto: comprueba que algo está
ESCRITO, no que FUNCIONE. Es lo que más caro salió en este proyecto (R17, `DEUDA_DE_INSTRUMENTOS.md`).
No todos son deuda —«ningún color a mano», «esta función está declarada», «el servidor y el
cliente nombran lo mismo» SON preguntas sobre el texto—, por eso el guion clasifica en cuatro
categorías con heurísticas y deja la decisión final para quien lee la lista.

Uso:  python3 pruebas/inventario-instrumentos.py            → resumen + lista
      python3 pruebas/inventario-instrumentos.py --json     → JSON con todos los casos y sus banderas
      python3 pruebas/inventario-instrumentos.py --archivo p057a-plan-por-persona.js

⚠️ Es una heurística sobre texto. Un caso que llama a un helper del propio archivo que lee la
fuente cuenta como «lee la fuente» sólo si el helper está en el mismo archivo (se resuelve un nivel).
"""
import io, os, re, sys, json, glob, bisect

AQUI = os.path.dirname(os.path.abspath(__file__))
# El lexer vive al lado (`despojador.py`), el mismo de orden-declaracion.py y alcanzabilidad.py.
sys.path.insert(0, AQUI)
import despojador  # noqa: E402

RAIZ = os.path.dirname(AQUI)
# P441 · `--repo <carpeta>` apunta a otra copia del repo (su index.html y su pruebas/casos/), para
# comparar dos versiones sin moverlas. Sin el argumento, lo de siempre.
if '--repo' in sys.argv:
    RAIZ = sys.argv[sys.argv.index('--repo') + 1]
INDEX = os.path.join(RAIZ, 'index.html')
CASOS = os.path.join(AQUI, 'casos') if '--repo' not in sys.argv else os.path.join(RAIZ, 'pruebas', 'casos')

# ── 1 · nombres de funciones reales de la app (para saber si un caso las LLAMA) ─────────────────
def funciones_de_la_app():
    s = io.open(INDEX, encoding='utf-8').read()
    nombres = set(re.findall(r'^\s*(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(', s, flags=re.M))
    # `const foo = (…) =>` y `const foo = function` de nivel superior
    nombres |= set(re.findall(r'^(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>', s, flags=re.M))
    nombres |= set(re.findall(r'^(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?function\b', s, flags=re.M))
    # nombres demasiado genéricos que también existen en el marco de pruebas o en el navegador
    for ruido in ('t', 'esc', 'norm', 'pad', 'hoy', 'ahora', 'ms', 'iso'):
        nombres.discard(ruido)
    return nombres

# ── 2 · partir un archivo en casos ───────────────────────────────────────────────────────────────
class _Lexeado(object):
    """Los tramos de un archivo (o de un cuerpo), con sus inicios para buscar por posicion."""
    __slots__ = ('src', 'tramos', 'fallos', 'inicios')

    def __init__(self, src):
        self.src = src
        self.tramos, self.fallos = despojador.segmentar(src)
        self.inicios = [t[1] for t in self.tramos]


_ULTIMO = [None]


def _lexeado(src):
    """Se lexea una vez por archivo: los helpers y los casos del mismo archivo lo reusan."""
    if _ULTIMO[0] is None or _ULTIMO[0].src is not src:
        _ULTIMO[0] = _Lexeado(src)
    return _ULTIMO[0]


def _cerrar(lx, desde, abre, cierra, prof):
    """Desde `desde` (justo despues de un `abre` ya contado en `prof`), la posicion justo DESPUES
    del `cierra` que deja la profundidad en cero, contando `abre`/`cierra` SOLO en el codigo (no en
    comentarios, cadenas, templates ni regex; el codigo de un `${}` si cuenta, que esta
    balanceado). Si no cierra, None."""
    src, tramos = lx.src, lx.tramos
    k = max(0, bisect.bisect_right(lx.inicios, desde) - 1)
    while k < len(tramos):
        tipo, a, b, _p = tramos[k]
        if tipo == 'codigo':
            for j in range(max(a, desde), b):
                c = src[j]
                if c == abre:
                    prof += 1
                elif c == cierra:
                    prof -= 1
                    if prof == 0:
                        return j + 1
        k += 1
    return None


def partir_casos(src):
    """Devuelve [(nombre, cuerpo)] para cada PRUEBAS.caso('…', …). Se sigue el paréntesis de
    apertura hasta su cierre, ignorando comillas, plantillas, regex y comentarios.

    ⚠️ P441 (2026-12-29) · EL CIERRE LO DECIDE EL LEXER. Esto tenia su propia maquina de estados,
    que reconocia un regex solo por el CARACTER anterior: `return /'/.test(s)` o
    `if (x) /"/.test(s)` (despues de una letra o de un `)`) se leian como division, la comilla de
    adentro abria una cadena y el parentesis que cierra el caso quedaba adentro de ella: el cuerpo
    se comia los casos siguientes y les robaba las senales. Es el mismo punto ciego que el de
    orden-declaracion.py (R16). Ahora es `despojador.segmentar()`, una vez por archivo."""
    out = []
    lx = _lexeado(src)
    for m in re.finditer(r"PRUEBAS\.caso\(\s*(['\"`])((?:\\.|(?!\1).)*)\1\s*,", src):
        nombre = m.group(2)
        i = m.end()
        j = _cerrar(lx, i, '(', ')', 1)
        if j is None:
            j = len(src)     # sin cierre: como antes, hasta el final menos un caracter
        out.append((nombre, src[i:j-1]))
    return out

def sin_comentarios_ni_cadenas(cuerpo):
    """Para buscar LLAMADAS: se sacan comentarios y el contenido de cadenas/regex, que es donde
    aparecen nombres de funciones sin que nadie las llame.

    ⚠️ P441 (2026-12-29) · LO DECIDE EL LEXER, NO CUATRO REGEX EN FILA. La version anterior sacaba
    primero los comentarios sin saber de cadenas —`'https://x'` perdia `//x'` y la comilla de
    cierre, y un regex como `/^https?:\\/\\//` se comia el resto de su linea— y despues las cadenas
    sin saber de regex ni de las otras comillas —en `"it's" + f('x')` la `'` de adentro se emparejaba
    con la de `f('`, y la llamada desaparecia—. Mismo punto ciego que el de R16.
    Lo que NO cambio: la salida de cada cosa. Un comentario queda como UN espacio; una cadena,
    como sus dos comillas (`''` o `""`: los patrones de abajo miran la comilla, ver
    `querySelector`); un template ENTERO —con sus `${}`, como antes— queda como ``; el regex, tal
    cual (la version anterior tampoco lo tocaba, aunque esta nota siempre dijo que si)."""
    lx = despojador.segmentar(cuerpo)[0]
    out = []
    for tipo, a, b, p in lx:
        if p >= 1:
            # Dentro de un template: su texto, sus `${}` y los templates anidados. Sale entero
            # como `` una sola vez, al abrir el de afuera.
            if p == 1 and tipo == 'plantilla' and cuerpo[a] == '`':
                out.append('``')
            continue
        if tipo in ('linea', 'bloque'):
            out.append(' ')
        elif tipo == 'cadena':
            out.append(cuerpo[a] * 2)
        else:
            out.append(cuerpo[a:b])
    return ''.join(out)

# ── 3 · señales ──────────────────────────────────────────────────────────────────────────────────
TEXTO_OPS = r"(?:match|matchAll|test|exec|indexOf|lastIndexOf|includes|search|slice|substring|split|replace|replaceAll)"
LEE_FUENTE = [
    (r"querySelectorAll\(\s*['\"]script['\"]\s*\)", 'scripts de index.html como texto'),
    (r"querySelectorAll\(\s*['\"]style['\"]\s*\)|querySelector\(\s*['\"]style['\"]\s*\)|styleSheets|\.cssText", 'CSS como texto'),
    (r"CTX\.gs\s*\." + TEXTO_OPS + r"\s*\(", 'la fuente del .gs como texto'),
    (r"\.(?:test|exec)\(\s*CTX\.gs\b", 'la fuente del .gs como texto'),
    (r"\bp174bFuente\(|\bp174bDentro\(", 'p174bFuente/p174bDentro (la fuente entera)'),
    (r"\b(?:fuente|src|codigo|gs|js|css|cuerpo|txt|texto|html|f)\s*\." + TEXTO_OPS + r"\s*\(", 'una variable de texto de fuente con regex'),
    (r"\.(?:test|exec)\(\s*(?:fuente|src|codigo|gs|js|css|cuerpo|txt|texto)\b", 'una variable de texto de fuente con regex'),
]
# `fn.toString()` sólo cuenta si `fn` es una función de la app (se completa en analizar_archivo)
RE_TOSTRING = re.compile(r"\b([A-Za-z_$][\w$]*)\.toString\(\)")
TOCA_VIVO_FIJO = [
    (r"\bPRUEBAS\.esperarA\(|\bPRUEBAS\.conOculto\(|\bPRUEBAS\.enVentana\(", 'espera/observa'),
    (r"\bgetComputedStyle\(|\bgetBoundingClientRect\(|\boffsetWidth\b|\boffsetHeight\b|\bscrollWidth\b|\bclientWidth\b", 'mide el DOM'),
    (r"\.click\(\)|dispatchEvent\(|\.focus\(\)", 'interactúa'),
    (r"\blocalStorage\.setItem\(|\bCTX\.resetear\(|\bsetProfile\(", 'siembra estado y entra por la app'),
    (r"\bGS\.cargarGs\(|\bGS\.crearEntorno\(|__volcado\(|\bCTX\.emulador\b", 'corre el .gs en el emulador'),
    (r"document\.getElementById\(|querySelector\(\s*['\"](?!script|style)", 'lee el DOM'),
    (r"\.innerHTML\s*=|\.textContent\s*=|appendChild\(", 'construye/escribe DOM'),
]

def cuerpo_por_llaves(src, ini):
    """Desde la llave de apertura en `ini`, devuelve el cuerpo hasta su cierre.

    ⚠️ P441 (2026-12-29) · antes era aproximado: ignoraba las llaves dentro de cadenas simples,
    pero no sabia de comentarios (un `it's` en un `//` abria una cadena), ni de regex (`/'/`), ni de
    los `${}` de un template. Ahora cuenta solo las llaves del CODIGO, segun el lexer."""
    j = _cerrar(_lexeado(src), ini + 1, '{', '}', 1)
    if j is None:
        return src[ini + 1:]
    return src[ini + 1:j - 1]

def senales(cuerpo, app_fns, helpers, nivel=0):
    """(lee, vivo) de un cuerpo. Los helpers del archivo se resuelven un nivel."""
    limpio = sin_comentarios_ni_cadenas(cuerpo)
    lee = [d for p, d in LEE_FUENTE if re.search(p, cuerpo)]
    for m in RE_TOSTRING.finditer(limpio):
        if m.group(1) in app_fns: lee.append('el cuerpo de una función de la app (' + m.group(1) + '.toString)')
    vivo = [d for p, d in TOCA_VIVO_FIJO if re.search(p, limpio)]
    llamadas = sorted(set(re.findall(r'\b([A-Za-z_$][\w$]*)\s*\(', limpio)))
    llama_app = [f for f in llamadas if f in app_fns and f not in helpers]
    if llama_app: vivo.append('llama a la app: ' + ', '.join(llama_app[:6]) + ('…' if len(llama_app) > 6 else ''))
    if nivel == 0:
        for h, (hl, hv) in helpers.items():
            if re.search(r'\b' + re.escape(h) + r'\s*\(', limpio):
                if hl: lee.append('helper del archivo que lee la fuente: ' + h)
                if hv: vivo.append('helper del archivo que toca algo vivo: ' + h)
    return sorted(set(lee)), sorted(set(vivo))

def analizar_archivo(ruta, app_fns):
    src = io.open(ruta, encoding='utf-8').read()
    # ⚠️ AUTOCHEQUEO DE FASE (P441), el mismo de orden-declaracion.py y alcanzabilidad.py: en JS
    #    valido no hay cadenas, regex ni templates sin cerrar. Si el lexer encuentra uno en el
    #    ARCHIVO, leyo mal una `/` y los cuerpos de los casos que siguen estan corridos: se frena
    #    con el archivo y la linea en vez de clasificar. Solo sobre el archivo entero: un cuerpo
    #    suelto puede estar cortado a proposito (un helper flecha se lee hasta el fin de su linea).
    fallos = _lexeado(src).fallos
    assert not fallos, (
        'el despojador perdio la fase en %s: literales SIN CERRAR (tipo, linea): %s'
        % (os.path.basename(ruta), [(f.tipo, despojador.linea_de(src, f.pos)) for f in fallos[:8]]))
    # helpers del archivo: (lee, vivo) de cada uno, para propagar las dos señales un nivel
    helpers = {}
    for m in re.finditer(r'(?:^|\n)\s*(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{', src):
        cuerpo = cuerpo_por_llaves(src, m.end() - 1)
        l, v = senales(cuerpo, app_fns, {}, 1)
        helpers[m.group(1)] = (bool(l), bool(v))
    for m in re.finditer(r'(?:^|\n)\s*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>\s*', src):
        resto = src[m.end():]
        cuerpo = cuerpo_por_llaves(src, m.end()) if resto.startswith('{') else resto.split('\n')[0]
        l, v = senales(cuerpo, app_fns, {}, 1)
        helpers[m.group(1)] = (bool(l), bool(v))
    casos = []
    for nombre, cuerpo in partir_casos(src):
        lee, vivo = senales(cuerpo, app_fns, helpers)
        casos.append({'archivo': os.path.basename(ruta), 'nombre': nombre,
                      'leeFuente': lee, 'tocaVivo': vivo,
                      'instrumento': bool(lee) and not vivo})
    return casos

# ── 4 · categoría (heurística sobre el nombre y el cuerpo; la decisión final es de quien lee) ────
def categoria(c):
    n = (c['nombre'] + ' ' + ' '.join(c['leeFuente'])).lower()
    if re.search(r'r13|color a mano|colores? fij|token|r14|t\(\)|por t\(|voseo|neutro|español|traducci|idioma|i18n|texto', n):
        return 'regla de escritura'
    if re.search(r'contrato|servidor.*cliente|cliente.*servidor|nombran lo mismo|manda.*consume|\.gs.*cliente', n):
        return 'contrato'
    if re.search(r'r16|declarad|hoist|iza|llamador|alcanz|orden de declar|muert|if por empresa|por empresa|sin llamador|una sola vez|única|duplicad', n):
        return 'forma del código'
    return 'comportamiento disfrazado'

def main():
    args = sys.argv[1:]
    app_fns = funciones_de_la_app()
    archivos = sorted(glob.glob(os.path.join(CASOS, '*.js')))
    if '--archivo' in args:
        a = args[args.index('--archivo') + 1]
        archivos = [x for x in archivos if os.path.basename(x) == a]
    todos = []
    for ruta in archivos:
        todos.extend(analizar_archivo(ruta, app_fns))
    for c in todos:
        c['categoria'] = categoria(c) if c['instrumento'] else ''
    inst = [c for c in todos if c['instrumento']]
    if '--json' in args:
        print(json.dumps(todos, ensure_ascii=False, indent=1)); return
    print('casos: %d en %d archivos · funciones de la app conocidas: %d' % (len(todos), len(archivos), len(app_fns)))
    print('leen la fuente: %d · de esos, sin tocar nada vivo (INSTRUMENTOS DE TEXTO): %d' % (
        sum(1 for c in todos if c['leeFuente']), len(inst)))
    por_cat = {}
    for c in inst: por_cat.setdefault(c['categoria'], []).append(c)
    for cat in ('comportamiento disfrazado', 'regla de escritura', 'contrato', 'forma del código'):
        lista = por_cat.get(cat, [])
        print('\n== %s · %d ==' % (cat, len(lista)))
        for c in lista:
            print('  %-42s %s' % (c['archivo'][:42], c['nombre'][:78]))
            print('  %-42s   ← %s' % ('', '; '.join(c['leeFuente'])[:110]))
    por_arch = {}
    for c in inst: por_arch[c['archivo']] = por_arch.get(c['archivo'], 0) + 1
    print('\n== por archivo ==')
    for a, k in sorted(por_arch.items(), key=lambda x: -x[1]): print('  %3d  %s' % (k, a))

if __name__ == '__main__':
    main()
