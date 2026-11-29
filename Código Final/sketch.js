// =====================================================================
// Dashboard de Mejores Descuentos Steam (API + Flujo)
// =====================================================================

//El siguiente código mezcla el uso de una API (CheapShark) y un flujo de datos en tiempo real (WebSocket) para mostrar
//los mejores descuentos de juegos en Steam, ponderando tanto el porcentaje de descuento como la valoración del juego
//El código está dirigido a German Ahumada, hermano de Maximiliano, que es fan de los videojuegos y de Steam. 
// La idea es que pueda ver en tiempo real las mejores ofertas de juegos en Steam, con un enfoque en la calidad y el descuento
// de cada juego.

let direccionAPI = "https://www.cheapshark.com/api/1.0/deals?storeID=1&onSale=1&pageSize=60";
let direccionFlujo = "https://www.cheapshark.com/api/1.0/deals?storeID=1&onSale=1&sortBy=Recent&pageSize=60";

let juegosOrdenados = [];
let imagenes = {}; // Caché para no descargar las imágenes en cada frame
let totalOfertasFlujo = 0;
const MONEDAS = ["CLP", "USD", "EUR", "ARS", "BRL", "MXN"]; //monedas disponibles 
let monedaSeleccionada = "CLP";

// Paleta de colores oficial de Steam - Luis
const COLOR_FONDO = "#1b2838";
const COLOR_TARJETA = "#16202d";
const COLOR_TARJETA_HOVER = "#2a475e";
const COLOR_VERDE_DCTO = "#4c6b22";
const COLOR_TEXTO_VERDE = "#a4d007";
const COLOR_AZUL_STEAM = "#66c0f4";

//Las siguientes 3 constantes son para mostrar un mensaje de error si la API o el flujo no responden a tiempo
const COLOR_ERROR = "#e74c3c"; // Rojo alerta
let tiempoInicioCarga = 0;
const TIEMPO_MAXIMO_ESPERA = 4000; // 4 segundos en milisegundos

function setup() {
  createCanvas(1024, 680);
  textFont("sans-serif");
  
  // 1. Cargar API
  cargarFuente("steam", direccionAPI, 15);
  
 // 2. Monitoreo en vivo de ofertas más recientes (se refresca cada 5 segundos)
  cargarFuente("flujo_ofertas", direccionFlujo, 5);

  // Tasas de cambio con USD como base (actualización diaria)
  cargarFuente("monedas", "https://open.er-api.com/v6/latest/USD", 1440); // consulta cada 24h / api de tasas de cambio
  
  tiempoInicioCarga = millis(); // Inicia el temporizador para la carga de datos, principalmente para casos donde la API falla
}

// -----------------------------------------
// PROCESAMIENTO DE DATOS (API Y FLUJO)
// -----------------------------------------
//Procesa los datos de la API y devuelve un arreglo de objetos del juego, la IA nos ayudó a crear esta función filtrando datos
function leerCrudo() {
  let d = datosDe("steam");
  if (!Array.isArray(d)) return null;

  let candidatos = [];

  for (let item of d) {
    let descuento = Math.round(Number(item.savings));
    let precioOferta = Number(item.salePrice);
    let precioNormal = Number(item.normalPrice);

    if (!item.title || Number.isNaN(descuento) || descuento <= 0) {
      continue;
    }

    let idJuego = item.steamAppID || item.dealID;
    if (!idJuego || candidatos.some(j => j.id === idJuego)) {
      continue;
    }

    candidatos.push({
      id: idJuego,
      name: item.title,
      discount_percent: descuento,
      final_price: Number.isNaN(precioOferta) ? null : precioOferta,
      original_price: Number.isNaN(precioNormal) ? null : precioNormal,
      header_image: item.thumb || "",
      rating: Number(item.steamRatingPercent) || null
    });
  }

  return candidatos;
}

