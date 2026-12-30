
PRUEBAS.grupo('Y5 · quién no estaba de guardia');

/* P183 · el IDC de Dirección con cuatro personas por el camino real (`onDashData` → `renderHseqIdc`):
   dos con dato, dos sin dato, y una de las dos sin dato ausente hoy (si `conAusencia`). */
function y5Idc(conAusencia){
  const hoy = todayStr();
  const reg = n => ({ persona: n, empresa: 'Consorcio HELITEC', departamento: 'Operaciones', cargo: 'Piloto', fecha: hoy, kss: 5 });
  onDashData({ ok: true, rol: 'supervisor', vista: 'hseq', referencia: {}, metricas: [],
    registros: ['Ana Uno', 'Beto Dos', 'Caro Tres', 'Dani Cuatro'].map(reg), comentarios: [], pvt: [],
    aptitud: [{ nombre: 'Ana Uno', auto: 'ok', n: 1 }, { nombre: 'Beto Dos', auto: 'ok', n: 1 }, { nombre: 'Caro Tres', auto: 'sin', n: 0 }, { nombre: 'Dani Cuatro', auto: 'sin', n: 0 }],   // la forma que manda el servidor (`aptAutoServer`): `auto`, no `estado`
    /* K17 · el IDC tiene piso de anonimato (`anonN`, `hseqIdcCuenta`): con dos personas con datos y el de siempre (5), el reparto por
       estado no se muestra. Lo que cuidan estos casos es la cuenta del reparto y de la cobertura, no el piso (que mide
       `p442-inicio-direccion.js`, caso 13): la empresa lo baja a 2, como lo manda el servidor en su configuración (`d.config`). */
    config: { anonN: 2 }, marca: null, duty: null, turnos: [], nominaTotal: 0, nominaSinDato: [],
    ausencias: conAusencia ? { ['n:' + ausNombreClave('Caro Tres') + '|' + hoy]: 'franco' } : {}
  }, 'Consorcio HELITEC', { action: 'supervisor', usuario: 'helitec', empresa: 'helitec', pass: 'x', dispositivoId: 'y5' }, 'hseq');
  const cont = document.createElement('div'); cont.innerHTML = renderHseqIdc(DASH.registros);
  const filas = [...cont.querySelectorAll('.hs-row')].filter(r => r.querySelector('.hs-v')).map(r => ({ k: r.querySelector('.hs-k').textContent, n: Number(r.querySelector('.hs-v').textContent), pct: r.querySelector('.hs-pct').textContent }));
  return { html: cont.innerHTML, texto: cont.textContent, filas };
}

/* ⚠️ EL PEDIDO ERA "quién está de guardia y quién no". SE IMPLEMENTÓ AL REVÉS, y la inversión es la
   decisión de diseño de todo el bloque.
   Declarar la GUARDIA obliga a cargar a las 47 personas todos los días. Un dato que hay que
   mantener a diario se degrada —en este mismo CH hay precedentes— y se degrada hacia el lado
   cómodo: nadie carga, todo el mundo figura sin guardia, y de golpe "a nadie le tocaba reportar".
   Declarar la AUSENCIA es la misma información con el trabajo invertido: son dos o tres por semana.
   Y el default queda seguro POR CONSTRUCCIÓN, que es lo que el plan exigía. */

function y5Con(idx, fn){
  const prev = (typeof DASH !== 'undefined') ? DASH : null;
  try { DASH = Object.assign({}, prev || {}, { ausencias: idx }); return fn(); }
  finally { DASH = prev; }
}

PRUEBAS.caso('⚠️ SIN NINGUNA AUSENCIA CARGADA, no cambia un solo número', () => {
  /* EL REQUISITO DEL PLAN, textual: "el default tiene que ser sí se le muestra. Con el default
     invertido, el día que se publique todos los que hoy reportan dejan de ver sus tests."
     Con el índice vacío —que es como llega hasta que alguien marque algo— nadie es ausente. */
  const ced = 'V-12345678';
  PRUEBAS.falso(y5Con(null, () => ausenteEse(ced, '2026-09-01')), 'sin índice, nadie está ausente');
  PRUEBAS.falso(y5Con({}, () => ausenteEse(ced, '2026-09-01')), 'con índice vacío, tampoco');
  PRUEBAS.falso(y5Con({}, () => ausenteHoy({ cedula: ced })), 'ni preguntando por hoy');
});

