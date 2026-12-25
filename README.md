# Sala Neón

Una sala recreativa retro en 3D que funciona en el navegador. Cada máquina es un juego: haz clic en una, la cámara se acerca y empiezas a jugar.

Las pantallas de la sala no son vídeos. Cada máquina ejecuta su propio juego con un piloto automático, con la misma lógica que usa la partida real.

## Juegos

| Juego | De qué va |
| --- | --- |
| **Tragapilas** | Laberinto con cuatro robots, cada uno con su forma de perseguirte |
| **Culebrón** | La serpiente clásica, con cubos dorados que desaparecen |
| **Rompemuros** | Rompeladrillos con cápsulas de mejora y varios niveles |
| **Enjambre** | Naves enemigas en formación que se lanzan en picado |

Se juega con teclado (flechas o WASD, espacio, P y Esc) o con botones táctiles en el móvil. Los récords se guardan en el navegador.

## Tecnologías

- **TypeScript** en modo estricto y **React** para la interfaz
- **Three.js** con **React Three Fiber** para la sala
- **Canvas 2D** para los juegos, sin motor
- **Web Audio** para los efectos, sintetizados por código
- **Zustand** para el estado, **Vite** para compilar y **Vitest** para las pruebas

Modelos, texturas y sonidos se generan por código. No hay imágenes ni archivos de audio.

## Cómo está organizado

```
src/
  engine/   contrato de los juegos, mandos, sonido y utilidades de dibujo
  games/    un archivo por juego y el registro que los reúne
  room/     sala 3D: muebles, neones, texturas y cámara
  ui/       menú, pantalla de partida y mandos táctiles
tests/      pruebas de la lógica de los juegos
```

Algunas decisiones:

- **La lógica no conoce React ni el DOM.** Cada juego cumple la interfaz `Game` (`update`, `draw`, `autopilot`), y por eso se puede probar en Node y pintar igual en la partida y en la máquina 3D.
- **Paso fijo de 1/60 s.** El juego va a la misma velocidad en monitores de 60 y de 144 Hz.
- **Azar inyectado.** Las pruebas usan un generador con semilla y siempre dan el mismo resultado.
- **Calidad adaptable.** Si el equipo va justo, la sala quita los reflejos y baja la resolución. Durante la partida la escena 3D se detiene.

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
