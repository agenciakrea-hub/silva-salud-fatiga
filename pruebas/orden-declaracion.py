# -*- coding: utf-8 -*-
r"""Barrido de ORDEN DE DECLARACION sobre index.html.

POR QUE EXISTE
==============
Este archivo unico de ~19.500 lineas mordio TRES VECES en el mismo lugar, y las tres
veces el sintoma fue distinto y ninguno decia "error de orden":

  1) `let _splAnim = null` declarado DESPUES del arranque
     -> "Cannot access '_splAnim' before initialization"
     -> el error CORTA la ejecucion del resto del script: no se rompe una funcion,
        se rompen todas las que venian despues. Media app deja de existir.

  2) `var SPLASH_ANIM_ACTIVA = true` declarado DESPUES del arranque
     -> `var` iza la DECLARACION pero no la ASIGNACION, asi que al arrancar vale
        `undefined` y la guarda corta en silencio. Sin error en consola.
     -> El usuario lo describio como: "cuando cargo la pagina no se mueve, pero si
        entro a un boton y vuelvo, ahi si". (Al volver, la asignacion ya corrio.)

  3) `var _splAnim = null` declarado DESPUES del arranque
     -> la funcion arranca, guarda su estado, y esa linea despues lo PISA con null.
     -> quedo un temporizador huerfano que ningun freno alcanzaba, gastando bateria
        abajo de la app.

LA REGLA QUE SALIO DE ESO
=========================
Lo que use el camino de ARRANQUE va como **funcion declarada** (se iza entera).
Si tiene que ser variable, se declara **sin asignar** (`var x;`), porque una
declaracion sin valor no pisa lo que ya hay.

QUE HACE ESTE BARRIDO
=====================
Lo que un `grep` no puede: sigue las LLAMADAS. Los tres bugs fueron indirectos —el
arranque llama a una funcion, y esa funcion lee una variable declarada mas abajo—,
asi que buscar el nombre de la variable cerca del arranque no encuentra nada.

  1. Junta las variables de nivel superior CON asignacion.
  2. Junta los cuerpos de las funciones de nivel superior.
  3. Junta las sentencias EJECUTABLES de nivel superior (el "arranque").
  4. Desde cada sentencia sigue las llamadas hasta 3 niveles de profundidad y
     avisa si alguna funcion alcanzada lee una variable declarada MAS ABAJO.

COMO CORRERLO
=============
    python pruebas/orden-declaracion.py

Sin hallazgos, no imprime nada mas que el resumen. Con hallazgos, imprime una linea
por variable en riesgo.

COMO LEER EL RESULTADO
======================
Un hallazgo NO es automaticamente un bug. Puede estar protegido. En la ultima
corrida (2026-08-29) aparecieron dos, y los dos estaban bien:

  * TAREAS  -> lo lee `renderInicio()`, que corre en el arranque. Esta envuelto en
               try/catch a proposito, con el comentario que explica la trampa.
               OJO: `typeof` NO sirve para protegerse aca. Con `let`/`const` en zona
               muerta, `typeof` TAMBIEN lanza. La unica proteccion es el try/catch.
  * NOMLIST -> lo alcanza `aplicarIdioma()`, pero solo con el panel de nomina
               abierto (imposible al arrancar), y ademas dentro de un try/catch.

En P209 (2026-09-29) aparecieron CUATRO mas, y los cuatro son el mismo caso:

  * _anotCache, _restCache, _notaCache, _telemCache
               -> los alcanza `gestPush()` (via `gestSaveStore` -> los `*CacheClear`),
                  y `gestPush` entra al grafo por el `setInterval(..., 60000)` que P209
                  le agrego para que la cola de gestiones se reintente sola. El callback
                  corre 60 SEGUNDOS despues, o sea con el script terminado hace rato:
                  no hay zona muerta posible. El barrido los marca porque sigue el nombre
                  dentro del callback sin mirar el retardo, que es la sobre-aproximacion
                  que los LIMITES CONOCIDOS de abajo declaran.
                  Si algun dia alguien llama a `gestPush()` de forma SINCRONICA desde el
                  arranque, estos cuatro pasan a ser un bug de verdad.

  * DASH, K_DISPOSITIVO_ID, K_TURNOS, TURNO_TIPOS
               -> misma historia, por el otro reloj: `setInterval(function(){ empFlush(); },
                  60000)`. P209 ENVOLVIO ese callback a proposito —Firefox le pasa el "lateness"
                  como argumento, o sea que `empFlush` pelado recibia `alSalir` TRUTHY, y desde
                  P209 eso ya no significa solo `keepalive`: tambien reintenta los TRABADOS, que
                  es justo lo que ese prompt vino a cerrar—. Al envolverlo, el barrido pasa a
                  entrar en el callback y sigue la cadena `empFlush -> turnoGuardar -> ...`.
                  Los cuatro corren 60 SEGUNDOS despues del arranque: sin zona muerta.

O sea: ante un hallazgo hay que ir a mirar. Lo que este barrido garantiza es que
no aparezca uno NUEVO sin que nadie lo note.

LIMITES CONOCIDOS
=================
  * Es un analisis de texto, no un interprete. Sobre-aproxima: sigue cualquier
    nombre de funcion que aparezca en el cuerpo, incluso en ramas que no corren.
    Preferible asi: falso positivo se descarta mirando; falso negativo no se ve.
  * No entra en funciones anonimas ni en callbacks asignados a variables.
  * Solo mira el nivel superior (columna 0). Lo anidado tiene su propio alcance.
"""
import io
import os
import re
import sys

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

