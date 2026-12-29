# -*- coding: utf-8 -*-
r"""Lexer de JS para los barridos de texto de pruebas/ (P441, punto ciego de R16).

POR QUE EXISTE
==============
`orden-declaracion.py` (el barrido de R16) quitaba los comentarios con una maquina de estados que
conocia comentarios y cadenas, pero NO los literales de regex. Un regex con comillas adentro
—`/['\u2019\u02BC´`.]/g`, en `buscarNorm()`— le abria una cadena que no existia, y desde ahi el
despojador leia al reves: el codigo como cadena y las cadenas como codigo, por miles de lineas,
hasta que otra comilla le devolvia la fase por casualidad. Medido el 2026-12-29: la 7.87 daba 16
hallazgos y la 7.88, 8; con el regex neutralizado a mano, las dos dan los mismos 8. O sea que,
segun donde caiga un regex, el barrido inventa hallazgos o tapa uno real, y termina sin error.

`alcanzabilidad.py`, su espejo `casos/p144-alcanzabilidad.js` e `inventario-instrumentos.py` tenian
la misma familia de defecto con otra forma (ver LEEME.md de esta carpeta).

QUE HACE
========
`segmentar(src)` parte el texto en tramos contiguos `(tipo, ini, fin, prof)`:

    codigo    · JS que se ejecuta (identificadores, operadores, numeros, espacios)
    linea     · comentario `// ...` (sin el salto de linea)
    bloque    · comentario `/* ... */`
    cadena    · '...' o "..."
    plantilla · un pedazo literal de un template: `...${   }...${   }...`
                (el codigo de cada ${} sale como tramos propios, con `prof` >= 1)
    regex     · /.../flags
    html      · (solo con html=True) lo que esta fuera de un <script> sin src
    css       · (solo con html=True) el contenido de un <style> que no es comentario ni cadena

`prof` es la profundidad de template: 0 fuera de todo template; >= 1 dentro de uno (en el texto
literal o en el codigo de una sustitucion `${}`).

LA PARTE QUE DECIDE: ¿ESTA `/` ABRE UN REGEX O DIVIDE?
======================================================
Depende del ULTIMO TOKEN SIGNIFICATIVO (sin contar espacios ni comentarios):

  * empieza un REGEX despues de: el inicio, un operador o puntuador (`= ( , : [ ! & | ? { ; + - *
    % < > ~ ^ =>` y los compuestos), `}` que cierra un BLOQUE, `)` que cierra la cabeza de un
    `if`/`while`/`for`/`with`, y las palabras `return typeof case do else in instanceof new delete
    void throw yield await extends default`;
  * es DIVISION despues de: un identificador o numero, una cadena, un template, otro regex, `]`,
    `)` comun, `}` que cierra un objeto literal, `++`/`--`, y las palabras de arriba cuando vienen
    despues de un `.` (`x.return / 2` es una propiedad, no la palabra reservada).

Cada `{` se clasifica al abrirse, y su `}` hereda la clase: abre BLOQUE si lo anterior es el
inicio, `)`, `=>`, `;`, `{`, `}`, un identificador comun (`class X {`) o `else`/`do`/`try`/`finally`;
si no, abre un OBJETO.

AUTOCHEQUEO QUE EL DESPOJADOR VIEJO NO PODIA TENER
==================================================
En JS valido no hay cadenas, regex ni templates sin cerrar. Si el lexer pierde la fase —por un
caso que esta heuristica no conozca—, el sintoma casi siempre es uno de esos: una cadena que se
corta en el salto de linea o un regex sin barra de cierre. `segmentar()` los devuelve aparte
(`fallos`, una lista de `Fallo(tipo, pos)`) en vez de seguir en silencio: el barrido que lo usa
decide si los reporta o frena: orden-declaracion.py, alcanzabilidad.py e
inventario-instrumentos.py frenan con la linea, y el espejo de casos/p144-alcanzabilidad.js lo da
como un rojo de la suite. El despojador viejo, en el mismo caso, seguia y daba un numero.

LIMITES CONOCIDOS (declarados, no medidos como cero)
====================================================
  * Es un lexer, no un parser. Dos ambiguedades reales de JS quedan resueltas por convencion:
    un `}` que cierra una expresion de funcion (`var f = function(){}` seguido de `/x/` en la
    linea siguiente es una DIVISION para el parser y aca se lee como regex) y un `{` despues de
    `:` (se toma como objeto, aunque en `case 1: {` sea bloque). Las dos solo importan si lo que
    sigue al `}` es una `/`, cosa que en index.html no ocurre: lo mide
    `discriminadores/limites.py`, y `discriminadores/r16/d05` muestra que, si ocurre, frena.
  * Las palabras contextuales se toman por su uso comun: `yield` y `await` como palabra que precede
    una expresion (una `/` despues abre regex) y `of` como identificador (una `/` despues divide).
    `limites.py` tambien cuenta cuantas veces hay una `/` despues de cada una.
  * No modela los comentarios HTML de Annex B (`<!--` como comentario de una linea DENTRO de un
    script) ni las secuencias de escape unicode en identificadores.
  * En modo html, un <script> con src= o con un type que no es JS no se lee como JS.
"""
import re

