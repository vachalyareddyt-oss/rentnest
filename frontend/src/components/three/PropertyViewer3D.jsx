import React, { Suspense, useRef, useState, useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  OrbitControls,
  useGLTF,
  Environment,
  ContactShadows,
  Html,
  useProgress,
  Sky,
} from '@react-three/drei';
import { Button, Space, Tooltip } from 'antd';
import {
  RotateCcw,
  Maximize2,
  Minimize2,
  Play,
  Pause,
  Eye,
  Compass,
  Layers,
  Box,
  Sun,
  Sunset,
  Moon,
  Navigation,
} from 'lucide-react';
import * as THREE from 'three';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { resolveMediaUrl } from '../../services/api';

/* -------------------- Procedural PBR Texture Factory -------------------- */
function createCanvasTexture(size, drawFn, repeatX = 1, repeatY = 1, isColor = true) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function buildPBRTextures() {
  // Subtle stucco plaster wall texture
  const plaster = createCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#ece6db';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 4800; i++) {
      const x = Math.random() * s;
      const y = Math.random() * s;
      const v = 220 + Math.floor(Math.random() * 28 - 14);
      ctx.fillStyle = `rgba(${v},${v - 5},${v - 12},0.35)`;
      ctx.fillRect(x, y, 2 + Math.random() * 2, 2 + Math.random() * 2);
    }
  });

  // Interlocking concrete / stone pavers
  const stone = createCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#b9b5ad';
    ctx.fillRect(0, 0, s, s);
    const tileW = 64;
    const tileH = 32;
    for (let row = 0; row < s / tileH; row++) {
      const offset = row % 2 === 0 ? 0 : tileW / 2;
      for (let col = -1; col < s / tileW + 1; col++) {
        const shade = 175 + Math.floor(Math.random() * 26 - 13);
        ctx.fillStyle = `rgb(${shade},${shade - 3},${shade - 7})`;
        ctx.fillRect(col * tileW + offset + 2, row * tileH + 2, tileW - 4, tileH - 4);
      }
    }
    for (let i = 0; i < 2000; i++) {
      ctx.fillStyle = `rgba(90,85,78,${Math.random() * 0.14})`;
      ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
    }
  });

  // Natural lawn grass variation
  const grass = createCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#4e7c44';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 6500; i++) {
      const x = Math.random() * s;
      const y = Math.random() * s;
      const g = 105 + Math.floor(Math.random() * 48);
      const r = 60 + Math.floor(Math.random() * 34);
      const b = 48 + Math.floor(Math.random() * 24);
      ctx.fillStyle = `rgba(${r},${g},${b},0.6)`;
      ctx.fillRect(x, y, 1.5, 4);
    }
  });

  // Warm teak wood planks
  const wood = createCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#754b2d';
    ctx.fillRect(0, 0, s, s);
    const plankH = 32;
    for (let r = 0; r < s / plankH; r++) {
      const y0 = r * plankH;
      const baseR = 110 + Math.floor(Math.random() * 28 - 14);
      const baseG = Math.floor(baseR * 0.65);
      const baseB = Math.floor(baseR * 0.39);
      ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
      ctx.fillRect(0, y0 + 1, s, plankH - 2);
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = `rgba(45,25,12,${Math.random() * 0.16})`;
        ctx.fillRect(0, y0 + Math.random() * plankH, s, 1);
      }
      ctx.fillStyle = 'rgba(30,16,8,0.45)';
      ctx.fillRect(0, y0, s, 2);
    }
  });

  // Terracotta barrel tiles
  const terracotta = createCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#a84f32';
    ctx.fillRect(0, 0, s, s);
    const cols = 8;
    const w = s / cols;
    for (let c = 0; c < cols; c++) {
      const grad = ctx.createLinearGradient(c * w, 0, (c + 1) * w, 0);
      grad.addColorStop(0, '#7c341f');
      grad.addColorStop(0.5, '#c86847');
      grad.addColorStop(1, '#7a331e');
      ctx.fillStyle = grad;
      ctx.fillRect(c * w, 0, w, s);
    }
    for (let y = 0; y < s; y += 32) {
      ctx.fillStyle = 'rgba(50,18,10,0.4)';
      ctx.fillRect(0, y, s, 3);
    }
  });

  // Asphalt road grain
  const asphalt = createCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#3b3e42';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 7000; i++) {
      const v = 42 + Math.floor(Math.random() * 44);
      ctx.fillStyle = `rgba(${v},${v},${v + 2},0.55)`;
      ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
    }
  });

  return { plaster, stone, grass, wood, terracotta, asphalt };
}

