import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { VIEW_DEFAULTS, cameraFov, chosenFov, fromSlider, readView, screenShape, toSlider, zoomTo } from '../src/engine/view';
import { Solids } from '../src/engine/solids';

test('a saved view survives, and a damaged one becomes the normal view', () => {
  const mine = { ...VIEW_DEFAULTS, mode: 'bird' as const, bird: 18, fov: { tall: 85 }, sens: 1.4, smooth: false, calm: true, shots: false };
  assert.deepEqual(readView(JSON.parse(JSON.stringify(mine))), mine);
  for (const bad of [null, 7, 'x', [], { mode: 'fly', third: NaN, wide: '9', fov: 3, sens: null }]) assert.deepEqual(readView(bad), { ...VIEW_DEFAULTS, fov: {} });
  const far = readView({ third: 900, bird: -5, sens: 99, fov: { desk: 170 } }); assert.ok(far.third <= 6.5 && far.bird >= 12 && far.sens <= 2.5 && far.fov.desk === 90);
});
test('each screen shape has its own angle, and none is a fisheye', () => {
  assert.equal(screenShape(390, 844), 'tall'); assert.equal(screenShape(844, 390), 'low'); assert.equal(screenShape(1280, 800), 'desk'); assert.equal(screenShape(820, 1180), 'tall');
  assert.ok(chosenFov(VIEW_DEFAULTS, 'tall') > chosenFov(VIEW_DEFAULTS, 'desk'));
  for (const [w, h] of [[390, 844], [844, 390], [1280, 800], [3440, 1440], [2532, 900]]) for (const fov of [50, 65, 90]) {
    const v = cameraFov({ ...VIEW_DEFAULTS, fov: { tall: fov, low: fov, desk: fov } }, w, h, 12), across = 2 * Math.atan(Math.tan((v * Math.PI) / 360) * (w / h)) * 180 / Math.PI;
    assert.ok(across <= 112.01 && v <= 90, `${w}x${h} at ${fov}: ${across}`);
  }
});
test('zoom passes from third person to wide without a gap, and the slider agrees with it', () => {
  let d = 2.5, seen = ''; for (let i = 0; i < 40; i++) { const z = zoomTo('third', d * 1.07); assert.ok(z.dist >= d && z.dist <= 30); d = z.dist; if (!seen.endsWith(z.mode)) seen += z.mode; } assert.equal(seen, 'thirdwide');
  assert.equal(zoomTo('bird', 3).mode, 'bird'); assert.equal(zoomTo('bird', 3).dist, 12);
  for (const m of ['wide', 'bird'] as const) for (const x of [0, 0.3, 1]) assert.ok(Math.abs(toSlider(m, fromSlider(m, x)) - x) < 1e-9);
});
test('a wall stops the camera; a post does not', () => {
  const scene = new THREE.Scene(), g = new THREE.Group(); g.name = 'static'; scene.add(g); const m = new THREE.MeshBasicMaterial();
  const wall = new THREE.Mesh(new THREE.BoxGeometry(6, 4, 0.3), m); wall.position.set(0, 2, 5); const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 6), m); post.position.set(-10, 2, 3); g.add(wall, post);
  const s = new Solids(20, () => 0); for (const _ of s.build(scene)); assert.ok(s.ready && s.triangles > 0);
  const z = new THREE.Vector3(0, 0, 1), hit = s.free(new THREE.Vector3(0, 1.3, 0), z, 9); assert.ok(hit > 4 && hit < 4.85, String(hit));
  assert.ok(s.free(new THREE.Vector3(-10, 1.3, 0), z, 9) > 8.9); assert.ok(s.free(new THREE.Vector3(12, 1.3, 0), z, 9) > 8.9);
});