PALABRAS_ANTES_DE_EXPRESION = frozenset(
    "await case default delete do else extends in instanceof new return throw typeof void yield"
    .split())
CABEZAS_DE_CONTROL = frozenset(("if", "while", "for", "with"))
PALABRAS_ANTES_DE_BLOQUE = frozenset(("else", "do", "try", "finally"))
# Palabras que, sin ser de las de arriba, no son un valor y tampoco abren bloque con `{`:
# `return {` es un objeto, no un bloque. Las de PALABRAS_ANTES_DE_EXPRESION ya cubren eso.

_RE_ID = re.compile(r"(?:[^\W\d]|[$#])[\w$\u200c\u200d]*")
_RE_NUM = re.compile(r"\.?\d(?:[eE][+-]|[\w.])*")
_RE_ESPACIO = re.compile(r"[ \t\r\f\v\u00a0\ufeff\u2028\u2029]+")
_PUNTUADORES = sorted(
    """>>>= ... === !== **= <<= >>= >>> &&= ||= ??= => == != <= >= && || ?? ?. ++ -- += -= *= %=
       &= |= ^= ** << >>""".split(), key=len, reverse=True)
_RE_PUNT = re.compile("|".join(re.escape(p) for p in _PUNTUADORES))
_RE_FLAGS = re.compile(r"[\w$]*")
_RE_FIN_SCRIPT = re.compile(r"</script", re.I)
_RE_FIN_STYLE = re.compile(r"</style", re.I)
_RE_ABRE = re.compile(r"<!--|<script\b|<style\b", re.I)
_RE_TIPO_JS = re.compile(
    r"^(?:|module|(?:text|application)/(?:x-)?(?:java|ecma)script|text/(?:java|ecma)script1\.\d)$",
    re.I)


class Fallo(object):
    """Un literal que el lexer encontro sin cerrar: el sintoma de haber perdido la fase."""
    __slots__ = ("tipo", "pos")

    def __init__(self, tipo, pos):
        self.tipo, self.pos = tipo, pos


def _cadena(src, j, fin):
    """Desde la comilla en j. Devuelve (k, cerrada): k es el fin del tramo (exclusivo)."""
    q, k = src[j], j + 1
    while k < fin:
        c = src[k]
        if c == "\\":
            k += 2
            continue
        if c == q:
            return k + 1, True
        if c == "\n":
            # Una comilla sin cerrar en JS valido no existe: se corta en el salto (el salto
            # vuelve a ser codigo) y se anota. El despojador viejo seguia de largo por lineas.
            return k, False
        k += 1
    return fin, False


