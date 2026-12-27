# Pruebas


## ⚠️⚠️ 2026-09-11 · EL ENTORNO NO ES CONSTANTE. Es lo primero que hay que entender

Durante meses este archivo dijo «la pestaña está oculta de forma permanente, los `setTimeout` se
estrangulan a uno por segundo». Después dijo lo contrario: «la pestaña ya no está oculta». **Las dos
cosas estuvieron mal, porque las dos describían el entorno como si fuera fijo.** Medido el mismo
día, en la misma pestaña:

| Momento | `document.hidden` | `setTimeout(25)` pedido |
|---|---|---|
| Con la suite corriendo | `true` | 25 ms de verdad — 81 ticks en 2.022 ms |
| Con la página quieta | `true` | ~500 ms — 2 ticks en 1.000 ms |

O sea: **el estrangulamiento depende de la carga del momento**, no de un estado que se pueda
consultar. Un `setTimeout(120)` puede valer 120 ms o 1.000 según lo que esté pasando alrededor, y
eso cambia con cuántos casos corran antes, con qué máquina, y con la versión del navegador.

**La consecuencia práctica:** un caso que espera un número de milisegundos no está esperando nada
comprobable. Cuando pasa, no se sabe si pasa por el código o porque el reloj le tocó favorable, y
un día cambia el entorno y aparece un rojo sobre una app que funciona bien. Eso costó tres
diagnósticos equivocados sobre los mismos casos de historial (el reloj en `P177b`, el estado de
partida en `P179`, y recién en `P182` la causa real).

**Qué usar en vez de un número.** Los cuatro ayudantes de `marco.js`, todos con tope y todos
restaurando en el `finally`:

| Ayudante | Para qué |
|---|---|
| `await PRUEBAS.esperarA(cond, tope)` | Esperar a que algo sea cierto, en vez de a que pase un rato |
| `await PRUEBAS.historialQuieto(calma, tope)` | Esperar a que no llegue ningún `popstate` — precondición de todo caso que cuente entradas de historial. Devuelve `false` si no lo logra, para fallar POR ESO |
| `PRUEBAS.sinAnimaciones(fn)` | Medir un estado FINAL sin que una transición a mitad de camino conteste por él |
| `PRUEBAS.conOculto(oculto, fn)` | Probar los dos lados de una guarda de visibilidad, sin depender de cómo esté la pestaña |

### Tres trampas medidas que ningún `await` arregla

**1 · `getComputedStyle` sirve valores VIEJOS para lo que resuelve un `var()`.** Con
`data-tema="oscuro"` puesto, `--flecha-select` computaba el color oscuro en el elemento y en todos
sus ancestros, mientras `backgroundImage` —que es `var(--flecha-select)`— seguía devolviendo el
color claro. 81 lecturas en 2.022 ms, sin cambiar nunca. Chrome no vuelve a resolver `var()` en un
documento que no se está pintando. **Para comprobar que un token cambió con el tema, leer el
TOKEN** (`getPropertyValue('--x')` sobre el elemento, no sobre la raíz, así también prueba la
herencia) y comprobar **aparte** que la regla lo usa. Leer la propiedad final mide un caché.
⚠️ Esto alcanza a cualquier auditor de contraste que compare colores tras cambiar `data-tema`: los
que están en verde pueden estar comparando un tema consigo mismo.

**2 · Una transición puede no terminar NUNCA.** El puntito activo del splash se ensancha con
`transition:width .28s`. Medido con la pestaña sin pintar: a los 600 ms seguía en el ancho de
partida. Esperar más no sirve — no avanza. Se mide dentro de `PRUEBAS.sinAnimaciones`.

**3 · Un overlay CERRADO sigue pintado mientras dura su transición de cierre (P392, 2026-11-12).**
`.overlay` cierra con `display .22s allow-discrete`: al sacarle `.show` queda en `display:flex`
hasta que la transición termina, y por la trampa 2 puede no terminar nunca. Lo de adentro mide como
visible. Así U2c midió el cartel de «recordar» 33 casos después de que `s4b` cerrara el portal, y
daba rojo o verde según cuánto había avanzado el deslizamiento del cartel. Se buscó «el caso que deja
el portal abierto» con la pila de cada cambio de clase: **no había ninguno**. Desde P392 el marco
termina esas transiciones entre caso y caso (lo vigila el par «P392» de `humo-marco.js`). Dentro de
un mismo caso sigue valiendo: **para medir algo de un overlay, abrirlo vos y medir dentro de
`sinAnimaciones`; un overlay que no abriste puede estar cerrándose.**
⚠️ La trampa depende de `html.sin-animaciones`. La app la pone al cargar si la pestaña está oculta
(`index.html:16`), y con ella no hay transición: el overlay cierra en el acto. En la suite la saca
`l3-rendimiento-panel.js` (archivo 17) con un `visibilitychange` «visible» que nadie deshace, así que
desde ahí todo corre con transiciones. Los casos anteriores al 17 ven una app u otra según cómo cargó
la pestaña. Dos cosas que lo cubren:
- Lo que dependa de que haya transición saca la clase y la repone, como el par de `humo-marco.js`.
- La hoja, el cartel y cualquier otro `transform` siguen sujetos a la trampa 2: el marco termina
  sólo las transiciones de los `.overlay`.

### Cómo distinguir un rojo tuyo de uno del entorno

El discriminador es `git stash` al commit anterior y correr ahí. Si aparecen los mismos rojos, no
son del cambio. Y si el caso es **intermitente**, una corrida en verde no prueba nada: se valida
con **cinco corridas seguidas**, porque algo que falla la mitad de las veces pasa la mitad de las
veces por definición.

## ⚠️ El candado de red (2026-09-17 · P183r)

