import { ShaderMaterial, type Texture, Vector2, Vector3 } from 'three';
import { TABLE } from '../../../../games/pinball/table';

/**
 * Acero cromado. En lugar de capturar la escena en cada fotograma, calcula dónde
 * toca el tablero cada rayo reflejado y lee ahí la serigrafía: el dibujo se desliza
 * por la bola al rodar, igual que en una mesa real, por muy poco coste.
 */
export const ballMaterial = (playfield: Texture) =>
  new ShaderMaterial({
    uniforms: {
      art: { value: playfield },
      center: { value: new Vector3() },
      eye: { value: new Vector3() },
      size: { value: new Vector2(TABLE.width, TABLE.length) },
      flash: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform vec3 center;
      varying vec3 vNormalT;
      varying vec3 vPoint;
      void main() {
        vNormalT = normalize(position);
        vPoint = position + center;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D art;
      uniform vec3 eye;
      uniform vec2 size;
      uniform float flash;
      varying vec3 vNormalT;
      varying vec3 vPoint;

      float tube(float value, float at, float width) {
        return smoothstep(width, width * 0.35, abs(value - at));
      }

      vec3 surroundings(vec3 r) {
        vec3 color = mix(vec3(0.42, 0.36, 0.62), vec3(0.16, 0.15, 0.24), r.z);
        color += vec3(1.0, 0.18, 0.5) * 0.55 * smoothstep(0.55, 0.95, -r.x);
        color += vec3(0.1, 0.65, 1.0) * 0.55 * smoothstep(0.55, 0.95, r.x);
        float lit = smoothstep(0.25, 0.45, r.z) * smoothstep(0.75, 0.6, abs(r.x));
        color += vec3(1.0, 0.97, 0.92) * 2.4 * lit * tube(r.y, 0.42, 0.1);
        return color;
      }

      void main() {
        vec3 n = normalize(vNormalT);
        vec3 view = normalize(vPoint - eye);
        vec3 r = reflect(view, n);
        vec3 color;
        if (r.z < 0.0) {
          float reach = vPoint.z / max(-r.z, 0.02);
          vec2 hit = vPoint.xy + r.xy * reach;
          vec2 uv = clamp(hit / size, 0.0, 1.0);
          color = texture2D(art, uv).rgb * 1.5 + 0.05;
          color = mix(color, surroundings(vec3(r.xy, 0.0)), smoothstep(4.0, 16.0, reach));
        } else {
          color = surroundings(r);
        }
        // Una base clara para que la bola nunca se pierda sobre el fondo oscuro.
        float light = 0.35 + 0.65 * max(dot(n, normalize(vec3(-0.25, 0.35, 0.9))), 0.0);
        color = mix(color, vec3(0.8, 0.84, 0.95) * light, 0.26);
        color += vec3(1.0, 0.98, 0.95) * pow(max(dot(n, normalize(vec3(-0.3, 0.45, 0.85))), 0.0), 60.0);
        // La parte de abajo queda en la sombra que la propia bola hace sobre el tablero.
        color *= mix(0.35, 1.0, smoothstep(-0.95, -0.2, n.z));
        float rim = pow(1.0 - max(dot(-view, n), 0.0), 4.0);
        color = color * vec3(0.86, 0.88, 0.94) + rim * vec3(0.6, 0.55, 0.8);
        color += flash * vec3(0.35, 0.2, 0.1);
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
