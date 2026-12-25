import { Matrix4, MeshStandardMaterial, Vector3, Vector4 } from 'three';

/** Peluches que se dan sombra entre sí. */
export const SHADERS = 20;

/** Luz de dentro de la urna y sombra de la pinza. Fuera de ella, `strength` es 0. */
export interface BoxLight {
  strength: { value: number };
  /** Pinza, en las coordenadas de la urna. */
  claw: { value: Vector3 };
  /** Del mundo a la urna, en centímetros. */
  toBox: { value: Matrix4 };
  /** Centro y radio de cada peluche: lo que está pegado a otro queda en penumbra. */
  near: { value: Vector4[] };
}
export const noBoxLight = (): BoxLight => ({
  strength: { value: 0 },
  claw: { value: new Vector3() },
  toBox: { value: new Matrix4() },
  near: { value: Array.from({ length: SHADERS }, () => new Vector4(0, -999, 0, 0)) },
});

export const BOX_LIGHT = `
  uniform float boxStrength; uniform vec3 clawAt; uniform mat4 toBox; uniform vec4 nearby[${SHADERS}];
  /** Tubos arriba y delante; la pinza y la profundidad del montón quitan luz. */
  vec3 boxLight(vec3 world, vec3 normal) {
    if (boxStrength <= 0.0) return vec3(0.0);
    vec3 p = (toBox * vec4(world, 1.0)).xyz;
    float up = normal.y * 0.5 + 0.5;
    float front = max(0.0, normal.z) * 0.35;
    float below = clamp((clawAt.y - p.y) / 60.0, 0.0, 1.0);
    float shade = 1.0 - 0.6 * exp(-pow(distance(p.xz, clawAt.xz) / (5.0 + below * 7.0), 2.0)) * step(p.y, clawAt.y);
    float hidden = 0.0;
    for (int i = 0; i < ${SHADERS}; i++) {
      vec3 to = nearby[i].xyz - p;
      float d2 = dot(to, to);
      float r2 = nearby[i].w * nearby[i].w;
      if (d2 < r2 * 9.0) hidden += max(0.0, dot(normal, to) / sqrt(d2) + 0.15) * min(1.0, r2 / d2);
    }
    return vec3(1.0, 0.94, 1.0) * boxStrength * (0.12 + up * up * 0.95 + front) * shade * exp(-1.5 * hidden);
  }`;

export function lightInBox(material: MeshStandardMaterial, light: BoxLight, extra?: { vertex: [string, string][]; fragment: [string, string][] }) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { boxStrength: light.strength, clawAt: light.claw, toBox: light.toBox, nearby: light.near });
    const edits = (source: string, list: [string, string][]) => list.reduce((text, [mark, add]) => text.replace(mark, `${mark}\n${add}`), source);
    shader.vertexShader = edits(shader.vertexShader, [
      ['#include <common>', 'varying vec3 vWorld;'],
      ['#include <project_vertex>', `vec4 spot = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          spot = instanceMatrix * spot;
        #endif
        vWorld = (modelMatrix * spot).xyz;`],
      ...(extra?.vertex ?? []),
    ]);
    shader.fragmentShader = edits(shader.fragmentShader, [
      ['#include <common>', `varying vec3 vWorld; ${BOX_LIGHT}`],
      ...(extra?.fragment ?? []),
      ['#include <lights_fragment_end>', 'reflectedLight.indirectDiffuse += diffuseColor.rgb * boxLight(vWorld, inverseTransformDirection(normal, viewMatrix));'],
    ]);
  };
  return material;
}

/** Felpa: pelillo corto que rompe el brillo y se aclara a contraluz. Ojos y narices, de plástico. */
export function plushMaterial(light: BoxLight = noBoxLight()) {
  return lightInBox(new MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }), light, {
    vertex: [
      ['#include <common>', 'attribute float cloth; varying float vCloth; varying vec3 vRest;'],
      ['#include <begin_vertex>', 'vRest = position; vCloth = cloth;'],
    ],
    fragment: [
      ['#include <common>', `varying float vCloth; varying vec3 vRest;
        float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float noise3(vec3 p) {
          vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
        }
        float pile(vec3 p) { return noise3(p * 3.2) * 0.6 + noise3(p * 7.5 + 7.0) * 0.4; }`],
      ['#include <color_fragment>', `float isCloth = smoothstep(0.6, 0.95, vCloth);
                float tuft = 0.5;
        // De lejos el pelillo no se distingue: se desvanece para que no parpadee.
        float near = isCloth * (1.0 - smoothstep(0.25, 0.8, fwidth(vRest.x) + fwidth(vRest.y) + fwidth(vRest.z)));
        if (near > 0.01) tuft = pile(vRest);
        diffuseColor.rgb *= mix(1.0, 0.55 + tuft * 0.9, near);`],
      ['#include <roughnessmap_fragment>', 'roughnessFactor = vCloth < 0.25 ? 0.12 : 0.95;'],
      ['#include <normal_fragment_maps>', `if (near > 0.01) {
          vec3 e = vec3(0.07, 0.0, 0.0);
          vec3 slope = vec3(pile(vRest + e.xyy), pile(vRest + e.yxy), pile(vRest + e.yyx)) - tuft;
          normal = normalize(normal - (viewMatrix * vec4(slope, 0.0)).xyz * 1.5 * near);
        }`],
      ['#include <lights_fragment_end>', `float edge = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 2.6) * isCloth;
        reflectedLight.indirectDiffuse += (diffuseColor.rgb * 0.8 + 0.06) * edge * (0.25 + boxStrength * 0.55);`],
    ],
  });
}