**Ningún pedido de la suite llega al endpoint real.** `correr.js` instala, antes de cargar los casos,
un `window.fetch` que corta todo lo que vaya a `script.google.com` (los diez webhooks de Apps Script)
con una promesa que no se resuelve nunca, y lo cuenta: el reporte trae `redCortada` y el panel avisa
«el candado de red cortó N pedidos · action=… usuario=… ×k». El día que se puso, **la corrida completa
cortó 182 pedidos**: la suite llevaba desde el 22/08 escribiendo `operacional_guardar` y `turno_guardar`
en el CH de producción con «Persona De Prueba» (150 de las 239 filas de `Operacional` eran de la suite)
y golpeando `supervisor`/`niveles`/`opiniones` con la cuenta real de una empresa y contraseñas falsas,
que suman al freno de fuerza bruta (60 en 10 min la frenan).
Reglas que quedan: un caso que necesite una respuesta stubea `window.fetch`/`fetchConReloj` como
siempre y al restaurar vuelve al candado (`window.__redCandado`), no al `fetch` pelado. Lo que la
app dispara ANTES de evaluar `correr.js` (el arranque del iframe) no lo cubre: por eso el arnés limpia
`localStorage` antes de cargar. `humo-red.js` lo prueba con discriminador (un pedido local sí llega).
⚠️ **Esa limpieza recién existe desde P301** (2026-10-14): hasta ahí este archivo y `correr.js` la daban por
hecha y nadie la hacía. Un caso dejó guardada una contraseña de prueba, y el arranque siguiente de la app local
la mandó al endpoint de producción. Ahora `panel.html` limpia `localStorage` y `sessionStorage` antes de cargar
el iframe, y `correr.js` limpia el `localStorage` al terminar. Si corrés casos a mano en una pestaña con la app
(`SOLO_CASOS`), la misma regla: antes de volver a abrir la app, `localStorage.clear()` desde una página que no
sea la app (por ejemplo este archivo), para que el arranque no encuentre nada.

## Correr UN archivo mientras se trabaja (2026-09-15)

`window.SOLO_CASOS = ['p185-visor-servidor.js']` en el iframe **antes** de evaluar `correr.js`
corre sólo esos archivos. Desde el panel, en la consola:

```js
const f = document.getElementById('app');
await new Promise(res => { f.onload = () => setTimeout(res, 350); f.src = '/index.html?suite=' + Date.now(); });
f.contentWindow.SOLO_CASOS = ['p185-visor-servidor.js'];
JSON.parse(await f.contentWindow.eval(await (await fetch('/pruebas/correr.js?v=' + Date.now())).text()));
```

Los demás cuentan como salteados, así que la corrida sale **INCOMPLETA** y no puede pasar por
verde. Es para trabajar un caso sin esperar los 170; la suite se sigue corriendo entera, y en
pestaña nueva, antes de dar nada por bueno.

## Cómo correrlas

**Doble clic en `PRUEBAS.bat`, desde el Explorador de Windows.**

Levanta los dos servidores que hacen falta y abre el panel, que corre las pruebas solo. Verde o
rojo por caso; en las fallas dice qué esperaba, qué obtuvo y por qué importa.

> ⚠️ Tiene que ser desde el **Explorador de Windows**. Si lo abrís desde el árbol de archivos de
> un editor, se abre como texto y no pasa nada.

Si preferís hacerlo a mano, son dos pasos:

```bash
python pruebas/servir-gs.py
```

y después abrir `http://127.0.0.1:8928/pruebas/panel.html` (con el servidor de la app corriendo en
el 8928).

## Qué hay que saber si algo no arranca

| Síntoma | Qué pasa |
|---|---|
| El panel dice que se saltearon los casos del endpoint | No está corriendo `servir-gs.py`. Los casos de cliente igual corrieron. |
| "no encuentro Python en el PATH" | Instalar Python. El `.bat` prueba primero `py` y después `python`. |
| El panel no abre | El servidor de la app no está en el 8928. El `.bat` lo levanta solo. |

## ⚠️ El entorno miente: lo que NO se puede verificar acá

Esto es lo que más tiempo hizo perder, y no se descubre leyendo: se descubre midiendo algo, sacando
una conclusión equivocada y volviendo. Está acá para no volver a pagarlo.

La sesión de Claude corre el navegador con la pestaña **oculta de forma permanente**. Eso arrastra
tres consecuencias que hacen que cosas correctas *parezcan* rotas:

| Lo que se observa | Por qué | Cómo verificarlo de verdad |
|---|---|---|
| Las animaciones no corren y todo queda en el primer fotograma | `document.hidden` es siempre `true`, así que la app pone `.sin-animaciones`. Con `fill: both`, el elemento se queda en el `from` del keyframe — y si ese `from` es `opacity: 0`, **se ve vacío** | Sacar la clase a mano (`classList.remove('sin-animaciones')`) y **congelar** cada animación en el instante que interese (ver abajo). Esperar NO sirve: no avanzan solas |
| `:focus` no engancha aunque `document.activeElement` sea el campo | `document.hasFocus()` da `false`: la ventana nunca tiene el foco | No se puede. Se comprueba **sobre la regla CSS**, no sobre el estado |
| **Una prueba que espera con `setTimeout` tarda eternidades, o falla sola** | Con la pestaña oculta el navegador **estrangula los temporizadores**: primero a uno por segundo y, pasados unos minutos, a uno por MINUTO. Una suite con cincuenta esperas queda clavada; y una prueba que espera 1400 ms para ver si un intervalo de 1 s disparó pasa o falla **al azar** | No esperar. Forzar el recálculo (`void document.body.offsetWidth`) y medir; o disparar el tic a mano en vez de esperarlo. Si hace falta correr la suite entera, **recargar el panel justo antes**: el estrangulamiento fuerte se cuenta desde que la pestaña se ocultó, así que recién recargada corre rápido |
| Un `<video>` se clava a mitad de la reproducción | El navegador pausa el video con la pestaña oculta, así que el evento `ended` no llega nunca | Medir `currentTime` antes y después; no esperar `ended` |

### Cómo medir una animación en una pestaña oculta

Acá las animaciones no avanzan solas, así que `await` de 300 ms y medir **no comprueba nada**: se
mide siempre el mismo fotograma. Y `requestAnimationFrame` directamente **nunca dispara**, o sea que
un `await` colgado de él cuelga la suite entera — peor que fallar.

Lo que sí funciona es la API de animaciones: se **congela** cada una en el instante elegido y se lee
el estilo calculado. Es determinista y no depende del reloj de la pestaña.

```js
document.documentElement.classList.remove('sin-animaciones');  // si no, no hay nada que medir
el.classList.add('la-clase-que-dispara');
void document.body.offsetWidth;                                // que el estilo esté recalculado
el.getAnimations().forEach(a => { a.pause(); a.currentTime = 200; });
getComputedStyle(el).opacity;   // cómo se ve a los 200 ms EXACTOS
```

