// Poses the rigged Mixamo "X Bot" mannequin from the 2D demo keyframes,
// colors working muscles on the mesh, and builds simple 3D equipment.
import * as THREE from 'three';
import type { Mus } from './data';
import type { Anchor, Joints } from './demos';

const V = () => new THREE.Vector3();
const _a = V(), _b = V(), _q = new THREE.Quaternion(), _qw = new THREE.Quaternion(), _qp = new THREE.Quaternion();
const COLS = { base: new THREE.Color('#f3f0ec'), p: new THREE.Color('#ff4a1c'), s: new THREE.Color('#ffa27c') };

const M_DARK = new THREE.MeshStandardMaterial({ color: '#4a4b55', roughness: 0.38, metalness: 0.3 });
const M_PAD = new THREE.MeshStandardMaterial({ color: '#45464f', roughness: 0.6 });
const M_BOX = new THREE.MeshStandardMaterial({ color: '#5a5b66', roughness: 0.55 });
const M_CHROME = new THREE.MeshStandardMaterial({ color: '#e6e6ee', roughness: 0.22, metalness: 0.6 });
const M_BAND = new THREE.MeshStandardMaterial({ color: '#d2452c', roughness: 0.6 });
const M_CABLE = new THREE.MeshStandardMaterial({ color: '#3a3a42', roughness: 0.5, metalness: 0.4 });
const shadowed = <T extends THREE.Object3D>(m: T) => { m.castShadow = true; m.receiveShadow = true; return m; };
const boxMesh = (w: number, h: number, d: number, mat: THREE.Material) => shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat));
function barbell() {
  const g = new THREE.Group();
  const bar = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.9, 12), M_CHROME)); bar.rotation.x = Math.PI / 2; g.add(bar);
  for (const z of [-0.62, 0.62]) {
    const pl = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.045, 40), M_DARK)); pl.rotation.x = Math.PI / 2; pl.position.z = z; g.add(pl);
    const c = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 16), M_CHROME)); c.rotation.x = Math.PI / 2; c.position.z = z + (z > 0 ? 0.065 : -0.065); g.add(c);
  }
  return g;
}
function dumbbell() {
  const g = new THREE.Group();
  const h = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.2, 10), M_CHROME)); h.rotation.x = Math.PI / 2; g.add(h);
  for (const z of [-0.085, 0.085]) { const p = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 8), M_DARK)); p.rotation.x = Math.PI / 2; p.position.z = z; g.add(p); }
  return g;
}
function kettlebell() {
  const g = new THREE.Group();
  const b = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), M_DARK)); b.position.y = -0.13; g.add(b);
  const h = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 8, 20, Math.PI), M_DARK)); h.position.y = -0.06; g.add(h);
  return g;
}
const rod = (mat: THREE.Material, r = 0.006) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 6), mat); m.castShadow = true; return m; };
function setRod(m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) {
  const mid = a.clone().add(b).multiplyScalar(0.5), d = b.clone().sub(a), l = d.length();
  m.position.copy(mid); m.scale.set(1, Math.max(l, 1e-4), 1); m.quaternion.setFromUnitVectors(V().set(0, 1, 0), d.normalize());
}

// Glossy porcelain body. Working muscles (the orange vertex colors) also glow softly.
function skinMaterial() {
  const m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.34, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.28, sheen: 0.5, sheenColor: new THREE.Color('#cfe0ff'), sheenRoughness: 0.5 });
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
#ifdef USE_COLOR
      float glow = clamp((vColor.r - vColor.b) * 1.8, 0.0, 1.0);
      totalEmissiveRadiance += vec3(1.0, 0.32, 0.1) * glow * 0.95;
#endif`);
  };
  return m;
}

type Dl = { x: number; y: number };
export type Props = { g: THREE.Group; dyn: any; dl: Dl };

export class Rig {
  model: THREE.Object3D; surf!: THREE.SkinnedMesh; bones: Record<string, THREE.Bone> = {}; rest: Record<string, THREE.Quaternion> = {};
  S = 1; hipRest!: THREE.Vector3; region: string[] = []; colorCache: Record<string, THREE.BufferAttribute> = {}; fist: [THREE.Bone, string][] = [];