AQUI = os.path.dirname(os.path.abspath(__file__))
# El lexer vive al lado (`despojador.py`). Se agrega la carpeta a mano porque con `python -I` (o
# `-P`) la carpeta del script NO entra sola en sys.path, y un ImportError aca es mejor que nada.
sys.path.insert(0, AQUI)
import despojador  # noqa: E402

IDX = os.path.normpath(os.path.join(AQUI, "..", "index.html"))
# Se puede apuntar a otra copia, igual que en alcanzabilidad.py:
#     python pruebas/orden-declaracion.py --archivo /ruta/a/otro/index.html
# Es lo que permite comparar dos versiones sin moverlas (P441: la 7.87 contra la 7.88).
if "--archivo" in sys.argv:
    IDX = sys.argv[sys.argv.index("--archivo") + 1]
PROF_MAX = 3


def despojar(s, html=True):
    """Lo mismo que `sin_comentarios`, y ademas la lista de literales que el lexer encontro SIN
    CERRAR (`despojador.Fallo`). En JS valido esa lista es vacia: si no lo es, el lexer perdio la
    fase en algun lado y `cargar()` frena en vez de dar un numero.

    ⚠️ P441 (2026-12-29) · POR QUE CAMBIO. La version anterior era una maquina de estados que
    conocia comentarios y cadenas pero NO los literales de regex. `buscarNorm()` tiene
    `/['\\u2019\\u02BC´`.]/g`: la comilla de adentro abria una cadena que no existia, y desde ahi el
    despojador leia AL REVES —el codigo como cadena, las cadenas como codigo— hasta que otra
    comilla le devolvia la fase por casualidad: en la 7.88, de la linea 26604 a la ~35588; en la
    7.87, de la 26417 al final del archivo. Resultado: la 7.87 daba 16 hallazgos y la 7.88, 8:
    ocho INVENTADOS, sin error. Y la 7.88 tampoco estaba bien: daba los 8 nombres correctos pero
    atribuia TAREAS a `renderAptitud()`, que solo la nombra en un comentario («QUIEN RESTRINGE
    TAREAS»), porque seguia desfasada por otro regex, `/"/g`, entre la 30235 y la 35573. El mismo
    mecanismo puede tapar un hallazgo real (lo muestra `r16/d01` en los discriminadores).
    Ahora el lexer es `despojador.segmentar()`: decide si una `/` abre un regex o divide mirando
    el ultimo token significativo, y sabe de clases `[...]`, escapes, templates con `${}`
    anidados y comentarios con comillas. Fuera de los <script> no lexea JS: el <style> se lee
    como CSS (solo se le quitan los /* */) y el HTML queda como esta.
    Lo que NO cambio, a proposito: QUE se quita y COMO se reemplaza. `//...` se borra hasta el
    salto; `/* ... */` queda como un espacio mas un espacio por caracter interior (los saltos se
    conservan); las cadenas, los templates y los regex quedan tal cual. Medido sobre la 7.88 y la
    7.87: con los cuatro regex con comilla neutralizados (mismo largo), la salida es identica a la
    del despojador viejo byte a byte en el archivo entero, y el informe tambien.
    `html=False` lee el texto entero como JS: es para correr el barrido sobre un `.js` suelto (los
    discriminadores de P441), que el despojador viejo tambien leia entero como JS."""
    tramos, fallos = despojador.segmentar(s, html=html)
    out = []
    for tipo, a, b, _p in tramos:
        if tipo == "linea":
            continue
        if tipo == "bloque":
            # `b - a >= 4`: un `/*/` sin cerrar al final mide 3 y no tiene `*/` propio.
            cerrado = b - a >= 4 and s[b - 2:b] == "*/"
            interior = s[a + 2:b - 2] if cerrado else s[a + 2:b]
            out.append(" " + re.sub(r"[^\n]", " ", interior))
            continue
        out.append(s[a:b])
    return "".join(out), fallos


