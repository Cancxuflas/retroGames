# Un centro comercial en 3D, en el navegador

Un sitio que se explora: una **sala recreativa** con ocho juegos propios y **mi habitación**, con un ordenador que funciona, mis proyectos y mi gato Derek.

![Mapa del centro comercial junto al agua, con mi casa en un islote unida por un puente](docs/mapa.jpg)

**[Entrar](https://cancxuflas.github.io/SieteVidas/)** · [Ver mis proyectos](https://cancxuflas.github.io/SieteVidas/#/habitacion/ordenador/proyectos)

| | |
| --- | --- |
| ![Sala recreativa con las máquinas encendidas](docs/sala.jpg) | ![Partida de Pinball Nova](docs/pinball.jpg) |
| **Extra Life.** Las pantallas no son vídeos: cada máquina juega sola con la misma lógica que la partida real. | **Pinball Nova.** Una mesa en 3D con física y reglamento propios. |
| ![Combate de Duelo Neón](docs/duelo.jpg) | ![Habitación de noche con Derek en la alfombra](docs/habitacion.jpg) |
| **Duelo Neón.** Luchadores animados con un esqueleto, sin sprites. | **Mi habitación.** Luces que se encienden y un gato que decide solo qué hacer. |
| ![La pinza de La Zarpa con un peluche cogido](docs/zarpa.jpg) | ![Programa de proyectos en el ordenador](docs/proyectos.jpg) |
| **La Zarpa.** Máquina de gancho con peluches blandos. Los que ganas acaban en la habitación. | **El ordenador.** Ventanas, notas, récords y proyectos con datos de GitHub. |

## Juegos

| Juego | De qué va |
| --- | --- |
| **Pinball Nova** | Una mesa completa en 3D: rampas, bumpers, misiones, multiplicadores, multibola y jackpots |
| **La Zarpa** | Una máquina de gancho: cinco intentos, pinza que se balancea y motor que afloja. Los peluches ganados se quedan en la habitación y se mueven arrastrándolos |
| **Duelo Neón** | Lucha uno contra uno: cuatro luchadores, un jefe final, técnicas con combinaciones, combos y súper |
| **Ruta Neón** | Carreras por cinco paisajes con rivales, tráfico, derrapes, rebufo y turbo |
| **Tragapilas** | Laberinto con cuatro robots, cada uno con su forma de perseguirte |
| **Culebrón** | La serpiente clásica, con cubos dorados que desaparecen |
| **Rompemuros** | Rompeladrillos con cápsulas de mejora y varios niveles |
| **Enjambre** | Naves enemigas en formación que se lanzan en picado |

Se juega con teclado (flechas o WASD, espacio, J, K, L, P y Esc) o con botones táctiles en el móvil. Los récords se guardan en el navegador.

## Tecnologías

- **TypeScript** en modo estricto y **React** para la interfaz
- **Three.js** con **React Three Fiber** para la sala
- **Canvas 2D** para los juegos y física propia para el pinball y los peluches, sin motores
- **Web Audio** para los efectos, sintetizados por código
- **Zustand** para el estado, **Vite** para compilar y **Vitest** para las pruebas

Modelos, texturas y sonidos se generan por código. La web no carga imágenes ni archivos de audio; las capturas de `docs/` son solo para esta página, y `public/compartir.jpg`, para la tarjeta que sale al compartir el enlace.

## Arquitectura

```mermaid
flowchart TD
  URL["Dirección<br/>#/zona/sitio"] --> NAV["core/navigation"]
  NAV --> APP["App"]
  REG["zones/registry"] --> APP
  APP -->|"escena 3D"| STAGE["core/StageCanvas<br/>único Canvas"]
  APP -->|"HTML accesible"| UI["Interface de la zona"]
  STAGE --> SCENE["Scene de la zona<br/>se descarga al entrar"]
  SCENE <--> STORE["Estado de la zona<br/>Zustand"]
  UI <--> STORE
  subgraph logic["Lógica sin React ni navegador, probada en Node"]
    GAMES["games/<br/>ocho juegos"]
    TOY["plushes/<br/>peluches blandos"]
    CAT["derek/<br/>comportamiento"]
    WIN["computer/<br/>ventanas"]
  end
  SCENE --> GAMES
  UI --> GAMES
  SCENE --> CAT
  UI --> WIN
  GH["GitHub Actions<br/>a diario"] --> JSON["data/github.json"] --> UI
```

La dirección decide qué se ve. Cada zona aporta una escena 3D y una interfaz HTML que comparten estado y no saben nada de las demás zonas.

## Cómo está organizado

```
src/
  config/   nombre y dirección del sitio, proyectos y contacto
  achievements/ logros: cuáles hay, cómo se guardan y su anuncio
  core/     navegación, Canvas 3D único, calidad, ajustes y guardado
  engine/   contrato de los juegos, mandos, sonido y utilidades de dibujo
  games/    los juegos y el registro que los reúne
    duel/   lucha: golpes, luchadores, IA, poses y escenarios
    racer/  coches: circuito, física, tráfico y dibujo
    pinball/ plano de la mesa, física, reglamento y marcador
    claw/   máquina de gancho: medidas, pinza y partida
  plushes/  peluches: cuáles hay, física, escultura, tela y los ganados
  zones/    registro de zonas y una carpeta por zona
    map/    mapa del centro comercial, desde el que se entra a todo
    arcade/ Extra Life: sala 3D (room/), menú y partidas (ui/)
    bedroom/ mi habitación: muebles, luces y objetos interactivos
      computer/ el ordenador: escritorio, ventanas y programas
      toys/ los peluches ganados: dónde se apoyan y cómo se arrastran
      derek/ mi gato: comportamiento, recorridos, posturas, modelo y voz
    upcoming/ edificios de las zonas que aún no abren
tests/      pruebas de la lógica, en Node
e2e/        pruebas en un navegador real
```

Algunas decisiones:

- **Zonas independientes.** Cada zona se descarga al entrar y libera su memoria gráfica al salir. Solo hay un Canvas 3D.
- **Un edificio, un dibujo.** Cada edificio del mapa une sus piezas en una sola geometría con el color en los vértices. El mapa entero, con el agua, los barcos y la gente, son unas 46 llamadas de dibujo.
- **Luces que no se desmontan.** Al apagar una lámpara solo baja su intensidad: quitarla obligaría a recompilar los materiales y daría un tirón.
- **Un ordenador de HTML.** El escritorio no es una textura: es React colocado justo sobre el cristal del monitor 3D, así que se usa con teclado y lector de pantalla, y funciona aunque falle el 3D. Mover, estirar o apilar ventanas son funciones puras sobre un estado, probadas en Node.
- **Proyectos con datos reales y sin claves a la vista.** Cada publicación, y una tarea diaria, piden a GitHub los datos públicos y los guardan en un JSON junto a la web. La clave es la temporal de GitHub Actions y no sale de ahí. Si GitHub falla se publica con los últimos datos buenos; si envejecen, la web lo dice y deja actualizarlos desde el navegador.
- **Un gato que decide solo.** El comportamiento de Derek es una máquina de estados sin nada de 3D: recibe tiempo, caricias y luces, y se le lee el estado. Las pruebas simulan una hora de su vida y comprueban que no atraviesa ningún mueble.
- **Esculpido por código.** El cuerpo de Derek se genera con funciones de distancia y se anima con un esqueleto. Las posturas solo dicen dónde van cadera, cabeza y patas; codos y rodillas se calculan.
- **Direcciones con almohadilla.** `#/extra-life/pinball` se puede compartir y recargar en GitHub Pages sin configurar nada.
- **La lógica no conoce React ni el DOM.** Cada juego cumple la interfaz `Game` (`update`, `draw`, `autopilot`), y por eso se puede probar en Node y pintar igual en la partida y en la máquina 3D.
- **Paso fijo de 1/60 s.** El juego va a la misma velocidad en monitores de 60 y de 144 Hz.
- **Azar inyectado.** Las pruebas usan un generador con semilla y siempre dan el mismo resultado.
- **Esqueleto en lugar de sprites.** Los luchadores se dibujan a partir de ángulos: unas pocas poses clave se mezclan en cada fotograma.
- **Rivales que no hacen trampas.** La IA de Duelo Neón solo mira lo que se ve en pantalla y reacciona con una probabilidad que sube en cada combate.
- **Carretera proyectada tramo a tramo.** Ruta Neón calcula la perspectiva de curvas y cuestas sobre Canvas 2D, como las recreativas de los ochenta.
- **Un pinball con medidas reales.** La mesa está en pulgadas, con 6,5° de caída, bola de acero y palas que transmiten su giro: se puede parar la bola y apuntar. La física avanza 960 veces por segundo para que nada atraviese una pared.
- **Reglas separadas de la física.** El reglamento del pinball solo recibe lo que la bola ha tocado, y se prueba sin simular nada.
- **Bola cromada barata.** Un shader calcula qué punto de la mesa refleja cada píxel, en lugar de volver a dibujar la escena para cada bola.
- **Peluches blandos de verdad.** Cada uno es un puñado de bolas que tienden a volver a su forma, así que se aplastan, ruedan y se enganchan en los dedos. La pinza no decide si hay premio: tiene un motor flojo, rozamiento y tres dedos, y lo demás es física. Las pruebas comprueban que, apuntando bien, sale premio cerca de la mitad de las veces. La misma física los deja caer en la cama o en el escritorio, y se detiene cuando nadie se mueve.
- **Calidad adaptable.** Si el equipo va justo, la sala quita los reflejos y baja la resolución. Durante la partida la escena 3D se detiene, salvo en el pinball y La Zarpa, que se juegan sobre su propio mueble.

### Rendimiento

La sala recreativa era la zona más pesada. Medida en Chrome en mi equipo, con el procesador frenado a la cuarta parte:

| | Antes | Después |
| --- | --- | --- |
| Llamadas de dibujo por fotograma | 475 | 181 |
| Texturas subidas por fotograma | 3,8 | 1,1 |
| Fotogramas por segundo | 28 | 93 |

La Zarpa llegó después: con ella son unas 207 llamadas y entre 69 y 76 fotogramas por segundo en la misma prueba. De lejos usa esculturas más sencillas; las detalladas se hacen al acercarse.

- Las piezas quietas de cada máquina se unen en una sola geometría, con el color en los vértices.
- Las máquinas repintan su pantalla 14 veces por segundo; la que señalas, 30.
- El suelo no refleja el interior del pinball ni el de La Zarpa, que el mueble tapa.
- Los materiales de cada zona se compilan a la vez y en segundo plano, detrás del telón. El primer fotograma ya no los compila de uno en uno con la página parada.

### Accesibilidad

- Todo lo que se puede hacer en la escena 3D está también en botones HTML, con teclado y lector de pantalla.
- Sin WebGL se puede jugar y ver los proyectos; lo que se pierde es la escena.
- Con `prefers-reduced-motion` no hay viajes de cámara y Derek no se pasea.
- En pantallas táctiles hay mandos propios, en vertical y en apaisado.

### Añadir un juego

1. Crea una clase que implemente `Game` en `src/games/`.
2. Regístrala en `src/games/registry.ts`.
3. Asígnale una máquina en `src/zones/arcade/room/layout.ts`.

### Añadir un peluche

1. Descríbelo en `src/plushes/kinds.ts`: puntos, cuántos hay y las bolas de su cuerpo.
2. Esculpe su diseño en `src/plushes/sculpt.ts` con esas mismas medidas.

### Añadir una zona

1. Crea su carpeta en `src/zones/` con tres componentes: `Scene` (3D), `Interface` (HTML) y `Building`, su edificio en el mapa.
2. Regístrala en `src/zones/registry.ts` con su parcela: sitio, giro y altura del suelo. El mapa, la lista y la dirección salen de ahí.

Con `status: 'soon'` basta el edificio: aparece como «Próximamente». Las pruebas avisan si dos edificios se pisan.

Las texturas y geometrías creadas fuera de JSX se piden con `useDisposable`, que las libera al salir.

### Añadir un objeto a la habitación

1. Haz su modelo en `src/zones/bedroom/models.tsx`.
2. Regístralo en `src/zones/bedroom/objects.ts` con lo que hace. El punto que lo señala, su cartel y su botón salen de ahí.

### Añadir un programa al ordenador

1. Crea su componente en `src/zones/bedroom/computer/programs/`.
2. Regístralo en `src/zones/bedroom/computer/registry.ts` con su icono y su tamaño. Se descarga al abrirlo y tiene dirección propia: `#/habitacion/ordenador/notas`.

### Añadir un logro

1. Descríbelo en `src/achievements/list.ts`.
2. Llama a `unlock` donde se consiga. Los de las partidas se deciden en `src/zones/arcade/rewards.ts`.

### Cambiar los datos de contacto

Están en `src/config/contact.ts`. Solo debe ir ahí lo que pueda ver cualquiera.

### Enseñar un proyecto

Añádelo a `src/config/projects.ts` con el nombre de su repositorio. Los textos se escriben ahí; las fechas, los lenguajes y los enlaces salen de GitHub. Un repositorio que no esté en la lista no aparece. A partir de cuatro proyectos salen el buscador y el filtro por lenguaje.

## Desarrollo

```bash
npm install
npm run dev      # servidor local
npm test         # pruebas de la lógica
npm run build    # versión de producción en dist/
npm run github   # trae los datos de los proyectos desde GitHub
npm run test:e2e # pruebas en Chrome sobre dist/; compila antes
```
