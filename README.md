# Sala Neón

Una sala recreativa retro en 3D que funciona en el navegador. Cada máquina es un juego: haz clic en una, la cámara se acerca y empiezas a jugar.

Las pantallas de la sala no son vídeos. Cada máquina ejecuta su propio juego con un piloto automático, con la misma lógica que usa la partida real.

## Juegos

| Juego | De qué va |
| --- | --- |
| **Pinball Nova** | Una mesa completa en 3D: rampas, bumpers, misiones, multiplicadores, multibola y jackpots |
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
- **Canvas 2D** para los juegos y física propia para el pinball, sin motores
- **Web Audio** para los efectos, sintetizados por código
- **Zustand** para el estado, **Vite** para compilar y **Vitest** para las pruebas

Modelos, texturas y sonidos se generan por código. No hay imágenes ni archivos de audio.

## Cómo está organizado

```
src/
  config/   nombre y descripción del sitio
  core/     navegación, Canvas 3D único, calidad, ajustes y guardado
  engine/   contrato de los juegos, mandos, sonido y utilidades de dibujo
  games/    los juegos y el registro que los reúne
    duel/   lucha: golpes, luchadores, IA, poses y escenarios
    racer/  coches: circuito, física, tráfico y dibujo
    pinball/ plano de la mesa, física, reglamento y marcador
  zones/    registro de zonas y una carpeta por zona
    map/    mapa del centro comercial, desde el que se entra a todo
    arcade/ Sala Neón: sala 3D (room/), menú y partidas (ui/)
    bedroom/ mi habitación: muebles, luces y objetos interactivos
      computer/ el ordenador: escritorio, ventanas y programas
      derek/ mi gato: comportamiento, recorridos, posturas, modelo y voz
    upcoming/ edificios de las zonas que aún no abren
tests/      pruebas de la lógica, en Node
e2e/        pruebas en un navegador real
```

Algunas decisiones:

- **Zonas independientes.** Cada zona se descarga al entrar y libera su memoria gráfica al salir. Solo hay un Canvas 3D.
- **Un edificio, un dibujo.** Cada edificio del mapa une sus piezas en una sola geometría con el color en los vértices. El mapa entero son unas 40 llamadas de dibujo.
- **Luces que no se desmontan.** Al apagar una lámpara solo baja su intensidad: quitarla obligaría a recompilar los materiales y daría un tirón.
- **Un ordenador de HTML.** El escritorio no es una textura: es React colocado justo sobre el cristal del monitor 3D, así que se usa con teclado y lector de pantalla, y funciona aunque falle el 3D. Mover, estirar o apilar ventanas son funciones puras sobre un estado, probadas en Node.
- **Proyectos con datos reales y sin claves a la vista.** Cada publicación, y una tarea diaria, piden a GitHub los datos públicos y los guardan en un JSON junto a la web. La clave es la temporal de GitHub Actions y no sale de ahí. Si GitHub falla se publica con los últimos datos buenos; si envejecen, la web lo dice y deja actualizarlos desde el navegador.
- **Un gato que decide solo.** El comportamiento de Derek es una máquina de estados sin nada de 3D: recibe tiempo, caricias y luces, y se le lee el estado. Las pruebas simulan una hora de su vida y comprueban que no atraviesa ningún mueble.
- **Esculpido por código.** El cuerpo de Derek se genera con funciones de distancia y se anima con un esqueleto. Las posturas solo dicen dónde van cadera, cabeza y patas; codos y rodillas se calculan.
- **Direcciones con almohadilla.** `#/sala-neon/pinball` se puede compartir y recargar en GitHub Pages sin configurar nada.
- **La lógica no conoce React ni el DOM.** Cada juego cumple la interfaz `Game` (`update`, `draw`, `autopilot`), y por eso se puede probar en Node y pintar igual en la partida y en la máquina 3D.
- **Paso fijo de 1/60 s.** El juego va a la misma velocidad en monitores de 60 y de 144 Hz.
- **Azar inyectado.** Las pruebas usan un generador con semilla y siempre dan el mismo resultado.
- **Esqueleto en lugar de sprites.** Los luchadores se dibujan a partir de ángulos: unas pocas poses clave se mezclan en cada fotograma.
- **Rivales que no hacen trampas.** La IA de Duelo Neón solo mira lo que se ve en pantalla y reacciona con una probabilidad que sube en cada combate.
- **Carretera proyectada tramo a tramo.** Ruta Neón calcula la perspectiva de curvas y cuestas sobre Canvas 2D, como las recreativas de los ochenta.
- **Un pinball con medidas reales.** La mesa está en pulgadas, con 6,5° de caída, bola de acero y palas que transmiten su giro: se puede parar la bola y apuntar. La física avanza 960 veces por segundo para que nada atraviese una pared.
- **Reglas separadas de la física.** El reglamento del pinball solo recibe lo que la bola ha tocado, y se prueba sin simular nada.
- **Bola cromada barata.** Un shader calcula qué punto de la mesa refleja cada píxel, en lugar de volver a dibujar la escena para cada bola.
- **Calidad adaptable.** Si el equipo va justo, la sala quita los reflejos y baja la resolución. Durante la partida la escena 3D se detiene, salvo en el pinball, que se juega sobre el propio mueble.

### Añadir un juego

1. Crea una clase que implemente `Game` en `src/games/`.
2. Regístrala en `src/games/registry.ts`.
3. Asígnale una máquina en `src/zones/arcade/room/layout.ts`.

### Añadir una zona

1. Crea su carpeta en `src/zones/` con tres componentes: `Scene` (3D), `Interface` (HTML) y `Building`, su edificio en el mapa.
2. Regístrala en `src/zones/registry.ts` con su parcela. El mapa, la lista y la dirección salen de ahí.

Con `status: 'soon'` basta el edificio: aparece como «Próximamente». Las pruebas avisan si dos edificios se pisan.

Las texturas y geometrías creadas fuera de JSX se piden con `useDisposable`, que las libera al salir.

### Añadir un objeto a la habitación

1. Haz su modelo en `src/zones/bedroom/models.tsx`.
2. Regístralo en `src/zones/bedroom/objects.ts` con lo que hace. El punto que lo señala, su cartel y su botón salen de ahí.

### Añadir un programa al ordenador

1. Crea su componente en `src/zones/bedroom/computer/programs/`.
2. Regístralo en `src/zones/bedroom/computer/registry.ts` con su icono y su tamaño. Se descarga al abrirlo y tiene dirección propia: `#/habitacion/ordenador/notas`.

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
