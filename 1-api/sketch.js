// =====================================================================
// Examen · Código base 1 · UNA API QUE SE CONSULTA CADA CIERTO TIEMPO
//
// Para fuentes que entregan un valor cuando se les pide: clima, calidad
// del aire, sismos, indicadores económicos, sensores ciudadanos.
//
// Este código NO es un dashboard. Muestra el camino del dato:
//   leerCrudo()          el valor que llega de la API, o null si no hay
//   actualizarSenal()    lo calibra a 0–1 y lo suaviza; si no hay, no inventa
//   estadoFuente()       al día, dato viejo, esperando o sin datos
// Lo que se muestra, para quién y para qué, lo decide el equipo.
//
// Fuente de este ejemplo: temperatura actual en Santiago (Open-Meteo).
// fuentes.js se carga antes que este archivo (ver index.html).
// Tecla f: simula que la fuente se cae (solo con usarSimulada = true).
// =====================================================================

// -----------------------------------------
// CONFIGURACIÓN
// -----------------------------------------

let usarSimulada = false;   // true: valores inventados, sin internet

let direccion =
  "https://api.open-meteo.com/v1/forecast" +
  "?latitude=-33.45&longitude=-70.66" +
  "&current=temperature_2m";
let minutosEntrePedidos = 15;      // ¿cada cuánto cambia el dato de verdad?
let segundosViejo = 30 * 60;      // después de esto, el dato se considera viejo

let minimo = 0;      // calibración: el rango que MIDIERON, no el que suponen
let maximo = 35;
let suavidad = 0.1;

// -----------------------------------------
// ESTADO ENTRE CUADROS
// -----------------------------------------

let ultimo = null;   // lo último que llegó, en sus unidades (o null)
let senal = 0;       // entre 0 y 1, suavizada
let fallaSimulada = false;

// -----------------------------------------
// LA FUENTE
// -----------------------------------------

function leerCrudo() {
  if (usarSimulada) {
    if (fallaSimulada) {
      return null;
    }
    return 18 + 8 * noise(frameCount * 0.005);
  }
  let d = datosDe("clima");
  if (d === null) {
    return null;
  }
  return d.current.temperature_2m; // grados Celsius
}

function estadoFuente() {
  if (usarSimulada) {
    return fallaSimulada ? "simulada · sin datos" : "simulada";
  }
  let s = segundosSinDatos("clima");
  if (s === Infinity) {
    return millis() < 20000 ? "esperando la primera respuesta" : "sin datos: la fuente no responde";
  }
  if (s > segundosViejo) {
    return "dato viejo: hace " + round(s / 60) + " min";
  }
  return "al día";
}

// -----------------------------------------
// LA SEÑAL
// -----------------------------------------

function actualizarSenal() {
  ultimo = leerCrudo();
  if (ultimo === null) {
    return; // sin dato, la señal no se inventa
  }
  let s = map(ultimo, minimo, maximo, 0, 1);
  s = constrain(s, 0, 1);
  senal = lerp(senal, s, suavidad);
}

// -----------------------------------------
// LA PANTALLA (reemplácenla por la suya)
// -----------------------------------------

function dibujarSenal(x, y, ancho) {
  noStroke();
  fill(225);
  rect(x, y, ancho, 24);
  if (ultimo === null) {
    fill(150);
    text("sin dato", x + 8, y + 17);
    return;
  }
  fill(46, 196, 230);
  rect(x, y, ancho * senal, 24);
  fill(20);
  text(nf(ultimo, 1, 1) + " °C", x + ancho + 12, y + 17);
}

function dibujarEstado(x, y) {
  fill(90);
  noStroke();
  text("clima · " + estadoFuente(), x, y);
}

// -----------------------------------------
// P5
// -----------------------------------------

function setup() {
  createCanvas(640, 360);
  textSize(15);
  if (!usarSimulada) {
    cargarFuente("clima", direccion, minutosEntrePedidos);
  }
}

function draw() {
  background(245, 243, 235);
  actualizarSenal();
  dibujarSenal(40, 140, 420);
  dibujarEstado(40, 320);
}

function keyPressed() {
  if (key === "f") {
    fallaSimulada = !fallaSimulada;
  }
}
