// =====================================================================
// Examen · Código base 3 · LA CÁMARA ANALIZADA CON ml5.js
//
// QUÉ HACE CON LA IMAGEN: la analiza cuadro a cuadro en este navegador
// para encontrar manos. QUÉ NO HACE: no guarda la imagen ni la envía a
// ningún lado. Si su sistema analiza personas, deben haber aceptado.
//
// Para usar la cámara como fuente: un modelo de ml5.js mira la imagen y
// entrega números (aquí, la posición de la mano). La cámara puede ser
// una de las dos fuentes del examen; la otra tiene que venir de internet.
//
// Este código NO es un dashboard. Muestra el camino del dato:
//   leerCrudo()          qué tan alta está la mano (en píxeles), o null
//   actualizarSenal()    lo calibra a 0–1 y lo suaviza
//   estadoFuente()       cargando, sin cámara, sin mano, al día
// Ojo: "no se ve ninguna mano" es un DATO, no una falla. "Sin cámara" sí
// es una falla. El programa tiene que distinguirlos.
//
// ml5.js y fuentes.js no se usan juntos aquí, pero se pueden combinar:
// carguen los dos en index.html, antes de sketch.js.
// Con usarSimulada = true, la mano es el mouse. Tecla f: simula que
// la cámara falla.
// =====================================================================

// -----------------------------------------
// CONFIGURACIÓN
// -----------------------------------------

let usarSimulada = false;   // true: el mouse hace de mano, sin cámara

let segundosSinCuadros = 3; // si el modelo no responde en este tiempo, algo falló

let minimo = 0;      // calibración: posición vertical que MIDIERON, en píxeles
let maximo = 360;
let suavidad = 0.2;

// -----------------------------------------
// ESTADO ENTRE CUADROS
// -----------------------------------------

let video;
let detectorManos;
let manos = [];            // lo último que entregó el modelo
let momentoManos = null;   // cuándo lo entregó (millis), o null si nunca
let ultimo = null;
let senal = 0;
let fallaSimulada = false;

// -----------------------------------------
// LA FUENTE
// -----------------------------------------

// ml5.js llama a esta función cada vez que termina de analizar un cuadro.
function recibirManos(resultado) {
  manos = resultado;
  momentoManos = millis();
}

function camaraFunciona() {
  if (usarSimulada) {
    return !fallaSimulada;
  }
  return momentoManos !== null && millis() - momentoManos < segundosSinCuadros * 1000;
}

function leerCrudo() {
  if (!camaraFunciona()) {
    return null;
  }
  if (usarSimulada) {
    return height - mouseY;
  }
  if (manos.length === 0) {
    return null; // la cámara funciona, pero no hay ninguna mano
  }
  // El punto 0 de cada mano es la muñeca. y crece hacia abajo,
  // así que se invierte: más arriba en la imagen, mayor el valor.
  let muneca = manos[0].keypoints[0];
  return height - muneca.y;
}

function estadoFuente() {
  if (usarSimulada) {
    return fallaSimulada ? "simulada · sin cámara" : "simulada (mouse)";
  }
  if (momentoManos === null) {
    return millis() < 15000 ? "cargando cámara y modelo" : "sin cámara: revisen el permiso del navegador";
  }
  if (!camaraFunciona()) {
    return "sin cámara: el modelo dejó de responder";
  }
  if (manos.length === 0) {
    return "al día · no se ve ninguna mano";
  }
  return "al día · manos: " + manos.length;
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

function dibujarVideo() {
  if (usarSimulada || !camaraFunciona()) {
    return;
  }
  // La imagen se dibuja como espejo, que es como la gente espera verse.
  push();
  translate(width, 0);
  scale(-1, 1);
  tint(255, 70);
  image(video, 0, 0, width, height);
  pop();
}

function dibujarSenal(x, y, alto) {
  noStroke();
  fill(225);
  rect(x, y, 24, alto);
  if (ultimo === null) {
    return;
  }
  fill(46, 196, 230);
  rect(x, y + alto * (1 - senal), 24, alto * senal);
}

function dibujarEstado(x, y) {
  fill(90);
  noStroke();
  text("cámara · " + estadoFuente(), x, y);
}

// -----------------------------------------
// P5
// -----------------------------------------

function preload() {
  if (!usarSimulada) {
    detectorManos = ml5.handPose();
  }
}

function setup() {
  createCanvas(640, 360);
  textSize(15);
  if (!usarSimulada) {
    video = createCapture(VIDEO);
    video.size(640, 360);
    video.hide();
    detectorManos.detectStart(video, recibirManos);
  }
}

function draw() {
  background(245, 243, 235);
  actualizarSenal();
  dibujarVideo();
  dibujarSenal(40, 40, 260);
  dibujarEstado(40, 330);
}

function keyPressed() {
  if (key === "f") {
    fallaSimulada = !fallaSimulada;
  }
}