def _regex(src, j, fin):
    """Desde la `/` en j, ya decidida como inicio de regex. Devuelve (k, cerrado)."""
    k, en_clase = j + 1, False
    while k < fin:
        c = src[k]
        if c == "\\":
            if k + 1 < fin and src[k + 1] == "\n":
                return k + 1, False
            k += 2
            continue
        if c == "\n":
            return k, False
        if en_clase:
            if c == "]":
                en_clase = False
        elif c == "[":
            en_clase = True
        elif c == "/":
            m = _RE_FLAGS.match(src, k + 1, fin)
            return m.end(), True
        k += 1
    return fin, False


def _plantilla(src, k, fin):
    """Texto literal de un template desde k (justo despues de ` o de la } de un ${}).
    Devuelve (k_fin, como): como = "cierra" (termino en `), "sustitucion" (termino en ${) o
    "corto" (llego al fin sin cerrar)."""
    while k < fin:
        c = src[k]
        if c == "\\":
            k += 2
            continue
        if c == "`":
            return k + 1, "cierra"
        if c == "$" and k + 1 < fin and src[k + 1] == "{":
            return k + 2, "sustitucion"
        k += 1
    return fin, "corto"


def _js(src, i, fin, out, fallos):
    """Lexea JS de src[i:fin] y agrega tramos a `out` (y los literales sin cerrar a `fallos`)."""
    # prev = (clase, texto, marca): el ULTIMO TOKEN SIGNIFICATIVO (espacios y comentarios no cuentan)
    #   None                  · el inicio
    #   ("v", "", False)      · un valor: numero, cadena, template, regex, `]`, `++`/`--`
    #   ("e", punt, False)    · un puntuador despues del cual empieza una expresion
    #   ("id", palabra, prop) · identificador o palabra reservada; prop=True si vino tras un `.`
    #   ("punto", "", False)  · `.` o `?.`: lo que sigue es una propiedad
    #   (")", "", control)    · cierre de parentesis; control=True si cerraba un if/while/for/with
    #   ("}", tipo, False)    · cierre de una llave de "bloque" o de "obj"
    prev = None
    parens = []          # por cada `(` abierto: True si es la cabeza de un if/while/for/with
    llaves = []          # por cada `{` abierto: "bloque" | "obj" | "tpl"
    prof = 0             # cuantas "tpl" hay en `llaves`: profundidad de template
    cod = i              # inicio del tramo de codigo en curso
    k = i
    V = ("v", "", False)
    PUNTO = ("punto", "", False)

    def emitir(tipo, a, b, p):
        if b > a:
            out.append((tipo, a, b, p))

    def regex_permitido():
        if prev is None:
            return True
        t = prev[0]
        if t == "e":
            return True
        if t == "id":
            return prev[1] in PALABRAS_ANTES_DE_EXPRESION and not prev[2]
        if t == ")":
            return prev[2]
        if t == "}":
            return prev[1] == "bloque"
        return False        # "v" y "punto"

    def tipo_de_llave():
        if prev is None:
            return "bloque"
        t = prev[0]
        if t == ")" or t == "}":
            return "bloque"
        if t == "id":
            if prev[2]:
                return "obj"
            if prev[1] in PALABRAS_ANTES_DE_BLOQUE:
                return "bloque"
            if prev[1] in PALABRAS_ANTES_DE_EXPRESION:
                return "obj"          # return { … }, case { … }
            return "bloque"           # class X { … }, y lo que no es JS valido
        if t == "e" and prev[1] in ("=>", ";", "{"):
            return "bloque"
        return "obj"

    while k < fin:
        c = src[k]
        # ── espacios y saltos ───────────────────────────────────────────────────────────────
        if c == "\n":
            k += 1
            continue
        m = _RE_ESPACIO.match(src, k, fin)
        if m:
            k = m.end()
            continue
        # ── comentarios ─────────────────────────────────────────────────────────────────────
        if c == "/" and k + 1 < fin and src[k + 1] == "/":
            emitir("codigo", cod, k, prof)
            e = src.find("\n", k, fin)
            e = fin if e < 0 else e
            emitir("linea", k, e, prof)
            cod = k = e
            continue
        if c == "/" and k + 1 < fin and src[k + 1] == "*":
            emitir("codigo", cod, k, prof)
            e = src.find("*/", k + 2, fin)
            if e < 0:
                fallos.append(Fallo("bloque", k))
                e = fin
            else:
                e += 2
            emitir("bloque", k, e, prof)
            cod = k = e
            continue
        # ── cadenas ─────────────────────────────────────────────────────────────────────────
        if c == "'" or c == '"':
            emitir("codigo", cod, k, prof)
            e, ok = _cadena(src, k, fin)
            if not ok:
                fallos.append(Fallo("cadena", k))
            emitir("cadena", k, e, prof)
            cod = k = e
            prev = V
            continue
        # ── templates ───────────────────────────────────────────────────────────────────────
        if c == "`":
            emitir("codigo", cod, k, prof)
            e, como = _plantilla(src, k + 1, fin)
            emitir("plantilla", k, e, prof + 1)
            cod = k = e
            if como == "sustitucion":
                llaves.append("tpl")
                prof += 1
                prev = ("e", "${", False)
            else:
                if como == "corto":
                    fallos.append(Fallo("plantilla", k))
                prev = V
            continue
        # ── la barra: regex o division ──────────────────────────────────────────────────────
        if c == "/":
            if regex_permitido():
                e, ok = _regex(src, k, fin)
                if ok:
                    emitir("codigo", cod, k, prof)
                    emitir("regex", k, e, prof)
                    cod = k = e
                    prev = V
                    continue
                # Sin barra de cierre en la linea: no era un regex (o el lexer perdio la fase).
                # Se anota y se sigue como division, que es lo que hacia el despojador viejo.
                fallos.append(Fallo("regex", k))
            if k + 1 < fin and src[k + 1] == "=":
                k += 2
                prev = ("e", "/=", False)
            else:
                k += 1
                prev = ("e", "/", False)
            continue
        # ── identificadores y palabras ──────────────────────────────────────────────────────
        m = _RE_ID.match(src, k, fin)
        if m:
            prev = ("id", m.group(0), prev is not None and prev[0] == "punto")
            k = m.end()
            continue
        # ── numeros ─────────────────────────────────────────────────────────────────────────
        if c in "0123456789" or (c == "." and k + 1 < fin and src[k + 1] in "0123456789"):
            k = _RE_NUM.match(src, k, fin).end()
            prev = V
            continue
        # ── llaves, parentesis, corchetes ───────────────────────────────────────────────────
        if c == "{":
            llaves.append(tipo_de_llave())
            k += 1
            prev = ("e", "{", False)
            continue
        if c == "}":
            if llaves and llaves[-1] == "tpl":
                llaves.pop()
                prof -= 1
                # La } cierra la sustitucion: vuelve el texto literal del template.
                emitir("codigo", cod, k, prof + 1)
                e, como = _plantilla(src, k + 1, fin)
                emitir("plantilla", k, e, prof + 1)
                cod = k = e
                if como == "sustitucion":
                    llaves.append("tpl")
                    prof += 1
                    prev = ("e", "${", False)
                else:
                    if como == "corto":
                        fallos.append(Fallo("plantilla", k))
                    prev = V
                continue
            prev = ("}", llaves.pop() if llaves else "bloque", False)
            k += 1
            continue
        if c == "(":
            parens.append(prev is not None and prev[0] == "id" and not prev[2]
                          and prev[1] in CABEZAS_DE_CONTROL)
            k += 1
            prev = ("e", "(", False)
            continue
        if c == ")":
            prev = (")", "", parens.pop() if parens else False)
            k += 1
            continue
        if c == "]":
            k += 1
            prev = V
            continue
        # ── el resto de los puntuadores ─────────────────────────────────────────────────────
        m = _RE_PUNT.match(src, k, fin)
        if m:
            p = m.group(0)
            k = m.end()
            if p == "?.":
                if k < fin and src[k] in "0123456789":
                    k -= 1                    # `a?.5:b` es un ternario con .5
                    prev = ("e", "?", False)
                else:
                    prev = PUNTO
            elif p == "++" or p == "--":
                prev = V
            else:
                prev = ("e", p, False)
            continue
        if c == ".":
            k += 1
            prev = PUNTO
            continue
        # un caracter suelto: ; , : = < > + - * % & | ^ ! ~ ? [ @ y cualquier otro:
        # despues de todos esos empieza una expresion
        k += 1
        prev = ("e", c, False)
    emitir("codigo", cod, fin, prof)
    if prof:
        fallos.append(Fallo("plantilla", fin))