def sin_comentarios(s):
    """Quita comentarios respetando cadenas Y REGEX, PRESERVANDO los saltos de linea para que los
    numeros de linea que este barrido reporta sigan siendo los del archivo real. El trabajo lo
    hace `despojar()`; esto devuelve solo el texto.

    ⚠️ POR QUE ESTA ACA. Hasta el 2026-10-09 este barrido leia el archivo CRUDO, y 7 de sus 19
    hallazgos eran FALSOS POSITIVOS por comentario: `DASH` en `empFlush()`, `TAREAS` en
    `onDashData()`, `TURNO_TIPOS` en `turnoGuardar()` y los cuatro `_*Cache` de `gestPush()` no se
    usan en esas funciones — se MENCIONAN en un comentario. La cabecera de este archivo declara 10
    casos "ya revisados y por que estan bien", o sea alguien los reviso uno por uno sin notar que
    siete no eran hallazgos. Un barrido que grita por lo correcto se aprende a ignorar igual que uno
    que no ve lo que falta, y el dia que marque un orden de declaracion real nadie lo va a mirar.
    Ademas arregla de paso el conteo de llaves de `funciones()`: una `{` dentro de un comentario
    desincronizaba el cuerpo, que es el defecto que ya mordio a otros dos barridos del repo.
    ⚠️ La barra escapada (`if (/EdgiOS|Edg\\//.test(ua))`, que el despojador viejo leia como
    comentario y le hacia comerse media linea) ya no necesita un parche propio: el lexer sabe que
    eso es un regex. El autochequeo de `cargar()` que la vigila se conserva igual.
    ⚠️ Lo que NO hace: no toca las llaves dentro de CADENAS. Una `{` en una cadena sigue
    desincronizando el conteo de `funciones()`. Es el hueco conocido de este script; P441 lo midio
    sobre la 7.87 y la 7.88 (0 funciones con el cuerpo corrido, los mismos 8 hallazgos, con
    `peso-llaves.py` de P441) y no lo cambio."""
    return despojar(s)[0]


