// Low-poly indoor arena, lighting baked into vertex colours, MeshBasicMaterial only.
// Draw calls: 1 merged world (vertex colours) + 1 court mat (lines texture) + 1 net = 3.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { COURT } from '../config.js';

export const PAL = {
  mat: '#2f9e78', matBorder: '#3fb08a', line: '#f4f7f2', wood: '#e9c497', sun: '#fbe6c4',
  seatA: '#7fcfc6', seatB: '#5ab3c2', cream: '#eef0ea', blue: '#4a86c9', ceil: '#f4f6f8', sky: '#dff1ff',
  teal: '#2bb3c9', orange: '#f2873a', purple: '#8a6cc4',
};
// Mat footprint (m): court + out-of-bounds border.
const MAT_HW = COURT.halfWidth + 1.15, MAT_HL = COURT.halfLen + 1.5;

const parts = [];
const col = (c) => new THREE.Color(c);
// Directional shade baked per face normal (light from top-left-front): top bright, sides dim.
function shade(n, base, ao = 1) {
  const l = 0.62 + 0.38 * Math.max(0, n.y) + 0.12 * Math.max(0, -n.x) - 0.1 * Math.max(0, n.x) + 0.04 * n.z;
  return base.clone().multiplyScalar(Math.min(1.08, l) * ao);
}
function paint(g, base, aoFn) {
  const pos = g.attributes.position, nor = g.attributes.normal, c = new Float32Array(pos.count * 3);
  const n = new THREE.Vector3(), b = col(base);
  for (let i = 0; i < pos.count; i++) {
    n.fromBufferAttribute(nor, i);
    const ao = aoFn ? aoFn(pos.getX(i), pos.getY(i), pos.getZ(i)) : 1;
    const k = shade(n, b, ao);
    c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const o = g.index ? g.toNonIndexed() : g; o.deleteAttribute('uv'); parts.push(o);
}
function box(cx, cy, cz, w, h, d, color, aoFn) {
  const g = new THREE.BoxGeometry(w, h, d); g.translate(cx, cy, cz); paint(g, color, aoFn);
}
function quad(pts, color, y = 0.003) { // flat quad on the floor from 4 [x,z] points
  const g = new THREE.BufferGeometry();
  const [a, b, c, d] = pts;
  g.setAttribute('position', new THREE.Float32BufferAttribute([a[0], y, a[1], b[0], y, b[1], c[0], y, c[1], a[0], y, a[1], c[0], y, c[1], d[0], y, d[1]], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(18).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  paint(g, color);
}

function buildWorld() {
  parts.length = 0;
  // --- wood floor: checker of gentle tonal variation + slanted sun patches from the skylights
  const FX = 22, FZ = 30, N = 10;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const t = ((i + j) & 1) ? 0.975 : 1;
    const x0 = -FX + (2 * FX / N) * i, z0 = -FZ + (2 * FZ / N) * j, x1 = x0 + 2 * FX / N, z1 = z0 + 2 * FZ / N;
    quad([[x0, z0], [x0, z1], [x1, z1], [x1, z0]], col(PAL.wood).multiplyScalar(t), 0);
  }
  for (let k = 0; k < 5; k++) { // sun patches, skewed parallelograms
    const x = -9 + k * 4.6, z0 = -14 + (k % 2) * 3, w = 2.4, len = 7.5, sk = 3.2;
    quad([[x, z0], [x + sk, z0 + len], [x + sk + w, z0 + len], [x + w, z0]], PAL.sun);
    quad([[x - 0.3, z0 - 0.2], [x + sk - 0.3, z0 + len - 0.2], [x + sk + w + 0.3, z0 + len - 0.2], [x + w + 0.3, z0 - 0.2]], col(PAL.sun).lerp(col(PAL.wood), 0.5), 0.0015);
  }
  // --- umpire chair beside the net (right side, +x)
  const cx = COURT.halfWidth + 0.75;
  box(cx - 0.3, 0.8, -0.3, 0.07, 1.6, 0.07, '#cfd4cf'); box(cx + 0.3, 0.8, -0.3, 0.07, 1.6, 0.07, '#cfd4cf');
  box(cx - 0.3, 0.8, 0.3, 0.07, 1.6, 0.07, '#cfd4cf'); box(cx + 0.3, 0.8, 0.3, 0.07, 1.6, 0.07, '#cfd4cf');
  box(cx, 1.62, 0, 0.8, 0.08, 0.8, PAL.blue); box(cx + 0.36, 2.0, 0, 0.08, 0.8, 0.8, PAL.blue);
  box(cx, 0.35, 0, 0.7, 0.05, 0.7, '#cfd4cf');
  // --- net posts
  for (const s of [-1, 1]) {
    box(s * COURT.halfWidth, COURT.netHeightPost / 2, 0, 0.08, COURT.netHeightPost, 0.08, '#2a3138');
    box(s * COURT.halfWidth, 0.04, 0, 0.3, 0.08, 0.3, '#2a3138');
  }
  // --- benches on both sides, far from the camera lane
  for (const s of [-1, 1]) for (const z of [-4.2, 3.8]) {
    box(s * (MAT_HW + 0.9), 0.25, z, 0.5, 0.06, 1.8, PAL.blue);
    box(s * (MAT_HW + 0.9), 0.12, z, 0.4, 0.24, 1.6, '#34506f');
  }
  // --- tiered teal stands on 3 sides (left, right, far). 6 tiers, alternating seat tones.
  const tiers = 6, tw = 1.15, th = 0.62;
  const ao = (x, y) => 0.8 + 0.2 * Math.min(1, y / 1.2); // darker towards the floor (baked AO)
  for (const s of [-1, 1]) for (let t = 0; t < tiers; t++) {
    const x = s * (MAT_HW + 2.4 + t * tw), h = th * (t + 1);
    box(x, h / 2, 0, tw, h, 2 * (MAT_HL + 4), t % 2 ? '#5f6f78' : '#6a7a82', ao);
    box(x - s * 0.1, h + 0.04, 0, tw * 0.6, 0.08, 2 * (MAT_HL + 4) - 0.6, t % 2 ? PAL.seatB : PAL.seatA);
  }
  const sx = MAT_HW + 2.4 + tiers * tw;
  for (let t = 0; t < tiers + 4; t++) {
    const z = -(MAT_HL + 2.6 + t * tw), h = th * (t + 1), w = 2 * (MAT_HW + 2.4 + tiers * tw);
    box(0, h / 2, z, w, h, tw, t % 2 ? '#5f6f78' : '#6a7a82', ao);
    box(0, h + 0.04, z + 0.1, w - 0.6, 0.08, tw * 0.6, t % 2 ? PAL.seatB : PAL.seatA);
  }
  // --- cream structure: back walls, side walls, columns, ceiling beams
  const wallH = 15, farZ = -(MAT_HL + 2.6 + (tiers + 4) * tw) - 0.4;
  box(0, wallH / 2, farZ, 2 * sx + 1, wallH, 0.6, PAL.cream, (x, y) => 0.78 + 0.22 * Math.min(1, y / 6));
  for (const s of [-1, 1]) box(s * (sx + 0.3), wallH / 2, -3, 0.6, wallH, 2 * 24, PAL.cream, (x, y) => 0.78 + 0.22 * Math.min(1, y / 6));
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) box(s * (sx - 0.1), 4, 8 - k * 7, 0.5, 8, 0.5, '#dfe2da');
  // banners (teal / orange / purple) on far wall and side walls, above the stands
  const bc = [PAL.teal, PAL.orange, PAL.purple];
  for (let k = 0; k < 7; k++) box(-9 + k * 3, 5.6, farZ + 0.35, 2.2, 3.2, 0.06, bc[k % 3]);
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) box(s * (sx - 0.02), 5.6, 8 - k * 7, 0.06, 3.2, 3, bc[(k + 1) % 3]);
  box(0, 8.4, farZ + 0.35, 2 * sx - 4, 0.5, 0.06, PAL.blue); // accent stripe
  for (let k = 0; k < 9; k++) { box(-12 + k * 3, 11.4, farZ + 0.34, 2.2, 2.6, 0.06, PAL.sky); box(-12 + k * 3 + 1.5, 11.4, farZ + 0.3, 0.3, 3.4, 0.1, PAL.cream); }
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) box(s * (sx - 0.02), 11.4, 8 - k * 7, 0.06, 2.6, 3.4, PAL.sky);
  // ceiling + skylights + beams
  box(0, wallH + 0.2, -3, 2 * sx + 1, 0.4, 56, PAL.ceil);
  for (let k = 0; k < 4; k++) box(0, wallH - 0.04, -22 + k * 11, 2 * sx - 6, 0.06, 4.5, PAL.sky);
  for (let k = 0; k < 6; k++) box(0, wallH - 0.6, -26 + k * 9, 2 * sx, 0.5, 0.7, PAL.cream);
  return mergeGeometries(parts, false);
}

