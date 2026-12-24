
PRUEBAS.grupo('P094 · el CH usable: qué es cada hoja y cuáles se pueden tocar');

/* EL PROBLEMA no era que faltara documentación: es que **no había ninguna señal de qué se edita y
   qué no**. Las cinco hojas que un humano tiene que llenar están mezcladas entre diecisiete que la
   aplicación escribe sola, y ninguna lo decía. Alguien de RRHH que abre el archivo no tiene forma
   de saber si puede tocar `Operacional` o si va a romper algo.

   ⚠️ POR QUÉ NOTAS Y NO UNA FILA DE AYUDA ARRIBA — y esto es lo que estos casos protegen: todo el
   endpoint asume que la fila 1 es el encabezado y los datos empiezan en la 2 (`buscarFilaPorId`
   arranca literal en la fila 2). Insertar una fila dejaría el encabezado viejo leído como un dato:
   una persona fantasma llamada "Nombre y apellido" en `Nómina`. Las notas no tocan ni un byte. */

function p094Env(){
  return GS.crearEntorno({
    'Nómina':            [["Empresa","Nombre y apellido","Cédula","Departamento","Cargo","Sexo","Edad",
                           "Teléfono","Email","¿Es piloto?","ID de piloto","Rol en la app","Nivel de riesgo"],
                          ["Helitec","Ana Suárez","V-1","Op","Piloto","F","34","+58412","a@x.com","Sí","","Empleado","4"]],
    'Accesos':           [["Usuario","Contraseña","Rol","Empresas","ClaveMedica","ClaveHseq"]],
    'Config Empresa':    [["Empresa","Clave","Valor"]],
    'Niveles Riesgo':    [["Empresa","Departamento","Cargo","Persona","Nivel"]],
    'Marca':             [["Empresa","Nombre","Color","Logo"]],
    'Bitácora':          [["Fecha","Empresa","Accion","Sujeto","Actor","Rol","Origen","NivelRiesgo",
                           "UmbralAmarillo","UmbralRojo","AppVersion","IdEvento","JSON"]],
    'Operacional':       [["Fecha","Hora","ISO","IdEvento","Persona","Empresa","Departamento","Cargo",
                           "Evento","Test","Resultado","Plan"]],
    'Consentimientos':   [["Fecha","IdConsentimiento","Persona","Empresa","Cedula","Versiones","AppVersion"]],
  });
}

PRUEBAS.caso('⚠️ la nota de cada columna cae en SU columna, no en la de al lado', () => {
  /* Es la parte delicada. Si las notas se pusieran por posición fija, agregar una columna en el
     medio correría todas las explicaciones una a la derecha — y una nota que dice "sólo los
     números importan" sobre la columna Departamento es peor que no tener nota. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'sin el .gs servido se saltea'); return; }
  const env = p094Env();
  const api = GS.cargarGs(CTX.gs, env, ['documentarCH']);
  api.documentarCH();
  const nom = env.__libro.getSheetByName('Nómina');
  const cab = nom.getDataRange().getValues()[0];
  const iCed = cab.indexOf('Cédula') + 1, iTel = cab.indexOf('Teléfono') + 1;
  PRUEBAS.cierto(/números importan/i.test(nom.__notaDe(1, iCed) || ''),
    '⚠️ la nota de la cédula está sobre la columna Cédula');
  PRUEBAS.cierto(/fórmula|formula/i.test(nom.__notaDe(1, iTel) || ''),
    'y la del teléfono sobre Teléfono');
  PRUEBAS.igual(nom.__notaDe(1, cab.indexOf('Sexo') + 1), null,
    'y una columna sin nota documentada queda sin nota');
});

PRUEBAS.caso('el DISCRIMINADOR: el emulador registra las notas de verdad', () => {
  /* Sin esto, el caso de arriba podría dar verde porque TODO devuelve null y las regex fallan…
     o peor, porque nada se registra y nada se compara. */
  const env = p094Env();
  const sh = env.__libro.getSheetByName('Nómina');
  PRUEBAS.igual(sh.__notaDe(1, 1), null, 'antes, sin nota');
  sh.getRange(1, 1).setNote('hola');
  PRUEBAS.igual(sh.__notaDe(1, 1), 'hola', 'y después sí — o sea que la medición discrimina');
});

