// Animated 3D demo: the rigged mannequin performs the exercise with working muscles in red.
// Plain three.js on an expo-gl GLView (iOS, Android and web). We don't use @react-three/fiber's
// <Canvas> here: on React Native's Fabric renderer its context bridge leaks Expo Router's
// navigation context back into the app, which crashes with "nested NavigationContainer".
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { ExpoWebGLRenderingContext, GLView } from 'expo-gl';
import { LinearGradient } from 'expo-linear-gradient';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { LIB, musFor } from '@/lib/data';
import { DEMOS, demoFrame, demoVB } from '@/lib/demos';
import { Rig } from '@/lib/rig';
import MuscleMap from './MuscleMap';

const MODEL = require('../../assets/models/xbot.glb');

// Load the bundled .glb once: expo-asset gives a local file, we read its bytes and parse them.
// GLTFLoader decodes the .glb's JSON with TextDecoder, which Hermes may not provide.
// Minimal UTF-8 fallback, installed only when missing.
if (typeof (globalThis as any).TextDecoder === 'undefined') {
  (globalThis as any).TextDecoder = class {
    decode(input?: ArrayBuffer | ArrayBufferView) {
      if (!input) return '';
      const b = input instanceof ArrayBuffer ? new Uint8Array(input) : new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
      let out = '', i = 0;
      while (i < b.length) {
        let c = b[i++];
        if (c >= 0xf0) c = ((c & 7) << 18) | ((b[i++] & 63) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
        else if (c >= 0xe0) c = ((c & 15) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
        else if (c >= 0xc0) c = ((c & 31) << 6) | (b[i++] & 63);
        out += String.fromCodePoint(c);
      }
      return out;
    }
  };
}

let modelPromise: Promise<any> | undefined;
function loadModel() {
  return (modelPromise ??= (async () => {
    const asset = await Asset.fromModule(MODEL).downloadAsync();
    const buf = Platform.OS === 'web'
      ? await (await fetch(asset.uri)).arrayBuffer()
      : await new File(asset.localUri || asset.uri).arrayBuffer();
    // GLTFLoader sniffs navigator.userAgent, which React Native leaves undefined. Give it an empty
    // string while the parser is created (synchronously, inside parseAsync), then put it back.
    const nav: any = typeof navigator !== 'undefined' ? navigator : null;
    const patchUA = !!nav && typeof nav.userAgent !== 'string';
    const prevUA = patchUA ? Object.getOwnPropertyDescriptor(nav, 'userAgent') : undefined;
    if (patchUA) Object.defineProperty(nav, 'userAgent', { value: '', configurable: true, writable: true });
    try {
      return await new GLTFLoader().parseAsync(buf, '');
    } finally {
      if (patchUA) { if (prevUA) Object.defineProperty(nav, 'userAgent', prevUA); else delete nav.userAgent; }
    }
  })().catch(e => { modelPromise = undefined; throw e; }));
}

// three logs "THREE.WebGLRenderer: <EXT> extension not supported." for optional GPU features it
// probes (e.g. EXT_color_buffer_float when it first uploads the float skeleton texture). Those
// features are only needed to render into float textures, which this scene never does.
let muted = false;
function muteExtensionWarnings() {
  if (muted) return;
  muted = true;
  const warn = console.warn;
  console.warn = (...a: any[]) => {
    const m = a[0];
    if (typeof m === 'string' && m.startsWith('THREE.WebGLRenderer:') && m.endsWith('extension not supported.')) return;
    warn(...a);
  };
}

// Builds the scene on a GL context and animates it. Returns a cleanup function.
async function startScene(gl: ExpoWebGLRenderingContext, id: string, reduced: boolean, alive: () => boolean) {
  const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
  // On native there's no DOM canvas, so three gets a minimal stand-in.
  const canvas: any = (gl as any).canvas && Platform.OS === 'web' ? (gl as any).canvas : {
    width: w, height: h, clientWidth: w, clientHeight: h, style: {},
    addEventListener() {}, removeEventListener() {}, getContext: () => gl,
  };
  // expo-gl's native WebGL 2 context also passes `instanceof WebGLRenderingContext`, and three
  // (r163+) rejects anything that looks like WebGL 1. Hide that constructor while three checks.
  const G = globalThis as any, webgl1 = G.WebGLRenderingContext, native = Platform.OS !== 'web';
  if (native && !(gl as any).supportsWebGL2) throw new Error('WebGL 2 is not available on this device');
  if (native) {
    // expo-gl only implements UNPACK_FLIP_Y_WEBGL and UNPACK_ALIGNMENT, and logs a line for every
    // other pixelStorei call (three sets several each frame for the skeleton texture). The others
    // are no-ops on expo-gl anyway, so skip them quietly.
    const pixelStorei = gl.pixelStorei.bind(gl);
    (gl as any).pixelStorei = (pname: number, param: any) => { if (pname === 0x9240 || pname === 0x0cf5) pixelStorei(pname, param); };
  }
  muteExtensionWarnings();
  let renderer: THREE.WebGLRenderer;
  try {
    if (native) G.WebGLRenderingContext = undefined;
    renderer = new THREE.WebGLRenderer({ canvas, context: gl as any, antialias: true, alpha: true });
  } finally {
    if (native) G.WebGLRenderingContext = webgl1;
  }
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // Dark studio lighting: soft fill, warm key with shadows, and cool rim lights that outline the figure.
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, w / h, 0.05, 50);
  scene.add(new THREE.HemisphereLight('#dfe6ff', '#1a1a22', 0.9));
  const rimL = new THREE.DirectionalLight('#7fa8ff', 3.2), rimR = new THREE.DirectionalLight('#9fc0ff', 2.2);
  rimL.position.set(-2.5, 2.4, -3); rimR.position.set(2.8, 1.8, -2.6);
  scene.add(rimL, rimR);
  const key = new THREE.DirectionalLight('#fff4ec', 2.6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0008;
  Object.assign(key.shadow.camera, { left: -2.2, right: 2.2, top: 2.6, bottom: -1 });
  key.shadow.camera.updateProjectionMatrix();
  scene.add(key, key.target);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ opacity: 0.45 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const gltf = await loadModel();
  if (!alive()) { renderer.dispose(); return () => {}; }
  const rig: Rig = gltf.scene.userData.rig || (gltf.scene.userData.rig = new Rig(gltf.scene));
  const D = DEMOS[id], pr = D.pr || {}, front = D.m === 'front';
  const M = musFor(LIB.find(m => m.id === id)!.name);

  // Equipment is placed once, using the pose at the start of the loop to line it up with the body.
  let dl = { x: 0, y: 0 };
  if (!front) { const f0: any = demoFrame(id, D.loop ? 0 : 1); dl = rig.poseSide(f0.J, f0.anchor); }
  const props = rig.buildProps(pr, dl);
  scene.add(gltf.scene, props.g);
  rig.applyColors(id, M);

  // Frame the camera on the movement.
  const [vx, vy, vw, vh] = demoVB(id), S = rig.S;
  const target = front ? new THREE.Vector3(0, 0.95, 0) : new THREE.Vector3((vx + vw / 2 - 100) * S + props.dl.x, (181 - (vy + vh / 2)) * S + props.dl.y, 0);
  const fh = front ? 2.15 : vh * S * 1.02, az = THREE.MathUtils.degToRad(front ? (D.lean ? 38 : 72) : 24), el = THREE.MathUtils.degToRad(7);
  const dist = (fh / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.06;
  camera.position.set(target.x + Math.sin(az) * Math.cos(el) * dist, target.y + Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  key.position.set(target.x + 1.6, target.y + 3.6, 2.6);
  key.target.position.copy(target);
  key.target.updateMatrixWorld();

  // A glossy dark platform with a thin glowing rim under the figure.
  const plat = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.95, 64), new THREE.MeshStandardMaterial({ color: '#1d1e25', roughness: 0.32, metalness: 0.25 }));
  disc.receiveShadow = true;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 0.95, 96), new THREE.MeshBasicMaterial({ color: '#ff5a2a', transparent: true, opacity: 0.8 }));
  ring.position.y = 0.001;
  plat.add(disc, ring);
  plat.rotation.x = -Math.PI / 2;
  plat.position.set(target.x, 0.002, 0);
  scene.add(plat);

  const clock = new THREE.Clock();
  let raf = 0;
  const tick = () => {
    if (!alive()) return;
    const dur = D.dur || (D.hold ? 3 : 2.6), p = (clock.getElapsedTime() / dur) % 1;
    const s = reduced ? (D.loop ? 0 : 1) : D.loop ? p : (1 - Math.cos(2 * Math.PI * p)) / 2;
    const f: any = demoFrame(id, s);
    if (f.mode === 'front') rig.poseFront(f.P.wr, D.lean); else rig.poseSide(f.J, f.anchor);
    rig.updateProps(props, pr);
    renderer.render(scene, camera);
    gl.endFrameEXP?.();
    raf = requestAnimationFrame(tick);
  };
  tick();

  return () => {
    cancelAnimationFrame(raf);
    scene.remove(gltf.scene, props.g); // the model is shared between screens
    renderer.dispose();
  };
}