function calcularPuntaje(juego) { //Ponderación: 45% descuento, 55% valoración - Rena
  let dcto = juego.discount_percent || 0;
  let precioBase = Number.isFinite(juego.original_price) ? juego.original_price : 20;
  let valoracion = (juego.rating && juego.rating > 0)
    ? constrain(juego.rating, 0, 100)
    : constrain(map(precioBase, 5, 70, 40, 98), 40, 98);

  return (dcto * 0.45) + (valoracion * 0.55);
}

function actualizarSenal() {
  let crudo = leerCrudo();
  if (crudo !== null) {
    // Ordenar de mayor a menor puntaje
    juegosOrdenados = crudo.sort((a, b) => calcularPuntaje(b) - calcularPuntaje(a));
    
    // Precargar imágenes de los juegos visibles
    for (let i = 0; i < min(juegosOrdenados.length, 14); i++) {
      let j = juegosOrdenados[i];
      if (!imagenes[j.id] && j.header_image) {
        imagenes[j.id] = loadImage(j.header_image);
      }
    }
  }
  
 // Actualizar dato real de ofertas activas (sin simulación)
  let recientes = datosDe("flujo_ofertas");
  if (Array.isArray(recientes)) {
    // Unimos los IDs únicos de ambas consultas para tener el total real monitoreado
    let idsUnicos = new Set(juegosOrdenados.map(j => j.id));
    for (let item of recientes) {
      let id = item.steamAppID || item.dealID;
      if (id) idsUnicos.add(id);
    }
    totalOfertasFlujo = idsUnicos.size;
  } else {
    totalOfertasFlujo = juegosOrdenados.length;
  }
}

// -----------------------------------------
// INTERFAZ ESTILO STEAM
// -----------------------------------------

function dibujarEncabezado() {
  // Barra superior oscura
  fill("#171a21");
  noStroke();
  rect(0, 0, width, 70);
  
  // Título
  fill(255);
  textSize(22);
  textStyle(BOLD);
  text("STEAM · MEJORES DESCUENTOS PONDERADOS", 30, 42);
  textStyle(NORMAL);

  fill("#2a475e"); 
  rect(580, 15, 165, 40, 4);
  fill(COLOR_AZUL_STEAM);
  textSize(10);
  text("MONEDA", 592, 31);
  fill(255);
  textSize(14);
  text(monedaSeleccionada, 592, 48);
  
  // Badge de Flujo en la esquina superior derecha
  fill("#2a475e");
  rect(width - 260, 15, 230, 40, 4);
  
  // Indicador verde pulsante (en vivo)
  fill(COLOR_TEXTO_VERDE);
  circle(width - 242, 35, 8 + sin(frameCount * 0.1) * 2);
  
  fill(255);
  textSize(12);
  text("OFERTAS ACTIVAS (FLUJO)", width - 225, 31);
  fill(COLOR_AZUL_STEAM);
  textSize(15);
  textStyle(BOLD);
  text(totalOfertasFlujo + " juegos en oferta", width - 225, 48);
  textStyle(NORMAL);
}