PRUEBAS.caso('⚠️ NINGÚN dato se mueve', () => {
  /* La razón por la que se eligieron notas y no una fila de ayuda. Si esto falla, el CH pierde
     datos de personas reales. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const env = p094Env();
  const antes = JSON.stringify(env.__libro.getSheetByName('Nómina').__volcado());
  GS.cargarGs(CTX.gs, env, ['documentarCH']).documentarCH();
  const despues = JSON.stringify(env.__libro.getSheetByName('Nómina').__volcado());
  PRUEBAS.igual(despues, antes, '⚠️ la hoja quedó exactamente igual: sólo se agregaron notas');
});

PRUEBAS.caso('las cinco editables quedan arriba', () => {
  /* La otra mitad del valor. La pregunta de quien abre el archivo es "¿esto lo toco o no?", y el
     orden es lo que la contesta sin leer nada. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const env = p094Env();
  GS.cargarGs(CTX.gs, env, ['documentarCH']).documentarCH();
  const orden = env.__libro.__orden();
  PRUEBAS.igual(orden[0], 'LÉEME', 'la guía primero');
  ['Nómina','Accesos','Config Empresa','Niveles Riesgo','Marca'].forEach(h => {
    const i = orden.indexOf(h);
    PRUEBAS.alMenos(i, 1, h + ' está en el orden');
    PRUEBAS.comoMucho(i, 5, '⚠️ ' + h + ' tiene que quedar entre las primeras: es editable');
  });
  ['Bitácora','Consentimientos'].forEach(h => {
    PRUEBAS.alMenos(orden.indexOf(h), orden.indexOf('Nómina') + 1,
      h + ' va después: es evidencia, no se toca');
  });
});

PRUEBAS.caso('⚠️ la hoja LÉEME dice cuáles se editan', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const env = p094Env();
  GS.cargarGs(CTX.gs, env, ['documentarCH']).documentarCH();
  const lee = env.__libro.getSheetByName('LÉEME');
  PRUEBAS.cierto(!!lee, 'existe la hoja LÉEME');
  if (!lee) return;
  const txt = lee.__volcado().map(f => f.join(' | ')).join('\n');
  PRUEBAS.cierto(/Nómina.*SÍ/.test(txt), '⚠️ dice que Nómina SÍ se edita');
  PRUEBAS.cierto(/Bitácora.*NUNCA/.test(txt), 'y que la Bitácora NUNCA');
  PRUEBAS.cierto(/Credenciales.*NO COMPARTIR/i.test(txt), 'y que Credenciales no se comparte');
});

PRUEBAS.caso('correrla dos veces no duplica nada', () => {
  /* Se va a correr cada vez que se agregue una hoja o se cambie un texto. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const env = p094Env();
  const api = GS.cargarGs(CTX.gs, env, ['documentarCH']);
  const r1 = api.documentarCH();
  const filas1 = env.__libro.getSheetByName('LÉEME').__volcado().length;
  const r2 = api.documentarCH();
  const filas2 = env.__libro.getSheetByName('LÉEME').__volcado().length;
  PRUEBAS.igual(filas2, filas1, '⚠️ el LÉEME no se duplica');
  PRUEBAS.igual(r2.puestas, r1.puestas, 'y se ponen las mismas notas');
  PRUEBAS.igual(r2.movidas, 0, 'y la segunda vez no mueve nada: ya estaba ordenado');
});

PRUEBAS.caso('⚠️ avisa si una columna documentada ya no existe', () => {
  /* Sin esto, renombrar una columna dejaría su explicación huérfana en silencio: la nota
     simplemente no se pondría y nadie se enteraría hasta que alguien la buscara. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  /* Un nombre que NO se parece a ninguno documentado: con el matching normalizado,
     "CEDULA_RENOMBRADA" sí encuentra a "Cédula" —y está bien que la encuentre, es la misma
     columna—, así que para probar el aviso hace falta algo que de verdad no exista. */
  const env = GS.crearEntorno({
    'Nómina': [["Empresa","Nombre y apellido","Departamento"]],
  });
  const r = GS.cargarGs(CTX.gs, env, ['documentarCH']).documentarCH();
  PRUEBAS.cierto((r.sinColumna || []).some(x => /Cédula/.test(x)),
    '⚠️ el reporte tiene que nombrar la columna que no encontró');
});

