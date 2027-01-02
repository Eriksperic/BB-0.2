// PS1-style material: vertex snapping, (partly) affine texture mapping, per-vertex lighting, fog.
// Every surface in the game uses ps1Material(). Never use stock three.js lit materials.
import * as THREE from 'three';

// PS1 colour was raw framebuffer values. No colour management anywhere.
THREE.ColorManagement.enabled = false;

/** For one space. Only those that are lit cost anything, but they do so for every corner of every shape in sight. */
export const MAX_LIGHTS = 16;
const EVERYWHERE = [-1e3, 1e3, -1e3, 1e3];

/** Uniforms shared by reference by every material in the game. */
export const globals = {
  uResolution: { value: new THREE.Vector2(427, 240) }, // internal render size; the snap grid
  uTime: { value: 0 },
  uWobble: { value: 1 }, // vertex jitter: 0 = none, 1 = corners snap to whole pixels, above that to steps of so many pixels
  uToon: { value: new THREE.Vector2(-1e6, 8) }, // below this height the world is drawn in clean flat colours instead, fully so this many metres further down. See house/deep.js
  uDream: { value: 0 }, // 0..1: surfaces breathe. Nothing but story/five-glasses.js sets these two
  uSway: { value: new THREE.Vector4(0, 0.7, 0, 0) }, // a corridor along z winding like an S: metres, waves, phase, and the z you stand at, where it is always straight
  uAffine: { value: 0.65 }, // 0 = perspective-correct textures, 1 = full PS1 warping
};

/**
 * Lights + fog for one space. Uniforms are shared by reference with every material made with this rig,
 * so changing a light affects all of them after update().
 */
export class LightRig {
  constructor({ ambient = 0x808080, fogColor = 0xd8c8b8, fogNear = 4, fogFar = 16 } = {}) {
    this.lights = [];
    this.uniforms = {
      uAmbient: { value: new THREE.Color(ambient) },
      uFogColor: { value: new THREE.Color(fogColor) },
      uFogRange: { value: new THREE.Vector2(fogNear, fogFar) },
      uLightPos: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector4(0, 0, 0, 1)) }, // xyz, radius
      uLightColor: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector3()) },
      uLightBounds: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector4(...EVERYWHERE)) }, // minX,maxX,minZ,maxZ
      uLightCount: { value: 0 }, // how many of them are lit
      uLevel: { value: 1 }, // how light the room is: 1 with its lamps on. What only half shines (a mirror, a pane) follows it
    };
  }

  /** The same lights for one room, with a base light and a haze of its own. See house/darkness.js. */
  room() {
    const r = Object.create(this), { uAmbient, uFogColor } = this.uniforms;
    r.uniforms = { ...this.uniforms, uAmbient: { value: uAmbient.value.clone() }, uFogColor: { value: uFogColor.value.clone() }, uLevel: { value: 1 } };
    return r;
  }

  /** bounds = [minX, maxX, minZ, maxZ] keeps light from leaking through walls. */
  addLight({ id, position, color = 0xffffff, intensity = 1, radius = 5, bounds = null }) {
    if (this.lights.length >= MAX_LIGHTS) throw new Error(`LightRig full, cannot add ${id}`);
    const light = { id, position: new THREE.Vector3(...position), color: new THREE.Color(color), intensity, radius, bounds };
    this.lights.push(light);
    this.update();
    return light;
  }

  light(id) { return this.lights.find((l) => l.id === id); }

  /** Push light state to the uniforms. Call after changing any light (cheap; fine every frame). */
  update() {
    const u = this.uniforms; let i = 0;
    for (const l of this.lights) {
      if (l.intensity < 0.002) continue;
      u.uLightPos.value[i].set(l.position.x, l.position.y, l.position.z, l.radius);
      u.uLightColor.value[i].set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.intensity);
      const b = l.bounds ?? EVERYWHERE; u.uLightBounds.value[i].set(b[0], b[1], b[2], b[3]);
      i++;
    }
    u.uLightCount.value = i;
  }
}

