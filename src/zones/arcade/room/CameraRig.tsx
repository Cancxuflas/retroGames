import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Euler, MathUtils, type PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { fitCamera } from '../../../core/fitCamera';
import { ease, reducedMotion } from '../../../core/motion';
import { useLens } from '../../../core/useLens';
import { live } from '../../../engine/live';
import { TABLE } from '../../../games/pinball/table';
import { useArcade } from '../store';
import { CABINET_SCALE, CABINETS, PINBALLS } from './layout';
import { tableToRoom } from './tableToRoom';

const HOME_TARGET = new Vector3(0, 1.35, -1.6);
const SCREEN_HEIGHT = 1.25 * CABINET_SCALE;
const APPROACH_SECONDS = 1.25;
/** Mirada del jugador de pinball: de pie frente a la mesa, inclinado sobre ella. */
const TABLE_VIEW = { fov: 34, rotation: new Euler(MathUtils.degToRad(-57), 0, 0) } as const;


/** Lleva la cámara de la entrada a la máquina elegida y de vuelta. */
export function CameraRig() {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const size = useThree((state) => state.size);
  const aspect = size.width / size.height;
  useLens(0.05, 30);
  const progress = useRef(0);
  const sway = useRef({ x: 0, y: 0 });
  const lastGame = useRef<string | null>(null);

  // En vertical se abre el ángulo para que quepan las máquinas de ambos lados.
  const roomFov = useMemo(() => {
    const horizontal = MathUtils.degToRad(66);
    const fitted = 2 * Math.atan(Math.tan(horizontal / 2) / aspect);
    return MathUtils.clamp(MathUtils.radToDeg(fitted), 42, 78);
  }, [aspect]);

  const table = useMemo(() => {
    const spot = PINBALLS.find(({ game }) => game)!;
    const corners = [0, TABLE.width].flatMap((x) => [
      tableToRoom(spot, x, 0.6, 1),
      tableToRoom(spot, x, TABLE.length, 1),
    ]);
    return { game: spot.game, corners, rotation: new Quaternion().setFromEuler(TABLE_VIEW.rotation) };
  }, []);

  const scratch = useMemo(
    () => ({
      home: new Vector3(),
      near: new Vector3(),
      screen: new Vector3(),
      look: new Vector3(),
      turn: new Quaternion(),
    }),
    [],
  );
  /** Zona libre suavizada: al aparecer los mandos, la mesa se recoloca sin saltos. */
  const insets = useRef({ top: 90, bottom: 20, left: 0, right: 0 });

  useFrame((state, delta) => {
    const { view, gameId, arrive } = useArcade.getState();
    if (gameId) lastGame.current = gameId;
    const spot = CABINETS.find((cabinet) => cabinet.game === lastGame.current);
    const toTable = lastGame.current === table.game;
    const still = reducedMotion();

    const direction = view === 'room' ? -1 : 1;
    const change = still ? 1 : Math.min(delta, 0.1) / APPROACH_SECONDS;
    progress.current = MathUtils.clamp(progress.current + direction * change, 0, 1);
    if (view === 'approach' && progress.current === 1) arrive();
    const t = ease(progress.current);

    sway.current.x = MathUtils.damp(sway.current.x, still ? 0 : state.pointer.x, 3, delta);
    sway.current.y = MathUtils.damp(sway.current.y, still ? 0 : state.pointer.y, 3, delta);
    const { home, near, screen, look, turn } = scratch;
    home.set(sway.current.x * 0.45, 1.75 + sway.current.y * 0.15, aspect < 1 ? 6.8 : 5.4);
    look.copy(HOME_TARGET);
    look.x += sway.current.x * 0.5;

    if (spot) {
      const [x, , z] = spot.position;
      const facing = [Math.sin(spot.rotation), Math.cos(spot.rotation)] as const;
      screen.set(x + facing[0] * 0.15, SCREEN_HEIGHT, z + facing[1] * 0.15);
      near.set(x + facing[0] * 1.05, SCREEN_HEIGHT + 0.22, z + facing[1] * 1.05);
      home.lerp(near, t);
      look.lerp(screen, t);
    }
    camera.position.copy(home);
    camera.lookAt(look);

    let fov = roomFov;
    if (toTable && t > 0) {
      if (live.area) {
        for (const side of ['top', 'bottom', 'left', 'right'] as const) {
          insets.current[side] = MathUtils.damp(insets.current[side], live.area[side], 8, delta);
        }
      }
      const seat = fitCamera(
        table.corners,
        TABLE_VIEW.rotation,
        camera,
        TABLE_VIEW.fov,
        size,
        insets.current,
      );
      camera.position.lerp(seat, t);
      camera.quaternion.copy(turn.copy(camera.quaternion).slerp(table.rotation, t));
      fov = MathUtils.lerp(roomFov, TABLE_VIEW.fov, t);
    }
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
