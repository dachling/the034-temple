import * as THREE from 'three';

// Leaves and bamboo between the camera and the visitor thin out, on this visitor's screen only, so that a tree never
// hides them. Two numbers for the whole scene; each leafy material asks them for every point it draws.

const hero = { value: new THREE.Vector4(0, 0, -1, 0) }; // the visitor as the camera sees them; w: how wide the opening is
const v = new THREE.Vector3();
/** once for each picture, after the camera is placed; null when there is nothing to look past */
export function cutaway(cam: THREE.Camera, at: THREE.Vector3 | null) {
  if (!at) { hero.value.w = 0; return; }
  cam.updateMatrixWorld(); v.copy(at).applyMatrix4(cam.matrixWorldInverse); hero.value.set(v.x, v.y, v.z, 0.95);
}
/** call inside onBeforeCompile of a leafy material (one that already keeps vViewPosition, as lit materials do) */
export function thin(sh: { uniforms: Record<string, THREE.IUniform>; fragmentShader: string }) {
  sh.uniforms.uHero = hero;
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform vec4 uHero;')
    .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (uHero.w > 0.0) {
        vec3 vp = -vViewPosition; float along = clamp(dot(vp, uHero.xyz) / dot(uHero.xyz, uHero.xyz), 0.0, 1.0);
        float off = length(vp - uHero.xyz * along) / (uHero.w * (0.35 + 0.65 * along) + 0.34 * along * length(uHero.xyz));
        float dots = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
        if (dots >= smoothstep(0.32, 0.6, vp.z / uHero.z)) discard; // the camera itself is among the leaves
        if (along < 0.85 && off < 1.0 && dots > off * off * 0.9 + 0.08) discard;
      }`);
}