def cargar(ruta):
    crudo = io.open(ruta, encoding="utf-8", errors="replace").read()
    limpio, fallos = despojar(crudo, html=not ruta.lower().endswith(".js"))
    assert limpio.count("\n") == crudo.count("\n"), "el despojador corrio las lineas"
    # ⚠️ AUTOCHEQUEO DE FASE (P441). El despojador viejo no tenia como saber que habia perdido la
    # fase: seguia y daba un numero. En JS valido no hay cadenas, regex ni templates sin cerrar, asi
    # que si el lexer encuentra uno, lo mas probable es que haya leido mal una `/` y este por
    # informar sobre texto que no es el codigo. Se frena con la linea, para ir a mirar ahi.
    # El discriminador de esto esta en `discriminadores/` (un archivo con el regex que el lexer no
    # puede decidir bien tiene que hacer saltar este assert, no pasar en silencio).
    assert not fallos, (
        "el despojador perdio la fase: literales SIN CERRAR en el JS (tipo, linea): %s"
        % [(f.tipo, despojador.linea_de(crudo, f.pos)) for f in fallos[:8]])
    # ⚠️ AUTOCHEQUEO · el assert de arriba NO ve el defecto que importa: la rama "linea" conserva el
    # salto, asi que comerse media linea de codigo deja el conteo intacto. Esto mira el sintoma
    # directo: una linea con `\/` cuyo limpio quedo mas corto que el crudo hasta esa barra.
    # ⚠️ SE MIRA SI LA BARRA SIGUE AHI, no la longitud. Mi primera version comparaba
    # `len(li[k].rstrip()) <= j` y NO DISCRIMINABA: sin el parche el limpio termina justo DESPUES
    # del `\`, o sea en `j + 1`, asi que la condicion era falsa y el autochequeo pasaba igual.
    # Lo cazo correr el discriminador (quitar las dos lineas del parche y ver si salta): no saltaba.
    # Un autochequeo que no puede fallar es peor que no tenerlo, porque cierra la pregunta.
    # ⚠️ SE RECORREN TODAS las barras escapadas de la linea, no la primera. Mi version anterior
    # usaba `l.find("\\/")` y quedo en NO-OP: en `/^https?:\/\//` el defecto se dispara en la
    # SEGUNDA (`\/\//` forma el `//`), y la primera sobrevive, asi que mirar solo esa no ve nada.
    # Lo cazo correr el discriminador con el parche quitado: pasaba igual. Tercera vez en el dia que
    # un instrumento mio no mide lo que dice medir.
    cr, li, sospechosas = crudo.split("\n"), limpio.split("\n"), []
    for k, l in enumerate(cr):
        posiciones, desde = [], 0
        while True:
            j = l.find("\\/", desde)
            if j < 0:
                break
            posiciones.append(j); desde = j + 1
        if not posiciones:
            continue
        # ⚠️ SE EXIGE QUE EL `\` HAYA SOBREVIVIDO. Comparar `li[k][j:j+2] != "\\/"` reventaba con
        # cualquier COMENTARIO que mencionara un regex —`/* la URL se valida con /^https?:\/\// */`—,
        # porque al quitarlo las columnas se corren y ahí ya no hay nada. Y el mensaje culpaba al
        # lexer por algo que el lexer hizo bien, mandando al siguiente a buscar un bug inexistente.
        # El defecto real es que el `\` quede y el `/` no: si la linea era comentario, el `\`
        # tampoco esta.
        for j in posiciones:
            if li[k][j:j + 1] == "\\" and li[k][j + 1:j + 2] != "/":
                sospechosas.append(k + 1)
                break
    assert not sospechosas, (
        "el despojador se comio codigo en estas lineas (barra escapada leida como comentario): %s"
        % sospechosas[:8])
    return limpio.split("\n")


def variables_con_valor(L):
    """Variables de nivel superior que ASIGNAN. Las que solo declaran no molestan."""
    out = {}
    for i, l in enumerate(L):
        m = re.match(r"^(var|let|const)\s+([A-Za-z_$][\w$]*)\s*=", l)
        if m:
            out.setdefault(m.group(2), (i + 1, m.group(1)))
    return out


def funciones(L):
    """Cuerpos de las funciones declaradas en columna 0, por conteo de llaves."""
    out, i = {}, 0
    while i < len(L):
        m = re.match(r"^function\s+([A-Za-z_$][\w$]*)\s*\(", L[i])
        if not m:
            i += 1
            continue
        nom, prof, j, cuerpo = m.group(1), 0, i, []
        while j < len(L):
            prof += L[j].count("{") - L[j].count("}")
            cuerpo.append(L[j])
            j += 1
            if prof <= 0 and j > i:
                break
        out[nom] = (i + 1, "\n".join(cuerpo))
        i = j
    return out