PRUEBAS.caso('no se rompe si falta una hoja', () => {
  /* El CH de un cliente nuevo no tiene todas las hojas creadas todavía. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const env = GS.crearEntorno({ 'Nómina': [["Empresa","Nombre y apellido","Cédula"]] });
  const r = GS.cargarGs(CTX.gs, env, ['documentarCH']).documentarCH();
  PRUEBAS.alMenos((r.sinHoja || []).length, 1, 'las que faltan se listan');
  PRUEBAS.alMenos(r.puestas, 1, 'y las que están igual se documentan');
});

PRUEBAS.caso('⚠️ la nota llega aunque el encabezado real difiera en tildes o paréntesis', () => {
  /* LO QUE PASÓ EN LA PRIMERA CORRIDA SOBRE EL CH REAL: siete columnas quedaron sin nota
     —`Registrados Fatiga → Cédula`, las cinco de `PVT`, `Operacional → Plan`— y ninguna había
     desaparecido. Los encabezados de verdad difieren de los que el código sugiere, porque varias
     de esas hojas las creó Google Forms o se editaron a mano.
     Exigir el nombre exacto convertía cualquiera de esas diferencias en una explicación que no
     llega, en silencio. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const env = GS.crearEntorno({
    'PVT': [["Marca temporal","Nombre","Empresa","Departamento","Reacciones validas",
             "RT promedio","RT minimo","RT maximo","Lapsos","RT mediano","Salidas en falso"]],
    'Registrados Fatiga': [["Fecha de registro","Ultima actualizacion","Nombre","Email","CEDULA"]],
  });
  GS.cargarGs(CTX.gs, env, ['documentarCH']).documentarCH();
  const pvt = env.__libro.getSheetByName('PVT');
  const cab = pvt.getDataRange().getValues()[0];
  PRUEBAS.cierto(/milésimas|milesimas/i.test(pvt.__notaDe(1, cab.indexOf('RT promedio') + 1) || ''),
    '⚠️ "RT promedio" recibe la nota de "RT promedio (ms)"');
  PRUEBAS.cierto(/medio segundo/i.test(pvt.__notaDe(1, cab.indexOf('Lapsos') + 1) || ''),
    'y Lapsos la suya');
  const reg = env.__libro.getSheetByName('Registrados Fatiga');
  PRUEBAS.cierto(/llave de todo/i.test(reg.__notaDe(1, 5) || ''),
    '⚠️ "CEDULA" en mayúsculas y sin tilde recibe la nota de "Cédula"');
});

PRUEBAS.caso('el DISCRIMINADOR: no se le pone la nota a una columna ajena', () => {
  /* La relajación tiene un límite: si "Cédula" se pusiera sobre cualquier columna, el arreglo
     sería peor que el defecto — una nota que dice "sólo los números importan" sobre Departamento. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const env = GS.crearEntorno({
    'Registrados Fatiga': [["Fecha de registro","Departamento","Sexo","Edad"]],
  });
  GS.cargarGs(CTX.gs, env, ['documentarCH']).documentarCH();
  const reg = env.__libro.getSheetByName('Registrados Fatiga');
  [2, 3, 4].forEach(c => PRUEBAS.igual(reg.__notaDe(1, c), null,
    '⚠️ ninguna columna ajena recibe la nota de Cédula'));
});

PRUEBAS.caso('🔒 P420 · la nota de la hoja no la pisa la de su primera columna: A1 lleva las dos', () => {
  /* Lo que la escribe: `documentarCH`, la línea `if (c === 0 && d._)`. A1 lleva la nota de la hoja («Cada hoja tiene una nota en su
     primera celda», promete `LÉEME`) y es también el encabezado de la primera columna, que puede tener la suya. Medido en el CH con la GS
     2026-12-24.4: en seis hojas, A1 mostraba sólo la de la columna, y nunca qué es la hoja ni qué no hay que hacer en ella. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const a1 = (gs, h) => { const env = p094Env(); GS.cargarGs(gs, env, ['documentarCH']).documentarCH();
                          return env.__libro.getSheetByName(h).__notaDe(1, 1) || ''; };
  const op = a1(CTX.gs, 'Operacional'), nr = a1(CTX.gs, 'Niveles Riesgo'), nom = a1(CTX.gs, 'Nómina');
  PRUEBAS.cierto(/^Qué es: el registro de los cuatro momentos/.test(op), '🔒 `Operacional`: A1 empieza por qué es la hoja');
  PRUEBAS.cierto(/\n\n— Columna «Fecha»: El día del evento/.test(op), 'y trae también la nota de su primera columna');
  PRUEBAS.cierto(/^Qué es: qué tan exigente/.test(nr) && /— Columna «Empresa»: Si la dejas vacía/.test(nr), '🔒 lo mismo en `Niveles Riesgo`');
  PRUEBAS.cierto(/^Qué es: la lista de personal/.test(nom) && nom.indexOf('— Columna') < 0,
    'control · en `Nómina` la primera columna no tiene nota: A1 lleva sólo la de la hoja');
  const linea = '      if (c === 0 && d._) notaCol = ', i = CTX.gs.indexOf(linea);
  PRUEBAS.cierto(i >= 0 && CTX.gs.indexOf(linea, i + 1) < 0, 'guarda: la línea del arreglo está, y una sola vez');
  if (i < 0) return;
  const sinArreglo = CTX.gs.slice(0, i) + CTX.gs.slice(CTX.gs.indexOf('\n', i) + 1);
  PRUEBAS.cierto(/^El día del evento/.test(a1(sinArreglo, 'Operacional')), '⚠️ discriminador · sin la línea, A1 queda con la nota de la columna sola');
});

PRUEBAS.caso('🔒 P420 · una columna con el nombre exacto no pierde su nota por otra que sólo lo contiene', () => {
  /* Lo que lo reparte: `documentarCH`, `exactas` (una clave con su encabezado exacto sólo va a esa columna). En el CH real, la columna A
     de `Registrados Fatiga` lleva por encabezado una frase con «dispositivo»: se quedaba con la nota de «Dispositivo», que no habla de
     ella, y la columna «Dispositivo» quedaba sin nota. Con la nota de la hoja en A1 (caso de arriba), eso además se veía ahí. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const frase = 'Al registrarse y al abrir la app, manda el perfil + dispositivo a la hoja';
  const corre = gs => { const env = GS.crearEntorno({ 'Registrados Fatiga': [[frase, 'Fecha y hora', 'Nombre', 'Cedula', 'Cargo', 'Dispositivo']] });
    GS.cargarGs(gs, env, ['documentarCH']).documentarCH(); return env.__libro.getSheetByName('Registrados Fatiga'); };
  const reg = corre(CTX.gs), a1 = reg.__notaDe(1, 1) || '';
  PRUEBAS.cierto(/Información técnica del celular/.test(reg.__notaDe(1, 6) || ''), '🔒 «Dispositivo» recibe su nota');
  PRUEBAS.cierto(/^Qué es:/.test(a1) && a1.indexOf('— Columna') < 0, '🔒 y A1 lleva sólo la de la hoja');
  PRUEBAS.cierto(/llave de todo/.test(reg.__notaDe(1, 4) || ''), 'control · «Cedula» sin tilde sigue recibiendo la de «Cédula»');
  const linea = '                   : exactas[k] ? -1\n', i = CTX.gs.indexOf(linea);
  PRUEBAS.cierto(i >= 0 && CTX.gs.indexOf(linea, i + 1) < 0, 'guarda: la línea del arreglo está, y una sola vez');
  if (i < 0) return;
  const sin = corre(CTX.gs.slice(0, i) + CTX.gs.slice(i + linea.length));
  PRUEBAS.cierto(/Información técnica del celular/.test(sin.__notaDe(1, 1) || '') && !sin.__notaDe(1, 6),
    '⚠️ discriminador · sin la línea, A1 se lleva la nota de «Dispositivo» y ésta queda sin nota');
});