`a.effect.getTiming()` da `delay` y `duration` reales — sirve para comprobar cuándo arranca y cuándo
termina algo sin tener que verlo. Y **acordarse de restaurar**: la clase que se sacó, la que se puso
y el overlay que se abrió.

---

**Y las capturas de pantalla del entorno se cuelgan** (es la R11 del proyecto). Por eso existe
`capturar.js`. Pero esa herramienta tiene sus propios límites, y **ya me hizo reportar cinco defectos
que no existían**:

1. **No carga DM Sans** → usa una tipografía de respaldo más ancha, así que parte más texto que la
   app real.
2. **No trae imágenes externas** → el logo sale como imagen rota. En la app carga perfecto.
3. **No copia `fill` ni `stroke` de SVG** → un gráfico de líneas sale como un triángulo negro.
4. **No copia `text-decoration`** → las píldoras salieron subrayadas.
5. **No clona pseudo-elementos** → un tilde hecho con `::after` no aparece.

### La regla que resume todo esto

> **Cuando la imagen y la medición no coinciden, manda la medición.**
> **Salvo para SVG, imágenes y pseudo-elementos, donde manda la imagen** — porque ahí el rasterizador
> no dibuja lo que la app sí dibuja.

Y la de fondo, que costó dos vueltas aprender: **una herramienta de verificación que miente es peor
que no tenerla**, porque el error se propaga como si fuera un hallazgo. Cuando una captura muestre un
defecto, medirlo antes de reportarlo.

---

## Medir a otros tamaños de pantalla

`PRUEBAS.enVentana(ancho, alto, fn)` le cambia el tamaño al iframe de la app y corre `fn` ahí
adentro, devolviéndolo como estaba al terminar. Las media queries responden como en un teléfono de
verdad: no es una simulación. `PRUEBAS.VENTANAS` trae los cinco tamaños de referencia.

```js
for (const v of PRUEBAS.VENTANAS) {
  PRUEBAS.enVentana(v.w, v.h, () => { /* medir acá */ });
}
```

⚠️ **Existe porque faltaba, y la falta salió cara.** La suite corría siempre a 390x844, así que
cualquier defecto propio de otro tamaño era invisible. El arreglo de P1 tocó una regla base, se
midió a dos anchos —los dos altos— y se dio por terminado; la rama de "pantalla baja" del CSS, que
redeclara varias de esas propiedades, se quedó con los dos errores originales y se descubrió a mano
días después. **Un arreglo que tapa un agujero y deja el de al lado abierto no es distracción: es
que nada lo comprobaba.**

Es sincrónico a propósito: ver arriba por qué acá no se puede esperar.

## Medir en un tema (2026-09-16 · P184)

`PRUEBAS.enTema(tema, fn[, sonda])` pone `data-tema`, **comprueba que el tema llegó a la resolución
de estilos**, corre `fn(tema)` y restaura lo que había (también «nada»). No se cambia el tema a mano
en un caso: P182 vio una vez a Chrome servir el color final CACHEADO después del cambio (81 lecturas
en 2 s con el valor del tema anterior), y un auditor que mide así compara un tema consigo mismo y
dice «0 defectos» sobre un tema que nunca miró. Hoy no se reproduce; por eso se comprueba cada vez.

```js
['claro', 'oscuro'].forEach(tema => PRUEBAS.enTema(tema, () => { /* medir acá */ }));
PRUEBAS.enTema('oscuro', () => { /* … */ }, sel);   // sonda propia: el nodo que se va a medir
```

La sonda por defecto es un div fuera de pantalla pintado con `var(--card)`/`var(--text)`: una
**propiedad** que depende de los tokens (lo que se vio cacheado). Tiene que medir distinto en los
dos temas; si mide igual, lanza «el tema no se aplicó» y el caso se pone rojo POR ESO. Dos trampas
ya pagadas: una `.card` suelta no sirve (la clase no existe global, mide transparente en los dos
temas), y una sonda propia cuyos colores son iguales en los dos temas a propósito (un botón
blanco sobre naranja) hace lanzar en falso — ahí se usa la sonda por defecto. `AUDITOR.barrer`
hace lo mismo con `AUDITOR.sondaDeTema`. Al revés (el tema no se aplica): 17 casos rojos.

---

## Cómo correr la suite desde una sesión de Claude

Tres servidores, y los tres tienen que estar arriba:

| Puerto | Qué | Cómo |
|---|---|---|
| 8928 | La app | `python -m http.server 8928 --bind 127.0.0.1` desde `silva-salud-fatiga/` |
| 8929 | El endpoint (`.gs`) | `python pruebas/servir-gs.py` — ruta `/endpoint` |
| 8930 | Recibe las capturas | `python pruebas/servir-captura.py` |

Después se abre `http://127.0.0.1:8928/pruebas/panel.html` y se toca "Correr las pruebas".

**El foco SÍ engancha con la pestaña oculta, a medias (P183, 2026-09-15).** `el.focus()` cambia
`document.activeElement` aunque la pestaña esté oculta —`t1-listas-largas.js` lo usa para medir que
el reloj no repinta mientras alguien escribe—; lo que no responde es el pseudo-selector CSS `:focus`
(el navegador no pinta el estado). Medir «tiene el foco» por `activeElement` vale; medir «se ve
enfocado» por `:focus`, no.

**Un caso que espera un timer de la app espera una CONDICIÓN, no un tiempo** (P183). Con la
pestaña oculta el `setTimeout(1500)` de la app puede correr a los 2 s o más; `esperarA(() => false,
1800)` vuelve antes y el caso «pasa» sin que el código haya corrido. La forma que funciona: espiar
la función que corre ADENTRO del timer (`window.cicloAgruparTodos = …` con un contador) y esperar
`esperarA(() => contador >= n, 3000)`. Y para los pedidos con `cargaConMinimo`, esperar la
condición observable (`!zona.hasAttribute('inert')`) con `CARGA_MIN_MS + 3000` de tope.

**Correr UN archivo suelto puede fallar por el ORDEN de la corrida** (P183). Dos casos de
`q4d-cierre-del-inicio.js` («el prefill del gate…», «el botón atrás vuelve a la portada…») pasan en
la corrida completa y caen sueltos: dependen de estado que dejan archivos anteriores. Uno más que
se aisló el 2026-09-16: «el cartel no dice "Enviando…"…» de `p087-error-del-servidor.js` caía suelto
porque, sin pendientes de OTRAS colas, `offPintar` esconde la barra por el `return` temprano sin tocar
el texto viejo; el discriminador miraba el texto y no el `display`. Ahora acepta «oculta». Y al revés: un
caso puede pasar suelto y caer en la completa por un `#dsec-ciclo` o un filtro de nómina que dejó
otro. Antes de dar por bueno un archivo, la corrida completa; antes de dar por malo un caso suelto,
mirar qué deja el archivo anterior.

