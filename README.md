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
  engine/   contrato de los juegos, mandos, sonido y utilidades de dibujo
  games/    los juegos y el registro que los reúne
    duel/   lucha: golpes, luchadores, IA, poses y escenarios
    racer/  coches: circuito, física, tráfico y dibujo
    pinball/ plano de la mesa, física, reglamento y marcador
  room/     sala 3D: muebles, neones, texturas y cámara
    pinball/ mesa del pinball en 3D
  ui/       menú, pantalla de partida y mandos táctiles
tests/      pruebas de la lógica de los juegos
```

Algunas decisiones:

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
3. Asígnale una máquina en `src/room/layout.ts`.

## Desarrollo

```bash
npm install
npm run dev      # servidor local
npm test         # pruebas
npm run build    # versión de producción en dist/
```
