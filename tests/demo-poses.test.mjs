import './compile.mjs'; // compiles lib/ first
// Poses the real X Bot through every frame of every 3D demo and checks the result.
// Requires fuzz.mjs to have compiled lib/ into node_modules/.cache/minifit-test first.
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

const root = process.cwd(), out = path.join(root, 'node_modules/.cache/minifit-test');
const imp = f => import(pathToFileURL(path.join(out, f + '.mjs')).href);
const THREE = await import(pathToFileURL(path.join(root, 'node_modules/three/build/three.module.js')).href);
const { GLTFLoader } = await import(pathToFileURL(path.join(root, 'node_modules/three/examples/jsm/loaders/GLTFLoader.js')).href);
const { Rig } = await imp('rig');
const { DEMOS, demoFrame, demoVB } = await imp('demos');
const { LIB, musFor } = await imp('data');

const buf = fs.readFileSync(path.join(root, 'assets/models/xbot.glb'));
const gltf = await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '');
const rig = new Rig(gltf.scene);
const scene = new THREE.Scene(); scene.add(gltf.scene);

const problems = [];
const note = (id, msg) => { if (!problems.find(p => p.id === id && p.msg === msg)) problems.push({ id, msg }); };
const KEY = ['Head', 'HeadTop_End', 'Hips', 'LeftHand', 'RightHand', 'LeftFoot', 'RightFoot', 'LeftToe_End', 'RightToe_End', 'LeftForeArm', 'RightForeArm', 'LeftLeg', 'RightLeg', 'Spine2'];
const ASPECT = 343 / 380; // phone: card width ~343pt, demo height 380pt

let frames = 0;
for (const id of Object.keys(DEMOS)) {
  const D = DEMOS[id], pr = D.pr || {}, front = D.m === 'front';
  try {
    rig.applyColors(id, musFor(LIB.find(m => m.id === id).name));
    let dl = { x: 0, y: 0 };
    if (!front) { const f0 = demoFrame(id, D.loop ? 0 : 1); dl = rig.poseSide(f0.J, f0.anchor); }
    const props = rig.buildProps(pr, dl);
    scene.add(props.g);
    // Same camera framing as Demo3D.tsx
    const [vx, vy, vw, vh] = demoVB(id), S = rig.S;
    const target = front ? new THREE.Vector3(0, 0.95, 0) : new THREE.Vector3((vx + vw / 2 - 100) * S + props.dl.x, (181 - (vy + vh / 2)) * S + props.dl.y, 0);
    const cam = new THREE.PerspectiveCamera(26, ASPECT, 0.05, 50);
    const fh = front ? 2.15 : vh * S * 1.02, az = THREE.MathUtils.degToRad(D.az ?? (front ? (D.lean ? 38 : 72) : 24)), el = THREE.MathUtils.degToRad(7);
    const dist = (fh / 2) / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * 1.1;
    cam.position.set(target.x + Math.sin(az) * Math.cos(el) * dist, target.y + Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
    cam.lookAt(target); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    let minY = 1e9, maxOut = 0, minFootY = 1e9;
    for (let s = 0; s <= 1.0001; s += 0.05) {
      frames++;
      const f = demoFrame(id, s);
      if (f.mode === 'front') rig.poseFront(f.P.wr, D.lean, f.P); else rig.poseSide(f.J, f.anchor);
      rig.updateProps(props, pr);
      scene.updateMatrixWorld(true);
      for (const b of KEY) {
        const v = rig.bones[b]?.getWorldPosition(new THREE.Vector3());
        if (!v) { note(id, 'missing bone ' + b); continue; }
        if (![v.x, v.y, v.z].every(Number.isFinite)) { note(id, `NaN position for ${b} at s=${s.toFixed(2)}`); continue; }
        minY = Math.min(minY, v.y);
        if (/Foot|Toe/.test(b)) minFootY = Math.min(minFootY, v.y);
        const p = v.clone().project(cam);
        maxOut = Math.max(maxOut, Math.abs(p.x), Math.abs(p.y));
      }
      props.g.traverse(o => { if (o.isMesh && ![o.position.x, o.position.y, o.position.z].every(Number.isFinite)) note(id, 'equipment has NaN position'); });
    }
    if (minY < -0.06) note(id, `body sinks ${(-minY * 100).toFixed(0)} cm below the floor`);
    if (pr.pullbar == null && minFootY > 0.25 && !/plank|bridge|bench|thrust|dead-bug|bird|press|row|curl|leg-press|hanging|pull-up|fly|seated|bike|dragon-flag|l-sit|hollow|dip/.test(id)) note(id, `feet float ${(minFootY * 100).toFixed(0)} cm above the floor`);
    if (maxOut > 1.0) note(id, `part of the body goes off-screen (${(maxOut * 100).toFixed(0)}% of half-width/height)`);
    else if (maxOut > 0.95) note(id, `body touches the edge of the frame (${(maxOut * 100).toFixed(0)}%)`);
    scene.remove(props.g);
  } catch (e) { note(id, 'threw: ' + e.message); }
}
console.log(`demos: ${Object.keys(DEMOS).length}, frames posed: ${frames}, problems: ${problems.length}`);
for (const p of problems) console.log(`- ${p.id}: ${p.msg}`);
if (problems.length) process.exitCode = 1;