**Para capturar lo que se ve en producción con datos reales**, no se abre el dominio publicado: desde
`https` el navegador bloquea el envío de la captura al 8930 (contenido mixto) y no se guarda nada.
Se abre la app LOCAL (`http://127.0.0.1:8928/index.html`), que habla con el mismo endpoint real, y
ahí `capturar()` funciona. Es el mismo código si el árbol está en el commit publicado (mirar
`APP_VERSION`). Al terminar, `localStorage.clear()` (R18). Hecho así para P186 el 2026-09-15.

⚠️ **Dos cosas que hacen fallar la corrida y no son culpa del código:**

- **Recargar y medir en la misma llamada no funciona.** `location.reload()` corta la conexión de la
  herramienta y devuelve *"Inspected target navigated or closed"*. Hay que recargar en una llamada y
  medir en la siguiente.
- **Hay que esperar a que el iframe cargue** antes de tocar el botón (unos 3 a 4 segundos). Si se
  toca antes, los casos que necesitan el endpoint se saltean y el resultado engaña.

### La prueba de la caché que dependía de la red

Al arrancar, la app dispara `tareasCargar()` contra el endpoint real y deja `TAREAS.cargando = true`
por 2,5 a 5 segundos. La suite entera corre en menos de 1 s, o sea **dentro de esa ventana**: la
prueba de la caché de M2 pasaba o fallaba según lo rápida que estuviera la red, y **aislada pasaba
siempre**, que es lo que la hacía difícil de ver. Por eso `CTX.resetear()` limpia ese flag.

Mismo criterio: `CTX.resetear()` también llama a `appRevelar(true)`, porque desde N11 la app arranca
oculta si no hay perfil completo. Sin eso, media suite mide todo en 0 y da rojo por algo que en la
app real no pasa.

---

## Errores propios que se repitieron, para no repetirlos

No son del código: son de cómo escribí las pruebas y los scripts.

1. **Probar la implementación en vez del comportamiento.** ⚠️ **Volvió a pasar en P2, y de golpe:
   cuatro casos en rojo y ninguno por un error del código.** Comparában una regla CSS letra por letra
   (`.spl-p-gr { flex: 1 1 0; ... }`) o exigían que existiera una constante con cierto nombre en el
   JS — así que fallaron cuando el arreglo **mejoró** esas reglas. La señal de alarma es esa: si una
   prueba se pone roja porque el código mejoró, la prueba estaba mal escrita. La forma correcta es
   `getComputedStyle` (lo que el navegador aplica de verdad) o medir el efecto.
   Corolario del mismo error: Varias pruebas fijaban un número o una
   regla CSS concreta (`animation-delay: .04s`, una media query puntual) y **fallaban cuando el
   arreglo era una mejora**. La prueba tiene que decir *qué tiene que pasar*, no *cómo está escrito*.
   Ejemplo bueno: en vez de fijar el retraso, comparar contra el escalón del botón — así sobrevive a
   que el bloque se mueva.

2. **El heredoc de bash se come las barras invertidas.** Escribiendo un caso con `new RegExp('\\'+…)`
   quedó una cadena sin cerrar y **se rompió el archivo entero**: la suite no cargó ni un caso y el
   panel dijo "0 comprobaciones" en vez de dar rojo. Para archivos con expresiones regulares, escribir
   con Python o con la herramienta de escritura, nunca con heredoc.

3. **Medir sobre elementos ocultos.** `getComputedStyle` de algo con `display:none` devuelve valores
   por defecto. Antes de medir, abrir el overlay — y acordarse de cerrarlo después.

4. **Confundir la caja de padding con la de contenido.** Dos veces: `overflow:hidden` recorta en la
   caja de PADDING (un padding horizontal abre una ventana más ancha que la diapositiva y asoman las
   vecinas), y los porcentajes de un elemento absoluto se miden contra la caja de padding del
   contenedor (agregar padding *desplaza* al hijo en vez de acomodarlo).

---

## Por qué corren en el navegador y no con una herramienta de verdad

En esta máquina **no hay Node**, así que Jest, Vitest y Playwright quedan descartados. Python sí
hay, pero Python no ejecuta JavaScript — y todo lo que hay que probar es JavaScript: la app es un
`index.html` con el script inline y el endpoint es un `.gs`.

Igual sería la decisión correcta: buena parte de lo que hay que probar acá sólo existe en la app
viva. Que un botón no quede tapado por un elemento invisible, que un desplegable no corte
contenido, que un color tenga contraste sobre el fondo que de verdad tiene detrás — nada de eso se
puede comprobar sobre un DOM simulado. Un simulacro que se desincroniza de la app real es peor que
no tener pruebas: da verde mientras producción está roja.

## El endpoint nunca se copia acá

El `.gs` vive **fuera** de este repo porque trae la clave de la API de Gemini y **este repo es
público**. `servir-gs.py` lo sirve desde donde está, en memoria, sólo a `127.0.0.1` y con una única
ruta.

La salida fácil sería copiarlo adentro y ponerlo en `.gitignore`. No se hace, y hay precedente:
`_check.js` y `_harness.js` estaban listados en `.gitignore` **y aun así publicados en GitHub**,
porque se commitearon antes de que se agregara el ignore. Si esa secuencia se repitiera con una
copia del `.gs`, lo que se publica es una clave de API.

## Otro `.gs` y el banco de sesiones (P301, para P303 · 2026-10-14)

`servir-gs.py` puede servir OTRO `.gs` sin copiarlo: `--gs RUTA` cambia el de `/endpoint`, `--viejo RUTA`
suma `/endpoint-viejo`, y `--puerto N` lo levanta aparte para no pisar al de la suite. Sin argumentos,
idéntico a antes. Sirve para cargar el `.gs` de antes de un arreglo y el de ahora sobre el MISMO libro
(`GS.cargarGs` sobre el mismo entorno), y como discriminador de la suite entera.