  constructor(scene: THREE.Object3D) {
    this.model = scene;
    scene.rotation.y = Math.PI / 2;
    scene.traverse((o: any) => {
      if (o.isBone) this.bones[o.name.replace(/^mixamorig:?/, '')] = o;
      if (o.isMesh) {
        o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
        if (String(o.material?.name).includes('Joints')) o.material = new THREE.MeshPhysicalMaterial({ color: '#2b2c33', roughness: 0.35, metalness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.25 });
        else { this.surf = o; o.material = skinMaterial(); }
      }
    });
    for (const [n, b] of Object.entries(this.bones)) this.rest[n] = b.quaternion.clone();
    this.hipRest = this.bones.Hips.position.clone();
    scene.updateMatrixWorld(true);
    const p = (n: string) => this.bones[n].getWorldPosition(V());
    const legLen = p('RightUpLeg').distanceTo(p('RightLeg')) + p('RightLeg').distanceTo(p('RightFoot'));
    this.S = legLen / 80;
    for (const sd of ['Left', 'Right']) for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) for (const k of [1, 2, 3]) { const b = this.bones[sd + 'Hand' + f + k]; if (b) this.fist.push([b, sd]); }
    this.buildRegions();
  }

  private wp(n: string) { return this.bones[n].getWorldPosition(V()); }

  private buildRegions() {
    const surf = this.surf, g = surf.geometry, pos = g.attributes.position as THREE.BufferAttribute, nor = g.attributes.normal as THREE.BufferAttribute;
    const si = g.attributes.skinIndex as THREE.BufferAttribute, sw = g.attributes.skinWeight as THREE.BufferAttribute, n = pos.count;
    const names = surf.skeleton.bones.map(b => b.name.replace(/^mixamorig:?/, ''));
    const bp = (k: string) => this.wp(k);
    const hipY = bp('Hips').y, sp1Y = bp('Spine1').y, sp2Y = bp('Spine2').y, neckY = bp('Neck').y;
    const armR = bp('RightArm'), armL = bp('LeftArm');
    const nm = new THREE.Matrix3().getNormalMatrix(surf.matrixWorld);
    const v = V(), nn = V();
    this.region = new Array(n);
    for (let i = 0; i < n; i++) {
      const ws = [sw.getX(i), sw.getY(i), sw.getZ(i), sw.getW(i)], is = [si.getX(i), si.getY(i), si.getZ(i), si.getW(i)];
      let best = 0, bw = -1; for (let k = 0; k < 4; k++) if (ws[k] > bw) { bw = ws[k]; best = is[k]; }
      const bn = names[best] || '', b = bn.replace(/^(Left|Right)/, '');
      v.fromBufferAttribute(pos, i); surf.applyBoneTransform(i, v); v.applyMatrix4(surf.matrixWorld);
      nn.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
      const fx = nn.x, ay = v.y, az = Math.abs(nn.z); let r = '';
      if (b === 'UpLeg' || (b === 'Hips' && ay < hipY)) { if (fx < -0.05 && ay >= hipY - 0.17) r = 'glutes'; else if (fx > 0.02) r = 'quads'; else if (fx < -0.05) r = 'hamstrings'; else r = 'adductors'; }
      else if (b === 'Leg') { if (fx < 0.05) r = 'calves'; }
      else if (b === 'Spine' || b === 'Spine1' || b === 'Hips' || b === 'Spine2') {
        if (fx > 0.35 && ay > sp2Y - 0.05 && ay < neckY) r = 'chest';
        else if (fx > 0.35 && ay < sp2Y - 0.05) r = 'abs';
        else if (az > 0.6 && ay < sp2Y) r = 'obliques';
        else if (fx < -0.3 && ay < sp1Y + 0.04) r = 'lowerback';
        else if (fx < -0.3 && ay >= sp2Y) r = 'upperback';
        else if (fx < 0.1 && ay >= sp1Y + 0.04) r = 'lats';
      } else if (b === 'Shoulder' || b === 'Neck') { if (fx < 0.2 && ay < neckY + 0.06) r = b === 'Neck' ? 'traps' : fx < -0.1 ? 'traps' : 'delts'; }
      else if (b === 'Arm') { const ap = bn.startsWith('Left') ? armL : armR; r = v.distanceTo(ap) < 0.12 ? 'delts' : fx > 0.05 ? 'biceps' : fx < -0.05 ? 'triceps' : 'arm'; }
      else if (b === 'ForeArm') r = 'forearms';
      this.region[i] = r;
    }
  }

  applyColors(id: string, M: Mus) {
    let attr = this.colorCache[id];
    if (!attr) {
      const n = this.region.length, arr = new Float32Array(n * 3), memo: Record<string, string> = {};
      const hit = (r: string) => { if (!r) return ''; const ks = r === 'delts' ? ['delts', 'frontdelts', 'reardelts'] : [r]; return ks.some(x => M.p.includes(x)) ? 'p' : ks.some(x => M.s.includes(x)) ? 's' : ''; };
      for (let i = 0; i < n; i++) {
        const r = this.region[i], h = memo[r] ?? (memo[r] = hit(r));
        const c = h === 'p' ? COLS.p : h === 's' ? COLS.s : COLS.base;
        arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b;
      }
      attr = this.colorCache[id] = new THREE.BufferAttribute(arr, 3);
    }
    this.surf.geometry.setAttribute('color', attr);
  }

  private aim(bn: string, cn: string, dir: THREE.Vector3) {
    const b = this.bones[bn], c = this.bones[cn]; if (!b || !c) return;
    b.getWorldPosition(_a); c.getWorldPosition(_b); _b.sub(_a); if (_b.lengthSq() < 1e-9) return; _b.normalize();
    _q.setFromUnitVectors(_b, dir); b.getWorldQuaternion(_qw); _qw.premultiply(_q);
    (b.parent as THREE.Object3D).getWorldQuaternion(_qp); b.quaternion.copy(_qp.invert().multiply(_qw)); b.updateMatrixWorld(true);
  }
  private reset() {
    for (const [n, q] of Object.entries(this.rest)) this.bones[n].quaternion.copy(q);
    for (const [b, sd] of this.fist) b.rotateZ((sd === 'Right' ? -1 : 1) * 1.15);
    this.bones.Hips.position.copy(this.hipRest);
    this.model.updateMatrixWorld(true);
  }
  private placeHips(x: number, y: number, z = 0) {
    const h = this.bones.Hips; this.model.updateMatrixWorld(true);
    const t = V().set(x, y, z); (h.parent as THREE.Object3D).worldToLocal(t); h.position.copy(t); this.model.updateMatrixWorld(true);
  }
  p3(x: number, y: number, dl: Dl) { return V().set((x - 100) * this.S + dl.x, (181 - y) * this.S + dl.y, 0); }

  poseSide(J: Joints, anchor: Anchor): Dl {
    const S = this.S, d3 = (a: number[], b: number[]) => V().set(b[0] - a[0], -(b[1] - a[1]), 0).normalize();
    this.reset();
    this.placeHips((J.hip[0] - 100) * S, (181 - J.hip[1]) * S);
    const torso = d3(J.hip, J.sho);
    this.aim('Spine', 'Neck', torso); this.aim('Neck', 'HeadTop_End', torso);
    const down = V().set(0, -0.35, 0);
    this.aim('RightUpLeg', 'RightLeg', d3(J.hip, J.K1)); this.aim('RightLeg', 'RightFoot', d3(J.K1, J.Y1)); this.aim('RightFoot', 'RightToeBase', d3(J.Y1, J.T1).add(down).normalize());
    this.aim('LeftUpLeg', 'LeftLeg', d3(J.hip, J.K2)); this.aim('LeftLeg', 'LeftFoot', d3(J.K2, J.Y2)); this.aim('LeftFoot', 'LeftToeBase', d3(J.Y2, J.T2).add(down).normalize());
    // Left leg swung out to the side (fire hydrants): explicit thigh and shin directions [forward, up, side].
    if (J.th2 && J.sh2) { this.aim('LeftUpLeg', 'LeftLeg', V().set(J.th2[0], J.th2[1], J.th2[2]).normalize()); this.aim('LeftLeg', 'LeftFoot', V().set(J.sh2[0], J.sh2[1], J.sh2[2]).normalize()); }
    if (J.wz != null) {
      // Arms out to the sides (flyes, Y-T-W raises): nearly straight arms, mirrored left and right.
      const dx = J.W1[0] - J.sho[0], dy = -(J.W1[1] - J.sho[1]);
      const up = V().set(dx, dy, J.wz).normalize(), fr = V().set(dx, dy, J.wz * 0.85).normalize();
      this.aim('RightArm', 'RightForeArm', up); this.aim('RightForeArm', 'RightHand', fr);
      this.aim('LeftArm', 'LeftForeArm', up.clone().setZ(-up.z)); this.aim('LeftForeArm', 'LeftHand', fr.clone().setZ(-fr.z));
    } else {
      this.aim('RightArm', 'RightForeArm', d3(J.sho, J.E1)); this.aim('RightForeArm', 'RightHand', d3(J.E1, J.X1));
      this.aim('LeftArm', 'LeftForeArm', d3(J.sho, J.E2)); this.aim('LeftForeArm', 'LeftHand', d3(J.E2, J.X2));
    }
    const off = { x: 0, y: 0 };
    if (anchor.mode === 'fixed') { /* keep the keyframe position */ }
    else if (anchor.mode === 'hands') { const t = this.p3(anchor.x!, anchor.y!, { x: 0, y: 0 }), h = this.wp('RightHand'); off.x = t.x - h.x; off.y = t.y - h.y; }
    else {
      const pts = anchor.mode === 'feet' ? ['RightFoot', 'RightToe_End', 'LeftFoot', 'LeftToe_End'] : ['Hips', 'Spine', 'Spine2', 'Head', 'HeadTop_End', 'RightFoot', 'LeftFoot', 'RightHand', 'LeftHand', 'RightToe_End', 'LeftToe_End', 'RightForeArm', 'LeftForeArm', 'RightLeg', 'LeftLeg'];
      let my = 1e9; for (const n of pts) if (this.bones[n]) my = Math.min(my, this.wp(n).y);
      off.y = -my + (anchor.mode === 'feet' ? 0.035 : 0.07);
      if (anchor.mode === 'feet') off.x = (anchor.x! - 100) * S - this.wp(anchor.foot!).x;
    }
    const hw = this.wp('Hips'); this.placeHips(hw.x + off.x, hw.y + off.y);
    return off;
  }
  // Front view. P (optional) adds legs and shoulders:
  //   legR / legL: [out to the side, down, forward] from the hip joint to the ankle, in demo units (leg = 80);
  //   hz: hips shifted toward the right foot (demo units) so planted feet stay put in lunges;
  //   sh: shrug amount 0..1.
  poseFront(wr: number[], lean = 0, P: any = {}) {
    this.reset();
    // Optional forward hinge (degrees) for bent-over moves like rear delt flies.
    if (lean) { const DR = Math.PI / 180, t = V().set(Math.sin(lean * DR), Math.cos(lean * DR), 0); this.aim('Spine', 'Neck', t); this.aim('Neck', 'HeadTop_End', t); }
    if (P.sh != null) for (const [sd, z] of [['Right', 1], ['Left', -1]] as const) this.aim(sd + 'Shoulder', sd + 'Arm', V().set(0, 0.12 + 0.6 * P.sh, z).normalize());
    const L = 56, [dx, dy] = wr, len = Math.min(L, Math.hypot(dx, dy)), fwd = Math.sqrt(Math.max(0, L * L - len * len));
    const dR = V().set(fwd, -dy, dx).normalize(), dL = V().set(fwd, -dy, -dx).normalize(), down = V().set(0, -1, 0);
    if (P.legR || P.legL) { this.legFront('Right', P.legR || [6, 80], 1); this.legFront('Left', P.legL || [6, 80], -1); }
    else {
      this.aim('RightUpLeg', 'RightLeg', V().set(0, -1, 0.06).normalize()); this.aim('LeftUpLeg', 'LeftLeg', V().set(0, -1, -0.06).normalize());
      this.aim('RightLeg', 'RightFoot', down); this.aim('LeftLeg', 'LeftFoot', down);
    }
    this.aim('RightArm', 'RightForeArm', dR); this.aim('RightForeArm', 'RightHand', dR); this.aim('LeftArm', 'LeftForeArm', dL); this.aim('LeftForeArm', 'LeftHand', dL);
    let my = 1e9; for (const n of ['RightFoot', 'RightToe_End', 'LeftFoot', 'LeftToe_End']) my = Math.min(my, this.wp(n).y);
    const hw = this.wp('Hips'), k = this.legLen() / 80;
    this.placeHips(hw.x, hw.y - my + 0.035, (P.hz || 0) * k);
  }
  private legLen() { return this.wp('RightUpLeg').distanceTo(this.wp('RightLeg')) + this.wp('RightLeg').distanceTo(this.wp('RightFoot')); }
  // Two-bone leg IK in 3D: the ankle goes to the target, the knee bends forward (+x).
  private legFront(sd: 'Right' | 'Left', t: number[], z: number) {
    const H = this.wp(sd + 'UpLeg'), a = H.distanceTo(this.wp(sd + 'Leg')), b = this.wp(sd + 'Leg').distanceTo(this.wp(sd + 'Foot')), k = (a + b) / 80;
    const T = V().set((t[2] || 0) * k, -t[1] * k, z * t[0] * k);
    let d = T.length(); const u = T.clone().normalize(); d = Math.max(Math.abs(a - b) + 1e-3, Math.min((a + b) * 0.999, d));
    const x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x));
    const f = V().set(1, 0, 0); f.sub(u.clone().multiplyScalar(f.dot(u))).normalize();
    const K = u.clone().multiplyScalar(x).add(f.multiplyScalar(h)), F = u.clone().multiplyScalar(d);
    this.aim(sd + 'UpLeg', sd + 'Leg', K.clone().normalize()); this.aim(sd + 'Leg', sd + 'Foot', F.sub(K).normalize());
    this.aim(sd + 'Foot', sd + 'ToeBase', V().set(1, -0.35, 0).normalize());
  }

  buildProps(pr: any, dl: Dl): Props {
    const g = new THREE.Group(), dyn: any = {}, S = this.S;
    const R = (x: number, y: number, w: number, h: number, mat: THREE.Material, dep = 0.42) => {
      const a = this.p3(x, y, dl), b = this.p3(x + w, y + h, dl);
      const m = boxMesh(Math.abs(b.x - a.x), Math.abs(a.y - b.y), dep, mat); m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, 0); g.add(m); return m;
    };
    if (pr.box) R(pr.box[0], pr.box[1], pr.box[2], pr.box[3], M_BOX, 0.5);
    if (pr.bench) { const [x, y, w, h] = pr.bench; R(x, y, w, h + 3, M_PAD, 0.3); R(x + 8, y + h, 5, 181 - y - h, M_DARK, 0.08); R(x + w - 13, y + h, 5, 181 - y - h, M_DARK, 0.08); }
    (pr.lines || []).forEach(([x1, y1, x2, y2, w]: number[]) => { const m = rod(M_PAD, w * S * 0.55); setRod(m, this.p3(x1, y1, dl), this.p3(x2, y2, dl)); g.add(m); });
    if (pr.pullbar) {
      const [x1, x2, y] = pr.pullbar, a = this.p3(x1, y, dl), b = this.p3(x2, y, dl), cx = (a.x + b.x) / 2;
      const bar = rod(M_CHROME, 0.018); setRod(bar, V().set(cx, a.y, -0.6), V().set(cx, a.y, 0.6)); g.add(bar);
      for (const z of [-0.6, 0.6]) { const post = rod(M_DARK, 0.025); setRod(post, V().set(cx, 0, z), V().set(cx, a.y, z)); g.add(post); }
    }
    if (pr.dipbars) {
      // Two parallel bars running front to back at hand height, either side of the body, on posts.
      const [x1, x2, y] = pr.dipbars, a = this.p3(x1, y, dl), b = this.p3(x2, y, dl);
      for (const z of [-0.17, 0.17]) {
        const bar = rod(M_CHROME, 0.02); setRod(bar, V().set(a.x, a.y, z), V().set(b.x, a.y, z)); g.add(bar);
        for (const x of [a.x + 0.05, b.x - 0.05]) { const post = rod(M_DARK, 0.022); setRod(post, V().set(x, 0, z), V().set(x, a.y, z)); g.add(post); }
      }
    }
    if (pr.rail) {
      const a = this.p3(16, 168, dl), b = this.p3(168, 168, dl);
      const r = boxMesh(b.x - a.x, 0.05, 0.12, M_DARK); r.position.set((a.x + b.x) / 2, 0.12, 0); g.add(r);
      const fw = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 32), M_PAD)); fw.rotation.x = Math.PI / 2; const c = this.p3(176, 150, dl); fw.position.set(c.x, c.y, 0); g.add(fw);
    }
    if (pr.bar === 1 || pr.bar === 'back') { dyn.bar = barbell(); g.add(dyn.bar); }
    if (pr.hipbar) { dyn.hipbar = barbell(); g.add(dyn.hipbar); }
    if (pr.db) { dyn.dbR = dumbbell(); dyn.dbL = dumbbell(); g.add(dyn.dbR, dyn.dbL); }
    if (pr.kb) { dyn.kb = kettlebell(); g.add(dyn.kb); }
    if (pr.cable) {
      if (Array.isArray(pr.cable)) { dyn.cable = rod(M_CABLE); dyn.cableTo = this.p3(pr.cable[0], pr.cable[1], dl); dyn.cableTo.z = 0.12; g.add(dyn.cable); }
      else { dyn.cR = rod(M_CABLE); dyn.cL = rod(M_CABLE); g.add(dyn.cR, dyn.cL); }
    }
    if (pr.band) { dyn.band = rod(M_BAND, 0.01); dyn.bandTo = this.p3(pr.band[0], pr.band[1], dl); dyn.bandTo.z = 0.12; g.add(dyn.band); }
    if (pr.bandF) { dyn.bandF = rod(M_BAND, 0.01); g.add(dyn.bandF); }
    if (pr.plate) { dyn.plate = boxMesh(0.04, 0.42, 0.5, M_PAD); g.add(dyn.plate); }
    if (pr.handle) { dyn.handle = rod(M_DARK, 0.015); g.add(dyn.handle); }
    return { g, dyn, dl };
  }

  updateProps(P: Props, pr: any) {
    const d = P.dyn, hR = this.wp('RightHand'), hL = this.wp('LeftHand');
    const palm = (h: THREE.Vector3, f: string) => h.clone().add(h.clone().sub(this.wp(f)).normalize().multiplyScalar(0.06));
    const pR = palm(hR, 'RightForeArm'), pL = palm(hL, 'LeftForeArm');
    if (d.bar) { if (pr.bar === 'back') { const s = this.wp('Spine2'), nk = this.wp('Neck'); d.bar.position.set(s.x * 0.3 + nk.x * 0.7 - 0.05, s.y * 0.3 + nk.y * 0.7 + 0.02, 0); } else d.bar.position.set((pR.x + pL.x) / 2, (pR.y + pL.y) / 2, 0); }
    if (d.hipbar) { const h = this.wp('Hips'); d.hipbar.position.set(h.x + 0.02, h.y + 0.16, 0); }
    if (d.dbR) { d.dbR.position.copy(pR); d.dbL.position.copy(pL); d.dbL.visible = !pr.one; if (pr.one === 'mid') d.dbR.position.set((pR.x + pL.x) / 2, (pR.y + pL.y) / 2, 0); }
    // kb: 'R' = held in one hand (rows, presses); otherwise both hands on the bell.
    if (d.kb) { if (pr.kb === 'R') d.kb.position.copy(pR); else d.kb.position.set((pR.x + pL.x) / 2, (pR.y + pL.y) / 2, 0); }
    if (d.cable) setRod(d.cable, pR, d.cableTo);
    if (d.cR) { setRod(d.cR, pR, V().set(pR.x - 0.2, 2.3, 1.3)); setRod(d.cL, pL, V().set(pL.x - 0.2, 2.3, -1.3)); }
    if (d.band) setRod(d.band, pR, d.bandTo);
    if (d.bandF) setRod(d.bandF, pR, pL);
    if (d.handle) setRod(d.handle, V().set(pR.x, pR.y, pR.z - 0.12), V().set(pR.x, pR.y, pR.z + 0.12));
    if (d.plate) {
      const f = this.wp('RightFoot'), lg = this.wp('RightLeg'), dir = f.clone().sub(lg).normalize();
      d.plate.position.copy(f.clone().add(dir.clone().multiplyScalar(0.09))); d.plate.position.z = 0; d.plate.quaternion.setFromUnitVectors(V().set(1, 0, 0), dir);
    }
  }
}
