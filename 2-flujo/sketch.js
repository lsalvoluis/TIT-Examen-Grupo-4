// =====================================================================
// Examen · Código base 2 · UN FLUJO DE EVENTOS EN TIEMPO REAL
//
// Para fuentes que envían un evento cada vez que algo pasa, sin que se
// les pida: ediciones de Wikipedia, publicaciones, transacciones.
// Llegan decenas por segundo: nadie puede leerlos uno a uno, así que el
// programa los CUENTA, los FILTRA o los RESUME.
//
// Este código NO es un dashboard. Muestra el camino del dato:
//   leerCrudo()          cuántos eventos que cumplen una condición
//                        llegaron en la ventana de tiempo, o null
//   actualizarSenal()    lo calibra a 0–1 y lo suaviza
//   estadoFuente()       conectando, al día, flujo detenido
// Lo que se muestra, para quién y para qué, lo decide el equipo.
//
// Fuente de este ejemplo: ediciones de Wikipedia en todo el mundo
// (Wikimedia EventStreams). Se cuentan solo las hechas por personas.
// fuentes.js se carga antes que este archivo (ver index.html).
// Tecla f: simula que el flujo se detiene (solo con usarSimulada = true).
// =====================================================================

// -----------------------------------------
// CONFIGURACIÓN
// -----------------------------------------

let usarSimulada = false;   // true: eventos inventados, sin internet

let direccion = "https://stream.wikimedia.org/v2/stream/recentchange";
let ventana = 10;           // segundos que se cuentan hacia atrás
let segundosDetenido = 10;  // sin eventos por más de esto, el flujo se considera detenido

let minimo = 0;      // calibración: eventos por ventana que MIDIERON
let maximo = 400;
let suavidad = 0.05;

// -----------------------------------------
// ESTADO ENTRE CUADROS
// -----------------------------------------

let ultimo = null;   // eventos contados en la ventana (o null)
let senal = 0;       // entre 0 y 1, suavizada
let fallaSimulada = false;

// -----------------------------------------
// LA FUENTE
// -----------------------------------------

// ¿Este evento cuenta? Aquí va la condición del equipo.
// Cada evento de Wikipedia trae, entre otros: .wiki ("eswiki", "enwiki"…),
// .title (el artículo), .bot (true o false), .type ("edit", "new"…).
function cuenta(evento) {
  return evento.bot === false;
}

function leerCrudo() {
  if (usarSimulada) {
    if (fallaSimulada) {
      return null;
    }
    return round(100 + 60 * noise(frameCount * 0.01));
  }
  if (segundosSinDatos("wiki") > segundosDetenido) {
    return null;
  }
  // Se recorren los eventos desde el más nuevo hacia atrás,
  // hasta salir de la ventana.
  let eventos = eventosDe("wiki");
  let desde = millis() - ventana * 1000;
  let total = 0;
  for (let i = eventos.length - 1; i >= 0; i--) {
    if (eventos[i].momento < desde) {
      break;
    }
    if (cuenta(eventos[i].datos)) {
      total++;
    }
  }
  return total;
}

function estadoFuente() {
  if (usarSimulada) {
    return fallaSimulada ? "simulado · detenido" : "simulado";
  }
  let s = segundosSinDatos("wiki");
  if (s === Infinity) {
    return millis() < 15000 ? "conectando" : "sin eventos: el flujo no responde";
  }
  if (s > segundosDetenido) {
    return "flujo detenido: último evento hace " + round(s) + " s";
  }
  return "al día · " + cuantosEventos("wiki", 1) + " eventos en el último segundo";
}

// -----------------------------------------
// LA SEÑAL
// -----------------------------------------

function actualizarSenal() {
  ultimo = leerCrudo();
  if (ultimo === null) {
    return;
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
  fill(237, 34, 93);
  rect(x, y, ancho * senal, 24);
  fill(20);
  text(ultimo + " en " + ventana + " s", x + ancho + 12, y + 17);
}

function dibujarEstado(x, y) {
  fill(90);
  noStroke();
  text("wiki · " + estadoFuente(), x, y);
}

// -----------------------------------------
// P5
// -----------------------------------------

function setup() {
  createCanvas(640, 360);
  textSize(15);
  if (!usarSimulada) {
    conectarFlujo("wiki", direccion);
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