`node pruebas/banco-sesiones.js correr` prueba de punta a punta lo que la suite no alcanza: sesiones
recordadas EMITIDAS con la app y el `.gs` viejos (`git show <commit>:…`, la copia de `endpoint/respaldos/`),
abiertas después con los nuevos, con el service worker de verdad. Cada «teléfono» es un puerto (un origen:
su `localStorage` y su worker sobreviven al cambio de versión). Corre en Chrome sin cabeza (CDP con el
`WebSocket` de Node, sin dependencias) porque **el panel del navegador de Claude no registra service
workers** (medido: `getRegistrations()` da 0 con la app cargada). Nada sale de la máquina: a `index.html` se
le inyecta un envoltorio de `fetch` que manda el endpoint al emulador y corta todo otro `script.google.com`.
Cómo se usa, qué mide y qué no cubre: `docs/specs/P301/p303-preparacion.md` (fuera del repo).

## La pista del idioma, contra el píxel (P302 · 2026-10-16)

```bash
node pruebas/medir-pista-idioma.js                      # el sitio publicado, 5 anchos × 2 temas × con y sin movimiento × es/en
node pruebas/medir-pista-idioma.js --doc trabajo        # el index.html de este árbol, servido en el MISMO origen
node pruebas/medir-pista-idioma.js --doc 130bb1a        # otra versión (un commit), para el discriminador
```

Mide la pista «Idioma»/«Language» del splash y la credencial del pie (`.splash-norma`) contra lo que
DE VERDAD se pinta debajo: un recorte de captura sobre la caja del texto, dos veces —con el texto y con
el texto transparente—, en un Chrome sin cabeza aparte, un contexto nuevo por medición, sin sesión y sin
el `localStorage` de nadie. Da el peor contraste contra cada píxel del fondo y, para la pista, el desvío
de su centro respecto del chip; lo repite con la deriva del círculo (reposo, mitad y deriva máxima) y,
para la pista, con las dos palabras. `--texto 3` mide con la letra «Muy grande», que reacomoda la grilla
de escritorio. También mide el aire entre la tinta de la pista y el anillo de foco del chip (`aire_anillo`:
menor distancia entre centros de píxel, en px CSS; desde la 7.51 tiene que quedar en 3,3 o más con la letra
«Pequeño») y el margen de la caja del texto al borde del círculo. Sale 0 si todo pasa, 1 si algo no, 3 si no pudo medir. Sólo pide el documento y la hoja
de fuentes; los pedidos al endpoint y el service worker se cortan.

**Por qué existe.** `F007` y `F034` se cerraron dos veces en falso porque los instrumentos de siempre
no ven lo que hay debajo de la pista: `elementsFromPoint` no devuelve el `::after` del círculo naranja,
y el degradé de escritorio es `background-image`, no `backgroundColor`. Los dos caían en el navy del
overlay (6,76) cuando el píxel daba 1,02 y 2,09. **`auditor.js` tiene el mismo punto ciego** (sube por
los ancestros): por eso la pista —ese único elemento, `#splashLangHint`— está en
`AUDITOR.FONDO_QUE_NO_VE`, y el auditor la informa aparte, con su porqué (`apartados`,
`sinMedirAProposito`, y la línea «SIN MEDIR A PROPÓSITO» de `auditar-entrada.html`). Todo lo demás
sobre un pseudoelemento se sigue midiendo con el punto ciego de siempre. Y `impeccable detect` tampoco
resuelve el degradé de escritorio: marca la credencial como «#666f82 on #0e2a56, 2,8:1» cuando el píxel
la da sobre blanco (5,05); es el mismo error que su «#ffffff on #ffffff» del titular.

En la suite, el contrato vive en `p043-idioma-y-etiquetas.js` (`p043FondosBajo`, que modela la pila de
capas: el círculo con su deriva leída de la hoja de estilos, el degradé evaluado en esa x, el overlay;
lo usan la pista y la credencial) y en `f001-f003-reportes-de-franco.js`. Ese modelo se calibró
contra este instrumento: dan los mismos números (pista: 1,02 · 2,09 · −10,5 y −18,2 px con las reglas
de la 7.48; credencial: 2,09 con la regla de la 7.49, y 2,80 sin la columna fija con letra máxima).

## Los casos de HSEQ leen el piso del `.gs` (P388 · 2026-11-04)

Desde ADR 019 el piso de HSEQ es 3, y hay DOS constantes en el endpoint: `PISO_MIN_HSEQ` (con el que se sella) y
`PISO_LECTOR_HSEQ` (el menor que acepta el lector y que la guarda del estado deja escribir; no se sube nunca). Hasta P388
`p308`, `p309`, `p310` y `p051` daban por hecho el 5 (`const P308_PISO = 5`, grupos de cinco verdes, `t('kpi_bajo_piso',
{ n: 5 })`), y con el servidor en 3 cayeron 17 casos y 8 discriminadores dejaron de discriminar.

- **El piso nunca se escribe en un caso.** Se lee del `.gs` real: `p308Piso()`, `p310Piso()`, `p310PisoLector()`,
  `p388Num('PISO_MIN_HSEQ')`. En el cliente, el que mandó el servidor (`payload.totalesHseq.piso`) o `hseqPiso()`.
- **Los bancos se arman con `P` personas** (`.slice(0, P)`, `P − 1` para «debajo del piso»). Medido: `p308` y `p310` pasan
  con el `.gs` en 3 y con el sellado vuelto a 5; con 4 (que nadie decidió) caen seis casos por escenario, no por defecto.
- **Un discriminador de re-sellado tiene que dejar a alguien solo con CUALQUIER piso.** Con 3 caben dos unidades por día y
  el átomo del test re-sellado se funde con la otra unidad del mismo día. El principio: que el sabotaje re-selle UN test
  viejo junto con `P − 1` nuevos (o que la unidad nueva quede en otro día). Así lo hacen `p308Holding`, `p308Reasignada`,
  `huellasVaciadas`, `filaBorrada` y `futuroYReconciliar`.
- `p388-piso-3.js` tiene un mundo con el `.gs` intercambiable (`p388Mundo(...).usar(texto)`): sella con un código y lee con
  otro sobre el MISMO libro, que es lo que pasa al publicar. Ahí viven la transición de 5 a 3 y la vuelta a 5.

## Cómo agregar un caso

1. Crear el archivo en `casos/`. La convención del nombre es `cliente-*.js` o `servidor-*.js`.
2. Sumar el nombre a `casos.json`. Si necesita la fuente del endpoint, sumarlo también a
   `soloConGs` — así se saltea con un aviso cuando `servir-gs.py` no está, en vez de fallar en
   falso.