function dibujarTarjetaGrande(juego, x, y, w, h, ranking) {
  let hover = mouseX > x && mouseX < x + w && mouseY > y && mouseY < y + h;
  fill(hover ? COLOR_TARJETA_HOVER : COLOR_TARJETA);
  noStroke();
  rect(x, y, w, h, 3);
  
  // Imagen del juego (proporción cápsula Steam)
  if (imagenes[juego.id]) {
    image(imagenes[juego.id], x, y, 205, h);
  } else {
    fill("#0f1922");
    rect(x, y, 205, h);
  }
  
  // Número de ranking y Título
  fill(COLOR_AZUL_STEAM);
  textSize(12);
  text("#" + ranking + " RECOMENDADO", x + 220, y + 24);
  
  fill(255);
  textSize(16);
  textStyle(BOLD);
  text(recortarTexto(juego.name, 26), x + 220, y + 48);
  textStyle(NORMAL);
  
  // Etiqueta verde de porcentaje (-35%)
  fill(COLOR_VERDE_DCTO);
  rect(x + w - 185, y + 28, 65, 40);
  fill(COLOR_TEXTO_VERDE);
  textSize(18);
  textStyle(BOLD);
  textAlign(CENTER, CENTER);
  text("-" + juego.discount_percent + "%", x + w - 152, y + 48);
  
  // Caja de precios (Original tachado + Final)
  fill("#0f1922");
  rect(x + w - 120, y + 28, 105, 40);
  textAlign(RIGHT, CENTER);
  
  let datosMonedas = datosDe("monedas");
  let pOrig = formatearPrecio(juego.original_price, monedaSeleccionada, datosMonedas);
  let pFinal = formatearPrecio(juego.final_price, monedaSeleccionada, datosMonedas);
  
  fill(130);
  textSize(11);
  textStyle(NORMAL);
  text(pOrig, x + w - 22, y + 40);
  // Línea de tachado
  stroke(130);
  line(x + w - 22 - textWidth(pOrig), y + 40, x + w - 22, y + 40);
  noStroke();
  
  fill(COLOR_TEXTO_VERDE);
  textSize(14);
  textStyle(BOLD);
  text(pFinal, x + w - 22, y + 57);
  
  // Reset alineación
  textAlign(LEFT, BASELINE);
  textStyle(NORMAL);
}

function dibujarTarjetaPequena(juego, x, y, w, h) {
  let hover = mouseX > x && mouseX < x + w && mouseY > y && mouseY < y + h;
  fill(hover ? COLOR_TARJETA_HOVER : COLOR_TARJETA);
  noStroke();
  rect(x, y, w, h, 3);
  
  // Imagen mini
  if (imagenes[juego.id]) {
    image(imagenes[juego.id], x, y, 110, h);
  }
  
  // Nombre
  fill(230);
  textSize(12);
  text(recortarTexto(juego.name, 19), x + 118, y + 24);
  
  // Descuento mini
  fill(COLOR_VERDE_DCTO);
  rect(x + 118, y + 32, 42, 20);
  fill(COLOR_TEXTO_VERDE);
  textSize(11);
  textStyle(BOLD);
  text("-" + juego.discount_percent + "%", x + 123, y + 46);
  
  // Precio final
  fill(255); 
  textStyle(NORMAL);
  text(formatearPrecio(juego.final_price, monedaSeleccionada, datosDe("monedas")), x + 168, y + 46);
}

// -----------------------------------------
// Basicamente aqui vamos a usar  funciones de apoyo(ej:formato clics recorte)para saber si los datos estan al dia 
// -----------------------------------------

//Las funciones formatearPrecio, mousePressed y recortarTexto son funciones de apoyo para formatear precios según la moneda
// seleccionada, cambiar la moneda al hacer clic y recortar textos largos respectivamente - Felipe
function formatearPrecio(valorUSD, moneda, datosMonedas) { // convierte un valor en USD a la moneda seleccionada 
  if (!Number.isFinite(valorUSD) || !datosMonedas || datosMonedas.result !== "success" || !datosMonedas.rates) {
    return "N/D";
  }

  let tasa = datosMonedas.rates[moneda];
  if (!Number.isFinite(tasa) || tasa <= 0) return "N/D";

  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: moneda
  }).format(valorUSD * tasa);
}

function mousePressed() {
  if (mouseX < 580 || mouseX > 745 || mouseY < 15 || mouseY > 55) return;
  let indiceMoneda = MONEDAS.indexOf(monedaSeleccionada);
  monedaSeleccionada = MONEDAS[(indiceMoneda + 1) % MONEDAS.length];
}

function recortarTexto(txt, maxCaracteres) {
  return txt.length > maxCaracteres ? txt.substring(0, maxCaracteres) + "..." : txt;
}