PRUEBAS.caso('⚠️ y el caso DISCRIMINA: con la ausencia cargada, sí la reconoce', () => {
  /* Sin esto, el caso de arriba pasaría igual si `ausenteEse` devolviera false siempre — o sea si
     toda la función fuera decorativa. */
  const idx = { '12345678|2026-09-01': 'vacaciones' };
  PRUEBAS.cierto(y5Con(idx, () => ausenteEse('V-12.345.678', '2026-09-01')),
    '⚠️ la cédula se compara sólo por sus dígitos: "V-12.345.678" y "12345678" son la misma persona');
  PRUEBAS.falso(y5Con(idx, () => ausenteEse('V-12345678', '2026-09-02')),
    'pero al día siguiente ya no: la ausencia es de un día concreto');
  PRUEBAS.falso(y5Con(idx, () => ausenteEse('V-99999999', '2026-09-01')),
    'y es de esa persona, no de cualquiera');
});

PRUEBAS.caso('⚠️ una ausencia NO le esconde la app a nadie', () => {
  /* El riesgo que el plan marca como el más alto. Alguien de franco puede querer registrar igual, y
     esconderle la app porque una planilla dice que hoy no trabaja sería el error caro.
     Lo único que cambia una ausencia es cómo se CUENTA a esa persona en los porcentajes. */
  /* P183 · antes buscaba `ausenteEse|ausenteHoy` en el cuerpo de tres funciones. Ahora se marca a
     la PROPIA persona como ausente hoy —en el panel, que es el único lugar donde existe la
     ausencia— y se pinta su inicio: tiene que verse igual que sin la ausencia, con sus botones del
     ciclo y sus tests. Lo único que cambia una ausencia es cómo se la cuenta en un porcentaje. */
  const prevLS = Object.assign({}, localStorage), prevDash = DASH;
  try {
    CTX.resetear({ nombre: 'Ana Prueba', cedula: '12345678', esPiloto: true });
    const pintar = () => { renderSections(); renderInicio(); const s = document.getElementById('sections'); return { secciones: s ? s.children.length : -1, botones: document.querySelectorAll('#sections a, #sections button').length, texto: (s ? s.textContent : '').length }; };
    DASH = null;
    const sin = pintar();
    DASH = { vista: 'supervisor', ausencias: { ['12345678|' + todayStr()]: 'franco', ['n:' + ausNombreClave('Ana Prueba') + '|' + todayStr()]: 'franco' } };
    PRUEBAS.cierto(ausenteHoy({ cedula: '12345678', nombre: 'Ana Prueba' }), 'guarda: para el panel, Ana está ausente hoy');
    const con = pintar();
    PRUEBAS.cierto(sin.secciones > 0 && sin.botones > 0, 'guarda: el inicio tiene secciones y botones (' + sin.secciones + '/' + sin.botones + ')');
    PRUEBAS.igual(con, sin, '⚠️ con la ausencia puesta, el inicio de la persona es EXACTAMENTE el mismo: nadie le esconde la app a quien está de franco');
  } finally {
    DASH = prevDash;
    try { localStorage.clear(); Object.keys(prevLS).forEach(k => localStorage.setItem(k, prevLS[k])); } catch(e){}
  }
});

PRUEBAS.caso('⚠️ a quien no le tocaba sale del DENOMINADOR, no de la lista', () => {
  /* Sacarlos en silencio inflaría la cobertura sin que nadie pueda revisarlo, y una ausencia mal
     cargada se volvería invisible: nadie la corregiría nunca. Por eso se dice el número. */
  /* P183 · antes leía `String(renderHseqIdc)`. Ahora se pinta el IDC con cuatro personas (dos con
     dato, dos sin, una de ellas ausente hoy) y se lee lo que muestra. */
  const prevDash = DASH;
  try {
    const con = y5Idc(true), sin = y5Idc(false);
    PRUEBAS.cierto(con.texto.indexOf(t('hs_no_tocaba_1')) >= 0, '⚠️ dice cuántos no contaban: «' + t('hs_no_tocaba_1') + '»');
    PRUEBAS.cierto(/67\s*%/.test(con.texto), 'y la cobertura es 2 de 3 = 67%: la ausente salió del DENOMINADOR');
    PRUEBAS.cierto(/50\s*%/.test(sin.texto) && sin.texto.indexOf(t('hs_no_tocaba_1')) < 0, 'DISCRIMINADOR · sin la ausencia es 2 de 4 = 50% y no hay aviso');
  } finally { DASH = prevDash; }
});