const vertexShader = /* glsl */ `
uniform vec2 uResolution; uniform float uWobble; uniform float uTime;
uniform vec3 uAmbient; uniform float uEmissive, uLevel; uniform vec2 uScroll; uniform int uLightCount;
uniform vec4 uLightPos[${MAX_LIGHTS}]; uniform vec3 uLightColor[${MAX_LIGHTS}]; uniform vec4 uLightBounds[${MAX_LIGHTS}];
uniform vec2 uRepeat; uniform float uDream; uniform vec4 uSway; uniform vec2 uToon;
varying vec3 vBase; varying vec3 vInk; varying vec3 vHue;
varying vec2 vUv; varying vec3 vUvW; varying vec3 vLight; varying float vDepth;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vec3 n = normalize(mat3(modelMatrix) * normal);
  vec3 light = uAmbient;
  for (int i = 0; i < ${MAX_LIGHTS}; i++) {
    if (i >= uLightCount) break;
    vec3 d = uLightPos[i].xyz - world.xyz;
    float dist = length(d);
    float att = clamp(1.0 - dist / uLightPos[i].w, 0.0, 1.0);
    vec4 b = uLightBounds[i];
    float inside = step(b.x - 0.02, world.x) * step(world.x, b.y + 0.02) * step(b.z - 0.02, world.z) * step(world.z, b.w + 0.02);
    // wrapped diffuse: soft, dreamy, never fully black on the far side
    light += uLightColor[i] * att * att * (0.35 + 0.65 * max(dot(n, d / max(dist, 0.001)), 0.0)) * inside;
  }
  float toon = clamp((uToon.x - world.y) / uToon.y, 0.0, 1.0), strongest = max(light.r, max(light.g, light.b));
  vBase = vec3(1.0); vHue = light / max(strongest, 0.01);
  vInk = vec3(dot(light, vec3(0.3, 0.59, 0.11)), 1.0 - abs(dot(n, normalize(cameraPosition - world.xyz))), toon);
  vLight = mix(light, vec3(mix(uLevel, 1.0, step(0.999, uEmissive))), uEmissive); // only what shines by itself is as bright in the dark
  #ifdef USE_COLOR
    vLight *= color.rgb; vBase = color.rgb;
  #endif
  if (uDream > 0.0) { // after the light, which stays where it was painted
    world.xyz += uDream * 0.045 * vec3(sin(world.y * 2.3 + world.z * 1.1 + uTime * 1.3), sin(world.x * 1.7 + world.z * 0.9 + uTime), sin(world.x * 1.3 + world.y * 1.9 + uTime * 0.8));
    float far = smoothstep(0.8, 9.0, abs(world.z - uSway.w)), turn = sin(world.z * uSway.y + uSway.z) - sin(uSway.w * uSway.y + uSway.z);
    world.x += uSway.x * turn * far; world.y += uSway.x * 0.3 * sin(world.z * uSway.y * 0.6 - uSway.z * 0.7) * far;
  }
  vec4 view = viewMatrix * world;
  vDepth = length(view.xyz);
  vec4 clip = projectionMatrix * view;
  vec2 grid = uResolution * 0.5 / max(1.0, uWobble);
  vec2 snapped = floor(clip.xy / clip.w * grid + 0.5) / grid * clip.w;
  clip.xy = mix(clip.xy, snapped, min(1.0, uWobble) * step(0.0, clip.w) * (1.0 - toon));
  gl_Position = clip;
  vec2 tuv = uv * uRepeat + uScroll * uTime;
  vUv = tuv;
  vUvW = vec3(tuv * clip.w, clip.w);
}`;