```js
PRUEBAS.grupo('De qué se trata');

PRUEBAS.caso('qué tiene que pasar', () => {
  PRUEBAS.igual(loQueSalio, loQueEsperaba, 'por qué importa que esto se cumpla');
});
```

Comprobaciones disponibles: `igual`, `cierto`, `falso`, `alMenos`, `comoMucho`, `existe`.
En los casos hay dos ayudas: `CTX.resetear()` deja la app en un estado conocido, y
`CTX.contraste(a, b)` calcula contraste WCAG.

### El tercer argumento no es opcional en la práctica

**Siempre poner el "por qué".** Es lo que se lee cuando el caso falla dentro de seis meses, y lo
que permite decidir si el caso sigue teniendo sentido o quedó viejo. Un caso que dice
`esperaba 480, obtuvo 720` sin explicación obliga a abrir el código; con el porqué —*"tiene que ser
la jornada configurada por la empresa, no el default del sector"*— se entiende solo.

### Dos guardarraíles que conviene conocer

- **Un caso que no comprueba nada se marca ROJO.** No es un descuido del marco: en este proyecto
  ya hubo una suite que daba verde sin ejercitar el código.
- **Un caso que lanza una excepción no frena a los demás.** Se marca como falla con el error, y el
  resto sigue corriendo.

## Antes de dar por buena una prueba nueva: rompela

Una prueba que nunca se vio fallar no es una prueba, es una afirmación. Lo que vale es comprobar
que **se pone roja cuando lo que protege se rompe**: deshacé a propósito el arreglo, corré la
suite, y recién cuando la veas en rojo por el motivo correcto, volvé a dejar el código como estaba.

Todos los casos de esta carpeta se validaron así. Y no es teórico: al escribir los casos de idioma
apareció un bug real —"Tu actividad" no se traducía al cambiar de idioma— que se había escapado
porque cuando lo verifiqué a mano llamé al repintado yo mismo, que era justo lo que ocultaba el
problema.


## ⚠️ Correr `correr.js` a mano contra un iframe ya usado da FALSOS ROJOS (2026-09-06)

Costó una corrida entera: 14 casos en rojo (L4, Y2, A2c, S4b, U3, U2b, U2c, Q4c, P108, P048) contra
**903/903** por el botón, con el mismo código.

**El botón "Correr" del panel recarga el iframe antes de correr.** Eso es lo que hace la corrida
reproducible: los casos dejan estado en la app —perfil, `localStorage`, overlays abiertos, idioma,
tema— y el que corre después lo hereda. Sin la recarga, el resultado depende del orden.

**Usá siempre el botón.** Y si vas a medir dos veces seguidas (por ejemplo para un discriminador),
recargá el panel entre una y otra.

## ⚠️ Una corrida por pestaña: con `history.length` en 50 la suite se cuelga y navega (2026-09-10)

Cada corrida deja entradas de historial apiladas (los casos restauran quitando `.show`, no
cerrando por el camino que consume). Chrome corta el historial de sesión en **50 entradas**. A
la tercera corrida en la misma pestaña, un `history.back()` del iframe —el cierre de un overlay—
ya no encuentra su propia entrada y se lleva la pestaña de arriba: el panel se recarga por
`back_forward`, la corrida queda en «corriendo…» para siempre y `#crudo` muestra la corrida
anterior. Se ve así: `performance.getEntriesByType('navigation')[0].type === 'back_forward'`.

Qué hacer: **una corrida por pestaña nueva** cuando se va a dar la suite por verde. En pestaña
nueva tardó 88 s; en la saturada, 109–117 s — probablemente ése era el «de 65 a 109 s» que nadie
explicaba.

⚠️ **MEDIDO EL 2026-10-07, y el número NO es monótono — ojo con leerlo mal.** En una pestaña recién
abierta, `history.length` marcaba **50 con 929 de 2269 casos hechos** (a mitad de la primera pasada)
y **43 al terminar** la corrida completa. O sea la longitud **baja**: los casos que cierran un
overlay hacen `history.back()`, y desde una entrada anterior las de adelante se pisan. Un `50` leído
en el medio no significa «saturado para siempre», y un `43` al final no significa «nunca llegó al
tope».

Consecuencia práctica, que es lo único que hay que recordar: **`history.length` instantáneo no mide
saturación**, así que no sirve para decidir si una pestaña «todavía da». Lo que sí está medido es que
las corridas completas en pestaña nueva terminan (2268 y 2269 casos ese día) y que una segunda
corrida encima de la primera se lleva la pestaña — por eso sigue siendo **una corrida por pestaña
nueva**, que es una regla de procedimiento y no un cálculo de margen.

Y las `const` de un archivo de casos NO se ven desde otro archivo (`(0, eval)` las deja en el
ámbito léxico de su propio eval); las `function` sí. Si un caso nuevo quiere reusar datos de otro
(`P089_EMP`, `P089_RED`), los lee por una función de ese archivo o se arma los suyos.
Desde `P427` (2026-12-27), `correr-node.js` carga los archivos de casos igual, con un eval indirecto: antes usaba
`vm.runInThisContext`, que comparte las `const` de nivel superior, y un caso que leía la de otro archivo daba verde en
node y rojo en el navegador (pasó en `P425` y en `P427`).

## Antes de tocar una función de permisos o de identidad

```bash
node pruebas/diferencial-produccion.js <copia del .gs ANTES del cambio>
```

Trae el `Accesos` **real** de producción (sólo lectura, `tarea=gestiones_del_supervisor`) y compara
las dos versiones del endpoint sobre las cuentas que existen de verdad × un universo de nombres que
incluye **los centinelas** (`"*"`, `""`, sólo espacios, `"-"`, «Todas las empresas») y los miembros
de `Object.prototype` que `norm()` deja pasar. Son ~500 sondas sobre `nominaEmpresaCanon`,
`cfgEmpresaCanon`, `depEmpresaValida`, `gestScope`, `ausScope`, `empresasPermitidas_` y
`esAdminMaestro_`.

**La pregunta que contesta no es cuántas respuestas difieren: es cuántas ABREN algo.** Un cambio que
sólo cierra es seguro de publicar; uno que amplía alcance, no. Sale 1 si alguna abre, 0 si ninguna,
3 si no pudo medir (y entonces dice por qué).