PRUEBAS.caso('⚠️ el reparto por estado cuadra con el denominador de la cobertura', () => {
  /* Si el reparto se calculara sobre toda la nómina y la cobertura sobre los que cuentan, la suma
     de la tabla no daría con el número de arriba y el panel se contradiría solo — la clase de
     inconsistencia que hace que alguien deje de creerle a la pantalla entera. */
  /* P183 · antes leía `String(renderHseqIdc)`. Ahora se pinta el IDC y se suma la tabla de estados:
     tiene que dar lo mismo que el denominador de la cobertura (3 con la ausente afuera). */
  const prevDash = DASH;
  try {
    const con = y5Idc(true);
    const suma = con.filas.reduce((s, f) => s + f.n, 0);
    PRUEBAS.igual(suma, 3, '⚠️ el reparto por estado suma 3, los que cuentan — no 4 (' + JSON.stringify(con.filas) + ')');
    const sinDato = con.filas.find(f => f.k === t('est_sindato'));
    PRUEBAS.cierto(!!sinDato && sinDato.n === 1 && /33\s*%/.test(sinDato.pct), 'y «sin dato» es 1 de 3 (33%), no 2 de 4');
    const sin = y5Idc(false);
    PRUEBAS.igual(sin.filas.reduce((s, f) => s + f.n, 0), 4, 'DISCRIMINADOR · sin la ausencia, la tabla suma 4');
  } finally { DASH = prevDash; }
});

PRUEBAS.caso('los textos del bloque están en los dos idiomas (R14, R1)', () => {
  ['hs_no_tocaba'].forEach(k => { const v = t(k); PRUEBAS.cierto(!!v && v !== k, 'falta ' + k); });
  PRUEBAS.falso(/\b(estás|tenés|podés)\b/i.test(t('hs_no_tocaba')), 'español neutro (R1)');
});

PRUEBAS.grupo('Y5 · el servidor');

function y5Env(ausencias){
  const env = GS.crearEntorno({
    'Ausencias': [['IdAusencia','Empresa','Cedula','Persona','Desde','Hasta','Motivo','Estado','Marcada','MarcadaPor','Anulada','AnuladaPor']]
                 .concat(ausencias || []),
    'Accesos': [['Usuario','Pass','Rol','Empresas','PassMed','PassHseq'],
                ['Helitec','clave-sup','supervisor','Helitec','','']],
    'Nómina': [['Empresa','Nombre','Cedula','Departamento','Cargo'],['Helitec','Ana Suárez','V-111','Op','Piloto']],
  });
  const api = GS.cargarGs(CTX.gs, env, ['ausenciasDe','accionAusenciaGuardar','accionAusencias','ausMotivoValido']);
  api.filas = n => { const h = env.__libro.getSheetByName(n); return h ? h._datos : null; };
  return api;
}
const y5r = resp => JSON.parse(resp.getContent());

PRUEBAS.caso('⚠️ un rango de varios días cubre TODOS los días del medio', () => {
  /* Vacaciones del 1 al 5 tienen que cubrir el 3. Si sólo se guardara el rango sin expandirlo, cada
     consulta por un día suelto tendría que recorrerlo — y el 3 quedaría contando como "no reportó". */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const api = y5Env([['a1','Helitec','V-111','Ana Suárez','2026-09-01','2026-09-05','vacaciones','vigente','','','','']]);
  const idx = api.ausenciasDe('Helitec', '2026-08-25', '2026-09-10');
  ['2026-09-01','2026-09-03','2026-09-05'].forEach(d =>
    PRUEBAS.cierto(!!idx['111|' + d], '⚠️ el ' + d + ' tiene que estar cubierto'));
  PRUEBAS.falso(!!idx['111|2026-09-06'], 'y el día después del rango, no');
  PRUEBAS.falso(!!idx['111|2026-08-31'], 'ni el anterior');
});

PRUEBAS.caso('⚠️ una ausencia ANULADA deja de contar (R3: no se borra, se anula)', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const api = y5Env([['a1','Helitec','V-111','Ana Suárez','2026-09-01','2026-09-01','franco','anulada','','','2026-09-02','sup']]);
  PRUEBAS.falso(!!api.ausenciasDe('Helitec','2026-09-01','2026-09-01')['111|2026-09-01'],
    '⚠️ una anulada no puede seguir sacando a esa persona de la cobertura');
  const filas = api.filas('Ausencias');
  PRUEBAS.igual(filas.length, 2, 'y la fila SIGUE ahí: se anula, no se borra (R3)');
});

