# PhotoSwipe

App de Android para limpiar la galería deslizando fotos: izquierda borra, derecha guarda.
Cada partida es un roguelike corto: superas la meta de puntos de la ronda, eliges una de tres
mejoras al azar y cada tercera ronda te enfrentas a uno de 20 jefes medievales en pixel art, cuya vida bajas
con cada foto que decides.

- **Galería: una foto por carta.** Los grupos (hasta 9 fotos por gesto) solo salen en la *Papelera*,
  donde se borran para siempre o se recuperan, y tocar una foto del grupo la salva.
- **Las parecidas, juntas.** Copias, ráfagas y tomas de la misma escena salen seguidas y con una tira
  para compararlas, pero cada una se decide por separado.
- **Revancha.** Si un jefe te gana, puedes repetirlo con las mismas fotos en el mismo orden. El precio: lo que
  borres desde ahí hasta el siguiente jefe se elimina para siempre, sin papelera (tras revisarlo y confirmarlo).
- **Jefes que estorban.** Algunos difuminan, tiñen, tapan o mueven un poco la foto; con el dedo encima se ve limpia (el enemigo no espera).
- **Reliquias con medida.** El mercader sale tras la primera ronda y la tercera, y después al vencer a cada jefe (cada 5 rondas).
- **La pelea se ve.** El monstruo, gigante, asoma sobre la foto y se lanza a zarpazos cuando ataca. Tu caballero
  tiene seis ataques animados: tajo, estocada, bola de fuego, fotazo, torbellino y rayo.
- **Yumi, la anunciadora gyaru.** Comenta en japonés, con subtítulo, los combos, golpes y momentos tensos, sin
  pisarse y callando con el botón de sonido. Son audios grabados de antemano (voz Leda de Gemini) que van dentro de
  la app: no usa IA ni conexión al jugar.
- **Música para ir al ritmo.** Rave en las rondas, nightcore contra los jefes y temas más tranquilos en la tienda
  (ocho pistas compuestas con Gemini, dentro de la app). Decidir
  justo en el pulso encadena «¡Al compás!» (hasta +30 % de puntos); ir a tu aire no penaliza. El botón de sonido
  alterna entre todo, sin música y silencio.
- **El juego se adapta a ti.** Si ganas una ronda sobrado y sin rasguños, los enemigos se enfurecen: aguantan
  más y atacan antes. Si sufres, aflojan.
- **Cada ronda es un combate.** Tienes corazones y el enemigo ataca cada pocos segundos: su contador no se
  reinicia al golpear. Decidir en menos de dos segundos y encadenar rachas pega más fuerte. Si no decides nada
  durante dos ataques, el juego se pausa.
- **Emboscadas.** Al borrar una foto puede salir de ella un rival: la app reconoce un perro, una planta, una
  persona, un coche… y lo convierte en un personaje en pixel art con los colores de la foto. El reconocedor
  va dentro de la app (`web/vision`) y funciona sin conexión.
- **La papelera es la de Android**, así que incluye lo que ya había antes de instalar la app.
- **Nada se borra al deslizar.** Las fotos se marcan, las repasas en una cuadrícula y Android pide
  confirmación antes de moverlas a su papelera (30 días para recuperarlas).
- **Guardar puntúa igual que borrar**, para que el juego no te empuje a tirar fotos buenas.
- **Sin permiso de Internet.** Las fotos no pueden salir del móvil.

## Instalar

Requiere Android 11 o posterior. En la pestaña *Actions* de GitHub, abre la última ejecución de
"APK de Android", descarga `PhotoSwipe-apk`, descomprime e instala `PhotoSwipe.apk`.
Es una compilación de depuración: cada una lleva una firma distinta, así que para actualizar hay
que desinstalar la anterior (se pierden récords y la lista de fotos ya vistas, no las fotos).

## Desarrollo

    npm start   # http://localhost:8080, con fotos de muestra o una carpeta en Chrome
    npm test    # reglas y simulación de equilibrio

| Archivo | Qué hace |
|---|---|
| `web/engine.js` | Reglas, mejoras, jefes y puntuación (sin DOM) |
| `web/photos.js` | Fuentes de fotos: Android, carpeta, muestra. También la Bola de cristal |
| `web/similar.js` | Huellas para encontrar fotos iguales o parecidas |
| `web/creature.js`, `web/creature-worker.js` | Qué hay en la foto y de qué colores |
| `web/beasts.js` | Los 18 rivales, con sus 9 posturas |
| `web/reveal.js` | Animación de la emboscada |
| `web/vision/` | Reconocedor sin conexión (se regenera con `tools/vision.sh`) |
| `web/fx.js` | Trituradora, chispas, sonido y vibración |
| `web/main.js` | Pantallas y gestos |
| `web/bosses.js` | Sprites del cronista, el mercader y los 20 jefes, dibujados por código |
| `web/scene.js` | Paisajes (aldea, bosque, castillo) e iconos |
| `android/` | Actividad nativa: WebView, MediaStore y papelera |

Para añadir una mejora, inclúyela en `UPGRADES` y úsala con `lv(run, 'id')` donde actúe; su icono va en `ICONS` de `scene.js`.
