// Animated 3D demo: the rigged mannequin performs the exercise with working muscles in red.
// One import works on iOS, Android and web: React Native resolves @react-three/fiber to its native build.
import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { LIB, musFor } from '@/lib/data';
import { DEMOS, demoFrame, demoVB } from '@/lib/demos';
import { Rig } from '@/lib/rig';
import { C } from '@/lib/theme';
import MuscleMap from './MuscleMap';

const MODEL = require('../../assets/models/xbot.glb');

function Mannequin({ id, reduced }: { id: string; reduced: boolean }) {
  const gltf = useLoader(GLTFLoader, MODEL) as any;
  const rig: Rig = useMemo(() => gltf.scene.userData.rig || (gltf.scene.userData.rig = new Rig(gltf.scene)), [gltf]);
  const D = DEMOS[id], pr = D.pr || {}, front = D.m === 'front';
  const M = useMemo(() => musFor(LIB.find(m => m.id === id)!.name), [id]);
  const { camera } = useThree();
  const key = useRef<THREE.DirectionalLight>(null);

  // Equipment is placed once, using the pose at the start of the loop to line it up with the body.
  const props = useMemo(() => {
    let dl = { x: 0, y: 0 };
    if (!front) { const f0: any = demoFrame(id, D.loop ? 0 : 1); dl = rig.poseSide(f0.J, f0.anchor); }
    return rig.buildProps(pr, dl);
  }, [id, rig]);

  useEffect(() => {
    rig.applyColors(id, M);
    const [vx, vy, vw, vh] = demoVB(id), S = rig.S;
    const target = front ? new THREE.Vector3(0, 0.95, 0) : new THREE.Vector3((vx + vw / 2 - 100) * S + props.dl.x, (181 - (vy + vh / 2)) * S + props.dl.y, 0);
    const h = front ? 2.15 : vh * S * 1.02, az = THREE.MathUtils.degToRad(front ? 72 : 24), el = THREE.MathUtils.degToRad(7);
    const cam = camera as THREE.PerspectiveCamera;
    const dist = (h / 2) / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * 1.06;
    cam.position.set(target.x + Math.sin(az) * Math.cos(el) * dist, target.y + Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
    cam.lookAt(target); cam.updateProjectionMatrix();
    if (key.current) { key.current.position.set(target.x + 1.6, target.y + 3.6, 2.6); key.current.target.position.copy(target); key.current.target.updateMatrixWorld(); }
  }, [id, rig, camera, props]);

  useFrame(({ clock }) => {
    const dur = D.dur || (D.hold ? 3 : 2.6), p = (clock.elapsedTime / dur) % 1;
    const s = reduced ? (D.loop ? 0 : 1) : D.loop ? p : (1 - Math.cos(2 * Math.PI * p)) / 2;
    const f: any = demoFrame(id, s);
    if (f.mode === 'front') rig.poseFront(f.P.wr); else rig.poseSide(f.J, f.anchor);
    rig.updateProps(props, pr);
  });

  return (
    <>
      <hemisphereLight args={['#ffffff', '#9a9aa4', 1.25]} />
      <directionalLight ref={key} intensity={2.4} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0008}
        shadow-camera-left={-2.2} shadow-camera-right={2.2} shadow-camera-top={2.6} shadow-camera-bottom={-1} />
      <directionalLight position={[-3, 3, -2]} intensity={0.9} color="#fff0ea" />
      <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[20, 20]} /><shadowMaterial opacity={0.22} /></mesh>
      <primitive object={gltf.scene} />
      <primitive object={props.g} />
    </>
  );
}

class Boundary extends React.Component<{ fallback: React.ReactNode; children: React.ReactNode }, { err: boolean }> {
  state = { err: false };
  static getDerivedStateFromError() { return { err: true }; }
  render() { return this.state.err ? this.props.fallback : this.props.children; }
}

export default function Demo3D({ id, height = 360 }: { id: string; height?: number }) {
  const [reduced, setReduced] = useState(false);
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => {}); }, []);
  const name = LIB.find(m => m.id === id)?.name || id;
  if (!DEMOS[id]) return <MuscleMap name={name} height={height} />;
  return (
    <View style={{ height, borderRadius: 12, overflow: 'hidden' }}>
      <LinearGradient colors={[C.tile1, C.tile2]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <Boundary fallback={<MuscleMap name={name} height={height} />}>
        <Canvas shadows camera={{ fov: 26, near: 0.05, far: 50, position: [0, 1, 5] }}
          onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; gl.shadowMap.type = THREE.PCFSoftShadowMap; }}>
          <Suspense fallback={null}><Mannequin id={id} reduced={reduced} /></Suspense>
        </Canvas>
      </Boundary>
    </View>
  );
}
