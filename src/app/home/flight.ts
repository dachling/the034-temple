import * as THREE from 'three';

// Task 1 · the arrival flight: eight seconds through the real temple. From above the main gate, down along the
// entrance path with the trees on both sides, past the pagoda and bell tower, a look over the west wall to the
// koi pond, and a stop where the main hall fills the view. Each stop: camera position, then what it looks at.
type Stop = [at: number, eye: [number, number, number], look: [number, number, number]];
export const FLIGHT_SECONDS = 8;
const STOPS: Stop[] = [
  [0, [3, 21, 121], [0, 7, 78]],
  [0.22, [7, 15, 96], [0, 7, 52]],
  [0.42, [6, 13, 70], [-8, 5, 28]],
  [0.62, [-4, 16, 54], [-36, 2, 28]],
  [0.82, [-9, 13, 50], [-6, 4, 6]],
  [1, [-10, 9, 45], [0, 3.4, 0]],
];
const curve = (k: 1 | 2) => new THREE.CatmullRomCurve3(STOPS.map((s) => new THREE.Vector3(...(s[k] as [number, number, number]))), false, 'centripetal');
const EYE = curve(1), LOOK = curve(2);
const a = new THREE.Vector3(), b = new THREE.Vector3();
/** place the camera at time s (seconds since the start); after the end it drifts very slightly, like breathing */
export function flyAt(cam: THREE.PerspectiveCamera, s: number, still = false) {
  const x = Math.min(1, Math.max(0, s / FLIGHT_SECONDS)), f = still ? 1 : x * x * (3 - 2 * x);
  let i = 0; while (i < STOPS.length - 2 && f > STOPS[i + 1][0]) i++;
  const u = (i + (f - STOPS[i][0]) / (STOPS[i + 1][0] - STOPS[i][0])) / (STOPS.length - 1);
  EYE.getPoint(Math.min(1, u), a); LOOK.getPoint(Math.min(1, u), b);
  const rest = Math.max(0, s - FLIGHT_SECONDS);
  if (!still && rest) { const k = Math.min(1, rest / 4); a.x += Math.sin(rest * 0.12) * 1.3 * k; a.y += Math.sin(rest * 0.17) * 0.3 * k; }
  // on a tall phone screen the hall needs a wider look
  cam.position.copy(a); cam.lookAt(b);
  return f;
}