function matTexture(renderer) {
  const PX = 96, W = Math.round(MAT_HW * 2 * PX), H = Math.round(MAT_HL * 2 * PX);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = PAL.matBorder; g.fillRect(0, 0, W, H);
  const X = (x) => (x + MAT_HW) * PX, Z = (z) => (z + MAT_HL) * PX;
  const hw = COURT.halfWidth, hl = COURT.halfLen;
  g.fillStyle = PAL.mat; g.fillRect(X(-hw), Z(-hl), hw * 2 * PX, hl * 2 * PX);
  g.strokeStyle = PAL.line; g.lineWidth = 0.05 * PX; g.lineJoin = 'miter';
  const L = (x0, z0, x1, z1) => { g.beginPath(); g.moveTo(X(x0), Z(z0)); g.lineTo(X(x1), Z(z1)); g.stroke(); };
  const sw = COURT.singlesHalfWidth, ss = COURT.shortService, ls = COURT.longServiceDoubles;
  g.strokeRect(X(-hw), Z(-hl), hw * 2 * PX, hl * 2 * PX);
  L(-sw, -hl, -sw, hl); L(sw, -hl, sw, hl);          // singles sidelines
  L(-hw, 0, hw, 0);                                  // net line
  L(-hw, -ss, hw, -ss); L(-hw, ss, hw, ss);          // short service
  L(0, -hl, 0, -ss); L(0, ss, 0, hl);                // centre line
  L(-hw, -hl + ls, hw, -hl + ls); L(-hw, hl - ls, hw, hl - ls); // doubles long service
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return t;
}

function netTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 64;
  const g = c.getContext('2d');
  g.strokeStyle = 'rgba(30,38,46,0.85)'; g.lineWidth = 1.2;
  for (let x = 0; x <= 512; x += 8) { g.beginPath(); g.moveTo(x, 8); g.lineTo(x, 64); g.stroke(); }
  for (let y = 12; y <= 64; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.fillStyle = '#f7f9f6'; g.fillRect(0, 0, 512, 10);   // white top tape
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2;
  return t;
}

export function createArena(scene, renderer) {
  const world = new THREE.Mesh(buildWorld(), new THREE.MeshBasicMaterial({ vertexColors: true }));
  world.frustumCulled = false;

  const mat = new THREE.Mesh(new THREE.PlaneGeometry(MAT_HW * 2, MAT_HL * 2), new THREE.MeshBasicMaterial({ map: matTexture(renderer) }));
  mat.rotation.x = -Math.PI / 2; mat.position.y = 0.006;

  const netH = COURT.netHeightPost - 0.76;
  const net = new THREE.Mesh(new THREE.PlaneGeometry(COURT.halfWidth * 2, netH),
    new THREE.MeshBasicMaterial({ map: netTexture(), transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, depthWrite: true }));
  net.position.set(0, COURT.netHeightPost - netH / 2, 0);

  scene.add(world, mat, net);
  scene.background = new THREE.Color(PAL.ceil);
  scene.fog = null; // baked world; fog would add per-fragment cost for no visible gain here
  return { world, mat, net };
}