def _css(src, i, fin, out):
    """Contenido de un <style>: comentarios /* */ y cadenas; en CSS `//` NO es comentario."""
    k = cod = i
    while k < fin:
        c = src[k]
        if c == "/" and k + 1 < fin and src[k + 1] == "*":
            if k > cod:
                out.append(("css", cod, k, 0))
            e = src.find("*/", k + 2, fin)
            e = fin if e < 0 else e + 2
            out.append(("bloque", k, e, 0))
            cod = k = e
            continue
        if c == "'" or c == '"':
            if k > cod:
                out.append(("css", cod, k, 0))
            e, _ok = _cadena(src, k, fin)
            out.append(("cadena", k, e, 0))
            cod = k = e
            continue
        k += 1
    if fin > cod:
        out.append(("css", cod, fin, 0))


def _fin_de_etiqueta(src, k, n):
    """Desde el `<` de una etiqueta de apertura, el indice despues de su `>` (respeta comillas)."""
    q = None
    while k < n:
        c = src[k]
        if q:
            if c == q:
                q = None
        elif c in "\"'":
            q = c
        elif c == ">":
            return k + 1
        k += 1
    return n


def _es_script_js(etiqueta):
    if re.search(r"\ssrc\s*=", etiqueta, re.I):
        return False
    m = re.search(r"\stype\s*=\s*(\"[^\"]*\"|'[^']*'|[^\s>]+)", etiqueta, re.I)
    if not m:
        return True
    return bool(_RE_TIPO_JS.match(m.group(1).strip("\"'").strip()))