def arranque(L):
    """Sentencias ejecutables de nivel superior: lo que corre al cargar la pagina."""
    out = []
    for i, l in enumerate(L):
        t = l.rstrip()
        if not t or t[0] in " \t":
            continue
        if re.match(r"^(var|let|const|function|class|/\*|\*|//|\}|\)|<|@|\.|import|export)", t):
            continue
        out.append((i + 1, t))
    return out


def llamadas(txt):
    return set(re.findall(r"\b([A-Za-z_$][\w$]*)\s*\(", txt))


def main():
    L = cargar(IDX)
    decl, funcs, ejec = variables_con_valor(L), funciones(L), arranque(L)

    riesgos = {}
    for linea, txt in ejec:
        # ⚠️ BFS, Y NO ES UN DETALLE DE ESTILO. Esto era un DFS (`pila.pop()`) que iteraba el
        # `set` que devuelve `llamadas()` sin ordenarlo, y marcaba `vistos` AL VISITAR. Dos
        # consecuencias que se combinaban:
        #   · el orden de un `set` de cadenas depende de PYTHONHASHSEED, que Python aleatoriza
        #     por proceso, así que dos corridas del MISMO archivo exploraban en otro orden;
        #   · con `vistos` marcado al visitar y un tope de profundidad, un nodo alcanzado primero
        #     por un camino LARGO se marca visto, y cuando el camino CORTO llega lo saltea: su
        #     subárbol queda sin explorar. O sea el resultado dependía de por dónde se entró.
        # Medido el 2026-10-07: tres corridas sobre el mismo `index.html` dieron 18, 18 y 19
        # hallazgos, y el que aparecía y desaparecía era siempre `_gestEnVuelo`. Un barrido que
        # da verde dos de cada tres veces es peor que no tenerlo, y éste es el que vigila R16 —
        # la regla que ya mordió tres veces con tres síntomas distintos.
        # El arreglo: cola FIFO y `vistos` marcado AL ENCOLAR, así cada función se visita con su
        # profundidad MÍNIMA; y `sorted()` en los dos lugares que iteran el set.
        vistos = set()
        cola = [(nn, 1) for nn in sorted(llamadas(txt)) if nn in funcs]
        for nn, _p in cola:
            vistos.add(nn)
        i = 0
        while i < len(cola):
            fn, prof = cola[i]
            i += 1
            if prof > PROF_MAX:
                continue
            _, cuerpo = funcs[fn]
            for nom, (dl, tipo) in decl.items():
                if dl > linea and re.search(r"\b" + re.escape(nom) + r"\b", cuerpo):
                    riesgos.setdefault(nom, (tipo, dl, fn, linea))
            for sig in sorted(llamadas(cuerpo)):
                if sig in funcs and sig not in vistos:
                    vistos.add(sig)
                    cola.append((sig, prof + 1))

    print("variables de nivel superior con valor: %d" % len(decl))
    print("funciones de nivel superior:           %d" % len(funcs))
    print("sentencias de arranque:                %d" % len(ejec))
    print()
    if not riesgos:
        print("Sin variables alcanzables desde el arranque antes de su asignacion.")
        return 0
    print("ALCANZABLES DESDE EL ARRANQUE ANTES DE ASIGNARSE (hay que ir a mirar cada una):")
    for nom, (tipo, dl, fn, linea) in sorted(riesgos.items()):
        print("  %-22s %-5s declarada en %5d | la usa %-28s alcanzada desde la linea %d"
              % (nom, tipo, dl, fn + "()", linea))
    print()
    print("Un hallazgo NO es automaticamente un bug: puede estar protegido con try/catch.")
    print("Ver la cabecera de este archivo: hay 10 casos ya revisados y por que estan bien.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