const fragmentShader = /* glsl */ `
uniform sampler2D map; uniform float uHasMap; uniform vec3 uColor; uniform float uOpacity; uniform float uAlphaTest;
uniform float uAffine; uniform vec3 uFogColor; uniform vec2 uFogRange; uniform float uFogAmount, uFade, uEmissive;
varying vec3 vBase; varying vec3 vInk; varying vec3 vHue;
varying vec2 vUv; varying vec3 vUvW; varying vec3 vLight; varying float vDepth;
float grain(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
void main() {
  if (uFade > 0.0 && grain(gl_FragCoord.xy * 0.5) * 0.25 + grain(gl_FragCoord.xy) + 0.03 < uFade) discard; // going, one pixel at a time
  vec2 affineUv = vUvW.xy / vUvW.z;
  // Up close a wall cell spans half the screen and full warping tears its pattern apart, so the warp eases in with distance.
  float warp = uAffine * (0.15 + 0.85 * smoothstep(0.5, 2.6, vDepth)) * (1.0 - vInk.z);
  vec4 tex = mix(vec4(1.0), texture2D(map, mix(vUv, affineUv, warp), -0.7), uHasMap);
  if (tex.a < uAlphaTest) discard;
  vec3 c = tex.rgb * uColor * vLight;
  if (vInk.z > 0.0 && uEmissive < 0.999) { // light in two steps with a clean edge between them, shadows that turn blue, and a bright line along what curves away
    vec3 flat_ = vBase * uColor * mix(tex.rgb, texture2D(map, vUv, 6.0).rgb, 0.8 * uHasMap);
    float edge = 0.5 * fwidth(vInk.x) + 0.012, lit = smoothstep(0.5 - edge, 0.5 + edge, vInk.x), bright = smoothstep(1.05 - edge, 1.05 + edge, vInk.x);
    vec3 ink = flat_ * mix(vec3(1.0), vHue, 0.45) * (mix(vec3(0.46, 0.5, 0.78), vec3(1.08, 1.04, 0.96), lit) + 0.22 * bright);
    ink += flat_ * vec3(0.5, 0.6, 0.7) * smoothstep(0.7, 0.74, vInk.y) * lit;
    c = mix(c, ink, vInk.z);
  }
  float fog = smoothstep(uFogRange.x, uFogRange.y, vDepth) * uFogAmount;
  gl_FragColor = vec4(mix(c, uFogColor, fog), tex.a * uOpacity);
}`;

let white;
const whiteTexture = () => {
  if (!white) { white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true; }
  return white;
};

/**
 * @param {object} o
 * @param {LightRig} o.rig required
 * @param {THREE.Texture|null} o.map see textures.js getTexture()
 * @param {number} o.color multiplies the texture
 * @param {number} o.emissive 0..1; 1 ignores lighting (screens, windows, bulbs); less than that goes dark with the room (mirrors)
 * @param {[number,number]} o.repeat multiplies uv
 * @param {[number,number]} o.scroll uv units per second
 * @param {number} o.fog 0..1 fog strength on this surface
 */
export function ps1Material({ rig, map = null, color = 0xffffff, emissive = 0, opacity = 1, transparent = opacity < 1, alphaTest = 0, doubleSide = false, vertexColors = false, repeat = [1, 1], scroll = [0, 0], fog = 1 } = {}) {
  if (!rig) throw new Error('ps1Material needs a rig');
  return new THREE.ShaderMaterial({
    vertexShader, fragmentShader, transparent, vertexColors,
    depthWrite: !transparent,
    side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    uniforms: {
      ...globals, ...rig.uniforms, // by reference
      map: { value: map ?? whiteTexture() }, uHasMap: { value: map ? 1 : 0 },
      uColor: { value: new THREE.Color(color) }, uEmissive: { value: emissive }, uOpacity: { value: opacity },
      uAlphaTest: { value: alphaTest }, uRepeat: { value: new THREE.Vector2(...repeat) }, uScroll: { value: new THREE.Vector2(...scroll) },
      uFogAmount: { value: fog }, uFade: { value: 0 }, // 1: gone
    },
  });
}
