import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  buildCar3D,
  buildTurntable,
  type Car3DHandle,
  type TurntableHandle,
} from '../engine/car3dBuilder.ts';
import type { CarTuning, EquippedParts, LiveryConfig } from '../types.ts';

export type CameraPresetKey = 'threeQuarter' | 'side' | 'top' | 'rear' | 'auto';

interface CameraPose {
  pos: [number, number, number];
  target: [number, number, number];
}

const CAMERA_POSES: Record<Exclude<CameraPresetKey, 'auto'>, CameraPose> = {
  threeQuarter: { pos: [4.15, 1.92, 4.2], target: [0.0, 0.44, 0.0] },
  side: { pos: [0.0, 0.62, 5.6], target: [0.0, 0.42, 0.0] },
  top: { pos: [0.16, 5.95, 0.56], target: [0.0, 0.24, 0.0] },
  rear: { pos: [-4.55, 1.38, 1.65], target: [-0.22, 0.48, 0.0] },
};

const CAMERA_BUTTONS: { key: CameraPresetKey; label: string }[] = [
  { key: 'threeQuarter', label: '3/4 視角' },
  { key: 'side', label: '正側面' },
  { key: 'top', label: '俯視氣動' },
  { key: 'rear', label: '氣瓶尾視' },
  { key: 'auto', label: '自動旋轉' },
];

export interface Car3DViewportProps {
  aero: number;
  mfg: number;
  carWeight: number;
  flags: string[];
  equippedParts?: EquippedParts;
  carVersion?: 'V.1' | 'V.2' | 'V.3';
  compact?: boolean;
  upgradeKey?: number;
  showAirflow: boolean;
  onToggleAirflow: () => void;
  livery?: LiveryConfig;
  tuning?: CarTuning;
  sponsorDecals?: string[];
  cfdHeatmap?: boolean;
  onToggleCfdHeatmap?: () => void;
  onSnapshotReady?: (capture: () => string | null) => void;
}

interface TweenState {
  active: boolean;
  elapsed: number;
  duration: number;
  fromPos: THREE.Vector3;
  toPos: THREE.Vector3;
  fromTarget: THREE.Vector3;
  toTarget: THREE.Vector3;
}

function getPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function Car3DViewport({
  aero,
  flags,
  equippedParts,
  carVersion = 'V.1',
  compact = false,
  upgradeKey = 0,
  showAirflow,
  onToggleAirflow,
  livery,
  tuning,
  sponsorDecals,
  cfdHeatmap: controlledCfdHeatmap,
  onToggleCfdHeatmap,
  onSnapshotReady,
}: Car3DViewportProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState<Exclude<CameraPresetKey, 'auto'>>('threeQuarter');
  const [autoRotate, setAutoRotate] = useState<boolean>(() => !getPrefersReducedMotion());
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => getPrefersReducedMotion());
  const [localCfdHeatmap, setLocalCfdHeatmap] = useState(false);

  const cfdHeatmap = controlledCfdHeatmap ?? localCfdHeatmap;
  const handleToggleCfd = onToggleCfdHeatmap ?? (() => setLocalCfdHeatmap((v) => !v));

  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const carHandleRef = useRef<Car3DHandle | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const showAirflowRef = useRef(showAirflow);
  const reducedMotionRef = useRef(reducedMotion);
  const onSnapshotReadyRef = useRef(onSnapshotReady);
  onSnapshotReadyRef.current = onSnapshotReady;
  const captureFnRef = useRef<() => string | null>(() => null);
  const upgradePulseRef = useRef(0);
  const tweenRef = useRef<TweenState>({
    active: false,
    elapsed: 0,
    duration: 0.42,
    fromPos: new THREE.Vector3(),
    toPos: new THREE.Vector3(),
    fromTarget: new THREE.Vector3(),
    toTarget: new THREE.Vector3(),
  });

  useEffect(() => {
    showAirflowRef.current = showAirflow;
    carHandleRef.current?.setAirflowVisible(showAirflow);
  }, [showAirflow]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
    if (reducedMotion) {
      setAutoRotate(false);
    }
  }, [reducedMotion]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate && !reducedMotion;
    }
  }, [autoRotate, reducedMotion]);

  // Listen to prefers-reduced-motion changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  // Main Three.js scene lifecycle
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let pmrem: THREE.PMREMGenerator | null = null;
    let envRT: THREE.WebGLRenderTarget | null = null;
    let turntable: TurntableHandle | null = null;
    let controls: OrbitControls | null = null;
    let rafId = 0;
    let resizeObserver: ResizeObserver | null = null;
    let disposed = false;

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      if (!disposed) {
        setWebglError('WebGL 繪圖內容中斷，已切換至靜態預覽模式。');
      }
    };

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
      rendererRef.current = renderer;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

      const width = Math.max(host.clientWidth || 480, 1);
      const height = Math.max(host.clientHeight || (compact ? 220 : 320), 1);
      renderer.setSize(width, height, false);
      host.innerHTML = '';
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      sceneRef.current = scene;

      // Studio environment reflections (RoomEnvironment + PMREMGenerator)
      pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envRT = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.72;
      roomEnv.dispose();

      // Perspective camera
      const camera = new THREE.PerspectiveCamera(compact ? 36 : 33, width / height, 0.1, 45);
      const initPose = CAMERA_POSES.threeQuarter;
      camera.position.set(
        compact ? initPose.pos[0] * 1.06 : initPose.pos[0],
        compact ? initPose.pos[1] * 1.04 : initPose.pos[1],
        compact ? initPose.pos[2] * 1.06 : initPose.pos[2],
      );
      cameraRef.current = camera;

      // Studio lighting tailored for warm D&T maker workshop
      const hemi = new THREE.HemisphereLight(0xfffbf2, 0x264e3d, 0.78);
      scene.add(hemi);

      const ambient = new THREE.AmbientLight(0xfff6e8, 0.28);
      scene.add(ambient);

      const keyLight = new THREE.DirectionalLight(0xfff9ee, 2.25);
      keyLight.position.set(4.5, 6.2, 4.2);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(compact ? 1024 : 2048, compact ? 1024 : 2048);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 18;
      keyLight.shadow.camera.left = -3.6;
      keyLight.shadow.camera.right = 3.6;
      keyLight.shadow.camera.top = 3.6;
      keyLight.shadow.camera.bottom = -3.6;
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.025;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x9bd3ff, 0.92);
      rimLight.position.set(-5.0, 3.2, -3.5);
      scene.add(rimLight);

      const fillLight = new THREE.DirectionalLight(0xf3d49b, 0.44);
      fillLight.position.set(-2.2, 2.0, 4.5);
      scene.add(fillLight);

      // Green cutting-mat turntable
      turntable = buildTurntable();
      scene.add(turntable.group);

      // Initial car build
      const initialCar = buildCar3D({
        equippedParts,
        carVersion,
        aero,
        flags,
        livery,
        tuning,
        cfdHeatmap,
        sponsorDecals,
      });
      initialCar.setAirflowVisible(showAirflowRef.current);
      scene.add(initialCar.group);
      carHandleRef.current = initialCar;

      const captureSnapshot = () => {
        if (disposed || !rendererRef.current || !sceneRef.current || !cameraRef.current) {
          return null;
        }
        rendererRef.current.render(sceneRef.current, cameraRef.current);
        return rendererRef.current.domElement.toDataURL('image/png');
      };
      captureFnRef.current = captureSnapshot;
      onSnapshotReadyRef.current?.(captureSnapshot);

      // Damped OrbitControls
      controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.068;
      controls.enablePan = false;
      controls.minPolarAngle = 0.14;
      controls.maxPolarAngle = Math.PI * 0.495;
      controls.minDistance = 2.6;
      controls.maxDistance = 9.0;
      controls.target.set(initPose.target[0], initPose.target[1], initPose.target[2]);
      controls.autoRotate = !reducedMotionRef.current && !compact;
      controls.autoRotateSpeed = 1.1;
      controls.update();
      controlsRef.current = controls;

      // Cancel camera tween if user grabs controls manually
      const handleControlStart = () => {
        tweenRef.current.active = false;
      };
      controls.addEventListener('start', handleControlStart);

      // ResizeObserver for crisp container-driven sizing
      const updateSize = () => {
        if (!renderer || !cameraRef.current || !host || disposed) return;
        const w = Math.max(host.clientWidth, 1);
        const h = Math.max(host.clientHeight, 1);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(w, h, false);
        cameraRef.current.aspect = w / h;
        cameraRef.current.updateProjectionMatrix();
      };
      resizeObserver = new ResizeObserver(updateSize);
      resizeObserver.observe(host);

      // Render loop
      let lastTime = performance.now();
      const startTime = lastTime;

      const tick = (now: number) => {
        if (disposed || !renderer || !sceneRef.current || !cameraRef.current || !controlsRef.current) {
          return;
        }
        const dt = Math.min((now - lastTime) * 0.001, 0.05);
        lastTime = now;
        const elapsed = (now - startTime) * 0.001;

        // Smooth 420ms cubic ease-out preset tween
        const tween = tweenRef.current;
        if (tween.active) {
          tween.elapsed += dt;
          const rawT = Math.min(tween.elapsed / tween.duration, 1);
          const eased = 1 - Math.pow(1 - rawT, 3);
          cameraRef.current.position.lerpVectors(tween.fromPos, tween.toPos, eased);
          controlsRef.current.target.lerpVectors(tween.fromTarget, tween.toTarget, eased);
          if (rawT >= 1) {
            tween.active = false;
          }
        }

        // Subtle mechanical upgrade snap pulse
        const activeCar = carHandleRef.current;
        if (activeCar) {
          if (upgradePulseRef.current > 0 && !reducedMotionRef.current) {
            upgradePulseRef.current = Math.max(0, upgradePulseRef.current - dt * 2.8);
            const s = 1 + Math.sin(upgradePulseRef.current * Math.PI) * 0.032;
            activeCar.group.scale.setScalar(s);
          } else {
            activeCar.group.scale.setScalar(1);
          }
          activeCar.updateAirflow(dt, elapsed, reducedMotionRef.current);
        }

        controlsRef.current.update();
        renderer.render(sceneRef.current, cameraRef.current);
        rafId = window.requestAnimationFrame(tick);
      };

      rafId = window.requestAnimationFrame(tick);
    } catch {
      setWebglError('瀏覽器未啟用 WebGL 加速，已顯示賽車靜態輪廓。');
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      if (controls) {
        controls.dispose();
        controlsRef.current = null;
      }
      if (carHandleRef.current) {
        sceneRef.current?.remove(carHandleRef.current.group);
        carHandleRef.current.dispose();
        carHandleRef.current = null;
      }
      if (turntable) {
        sceneRef.current?.remove(turntable.group);
        turntable.dispose();
      }
      if (envRT) {
        envRT.dispose();
      }
      if (pmrem) {
        pmrem.dispose();
      }
      if (renderer) {
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.dispose();
        if (renderer.domElement.parentNode === host) {
          host.removeChild(renderer.domElement);
        }
      }
      sceneRef.current = null;
      rendererRef.current = null;
      cameraRef.current = null;
      captureFnRef.current = () => null;
      onSnapshotReadyRef.current?.(() => null);
      firstRebuildRef.current = true;
    };
    // Initial scene setup runs once per compact-mode mount; car geometry updates cleanly below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compact]);

  useEffect(() => {
    onSnapshotReady?.(captureFnRef.current);
  }, [onSnapshotReady]);

  const wingId = equippedParts?.wing ?? 'wing_t1';
  const sidepodId = equippedParts?.sidepod ?? 'sidepod_t1';
  const wheelsId = equippedParts?.wheels ?? 'wheels_t1';
  const coatingId = equippedParts?.coating ?? 'coating_t1';
  const isWorldSpec = flags.includes('world_v3_spec');
  const liveryPrimary = livery?.primaryColor ?? '';
  const liveryAccent = livery?.accentColor ?? '';
  const liveryPattern = livery?.pattern ?? '';
  const liveryNumber = livery?.racingNumber ?? '';
  const noseLength = tuning?.noseLength ?? 0;
  const wingAngle = tuning?.wingAngle ?? 0;
  const ballastShift = tuning?.ballastShift ?? 0;
  const sponsorDecalsKey = (sponsorDecals ?? []).slice(0, 2).join('|');
  const firstRebuildRef = useRef(true);

  // Rebuild car geometry and PBR materials dynamically whenever parts, livery, tuning, CFD heatmap, or aero changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (firstRebuildRef.current) {
      firstRebuildRef.current = false;
      return;
    }

    const prev = carHandleRef.current;
    const next = buildCar3D({
      equippedParts: {
        wing: wingId,
        sidepod: sidepodId,
        wheels: wheelsId,
        coating: coatingId,
      },
      carVersion,
      aero,
      flags: isWorldSpec ? ['world_v3_spec'] : [],
      livery,
      tuning,
      cfdHeatmap,
      sponsorDecals,
    });
    next.setAirflowVisible(showAirflowRef.current);
    scene.add(next.group);
    carHandleRef.current = next;
    upgradePulseRef.current = 1;

    if (prev) {
      scene.remove(prev.group);
      prev.dispose();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    wingId,
    sidepodId,
    wheelsId,
    coatingId,
    carVersion,
    aero,
    isWorldSpec,
    upgradeKey,
    liveryPrimary,
    liveryAccent,
    liveryPattern,
    liveryNumber,
    noseLength,
    wingAngle,
    ballastShift,
    cfdHeatmap,
    sponsorDecalsKey,
  ]);

  const startCameraTween = (pose: CameraPose) => {
    const cam = cameraRef.current;
    const controls = controlsRef.current;
    if (!cam || !controls) return;

    if (reducedMotionRef.current) {
      cam.position.set(pose.pos[0], pose.pos[1], pose.pos[2]);
      controls.target.set(pose.target[0], pose.target[1], pose.target[2]);
      controls.update();
      tweenRef.current.active = false;
      return;
    }

    tweenRef.current = {
      active: true,
      elapsed: 0,
      duration: 0.42,
      fromPos: cam.position.clone(),
      toPos: new THREE.Vector3(pose.pos[0], pose.pos[1], pose.pos[2]),
      fromTarget: controls.target.clone(),
      toTarget: new THREE.Vector3(pose.target[0], pose.target[1], pose.target[2]),
    };
  };

  const handlePresetClick = (key: CameraPresetKey) => {
    if (key === 'auto') {
      setAutoRotate((prev) => {
        const next = !prev;
        if (next) {
          startCameraTween(CAMERA_POSES.threeQuarter);
          setActivePreset('threeQuarter');
        }
        return next;
      });
      return;
    }
    setActivePreset(key);
    setAutoRotate(false);
    startCameraTween(CAMERA_POSES[key]);
  };

  if (webglError) {
    return (
      <div className={`car3d-viewport ${compact ? 'is-compact' : ''}`}>
        <div className="car3d-loading" role="status">
          <svg viewBox="0 0 320 96" width="210" height="64" fill="none" aria-hidden="true">
            <path
              d="M24 67 L76 53 L136 41 L195 40 L250 45 L270 65 L240 69 L28 69 Z"
              fill="#16324f"
            />
            <circle cx="72" cy="67" r="13" fill="#1e293b" stroke="#c8a45d" strokeWidth="2" />
            <circle cx="232" cy="67" r="13" fill="#1e293b" stroke="#c8a45d" strokeWidth="2" />
          </svg>
          <span>{webglError}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`car3d-viewport ${compact ? 'is-compact' : ''}`}>
      <div ref={hostRef} className="car3d-canvas-host" aria-label="1:20 STEM Racing 3D 賽車模型" />

      {!compact && (
        <>
          <div className="car3d-top-controls">
            <div className="car3d-cam-bar" role="group" aria-label="3D 相機視角切換">
              {CAMERA_BUTTONS.map(({ key, label }) => {
                const isActive = key === 'auto' ? autoRotate : activePreset === key && !autoRotate;
                return (
                  <button
                    key={key}
                    type="button"
                    className={`car3d-cam-btn ${isActive ? 'active' : ''}`}
                    onClick={() => handlePresetClick(key)}
                    aria-pressed={isActive}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div
              className="car3d-bottom-left-toggles"
              style={{
                position: 'absolute',
                left: 0,
                bottom: 0,
                display: 'flex',
                flexWrap: 'wrap',
                gap: 6,
                pointerEvents: 'auto',
              }}
            >
              <button
                type="button"
                className={`car-airflow-toggle ${showAirflow ? 'on' : ''}`}
                style={{ position: 'static' }}
                onClick={onToggleAirflow}
                aria-pressed={showAirflow}
              >
                {showAirflow ? '氣流線：開' : '氣流線：關'}
              </button>
              <button
                type="button"
                className={`car-airflow-toggle car-cfd-toggle ${cfdHeatmap ? 'on' : ''}`}
                style={{ position: 'static' }}
                onClick={handleToggleCfd}
                aria-pressed={cfdHeatmap}
              >
                {cfdHeatmap ? 'CFD 熱力圖：開' : 'CFD 熱力圖：關'}
              </button>
            </div>
          </div>

          <span className="car3d-drag-hint" aria-hidden="true">
            拖曳旋轉／滾輪縮放
          </span>
        </>
      )}
    </div>
  );
}
