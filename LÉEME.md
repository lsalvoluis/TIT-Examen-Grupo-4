# Código base del examen

Tres puntos de partida, uno por tipo de fuente. Ninguno es un dashboard:
cada uno muestra el camino de un dato desde la fuente hasta una señal
entre 0 y 1, con su estado. Lo que se muestra, para quién y para qué lo
decide el equipo.

| Carpeta | Tipo de fuente | Ejemplo que trae |
| --- | --- | --- |
| `1-api` | Una API que se consulta cada cierto tiempo | Temperatura en Santiago (Open-Meteo) |
| `2-flujo` | Un flujo de eventos en tiempo real | Ediciones de Wikipedia hechas por personas |
| `3-camara` | La cámara analizada con ml5.js | Altura de la mano frente a la cámara |

## Las tres tienen la misma forma

    CONFIGURACIÓN        usarSimulada, dirección, mínimo, máximo, suavidad
    LA FUENTE            leerCrudo()       el valor en sus unidades, o null
                         estadoFuente()    al día, viejo, sin datos…
    LA SEÑAL             actualizarSenal() calibra a 0–1 y suaviza
    LA PANTALLA          dibujarSenal(), dibujarEstado()  → reemplácenlas
    P5                   setup(), draw(), keyPressed()

- `usarSimulada = true` reemplaza la fuente por valores inventados (o por el
  mouse, en la cámara). Así se puede trabajar sin red ni cámara.
- Con la fuente simulada, la tecla `f` simula una falla.
- `null` significa «no hay dato». Nunca se convierte en cero.

## Cómo combinar dos fuentes

El examen pide al menos dos fuentes. Para juntarlas:

1. Partan de una carpeta y copien desde la otra las secciones LA FUENTE y
   LA SEÑAL.
2. Cambien los nombres para que no choquen: `leerCrudo()` pasa a ser
   `leerTemperatura()` y `leerEdiciones()`, `senal` pasa a ser
   `senalTemperatura` y `senalEdiciones`, y lo mismo con `ultimo`,
   `minimo`, `maximo` y `estadoFuente()`.
3. En `index.html`, carguen todo lo que usan: `fuentes.js` siempre, y
   `ml5.js` si usan la cámara. Ambos van antes de `sketch.js`.

## fuentes.js

Es la pieza que hace los pedidos a internet. No hay que leerla ni
modificarla. Está copiada en cada carpeta para que cada una funcione sola.

    cargarFuente(nombre, direccion, minutos)   pide datos cada cierto tiempo
    conectarFlujo(nombre, direccion, mensaje)  recibe eventos en tiempo real
    datosDe(nombre)                            la última respuesta (o null)
    segundosSinDatos(nombre)                   antigüedad del último dato
    eventosDe(nombre)                          los últimos eventos de un flujo
    cuantosEventos(nombre, segundos)           eventos en los últimos segundos

## Pruebas

Las tres carpetas se probaron en editor.p5js.org, con la fuente real y con la simulada, 
y con la falla simulada. La cámara se probó sin permiso (muestra «sin cámara»), pero no
con una mano real frente a la cámara: conviene probarla antes de entregarla.