**Por qué existe** (decisión de Franco, 2026-10-03, al cerrar P215): en P214 y P215, cuatro rondas
consecutivas terminaron igual — el arreglo de cada ronda introdujo el defecto más grave de la
siguiente, y las cuatro veces por medir contra un fixture que no contenía la configuración real. El
más caro: dos cuentas de producción tenían la celda EMPRESAS en `"-"`, cuyo `norm()` es `""` igual
que el de `"*"` que el cliente del administrador manda por defecto. Mi fixture no tenía ninguna
celda que normalizara a vacío, así que las 34 métricas del discriminador daban el cambio por bueno
mientras abría las cuatro escrituras del panel, bitácora append-only incluida.

**Tiene su propio discriminador**, y hay que usarlo: el segundo argumento reemplaza el lado AHORA,
así que se puede pasar un mutante y comprobar que el script lo pone en rojo.

```bash
node pruebas/diferencial-produccion.js <antes.gs> <mutante.gs>   # debe salir 1
```

⚠️ **Lo que NO cubre:** las escrituras (qué fila cae en qué hoja) y las acciones completas. Para eso
está `pruebas/discriminador-p215.js`, que entra por las acciones reales.

## ⚠️ Dos límites del instrumental que ya costaron un diagnóstico falso (2026-10-03)

### `tarea=volcar` borra el TIPO de la celda

`volcar` hace `String(celda)`, así que **un objeto `Date` y un texto con el mismo contenido salen
idénticos**: los dos como `"Sat Oct 03 2026 10:16:12 GMT-0300 (hora estándar de Argentin…"` (y
además truncado a 60 caracteres). Alimentar el emulador con ese volcado es alimentarlo con texto,
aunque la hoja tenga objetos.

Eso me hizo diagnosticar, medir con tres scripts y **publicar** un defecto que no existía: afirmé que
el 91 % de los registros llegaba con la fecha sin normalizar y que 32 de 39 personas tenían el
«último test» equivocado. En producción esa celda es un `Date` y `normFecha` ya la resolvía en su
primera línea. Los tres scripts compartían el mismo volcado: **tres scripts con un solo fixture no
son tres mediciones, son una.**

**Cómo comprobar el tipo, barato:**
- La hoja `Totales` tiene dos columnas pegadas que son dos vistas del mismo valor; una da el serial
  numérico. Un serial no sale de una celda de texto.
- Mejor todavía: **buscar lo que el código ESCRIBIÓ a partir de ese valor.** Los `IdCaso` de
  `Casos Odoo` dicen `caso_carlos mendez_2026-07-16`, y ese id se arma con la salida de `normFecha`.
  Si la celda fuera texto diría `caso_..._Wed Jun 17 2026 13:18:00 GMT-0300 (…)`. La planilla guarda
  la prueba de lo que el código leyó, sin intervención mía.
- Y si hace falta reconstruirlo en un fixture: `new Date(cadena)` devuelve el mismo instante que la
  celda guarda, así que se puede volver a poner el tipo antes de medir.

`volcar` tiene además otras dos cegueras: **trunca a 60 caracteres** y **enmascara** toda columna
cuyo título matchee `cedula|telefono|email|correo|contrase|clave|pass|hash|sal|token|comentario|usuario`
— por eso tapa la columna EMPRESAS de `Accesos` (su título dice «usuario») y la columna Clave de
`Config Empresa`. Cualquier medición sobre esas columnas hecha con `volcar` no vale.

### La zona del SCRIPT y la del LIBRO · separadas desde `P304` (2026-10-19)

**Hoy:** `GS.crearEntorno(hojas, { zonaScript, zonaLibro })` las separa (las conceden `zonaDelScript_`
y `zonaDelLibro_` en `emulador-gs.js`). `{ zona }` sola sigue moviendo las dos. **Sin opciones, desde
`P305`, son las de producción: el script en Buenos Aires y el libro en Caracas** (`ZONA_DEL_LIBRO`;
hasta `P305` el libro caía en la del script). `GS.fechaDeCelda(iso)` arma la celda a medianoche de
Caracas por lo mismo. Lo vigilan `casos/p304-dos-zonas.js` y `casos/p305-caracas-fija.js`, con sus
discriminadores.

**Y el endpoint ya no fecha con ninguna de las dos** (`P305`): todo día y toda hora que lee una
persona sale de `ZONA_FECHAS_GS` (Caracas, fija). La zona del script sólo queda en el par de sellos
`formatoIsoLocal_`/`parsearIsoAEpoch_`, a propósito. Para fijar «ahora» en un caso sin tocar el `Date`
de la suite: `env.Date = <una subclase de Date>` antes de `GS.cargarGs` (ver `p305Reloj`).

**Lo que pasaba hasta `P304`, y por qué importa:** `GS.crearEntorno(hojas, { zona })` fijaba **las dos a la vez**: `Session.getScriptTimeZone()` y
`libro.getSpreadsheetTimeZone()` devuelven lo mismo. En producción son distintas — el libro del CH
está en `America/Caracas` y el script en `America/Argentina/Buenos_Aires` (`appsscript.json`) — y esa
diferencia **fecha un día después** todo instante tomado entre 23:00 y 23:59 de Caracas: medido con
aritmética pura sobre las marcas reales, **6 de 463 registros**, 3 de Aeroambulancias Silva.

Así que **no se puede medir con el emulador el efecto de cambiar `normFecha` a la zona del libro**:
da «0 diferencias» porque las dos zonas son la misma ahí. Si una medición de zonas da cero, correr
primero el discriminador: formatear un instante de borde con las dos y confirmar que dan días
distintos. Si no difieren, el instrumento no modela lo que se quiere medir.

Con `{ zonaScript, zonaLibro }` (arriba), esa medición ya se puede hacer en el emulador.

## La suite depende del huso del HOST, y eso no está modelado (medido el 2026-10-06)

`H11` pasa en `America/Caracas` y en `Pacific/Midway`, y **falla en UTC, `Asia/Tokyo` y
`Pacific/Kiritimati`**. Medido corriendo el mismo runner con `TZ=` distinto:

| huso | fallas propias |
|---|---|
| `America/Caracas` | — |
| `Pacific/Midway` | — |
| `UTC` · `Asia/Tokyo` · `Pacific/Kiritimati` | `H11` |