PRUEBAS.caso('⚠️ R2 · un motivo CLÍNICO se rechaza del lado del servidor', () => {
  /* Un supervisor puede marcar franco o vacaciones. NO puede marcar "reposo médico": eso es un dato
     de salud, y registrarlo acá lo pondría en una hoja que ve operaciones. Se valida en el servidor
     porque el cliente es público y cualquier validación de allá se puede saltear. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const api = y5Env([]);
  ['reposo medico','licencia medica','enfermedad','psiquiatrico'].forEach(m =>
    PRUEBAS.igual(api.ausMotivoValido(m), '', '⚠️ "' + m + '" no puede aceptarse: es dato de salud (R2)'));
  PRUEBAS.igual(api.ausMotivoValido('franco'), 'franco', 'los operativos sí');
  PRUEBAS.igual(api.ausMotivoValido('VACACIONES'), 'vacaciones', 'sin importar mayúsculas');

  const r = y5r(api.accionAusenciaGuardar({ usuario:'Helitec', pass:'clave-sup', dispositivoId:'d',
    id:'x1', cedula:'V-111', desde:'2026-09-01', motivo:'reposo medico' }));
  PRUEBAS.falso(r.ok, '⚠️ y la acción entera lo rechaza');
  PRUEBAS.igual(r.motivo, 'motivo_invalido', 'diciendo por qué');
});

PRUEBAS.caso('⚠️ marcar una ausencia EXIGE contraseña', () => {
  /* Cambia los números que se miran sobre una persona: no puede hacerlo cualquiera con la URL. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const api = y5Env([]);
  const sin = y5r(api.accionAusenciaGuardar({ empresa:'Helitec', id:'x1', cedula:'V-111',
    desde:'2026-09-01', motivo:'franco' }));
  PRUEBAS.falso(sin.ok, '⚠️ sin contraseña no se marca nada');
  const con = y5r(api.accionAusenciaGuardar({ usuario:'Helitec', pass:'clave-sup', dispositivoId:'d',
    id:'x1', cedula:'V-111', persona:'Ana Suárez', desde:'2026-09-01', motivo:'franco' }));
  PRUEBAS.cierto(con.ok, 'con contraseña sí');
});

PRUEBAS.caso('⚠️ un rango absurdo no cuelga el script', () => {
  /* Una fecha reinterpretada por Sheets, o un tipeo, puede dar un rango de años. Expandirlo día por
     día agotaría el tiempo de ejecución y tumbaría el panel entero para esa empresa. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const api = y5Env([['a1','Helitec','V-111','Ana','1990-01-01','2090-01-01','franco','vigente','','','','']]);
  const t0 = Date.now();
  const idx = api.ausenciasDe('Helitec', '2026-09-01', '2026-09-05');
  PRUEBAS.comoMucho(Date.now() - t0, 3000, '⚠️ tiene que cortar por el tope, no recorrer 100 años');
  PRUEBAS.comoMucho(Object.keys(idx).length, 401, 'y no devolver decenas de miles de claves');
});

PRUEBAS.caso('⚠️ no se anula la ausencia de otra empresa', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const api = y5Env([['a1','Cardón','V-999','Otra','2026-09-01','2026-09-01','franco','vigente','','','','']]);
  const r = y5r(api.accionAusenciaGuardar({ usuario:'Helitec', pass:'clave-sup', dispositivoId:'d',
    id:'a1', cedula:'V-999', anular:'1' }));
  PRUEBAS.falso(r.anulada, '⚠️ Helitec no puede anular una ausencia de Cardón');
  PRUEBAS.igual(String(api.filas('Ausencias')[1][7]), 'vigente', 'y la fila queda intacta');
});

PRUEBAS.grupo('Y5b · el interruptor en la nómina');

function y5bPintar(idx, gente){
  const prev = (typeof DASH !== 'undefined') ? DASH : null;
  const prevDatos = NOMLIST.datos, prevTotal = NOMLIST.total, prevCarg = NOMLIST.cargando;
  const ov = document.getElementById('nominaListOv');
  const tenia = ov && ov.classList.contains('show');
  DASH = { vista:'supervisor', params:{usuario:'Helitec',empresa:'Helitec',pass:'x'}, ausencias: idx, f:{} };
  NOMLIST.datos = gente; NOMLIST.total = gente.length; NOMLIST.registrados = gente.length; NOMLIST.cargando = false;
  if (ov) ov.classList.add('show');
  nominaListFiltrar();
  return { restaurar(){ DASH = prev; NOMLIST.datos = prevDatos; NOMLIST.total = prevTotal;
             NOMLIST.cargando = prevCarg; if (ov && !tenia) ov.classList.remove('show'); } };
}
const Y5B_GENTE = [
  { persona:'Ana Suárez',  cedula:'V-111', departamento:'Op', cargo:'Piloto', registrado:true },
  { persona:"Beto O'Hara", cedula:'V-222', departamento:'Op', cargo:'Piloto', registrado:true }
];

PRUEBAS.caso('⚠️ el interruptor está en la lista que el supervisor ya usa', () => {
  /* Una pantalla aparte para un dato que se toca dos veces por semana no se abre nunca — y un dato
     que nadie carga es PEOR que no tenerlo: los porcentajes quedan iguales pero uno cree que están
     corregidos. */
  const idx = {}; idx['111|' + todayStr()] = 'franco';
  const h = y5bPintar(idx, Y5B_GENTE);
  try {
    /* P174 · `:not(.nomlist-pass)` — la fila ahora tiene DOS botones (ausencia y reiniciar
       contraseña) y este caso mide el de ausencia. */
    const btns = [...document.querySelectorAll('.nomlist-aus:not(.nomlist-pass)')];
    PRUEBAS.igual(btns.length, 2, 'una por persona con cédula');
    PRUEBAS.cierto(btns[0].classList.contains('on'), '⚠️ la que está ausente hoy se ve distinta');
    PRUEBAS.falso(btns[1].classList.contains('on'), 'y la que no, no');
    PRUEBAS.igual(document.querySelectorAll('.nomlist-row.nomlist-ausente').length, 1,
      'y su fila entera queda marcada');
  } finally { h.restaurar(); }
});