export default function Demo3D({ id, height = 360 }: { id: string; height?: number }) {
  const [reduced, setReduced] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);
  const cleanup = useRef<(() => void) | null>(null);
  const mounted = useRef(true);
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => setReduced(false)); }, []);
  useEffect(() => () => { mounted.current = false; cleanup.current?.(); }, []);
  const name = LIB.find(m => m.id === id)?.name || id;
  if (!DEMOS[id] || failed) return <MuscleMap name={name} height={height} />;

  return (
    <View style={{ height, borderRadius: 12, overflow: 'hidden' }} accessible accessibilityRole="image"
      accessibilityLabel={`Animated 3D figure doing a ${name}, with the working muscles highlighted in orange`}>
      <LinearGradient colors={['#2b2c34', '#121216', '#08080a']} locations={[0, 0.65, 1]} style={StyleSheet.absoluteFill} />
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <RadialGradient id="spot" cx="50%" cy="42%" rx="55%" ry="50%">
            <Stop offset="0" stopColor="#8fb0ff" stopOpacity={0.22} />
            <Stop offset="1" stopColor="#8fb0ff" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#spot)" />
      </Svg>
      {reduced !== null && (
        <GLView key={id} style={{ flex: 1 }} onContextCreate={gl => {
          startScene(gl, id, reduced, () => mounted.current)
            .then(stop => { if (mounted.current) cleanup.current = stop; else stop(); })
            .catch(e => { console.warn('3D demo failed', e); if (mounted.current) setFailed(true); });
        }} />
      )}
    </View>
  );
}