La causa no es el código del endpoint: el caso construye `new Date(2026, 2, 1)`, que es medianoche
**en la zona del host**, y después espera leerlo como `2026-03-01` **en la zona de la empresa**. Al
este de Caracas esa medianoche cae el día anterior. En producción las dos zonas son la misma —Apps
Script y el spreadsheet comparten la del proyecto—, así que el rojo es del instrumento, no del
sistema; pero el instrumento **no puede distinguir** un defecto real de zonas de este artefacto,
porque `GS.crearEntorno({zona})` fija las dos iguales.

**Qué significa en la práctica:** una máquina de integración continua configurada en UTC —el
default— vería la suite en rojo. Mientras esto no se arregle, **la suite se corre en la zona de la
máquina de Franco**. El arreglo de fondo es que el emulador acepte dos zonas distintas (la del host
y la del libro) y que `H11` declare cuál usa; está anotado para `P227`.

## Segundo caso intermitente (2026-10-06)

`🟡 P192 · departamentos: con un pedido en vuelo para el mismo nombre, un segundo «Agregar» no manda
otro POST` dio **rojo en una corrida y verde en la siguiente**, sin un solo cambio de código entre
las dos: el único diff de `index.html` entre ambas era el número de `APP_VERSION`.

Es el **segundo**. El primero fue `⚠️ discriminador: un history.back() liso…` de P048, documentado
en `ESTADO.md`. Los dos comparten forma: esperan trabajo asíncrono contando ticks de microtarea
(`for (let i = 0; i < 12; i++) await null;`) en vez de esperar a que la promesa se resuelva. Si la
cadena real encadena más `.then` que ticks se espera —y cuántos encadena depende de la carga de la
pestaña, que está oculta y con los timers estrangulados (R11)—, el aserto lee un estado en vuelo.

**Qué hacer cuando aparezca un rojo así:** correr la suite de nuevo **en una pestaña nueva** antes de
diagnosticar. Si pasa, es esto. No empezar a leer el código del caso: dos diagnósticos equivocados ya
salieron de ahí.

**El arreglo de fondo** es que esos casos esperen la promesa de verdad (resolverla y encadenar) en
vez de contar ticks. Está anotado para `P227`, junto con el problema de husos.

## El panel puede terminar la suite y NO mostrar el reporte (2026-10-07)

Pasó dos veces seguidas con 2.254 casos: el panel quedaba en «corriendo…» más de tres minutos, y la
suite **ya había terminado**. Lo que se traba es el renderizado del reporte, no la ejecución.

**Cómo leer el resultado sin esperar el render.** El panel carga la app en un `iframe`, y `PRUEBAS`
vive ahí dentro, no en el `window` del panel:

```js
const P = document.querySelector('iframe').contentWindow.PRUEBAS;
const cs = (P._casos || []).map(c => c.resultado).filter(Boolean);
let ok = 0, mal = 0; const malos = [];
cs.forEach(c => {
  const m = (c.comprobaciones || []).filter(x => !x.ok);
  ok += (c.comprobaciones || []).length - m.length; mal += m.length;
  if (!c.ok) malos.push({ n: c.nombre, err: c.error, malas: m.map(x => x.porque) });
});
({ casos: cs.length, comprobaciones: ok + mal, fallas: mal, malos });
```

Y para saber si **está corriendo o ya terminó**, sin adivinar por el tiempo:
`P._casos.filter(c => c.resultado).length` contra `P._casos.length`. Si son iguales, terminó.

⚠️ **No leer el TEXTO del panel para saber qué falló.** Ahí el `✘` va en la línea siguiente al
título, y al cortar el texto en rebanadas se mezclan dos casos: así leí «R14-1 en rojo» y «P074 en
rojo» cuando el primero estaba verde. Medido directo después, R14-1 daba 7 comparaciones y 0 crudas.
El reporte del iframe trae los casos como objetos y no se puede desalinear.

## Una corrida lenta se contamina en CASCADA, y 74 rojos pueden ser cero defectos (2026-10-07)

Una corrida dio **74 casos en rojo** con el mismo código que minutos antes había dado 0. Mirando los
mensajes, ninguno era un defecto:

| mensaje | cuántos | qué era |
|---|---|---|
| `el caso no terminó en 10 s y se dio por colgado` | ~25 | la máquina estaba lenta (el indexador de Ubuntu al 50 %) |
| `r.text is not a function` | ~35 | **cascada**: un caso muerto por timeout dejó su stub de `fetch` puesto |

El segundo grupo es R18 llevado al extremo: el caso que muere por timeout **nunca llega a su
`finally`**, así que el `fetch` falso que instaló queda vivo, y todos los casos que siguen lo
heredan. Treinta y cinco mensajes idénticos no son treinta y cinco defectos: son uno.

**Cómo distinguir una corrida contaminada de una con defectos reales:**

1. **Agrupar por mensaje.** Si N casos dicen exactamente lo mismo y ese mensaje es un `TypeError`
   sobre un stub (`r.text is not a function`, `Cannot read properties of null`), es cascada.
2. **Buscar `se dio por colgado`.** Si hay aunque sea uno, todo lo que viene después es sospechoso.
3. **Correr `node pruebas/correr-node.js`**, que no tiene navegador ni timers: si da 0 fallas propias
   en 2 segundos, el código está bien y lo que falló fue la corrida.
4. **Mirar la carga de la máquina** (`uptime`, `ps aux --sort=-%cpu`) antes de creerle a un timeout.

**Qué NO hacer:** diagnosticar los 74 de a uno. Se pierden horas sobre un instrumento, no sobre el
sistema. Y lo contrario también vale: una corrida contaminada **no sirve como verde** — hay que
repetirla con la máquina quieta antes de publicar.

**2026-10-31 · P309, otra vez por carga.** Con el detector de diseño (un Chrome sin pantalla) corriendo en paralelo,
la suite tardó 139 s en vez de ~95 y cuatro casos de sesión ajenos al cambio (`L9` «Mi contraseña», `P135` reingreso,
`P301` F021 ×2) se colgaron a los 10 s; el segundo F021 heredó las aserciones del primero, que siguió corriendo
después del corte. En las corridas siguientes, con la máquina quieta, pasaron. Decisión de Franco: se anota y se
publica con la corrida final en verde, sin las cinco corridas de validación. Regla práctica: **nada pesado en
paralelo mientras corre la suite** (impeccable, otro navegador, compilaciones).