PRUEBAS.caso('⚠️ un apóstrofo en el nombre no rompe la fila', () => {
  /* Ya pasó en este archivo: un nombre con comilla dentro de un `onclick` partía el HTML y dejaba
     basura en pantalla. Por eso la cédula y el nombre van por `data-`, no interpolados en el
     manejador. */
  const h = y5bPintar({}, Y5B_GENTE);
  try {
    const btns = [...document.querySelectorAll('.nomlist-aus:not(.nomlist-pass)')];   // P174 · el de ausencia
    PRUEBAS.igual(btns.length, 2, "⚠️ la fila de \"Beto O'Hara\" tiene que existir igual");
    PRUEBAS.cierto((btns[1].getAttribute('data-per') || '').indexOf("O'Hara") >= 0,
      'con su nombre entero en el atributo');
    btns.forEach(b => PRUEBAS.igual(b.getAttribute('onclick'), 'ausTocar(this)',
      '⚠️ y NADA interpolado dentro del onclick'));
  } finally { h.restaurar(); }
});

PRUEBAS.caso('⚠️ se toca con guantes: 44 px de alto', () => {
  const h = y5bPintar({}, Y5B_GENTE);
  try {
    [...document.querySelectorAll('.nomlist-aus')].forEach(b =>
      PRUEBAS.alMenos(Math.round(b.getBoundingClientRect().height), 44,
        'el mínimo para un dedo, y acá se usa en una pista con guantes'));
  } finally { h.restaurar(); }
});

PRUEBAS.caso('⚠️ si el guardado FALLA, la pantalla se revierte', () => {
  /* Se pinta antes de que conteste el servidor porque el supervisor marca a varios seguidos y
     esperar 3 s por cada uno lo haría abandonar. Pero si falla y el cambio quedara pintado, él
     creería que la ausencia está cargada y esa persona seguiría contando en el CH. */
  const prevFetch = window.fetchConReloj, prevOff = window.offHayConexion;
  const h = y5bPintar({}, Y5B_GENTE);
  try {
    window.offHayConexion = () => true;
    window.fetchConReloj = () => Promise.resolve({ json: () => Promise.resolve({ ok:false, error:'boom' }) });
    document.querySelector('.nomlist-aus').click();
    PRUEBAS.cierto(!!DASH.ausencias['111|' + todayStr()], 'se pinta al instante, sin esperar al servidor');
    return new Promise(res => setTimeout(() => {
      PRUEBAS.falso(!!DASH.ausencias['111|' + todayStr()],
        '⚠️ y al fallar se DESHACE: si quedara, el supervisor creería que está cargada y no lo está');
      window.fetchConReloj = prevFetch; window.offHayConexion = prevOff; h.restaurar(); res();
    }, 80));
  } catch(e){ window.fetchConReloj = prevFetch; window.offHayConexion = prevOff; h.restaurar(); throw e; }
});