/* -------------------- Scene Mood Presets -------------------- */
const LIGHTING_MODES = {
  day: {
    label: 'Daylight',
    bg: '#c7dff2',
    fog: '#d9e8f5',
    sunPos: [18, 22, 14],
    sunColor: '#fff8ec',
    sunIntensity: 2.0,
    ambIntensity: 0.55,
    hemiSky: '#cfe7ff',
    hemiGround: '#6f7e5b',
    hemiIntensity: 0.65,
    glowIntensity: 0.05,
    skyTurbidity: 4.5,
    skyRayleigh: 1.4,
    envPreset: 'apartment',
  },
  golden: {
    label: 'Golden Hour',
    bg: '#e2b591',
    fog: '#dfbe9f',
    sunPos: [-22, 6.5, 14],
    sunColor: '#ffb774',
    sunIntensity: 2.2,
    ambIntensity: 0.42,
    hemiSky: '#ffd2a6',
    hemiGround: '#594b3b',
    hemiIntensity: 0.55,
    glowIntensity: 0.85,
    skyTurbidity: 8.5,
    skyRayleigh: 2.4,
    envPreset: 'sunset',
  },
  evening: {
    label: 'Evening',
    bg: '#1c2a3e',
    fog: '#1e2c40',
    sunPos: [-12, 4, -14],
    sunColor: '#8baad9',
    sunIntensity: 0.7,
    ambIntensity: 0.28,
    hemiSky: '#3b5170',
    hemiGround: '#1b2126',
    hemiIntensity: 0.45,
    glowIntensity: 2.1,
    skyTurbidity: 10,
    skyRayleigh: 0.5,
    envPreset: 'night',
  },
};

const CAMERA_PRESETS = {
  exterior: { pos: [12.0, 6.2, 12.8], target: [0, 2.2, 0] },
  street: { pos: [4.2, 2.2, 11.2], target: [0, 2.4, -0.4] },
  interior: { pos: [2.8, 2.8, 4.4], target: [0, 1.3, -0.8] },
  top: { pos: [0.2, 15.2, 5.2], target: [0, 0.5, -0.4] },
};

function LoadingOverlay() {
  const { progress } = useProgress();
  return (
    <Html center>
      <div className="bg-white/95 backdrop-blur px-5 py-3.5 rounded-xl shadow-lg border border-slate-200 text-center min-w-[195px]">
        <div className="w-7 h-7 border-[3px] border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
        <div className="text-xs font-semibold text-[#0f2942]">
          Loading 360° Architecture… {Math.round(progress)}%
        </div>
      </div>
    </Html>
  );
}

