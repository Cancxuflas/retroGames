import {
  BackSide,
  BoxGeometry,
  Color,
  Mesh,
  MeshBasicMaterial,
  PMREMGenerator,
  Scene,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from 'three';

/**
 * Entorno en miniatura con tubos de neón: es lo que reflejan los metales de la mesa.
 * Devuelve el destino completo: liberar solo su textura dejaría memoria ocupada.
 */
export function neonEnvironment(renderer: WebGLRenderer): WebGLRenderTarget {
  const scene = new Scene();
  const box = new BoxGeometry(1, 1, 1);
  const materials: MeshBasicMaterial[] = [];
  const add = (color: string, power: number, position: number[], size: number[]) => {
    const material = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) });
    materials.push(material);
    const mesh = new Mesh(box, material);
    mesh.position.fromArray(position);
    mesh.scale.fromArray(size);
    scene.add(mesh);
    return material;
  };
  add('#1d1440', 1, [0, 0, 0], [20, 12, 20]).side = BackSide;
  add('#ffffff', 9, [0, 5.6, -3], [9, 0.2, 0.7]);
  add('#ffffff', 7, [0, 5.6, 3], [9, 0.2, 0.7]);
  add('#ff3d9a', 7, [-9, 2, 0], [0.2, 0.6, 14]);
  add('#22d6ff', 7, [9, 2, 0], [0.2, 0.6, 14]);
  add('#9a6bff', 4, [0, 3, -9], [12, 0.8, 0.2]);

  const generator = new PMREMGenerator(renderer);
  const target = generator.fromScene(scene, 0.03);
  generator.dispose();
  box.dispose();
  for (const material of materials) material.dispose();
  return target;
}