//La función verificarErrorDatos revisa si la API o el flujo de datos han fallado o tardado demasiado en responder
//y devuelve un mensaje de error adecuado, este apartado fue creado con IA - Luis
function verificarErrorDatos() {
  let d = datosDe("steam");
  let tiempoTranscurrido = millis() - tiempoInicioCarga;

  // Caso 1: La API respondió algo que no es un arreglo (ej. un objeto de error)
  if (d !== null && d !== undefined && !Array.isArray(d)) {
    return "Error: La API de CheapShark devolvió un formato inesperado.";
  }

  // Caso 2: La API respondió un arreglo vacío (sin ofertas o caída parcial)
  if (Array.isArray(d) && d.length === 0) {
    return "Error: No se encontraron ofertas activas en Steam.";
  }

  // Caso 3: Pasaron más de 8 segundos y siguen sin llegar datos
  if (juegosOrdenados.length === 0 && tiempoTranscurrido > TIEMPO_MAXIMO_ESPERA) {
    return "Error de conexión: No se pudo conectar con la API de Steam/CheapShark.";
  }

  return null; // Todo bien o aún dentro del tiempo normal de carga
}

//Función draw que crea el fondo, actualiza la señal de datos y dibuja las tarjetas de juegos y el encabezado - Luis
function draw() {
  background(COLOR_FONDO);
  actualizarSenal();
  
  dibujarEncabezado();
  //El siguiente bloque dibuja las tarjetas de los juegos tanto las grandes como las pequeñas, y también muestra mensajes de
  // error si la API falla o tarda demasiado en responder
  if (juegosOrdenados.length === 0) {
    let mensajeError = verificarErrorDatos();

    if (mensajeError) {
      // Caja de alerta en rojo
      fill("#3b1818");
      stroke(COLOR_ERROR);
      strokeWeight(1.5);
      rect(40, 115, 620, 65, 6);
      noStroke();

      // Texto de error en rojo
      fill(COLOR_ERROR);
      textSize(16);
      textStyle(BOLD);
      text("⚠ " + mensajeError, 58, 142);

      fill(220);
      textSize(13);
      textStyle(NORMAL);
      text("Verifica tu conexión a internet o si el servidor de CheapShark está caído.", 58, 164);
    } else {
      // Mensaje normal mientras aún está dentro de los primeros 8 segundos
      fill(COLOR_AZUL_STEAM);
      textSize(18);
      text("Cargando catálogo de Steam...", 40, 140);
    }
    return;
  }
  
  // Columna Izquierda: Top 5 Mejores Descuentos (Tarjetas Grandes)
  let top5 = juegosOrdenados.slice(0, 5);
  for (let i = 0; i < top5.length; i++) {
    dibujarTarjetaGrande(top5[i], 30, 100 + i * 110, 600, 96, i + 1);
  }
  
  // Columna Derecha: Otras Ofertas (Tarjetas Laterales Pequeñas)
  fill(255);
  textSize(14);
  textStyle(BOLD);
  text("MÁS OFERTAS DESTACADAS", 660, 90);
  textStyle(NORMAL);
  
  let laterales = juegosOrdenados.slice(5, 13);
  for (let i = 0; i < laterales.length; i++) {
    dibujarTarjetaPequena(laterales[i], 660, 100 + i * 68, 334, 60);
  }
//El siguiente bloque muestra la fecha de actualización de las tasas de cambio y el estado de la conexión a la API de monedas
//-Creado por Max
  let datosMonedas = datosDe("monedas"); // datos de tasas de cambio
  let estadoTasas = "Tasas de cambio: sin datos";
  if (datosMonedas && datosMonedas.result === "success" && datosMonedas.time_last_update_utc) {
    let fechaTasas = new Date(datosMonedas.time_last_update_utc);
    if (Number.isFinite(fechaTasas.getTime())) {
      estadoTasas = "Tasas actualizadas: " + fechaTasas.toLocaleString("es-CL", {
        timeZone: "UTC",
        dateStyle: "short",
        timeStyle: "short"
      }) + " UTC";
    }
  }
  fill(160);
  textSize(10);
  text(estadoTasas, 30, height - 12);
}