function GLBModel({ url, lightingMode }) {
  const { scene } = useGLTF(url);
  const textures = useMemo(() => buildPBRTextures(), []);
  const glowRefs = useRef([]);

  const cloned = useMemo(() => {
    const copy = scene.clone(true);
    const box = new THREE.Box3().setFromObject(copy);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 1);
    const scale = 11.2 / maxDim;
    copy.scale.setScalar(scale);
    copy.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

    glowRefs.current = [];

    copy.traverse((child) => {
      if (!child.isMesh) return;
      child.castShadow = true;
      child.receiveShadow = true;

      const origMat = child.material;
      if (!origMat) return;
      const matName = (origMat.name || '').toLowerCase();
      const baseColor = origMat.color ? origMat.color.clone() : new THREE.Color('#e2e8f0');

      if (matName.includes('glass')) {
        child.material = new THREE.MeshPhysicalMaterial({
          name: matName,
          color: baseColor,
          transparent: true,
          opacity: 0.62,
          roughness: 0.08,
          metalness: 0.15,
          reflectivity: 0.9,
          envMapIntensity: 1.4,
          side: THREE.DoubleSide,
        });
        child.castShadow = false;
      } else if (matName.includes('pool')) {
        child.material = new THREE.MeshPhysicalMaterial({
          name: matName,
          color: new THREE.Color('#139bb0'),
          transparent: true,
          opacity: 0.86,
          roughness: 0.05,
          metalness: 0.1,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
          envMapIntensity: 1.3,
        });
      } else if (matName.includes('warmglow')) {
        const gm = new THREE.MeshStandardMaterial({
          name: matName,
          color: new THREE.Color('#f7e2b5'),
          emissive: new THREE.Color('#ffcf78'),
          emissiveIntensity: LIGHTING_MODES.day.glowIntensity,
          roughness: 0.25,
          metalness: 0.05,
        });
        child.material = gm;
        glowRefs.current.push(gm);
      } else if (matName.includes('wall') || matName.includes('white') || matName.includes('navy')) {
        child.material = new THREE.MeshStandardMaterial({
          name: matName,
          color: baseColor,
          map: textures.plaster,
          bumpMap: textures.plaster,
          bumpScale: 0.025,
          roughness: 0.88,
          metalness: 0.02,
        });
      } else if (matName.includes('stone')) {
        child.material = new THREE.MeshStandardMaterial({
          name: matName,
          color: baseColor,
          map: textures.stone,
          bumpMap: textures.stone,
          bumpScale: 0.04,
          roughness: 0.86,
          metalness: 0.04,
        });
      } else if (matName.includes('grass') || matName.includes('lawn')) {
        child.material = new THREE.MeshStandardMaterial({
          name: matName,
          color: baseColor,
          map: textures.grass,
          bumpMap: textures.grass,
          bumpScale: 0.05,
          roughness: 0.96,
          metalness: 0.0,
        });
      } else if (matName.includes('wood') || matName.includes('deck') || matName.includes('floorwood')) {
        child.material = new THREE.MeshStandardMaterial({
          name: matName,
          color: baseColor,
          map: textures.wood,
          bumpMap: textures.wood,
          bumpScale: 0.035,
          roughness: 0.68,
          metalness: 0.04,
        });
      } else if (matName.includes('terracotta')) {
        child.material = new THREE.MeshStandardMaterial({
          name: matName,
          color: baseColor,
          map: textures.terracotta,
          bumpMap: textures.terracotta,
          bumpScale: 0.07,
          roughness: 0.78,
          metalness: 0.04,
        });
      } else if (matName.includes('road')) {
        child.material = new THREE.MeshStandardMaterial({
          name: matName,
          color: baseColor,
          map: textures.asphalt,
          bumpMap: textures.asphalt,
          bumpScale: 0.03,
          roughness: 0.95,
          metalness: 0.02,
        });
      }
    });

    return copy;
  }, [scene, textures]);

  useEffect(() => {
    const intensity = LIGHTING_MODES[lightingMode]?.glowIntensity ?? 0.05;
    glowRefs.current.forEach((mat) => {
      mat.emissiveIntensity = intensity;
    });
  }, [lightingMode]);

  useEffect(() => {
    return () => {
      Object.values(textures).forEach((t) => t.dispose());
    };
  }, [textures]);

  return <primitive object={cloned} />;
}

function SurroundingTerrain({ mode }) {
  const groundColor = mode === 'evening' ? '#24302a' : mode === 'golden' ? '#6d7552' : '#7b9467';
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
      <circleGeometry args={[90, 64]} />
      <meshStandardMaterial color={groundColor} roughness={0.98} metalness={0} />
    </mesh>
  );
}

