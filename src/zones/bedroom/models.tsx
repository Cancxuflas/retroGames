import { useFrame } from '@react-three/fiber';
import { type ComponentType, useRef } from 'react';
import { MathUtils, type MeshStandardMaterial } from 'three';
import type { Model } from '../../core/Model';
import { Solid } from '../../core/Solid';
import { COMPUTER, LAMP, SWITCH } from './layout';
import { useBedroom } from './store';

const lampBase = (m: Model) => {
  m.cylinder(0.13, 0.035, [0, 0, 0], '#c08a55', 0.12);
  m.ball(0.1, [0, 0.13, 0], '#5f8f88', 0.95);
  m.cylinder(0.018, 0.16, [0, 0.2, 0], '#c08a55');
};

function Lamp() {
  const shade = useRef<MeshStandardMaterial>(null);
  const level = useRef(useBedroom.getState().lamp ? 1 : 0);
  useFrame((_, delta) => {
    level.current = MathUtils.damp(level.current, useBedroom.getState().lamp ? 1 : 0, 14, delta);
    shade.current!.emissiveIntensity = level.current * 1.25;
  });
  return (
    <group position={[...LAMP]}>
      <Solid paint={lampBase} />
      <mesh position-y={0.43}>
        <cylinderGeometry args={[0.12, 0.19, 0.24, 28, 1, true]} />
        <meshStandardMaterial ref={shade} color="#f4dcb4" emissive="#ffb566" roughness={0.9} side={2} />
      </mesh>
    </group>
  );
}

const plate = (m: Model) => {
  m.box([0.022, 0.19, 0.13], [0, -0.095, 0], '#f3efe6', undefined, 0.01);
};
const rocker = (m: Model) => {
  m.box([0.022, 0.11, 0.07], [0, -0.055, 0], '#ffffff', undefined, 0.01);
};

function WallSwitch() {
  const ceiling = useBedroom((state) => state.ceiling);
  return (
    <group position={[...SWITCH]}>
      <Solid paint={plate} />
      <group position-x={0.014} rotation-z={ceiling ? 0.14 : -0.14}>
        <Solid paint={rocker} />
      </group>
    </group>
  );
}

const computer = (m: Model) => {
  // Monitor
  m.box([0.24, 0.025, 0.18], [0, 0, 0], '#2b2d3a');
  m.box([0.05, 0.2, 0.04], [0, 0.02, -0.04], '#2b2d3a');
  m.box([0.92, 0.54, 0.05], [0, 0.15, 0], '#23252f', undefined, 0.02);
  m.box([0.87, 0.48, 0.01], [0, 0.19, 0.022], '#0d1018', undefined, 0.004);
  // Teclado, ratón y alfombrilla
  m.box([1, 0.008, 0.36], [0.06, 0, 0.36], '#4b4f68', undefined, 0.004);
  m.box([0.52, 0.022, 0.17], [-0.06, 0.008, 0.36], '#e9e5dc', undefined, 0.01);
  for (let row = 0; row < 4; row++) {
    for (let key = 0; key < 12; key++) {
      const accent = (row === 0 && key === 0) || (row === 3 && key === 11);
      m.box([0.034, 0.012, 0.03], [-0.287 + key * 0.0413, 0.028, 0.304 + row * 0.037], accent ? '#e07a5f' : '#ffffff', undefined, 0.005);
    }
  }
  m.box([0.075, 0.03, 0.12], [0.4, 0.008, 0.37], '#f7f4ec', undefined, 0.014);
  // Torre
  m.box([0.2, 0.44, 0.42], [0.72, -0.72, 0.1], '#2b2d3a', undefined, 0.02);
};
/** Piloto de reposo: indica que hay un ordenador, aunque esté apagado. */
const standby = (m: Model) => {
  m.box([0.018, 0.006, 0.004], [0.41, 0.167, 0.027], '#ff9d5c', undefined, 0.001);
  m.box([0.02, 0.02, 0.006], [0.72, -0.34, 0.31], '#ff9d5c', undefined, 0.002);
};

function Computer() {
  return (
    <group position={[...COMPUTER]}>
      <Solid paint={computer} glow={standby} />
    </group>
  );
}

/** Modelo de cada objeto del registro. */
export const MODELS: Record<string, ComponentType> = {
  lampara: Lamp,
  interruptor: WallSwitch,
  ordenador: Computer,
};