def segmentar(src, html=False):
    """Devuelve (tramos, fallos). Los tramos cubren src entero, en orden y sin huecos.
    fallos: lista de Fallo (literales sin cerrar). Con html=True solo se lexea como JS lo que
    esta dentro de un <script> sin src; el <style> se lee como CSS y el resto queda 'html'."""
    out, fallos, n = [], [], len(src)
    if not html:
        _js(src, 0, n, out, fallos)
        return out, fallos
    k = 0
    while k < n:
        m = _RE_ABRE.search(src, k)
        if not m:
            out.append(("html", k, n, 0))
            break
        a = m.start()
        tok = m.group(0).lower()
        if tok == "<!--":
            e = src.find("-->", a + 4)
            e = n if e < 0 else e + 3
            out.append(("html", k, e, 0))
            k = e
            continue
        fe = _fin_de_etiqueta(src, a, n)
        out.append(("html", k, fe, 0))
        if tok == "<script":
            mf = _RE_FIN_SCRIPT.search(src, fe)
            cierre = n if not mf else mf.start()
            if _es_script_js(src[a:fe]):
                _js(src, fe, cierre, out, fallos)
            elif cierre > fe:
                out.append(("html", fe, cierre, 0))
        else:
            mf = _RE_FIN_STYLE.search(src, fe)
            cierre = n if not mf else mf.start()
            _css(src, fe, cierre, out)
        k = cierre
    return out, fallos


def linea_de(src, pos):
    """Numero de linea (desde 1) de una posicion."""
    return src.count("\n", 0, pos) + 1


def verificar_cobertura(src, tramos):
    """Los tramos tienen que cubrir src entero, en orden y sin huecos. Devuelve el primer
    problema como texto, o None. Es el autochequeo del propio lexer."""
    pos = 0
    for t in tramos:
        if t[1] != pos:
            return "hueco o solape en %d (tramo %r empieza en %d)" % (pos, t[0], t[1])
        if t[2] <= t[1]:
            return "tramo vacio %r en %d" % (t[0], t[1])
        pos = t[2]
    if pos != len(src):
        return "los tramos terminan en %d y el texto en %d" % (pos, len(src))
    return None