function CameraRig({ presetKey, controlsRef, resetCounter }) {
  const { camera } = useThree();
  const desiredPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.exterior.pos));
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.exterior.target));
  const animating = useRef(false);

  useEffect(() => {
    const preset = CAMERA_PRESETS[presetKey] || CAMERA_PRESETS.exterior;
    desiredPos.current.set(...preset.pos);
    desiredTarget.current.set(...preset.target);
    animating.current = true;
  }, [presetKey, resetCounter]);

  useFrame((_state, delta) => {
    if (!animating.current || !controlsRef.current) return;
    const speed = Math.min(1, delta * 4.2);
    camera.position.lerp(desiredPos.current, speed);
    controlsRef.current.target.lerp(desiredTarget.current, speed);
    controlsRef.current.update();
    if (
      camera.position.distanceTo(desiredPos.current) < 0.08 &&
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.08
    ) {
      animating.current = false;
    }
  });

  return null;
}

export function PropertyViewer3D({
  modelUrl,
  label = '360° Property Visualization',
  fallbackImage,
  isArchitecturalPreview = false,
}) {
  const resolvedUrl = resolveMediaUrl(modelUrl);
  const containerRef = useRef(null);
  const controlsRef = useRef(null);
  const [preset, setPreset] = useState('exterior');
  const [lightMode, setLightMode] = useState('day');
  const [autoRotate, setAutoRotate] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [resetCounter, setResetCounter] = useState(0);

  const mood = LIGHTING_MODES[lightMode] || LIGHTING_MODES.day;

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // ignore if denied
    }
  };

  const fallbackUI = (
    <div className="relative rounded-2xl overflow-hidden bg-slate-900 aspect-[16/10] flex items-center justify-center">
      {fallbackImage && (
        <img
          src={resolveMediaUrl(fallbackImage)}
          alt="Property fallback view"
          className="w-full h-full object-cover opacity-50"
        />
      )}
      <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-white bg-slate-900/55">
        <Box size={32} className="mb-2 text-teal-300" />
        <p className="font-semibold">3D WebGL view is not available on this device.</p>
        <p className="text-xs text-slate-300 mt-1">Switch to the photo gallery tab to browse images.</p>
      </div>
    </div>
  );

  return (
    <ErrorBoundary fallback={fallbackUI}>
      <div
        ref={containerRef}
        className={`relative w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 ${
          isFullscreen ? 'h-screen rounded-none' : 'h-[440px] sm:h-[520px]'
        }`}
      >
        {/* Top Overlay Controls */}
        <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto inline-flex items-center gap-2 bg-[#0f2942]/88 backdrop-blur-md text-white text-xs font-semibold px-3.5 py-1.5 rounded-full shadow-md">
            <Compass size={14} className="text-teal-300" />
            <span>{label}</span>
            <span className="text-teal-200 font-normal hidden sm:inline">• 360° Interactive</span>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            {/* Time-of-Day Switcher */}
            <div className="flex items-center bg-white/90 backdrop-blur-md px-1 py-1 rounded-full shadow-sm border border-slate-200/80">
              {[
                { key: 'day', title: 'Daylight', icon: <Sun size={13} /> },
                { key: 'golden', title: 'Golden Hour', icon: <Sunset size={13} /> },
                { key: 'evening', title: 'Evening Glow', icon: <Moon size={13} /> },
              ].map((m) => (
                <Tooltip key={m.key} title={m.title}>
                  <button
                    onClick={() => setLightMode(m.key)}
                    className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                      lightMode === m.key
                        ? 'bg-[#0f2942] text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {m.icon}
                  </button>
                </Tooltip>
              ))}
            </div>

            {/* Playback & Fullscreen */}
            <div className="flex items-center gap-0.5 bg-white/90 backdrop-blur-md px-1.5 py-0.5 rounded-full shadow-sm border border-slate-200/80">
              <Tooltip title={autoRotate ? 'Pause 360° orbit' : 'Resume 360° orbit'}>
                <Button
                  type="text"
                  size="small"
                  icon={autoRotate ? <Pause size={14} /> : <Play size={14} />}
                  onClick={() => setAutoRotate((r) => !r)}
                />
              </Tooltip>
              <Tooltip title="Reset camera">
                <Button
                  type="text"
                  size="small"
                  icon={<RotateCcw size={14} />}
                  onClick={() => {
                    setPreset('exterior');
                    setResetCounter((c) => c + 1);
                  }}
                />
              </Tooltip>
              <Tooltip title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen 360°'}>
                <Button
                  type="text"
                  size="small"
                  icon={isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                  onClick={toggleFullscreen}
                />
              </Tooltip>
            </div>
          </div>
        </div>

        <Canvas
          shadows
          dpr={[1, 2]}
          gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
          camera={{ position: CAMERA_PRESETS.exterior.pos, fov: 40, near: 0.1, far: 180 }}
        >
          <color attach="background" args={[mood.bg]} />
          <fog attach="fog" args={[mood.fog, 22, 68]} />

          {lightMode !== 'evening' && (
            <Sky
              distance={450}
              sunPosition={mood.sunPos}
              turbidity={mood.skyTurbidity}
              rayleigh={mood.skyRayleigh}
              mieCoefficient={0.005}
              mieDirectionalG={0.82}
            />
          )}

          <ambientLight intensity={mood.ambIntensity} />
          <hemisphereLight args={[mood.hemiSky, mood.hemiGround, mood.hemiIntensity]} />
          <directionalLight
            position={mood.sunPos}
            intensity={mood.sunIntensity}
            color={mood.sunColor}
            castShadow
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
            shadow-camera-near={1}
            shadow-camera-far={55}
            shadow-camera-left={-14}
            shadow-camera-right={14}
            shadow-camera-top={14}
            shadow-camera-bottom={-14}
            shadow-bias={-0.0004}
          />
          <directionalLight position={[-12, 8, -10]} intensity={0.38} color="#dbeafe" />

          <Suspense fallback={<LoadingOverlay />}>
            <GLBModel url={resolvedUrl} lightingMode={lightMode} />
            <SurroundingTerrain mode={lightMode} />
            <Environment preset={mood.envPreset} />
            <ContactShadows position={[0, 0.015, 0]} opacity={0.38} scale={26} blur={2.4} far={10} />
          </Suspense>

          <CameraRig presetKey={preset} controlsRef={controlsRef} resetCounter={resetCounter} />
          <OrbitControls
            ref={controlsRef}
            enableDamping
            dampingFactor={0.06}
            autoRotate={autoRotate}
            autoRotateSpeed={0.75}
            minDistance={2.8}
            maxDistance={28}
            maxPolarAngle={Math.PI / 2 - 0.025}
          />
        </Canvas>

        {/* Bottom Camera Presets */}
        <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto bg-white/92 backdrop-blur-md px-1.5 py-1 rounded-full shadow-md border border-slate-200">
            <Space size={3}>
              {[
                { key: 'exterior', label: '360° Exterior', icon: <Compass size={13} /> },
                { key: 'street', label: 'Street View', icon: <Navigation size={13} /> },
                { key: 'interior', label: 'Interior', icon: <Eye size={13} /> },
                { key: 'top', label: 'Aerial', icon: <Layers size={13} /> },
              ].map((btn) => (
                <button
                  key={btn.key}
                  onClick={() => {
                    setPreset(btn.key);
                    setAutoRotate(false);
                    setResetCounter((c) => c + 1);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    preset === btn.key
                      ? 'bg-[#0f2942] text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {btn.icon}
                  <span className="hidden sm:inline">{btn.label}</span>
                  <span className="sm:hidden">{btn.label.split(' ')[0]}</span>
                </button>
              ))}
            </Space>
          </div>

          <span className="hidden md:inline-block text-[11px] font-medium text-slate-700 bg-white/88 backdrop-blur px-3 py-1 rounded-full border border-slate-200">
            {isArchitecturalPreview
              ? 'Representative 3D architectural view • Drag to orbit 360°'
              : 'Drag to orbit 360° • Scroll / pinch to zoom'}
          </span>
        </div>
      </div>
    </ErrorBoundary>
  );
}