PRUEBAS.caso('⚠️ sin conexión no se cambia nada ni se promete nada', () => {
  const prevOff = window.offHayConexion, prevFetch = window.fetchConReloj;
  const h = y5bPintar({}, Y5B_GENTE);
  let pidio = false;
  try {
    window.offHayConexion = () => false;
    window.fetchConReloj = () => { pidio = true; return Promise.resolve({ json:()=>Promise.resolve({ok:true}) }); };
    document.querySelector('.nomlist-aus').click();
    PRUEBAS.falso(pidio, 'no se intenta mandar');
    PRUEBAS.falso(!!DASH.ausencias['111|' + todayStr()],
      '⚠️ y no queda pintado como si se hubiera guardado');
  } finally { window.offHayConexion = prevOff; window.fetchConReloj = prevFetch; h.restaurar(); }
});

PRUEBAS.caso('⚠️ repintar la lista usa la función que pinta FILAS', () => {
  /* Lo encontré verificando en el navegador: `ausTocar` llamaba a `nominaListPintarDeptos`, que sólo
     rehace el desplegable de departamentos. El dato cambiaba y la fila se quedaba igual — el
     supervisor tocaba el botón y no pasaba nada visible. */
  /* P189 · la pintura vive en `ausPintar` (la usan el toque y la reversión de `ausEnviar`); se mide el
     conjunto y, mejor que el texto, el efecto: pintar con la lista puesta llama a Filtrar y no a PintarDeptos */
  const fuente = String(ausTocar) + String(ausPintar) + String(ausEnviar);
  PRUEBAS.falso(/nominaListPintarDeptos\(\)/.test(fuente),
    '⚠️ PintarDeptos NO repinta las filas: sólo el desplegable de departamentos');
  PRUEBAS.cierto(/nominaListFiltrar\(\)/.test(String(ausPintar)), 'tiene que ser Filtrar');
  PRUEBAS.cierto(/ausPintar\(/.test(String(ausTocar)) && /ausPintar\(/.test(String(ausEnviar)), 'y tanto el toque como la reversión pintan por ahí');
  const oF = window.nominaListFiltrar, oP = window.nominaListPintarDeptos; let f = 0, pd = 0;
  window.nominaListFiltrar = () => { f++; }; window.nominaListPintarDeptos = () => { pd++; };
  try { ausPintar({}, ['1|2026-01-01'], true); } finally { window.nominaListFiltrar = oF; window.nominaListPintarDeptos = oP; }
  PRUEBAS.cierto(f === 1 && pd === 0, 'medido: pintar llama a Filtrar (' + f + ') y no a PintarDeptos (' + pd + ')');
});

PRUEBAS.caso('los textos del interruptor están en los dos idiomas (R14)', () => {
  ['aus_marcar','aus_marcar_corto','aus_quitar','aus_no_guardia','aus_puesta','aus_quitada',
   'aus_sin_red','aus_error'].forEach(k => {
    const v = t(k); PRUEBAS.cierto(!!v && v !== k, 'falta ' + k);
  });
});

PRUEBAS.grupo('Y5c · la ausencia tiene que llegar a donde se descuenta');

/* ⚠️ EL DEFECTO QUE ESTO FIJA ESTUVO ENTREGADO Y EN VERDE. Medido el 2026-09-04, con discriminador:
   `ausenteHoy(p)` leía `p.cedula`, pero las personas del panel las arma `aptGente()` A PARTIR DE LOS
   REGISTROS, y los registros que manda el endpoint no llevan cédula — los compone con persona,
   empresa, departamento y cargo, y nada más. Así que recibía `undefined` y devolvía false SIEMPRE.
   Efecto: la ausencia se guardaba en el CH, se veía marcada en la lista de nómina, y la cobertura
   del IDC —el número entero por el que existe Y5— seguía castigando a quien estaba de vacaciones.
   Ninguna de las 6 pruebas de Y5 lo vio, porque todas le pasaban la cédula a mano. */

PRUEBAS.caso('⚠️ una persona SALIDA DE aptGente (sin cédula) se reconoce ausente', () => {
  const prev = DASH;
  try {
    DASH = { vista:'hseq', params:{}, f:{}, aptitud:null, ausencias:{} };
    const regs = [{ persona:'Ana Suárez', empresa:'Helitec', departamento:'Operaciones',
                    cargo:'Piloto', fecha: todayStr() }];
    const p = aptGente(regs)[0];
    PRUEBAS.falso('cedula' in p,
      'la persona del panel NO trae cédula — si algún día la trae, este caso sigue valiendo igual');
    PRUEBAS.falso(ausenteHoy(p), 'sin ausencia cargada, no está ausente (discriminador)');
    DASH.ausencias = { ['n:' + ausNombreClave('Ana Suárez') + '|' + todayStr()]: 'vacaciones' };
    PRUEBAS.cierto(ausenteHoy(p),
      '⚠️ con la ausencia cargada TIENE que reconocerla, o el descuento de la cobertura no ocurre');
  } finally { DASH = prev; }
});

PRUEBAS.caso('⚠️ y la vía por cédula sigue funcionando (la usa la lista de nómina)', () => {
  /* Las dos vías se usan de verdad: la nómina sí tiene cédula. Si el arreglo hubiera REEMPLAZADO
     una por otra en vez de sumarla, se rompía la pantalla desde la que se marca la ausencia. */
  const prev = DASH;
  try {
    DASH = { ausencias: { ['111|' + todayStr()]: 'vacaciones' } };
    PRUEBAS.cierto(ausenteHoy({ cedula:'V-1.1.1' }), 'por cédula, ignorando puntos y guiones');
    PRUEBAS.falso(ausenteHoy({ cedula:'V-222' }), 'y otra cédula no (discriminador)');
  } finally { DASH = prev; }
});

PRUEBAS.caso('⚠️ la clave por nombre del cliente y la del .gs son LA MISMA función', () => {
  /* El riesgo de tener dos normalizaciones: si se separan, los nombres con apóstrofo o punto dejan
     de matchear EN SILENCIO — la ausencia se guarda, se ve marcada, y no descuenta nada. Esta es la
     única prueba que cierra esa clase entera de bug, y por eso corre las dos implementaciones.
     ⚠️ NO se puede usar `dashNorm`: probado abajo, para un apóstrofo las dos dan distinto. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const api = GS.cargarGs(CTX.gs, GS.crearEntorno({}), ['norm']);
  const nombres = ["Luis O'Brien", 'J. Pérez', 'María  José  Núñez', 'ANA SUÁREZ ',
                   'Jean-Luc Picard', 'Ñandú Ibáñez', 'de la Cruz, Ana'];
  const distintos = nombres.filter(n => api.norm(n) !== ausNombreClave(n))
    .map(n => n + ': gs="' + api.norm(n) + '" cliente="' + ausNombreClave(n) + '"');
  PRUEBAS.igual(distintos, [], '⚠️ tienen que dar idéntico — ' + distintos.join(' · '));
  PRUEBAS.cierto(dashNorm("Luis O'Brien") !== ausNombreClave("Luis O'Brien"),
    'y `dashNorm` NO sirve para esto: deja la puntuación (por eso hay una función aparte)');
});

PRUEBAS.caso('⚠️ el servidor emite la clave por nombre además de la de cédula', () => {
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const api = y5Env([['a1','Helitec','V-111','Ana Suárez','2026-09-01','2026-09-01','vacaciones','vigente','','','','']]);
  const idx = api.ausenciasDe('Helitec', '2026-09-01', '2026-09-01');
  PRUEBAS.cierto(!!idx['111|2026-09-01'], 'la de cédula, como siempre');
  PRUEBAS.cierto(!!idx['n:ana suarez|2026-09-01'],
    '⚠️ y la de nombre, con prefijo `n:` para que no pueda chocar con una cédula');
  PRUEBAS.falso(!!idx['n:otra persona|2026-09-01'], 'y sólo esa (discriminador)');
});

PRUEBAS.caso('⚠️ una fila SIN cédula igual sirve por nombre, en vez de descartarse', () => {
  /* Antes la fila se salteaba entera si `cedulaNorm` daba vacío. En una nómina donde alguien no
     tiene la cédula cargada, marcarle una ausencia era una operación que no hacía nada. */
  if (!CTX.hayGs) { PRUEBAS.cierto(true, 'se saltea'); return; }
  const api = y5Env([['a2','Helitec','','Ana Suárez','2026-09-01','2026-09-01','franco','vigente','','','','']]);
  const idx = api.ausenciasDe('Helitec', '2026-09-01', '2026-09-01');
  PRUEBAS.cierto(!!idx['n:ana suarez|2026-09-01'], '⚠️ tiene que quedar indexada por nombre');
  PRUEBAS.falso(!!idx['|2026-09-01'], 'y NO puede quedar una clave con la cédula vacía');
});

PRUEBAS.caso('⚠️ QUITAR una ausencia la quita de las DOS vías, no de una sola', async () => {
  /* Encontrado en A4, y lo había introducido yo el mismo día al agregar la clave por nombre.
     `ausTocar` pintaba el cambio local usando SÓLO la clave de cédula. Al marcar, la lista de
     nómina se actualizaba (busca por cédula) y la cobertura del IDC no (busca por nombre): dos
     partes de la misma pantalla diciendo cosas distintas. Al quitar era peor — se borraba la de
     cédula y quedaba la de nombre, o sea que la persona seguía descontada de la cobertura después
     de que el supervisor le sacara la ausencia, sin nada en pantalla que lo delatara. */
  /* P183 · antes leía `String(ausTocar)`. Ahora se toca el botón con la red espiada: al MARCAR
     quedan las dos claves (cédula y nombre); al QUITAR se van las dos; y si el servidor falla, se
     revierten las dos (no queda media ausencia). */
  const oFetch = window.fetchConReloj, oOff = window.offHayConexion, oToast = window.showToast, prevDash = DASH;
  const hoy = todayStr(), kCed = '12345678|' + hoy, kNom = 'n:' + ausNombreClave('Ana Prueba') + '|' + hoy;
  const btn = document.createElement('button'); btn.setAttribute('data-ced', 'V-12345678'); btn.setAttribute('data-per', 'Ana Prueba');
  let responder = null;
  /* P189 · con el candado por persona, un toque con pedido en vuelo se ENCOLA: cada toque de este caso
     resuelve su pedido antes del siguiente, así los tres miden lo que siempre midieron (la pintura). */
  const tick = async () => { for (let i = 0; i < 10; i++) await null; };
  const oShowAccion = window.showToastAccion; window.showToastAccion = () => {};
  try {
    window.offHayConexion = () => true; window.showToast = () => {};
    window.fetchConReloj = () => new Promise(res => { responder = res; });
    DASH = { vista: 'supervisor', params: { usuario: 'helitec', empresa: 'Helitec' }, ausencias: {}, registros: [] };
    ausTocar(btn);
    PRUEBAS.cierto(DASH.ausencias[kCed] && DASH.ausencias[kNom], '⚠️ MARCAR pone las DOS claves (cédula y nombre): la nómina busca por una y la cobertura por la otra');
    PRUEBAS.cierto(ausenteHoy({ cedula: '12345678', nombre: 'Ana Prueba' }), 'y el panel la ve ausente');
    responder({ json: () => Promise.resolve({ ok: true }) }); await tick();
    /* ahora una ausencia que vino SÓLO por nombre (de otro dispositivo): quitar la quita entera */
    DASH.ausencias = { [kNom]: 'otro' };
    PRUEBAS.cierto(ausenteHoy({ cedula: '12345678', nombre: 'Ana Prueba' }), 'guarda: con la clave por nombre sola, el panel la ve ausente');
    ausTocar(btn);
    PRUEBAS.cierto(!DASH.ausencias[kCed] && !DASH.ausencias[kNom], '⚠️ QUITAR se lleva las DOS vías · antes quedaba la de nombre y la persona seguía descontada de la cobertura');
    responder({ json: () => Promise.resolve({ ok: true }) }); await tick();
    /* y si el servidor rechaza, se revierte entero */
    DASH.ausencias = {};
    ausTocar(btn);
    responder({ json: () => Promise.resolve({ ok: false, error: 'no' }) }); await tick();
    PRUEBAS.cierto(!DASH.ausencias[kCed] && !DASH.ausencias[kNom], 'si el servidor rechaza, se revierten las dos claves: no queda media ausencia puesta');
  } finally {
    window.fetchConReloj = oFetch; window.offHayConexion = oOff; window.showToast = oToast; window.showToastAccion = oShowAccion; DASH = prevDash;
  }
});
