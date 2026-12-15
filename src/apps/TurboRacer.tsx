import { useCallback, useEffect, useRef, useState } from 'react';
import type * as ThreeNS from 'three';
import { getGameLevel, setGameLevel } from '../core/db';
import { awardStars } from '../core/engine';
import { isLegacyDevice } from '../core/legacyDevice';
import { sfx, speak, stopSpeaking } from '../core/speech';
import { isMobileMode, isTVMode } from '../core/tv';
import type { MiniAppProps } from '../core/types';
import { Confetti } from '../ui/Art';
import {
  createInitialRaceState,
  ROAD_WIDTH,
  roadCurveX,
  roadElevation,
  tickRace,
  TRACKS,
  vehicleById,
  VEHICLES,
  type RaceState,
  type TrackConfig,
  type VehicleConfig,
  type VehicleId,
} from './turboRacerLogic';

type ThreeLib = typeof ThreeNS;

interface VehicleRig {
  root: ThreeNS.Group;
  wheels: ThreeNS.Object3D[];
  flames: ThreeNS.Object3D[];
}

function buildVehicleMesh(THREE: ThreeLib, cfg: VehicleConfig): VehicleRig {
  const root = new THREE.Group();
  const wheels: ThreeNS.Object3D[] = [];
  const flames: ThreeNS.Object3D[] = [];

  const bodyMat = new THREE.MeshStandardMaterial({
    color: cfg.bodyColor,
    roughness: 0.3,
    metalness: 0.35,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: cfg.accentColor,
    roughness: 0.35,
    metalness: 0.25,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.75 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.25, metalness: 0.7 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#7dd3fc',
    roughness: 0.15,
    metalness: 0.5,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: '#ff2222',
    emissive: '#ff1111',
    emissiveIntensity: 0.9,
  });

  const makeWheel = (radius: number, width: number, x: number, y: number, z: number) => {
    const g = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 16), darkMat);
    tire.rotation.z = Math.PI / 2;
    g.add(tire);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.52, radius * 0.52, width + 0.04, 12), rimMat);
    hub.rotation.z = Math.PI / 2;
    g.add(hub);
    g.position.set(x, y, z);
    root.add(g);
    wheels.push(g);
  };

  const makeFlame = (x: number, y: number, z: number) => {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 1.5, 10),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' })
    );
    cone.rotation.x = Math.PI / 2;
    cone.position.set(x, y, z);
    cone.visible = false;
    root.add(cone);
    flames.push(cone);
  };

  if (cfg.id === 'bike') {
    // 3D Superbike!
    makeWheel(0.55, 0.28, 0, 0.55, -1.25);
    makeWheel(0.55, 0.34, 0, 0.55, 1.15);

    const fairing = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.72, 2.1), bodyMat);
    fairing.position.set(0, 0.92, 0);
    root.add(fairing);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.76, 1.9), accentMat);
    stripe.position.set(0, 0.95, 0.02);
    root.add(stripe);

    const wind = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.45), glassMat);
    wind.position.set(0, 1.32, -0.78);
    wind.rotation.x = 0.45;
    root.add(wind);

    // Rider torso & glossy helmet
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.75, 0.6), darkMat);
    torso.position.set(0, 1.55, 0.22);
    torso.rotation.x = -0.35;
    root.add(torso);

    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), accentMat);
    helmet.position.set(0, 2.08, 0.02);
    root.add(helmet);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.12), tailMat);
    tail.position.set(0, 1.12, 1.08);
    root.add(tail);

    makeFlame(0, 0.75, 1.8);
  } else if (cfg.id === 'truck') {
    // 3D Monster Truck!
    makeWheel(0.82, 0.62, -1.38, 0.82, -1.25);
    makeWheel(0.82, 0.62, 1.38, 0.82, -1.25);
    makeWheel(0.82, 0.62, -1.38, 0.82, 1.25);
    makeWheel(0.82, 0.62, 1.38, 0.82, 1.25);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.92, 3.4), bodyMat);
    chassis.position.set(0, 1.48, 0);
    root.add(chassis);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.82, 1.55), bodyMat);
    cab.position.set(0, 2.28, -0.2);
    root.add(cab);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.62, 1.6), glassMat);
    windshield.position.set(0, 2.28, -0.2);
    root.add(windshield);

    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.34, 0.3), accentMat);
    bumper.position.set(0, 1.18, 1.72);
    root.add(bumper);

    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.12), tailMat);
    tailL.position.set(-0.7, 1.48, 1.72);
    root.add(tailL);
    const tailR = tailL.clone();
    tailR.position.x = 0.7;
    root.add(tailR);

    makeFlame(-0.6, 1.18, 2.45);
    makeFlame(0.6, 1.18, 2.45);
  } else {
    // 3D Turbo F1 Sports Car!
    makeWheel(0.48, 0.38, -1.12, 0.48, -1.25);
    makeWheel(0.48, 0.38, 1.12, 0.48, -1.25);
    makeWheel(0.54, 0.44, -1.16, 0.54, 1.18);
    makeWheel(0.54, 0.44, 1.16, 0.54, 1.18);

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.58, 3.6), bodyMat);
    base.position.set(0, 0.62, 0);
    root.add(base);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 3.64), accentMat);
    stripe.position.set(0, 0.64, 0);
    root.add(stripe);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.52, 1.4), glassMat);
    cabin.position.set(0, 1.08, -0.05);
    root.add(cabin);

    // Rear F1 Spoiler Wing
    const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.3), darkMat);
    strutL.position.set(-0.7, 1.05, 1.48);
    root.add(strutL);
    const strutR = strutL.clone();
    strutR.position.x = 0.7;
    root.add(strutR);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.14, 0.52), accentMat);
    wing.position.set(0, 1.35, 1.54);
    root.add(wing);

    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.1), tailMat);
    tailL.position.set(-0.62, 0.72, 1.82);
    root.add(tailL);
    const tailR = tailL.clone();
    tailR.position.x = 0.62;
    root.add(tailR);

    makeFlame(-0.45, 0.55, 2.45);
    makeFlame(0.45, 0.55, 2.45);
  }

  return { root, wheels, flames };
}

function buildRivalMesh(THREE: ThreeLib, color: string): ThreeNS.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.75, 3.2),
    new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.25 })
  );
  body.position.y = 0.68;
  g.add(body);

  const cab = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.55, 1.45),
    new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.2 })
  );
  cab.position.set(0, 1.24, -0.1);
  g.add(cab);

  const wheelMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.8 });
  for (const [wx, wz] of [[-1.0, -1.0], [1.0, -1.0], [-1.0, 1.0], [1.0, 1.0]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12), wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.42, wz);
    g.add(w);
  }

  const tailMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.16, 0.08), tailMat);
  tl.position.set(-0.55, 0.72, 1.62);
  g.add(tl);
  const tr = tl.clone();
  tr.position.x = 0.55;
  g.add(tr);

  return g;
}

function buildRampMesh(THREE: ThreeLib): ThreeNS.Group {
  const g = new THREE.Group();
  // Sloped 3D Jump Ramp!
  const rampGeo = new THREE.BoxGeometry(3.4, 0.28, 4.6);
  const rampMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#d97706',
    emissiveIntensity: 0.35,
    roughness: 0.4,
  });
  const deck = new THREE.Mesh(rampGeo, rampMat);
  deck.rotation.x = 0.28; // tilts UP as player approaches from +Z toward -Z
  deck.position.set(0, 0.62, 0);
  g.add(deck);

  // Bright yellow chevron stripe on ramp
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.32, 4.4),
    new THREE.MeshBasicMaterial({ color: '#fef08a' })
  );
  stripe.rotation.x = 0.28;
  stripe.position.set(0, 0.64, 0);
  g.add(stripe);

  return g;
}

function buildSceneryProp(THREE: ThreeLib, track: TrackConfig): ThreeNS.Group {
  const g = new THREE.Group();
  if (track.id === 'beach') {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.42, 5.2, 8),
      new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 })
    );
    trunk.position.y = 2.6;
    g.add(trunk);
    const crown = new THREE.Mesh(
      new THREE.DodecahedronGeometry(2.1, 0),
      new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.75 })
    );
    crown.position.y = 5.4;
    crown.scale.set(1.25, 0.72, 1.25);
    g.add(crown);
  } else if (track.id === 'canyon') {
    const rock = new THREE.Mesh(
      new THREE.ConeGeometry(2.4, 6.2, 6),
      new THREE.MeshStandardMaterial({ color: '#7c2d12', roughness: 0.9 })
    );
    rock.position.y = 3.1;
    g.add(rock);
    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(1.0, 2.2, 6),
      new THREE.MeshStandardMaterial({ color: '#f97316', emissive: '#ea580c', emissiveIntensity: 0.4 })
    );
    cap.position.y = 5.6;
    g.add(cap);
  } else {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 6.5, 8),
      new THREE.MeshStandardMaterial({ color: '#22d3ee', emissive: '#06b6d4', emissiveIntensity: 0.7 })
    );
    post.position.y = 3.25;
    g.add(post);
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.95, 0),
      new THREE.MeshStandardMaterial({ color: '#f0abfc', emissive: '#d946ef', emissiveIntensity: 0.85 })
    );
    orb.position.y = 6.9;
    g.add(orb);
  }
  return g;
}

export default function TurboRacer({ profile, onExit, onComplete }: MiniAppProps) {
  const trackStoreKey = `rlw.turboRacer.track.${profile.id}`;
  const [vehicleId, setVehicleId] = useState<VehicleId>('car');
  const [trackIdx, setTrackIdx] = useState(() => {
    const saved = getGameLevel(trackStoreKey);
    return Math.max(0, Math.min(TRACKS.length - 1, saved));
  });

  const vehicle = vehicleById(vehicleId);
  const track: TrackConfig = TRACKS[trackIdx] || TRACKS[0];

  const [phase, setPhase] = useState<RaceState['phase']>('garage');
  const [webglError, setWebglError] = useState<string | null>(null);
  const [airCallout, setAirCallout] = useState<string | null>(null);
  const [hud, setHud] = useState({
    pct: 0,
    stars: 0,
    jumps: 0,
    turbo: 55,
    turboOn: false,
    speedMph: 0,
    timeSec: 0,
  });

  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<RaceState>(createInitialRaceState());
  const steerRef = useRef<{ left: boolean; right: boolean; dragX: number | null }>({
    left: false,
    right: false,
    dragX: null,
  });
  const phaseRef = useRef<RaceState['phase']>('garage');
  phaseRef.current = phase;

  useEffect(() => {
    setGameLevel(trackStoreKey, trackIdx);
  }, [trackIdx, trackStoreKey]);

  // Lock TV remote spatial nav while actively racing (Safari 9 safe!)
  useEffect(() => {
    if (phase === 'racing') {
      document.body.setAttribute('data-nav-lock', '1');
    } else {
      document.body.removeAttribute('data-nav-lock');
    }
    return () => {
      document.body.removeAttribute('data-nav-lock');
    };
  }, [phase]);

  useEffect(() => () => stopSpeaking(), []);

  const triggerNitro = useCallback(() => {
    const st = stateRef.current;
    if (st.phase !== 'racing') return;
    if (st.turboCharge >= 45 && st.turboTimer <= 0) {
      st.turboCharge = 0;
      st.turboTimer = 2.8;
      sfx.star();
    }
  }, []);

  const startRace = useCallback(() => {
    const fresh = createInitialRaceState();
    fresh.phase = 'racing';
    stateRef.current = fresh;
    steerRef.current = { left: false, right: false, dragX: null };
    setAirCallout(null);
    setPhase('racing');
    setHud({ pct: 0, stars: 0, jumps: 0, turbo: 55, turboOn: false, speedMph: 0, timeSec: 0 });
    sfx.good();
    void speak(`3, 2, 1, GO! Hit the yellow ramps for big air jumps!`);
  }, []);

  // Keyboard & TV Remote hold-to-steer controls
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (stateRef.current.phase !== 'racing') return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        steerRef.current.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        steerRef.current.right = true;
      } else if (e.key === 'ArrowUp' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        triggerNitro();
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        steerRef.current.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        steerRef.current.right = false;
      }
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [triggerNitro]);

  // Real 3D Three.js WebGL Scene & 60fps Game Loop
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;
    let renderer: ThreeNS.WebGLRenderer | null = null;

    void (async () => {
      try {
        const THREE = await import('three');
        if (disposed || !mountRef.current) return;

        const width = Math.max(320, container.clientWidth || 720);
        const height = Math.max(240, container.clientHeight || 420);

        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height);
        container.innerHTML = '';
        container.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(track.skyColor);
        scene.fog = new THREE.Fog(track.fogColor, 65, 195);

        const camera = new THREE.PerspectiveCamera(62, width / height, 0.5, 240);

        // Rich 3D lighting (Hemisphere sky/ground + Directional Sun)
        const hemiLight = new THREE.HemisphereLight('#ffffff', track.groundColor, 0.95);
        scene.add(hemiLight);
        const sunLight = new THREE.DirectionalLight('#fffbeb', 1.25);
        sunLight.position.set(22, 45, 25);
        scene.add(sunLight);

        // Glowing 3D Sun / Space Planet in the distance
        const sunOrb = new THREE.Mesh(
          new THREE.SphereGeometry(12, 20, 16),
          new THREE.MeshBasicMaterial({
            color: track.id === 'space' ? '#e879f9' : track.id === 'canyon' ? '#fb923c' : '#fef08a',
          })
        );
        scene.add(sunOrb);

        // Dynamic 3D Road Ribbon (60 segments ahead of player!)
        const SEGMENTS = 56;
        const SEG_LEN = 3.8;
        const roadGroup = new THREE.Group();
        scene.add(roadGroup);

        const roadMatA = new THREE.MeshStandardMaterial({ color: track.roadColor, roughness: 0.85 });
        const roadMatB = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 });
        const curbMatA = new THREE.MeshStandardMaterial({ color: track.curbA, roughness: 0.6 });
        const curbMatB = new THREE.MeshStandardMaterial({ color: track.curbB, roughness: 0.6 });
        const groundMat = new THREE.MeshStandardMaterial({ color: track.groundColor, roughness: 0.95 });
        const dashMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });

        interface RoadSlice {
          group: ThreeNS.Group;
          asphalt: ThreeNS.Mesh;
          curbL: ThreeNS.Mesh;
          curbR: ThreeNS.Mesh;
          dashL: ThreeNS.Mesh;
          dashR: ThreeNS.Mesh;
        }
        const slices: RoadSlice[] = [];
        const asphaltGeo = new THREE.BoxGeometry(ROAD_WIDTH, 0.3, SEG_LEN + 0.12);
        const groundGeo = new THREE.BoxGeometry(110, 0.25, SEG_LEN + 0.15);
        const curbGeo = new THREE.BoxGeometry(0.85, 0.42, SEG_LEN + 0.12);
        const dashGeo = new THREE.BoxGeometry(0.24, 0.34, SEG_LEN * 0.55);

        for (let i = 0; i < SEGMENTS; i++) {
          const g = new THREE.Group();
          const ground = new THREE.Mesh(groundGeo, groundMat);
          ground.position.y = -0.22;
          g.add(ground);

          const asphalt = new THREE.Mesh(asphaltGeo, i % 2 === 0 ? roadMatA : roadMatB);
          asphalt.position.y = -0.15;
          g.add(asphalt);

          const curbL = new THREE.Mesh(curbGeo, i % 2 === 0 ? curbMatA : curbMatB);
          curbL.position.set(-ROAD_WIDTH / 2 - 0.35, -0.05, 0);
          g.add(curbL);

          const curbR = new THREE.Mesh(curbGeo, i % 2 === 0 ? curbMatA : curbMatB);
          curbR.position.set(ROAD_WIDTH / 2 + 0.35, -0.05, 0);
          g.add(curbR);

          const dashL = new THREE.Mesh(dashGeo, dashMat);
          dashL.position.set(-ROAD_WIDTH / 6, -0.12, 0);
          g.add(dashL);

          const dashR = new THREE.Mesh(dashGeo, dashMat);
          dashR.position.set(ROAD_WIDTH / 6, -0.12, 0);
          g.add(dashR);

          roadGroup.add(g);
          slices.push({ group: g, asphalt, curbL, curbR, dashL, dashR });
        }

        // Roadside 3D Scenery Props (left + right pairs)
        const PROP_COUNT = 22;
        const props: { mesh: ThreeNS.Group; side: -1 | 1; offset: number }[] = [];
        for (let i = 0; i < PROP_COUNT; i++) {
          const side: -1 | 1 = i % 2 === 0 ? -1 : 1;
          const mesh = buildSceneryProp(THREE, track);
          scene.add(mesh);
          props.push({ mesh, side, offset: i * 9 });
        }

        // 3D Checkered Finish Arch!
        const finishArch = new THREE.Group();
        const pillarMat = new THREE.MeshStandardMaterial({ color: '#fde047', metalness: 0.4 });
        const pL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 8.5, 0.9), pillarMat);
        pL.position.set(-ROAD_WIDTH / 2 - 0.8, 4.25, 0);
        finishArch.add(pL);
        const pR = pL.clone();
        pR.position.x = ROAD_WIDTH / 2 + 0.8;
        finishArch.add(pR);
        for (let b = 0; b < 8; b++) {
          const sq = new THREE.Mesh(
            new THREE.BoxGeometry(ROAD_WIDTH / 8 + 0.25, 1.4, 0.9),
            new THREE.MeshBasicMaterial({ color: b % 2 === 0 ? '#ffffff' : '#0f172a' })
          );
          sq.position.set(-ROAD_WIDTH / 2 + (b + 0.5) * (ROAD_WIDTH / 8), 8.2, 0);
          finishArch.add(sq);
        }
        scene.add(finishArch);

        // Player 3D Vehicle Rig!
        const playerRig = buildVehicleMesh(THREE, vehicle);
        scene.add(playerRig.root);

        // Dynamic Pool of 3D Road Items (rivals, stars, boost pads, ramps)
        const itemMeshes = new Map<number, ThreeNS.Object3D>();
        const starGeo = new THREE.OctahedronGeometry(0.82, 0);
        const starMat = new THREE.MeshStandardMaterial({
          color: '#fde047',
          emissive: '#f59e0b',
          emissiveIntensity: 0.7,
          roughness: 0.2,
          metalness: 0.6,
        });
        const boostGeo = new THREE.BoxGeometry(3.2, 0.14, 4.2);
        const boostMat = new THREE.MeshStandardMaterial({
          color: '#22d3ee',
          emissive: '#06b6d4',
          emissiveIntensity: 0.9,
        });

        let lastTs = performance.now();
        let hudAccum = 0;

        const onResize = () => {
          if (!renderer || !mountRef.current) return;
          const nw = Math.max(320, mountRef.current.clientWidth || 720);
          const nh = Math.max(240, mountRef.current.clientHeight || 420);
          camera.aspect = nw / nh;
          camera.updateProjectionMatrix();
          renderer.setSize(nw, nh);
        };
        window.addEventListener('resize', onResize);

        const animate = (now: number) => {
          if (disposed || !renderer) return;
          const dt = Math.min(0.05, (now - lastTs) / 1000);
          lastTs = now;

          const cur = stateRef.current;

          if (cur.phase === 'racing') {
            let steerDir = 0;
            if (steerRef.current.left) steerDir -= 1;
            if (steerRef.current.right) steerDir += 1;

            const { state: next, events } = tickRace(cur, dt, steerDir, track, vehicle);
            stateRef.current = next;

            if (events.gotStar) sfx.good();
            if (events.gotBoost) sfx.star();
            if (events.hitRamp) {
              sfx.star();
              setAirCallout('🚀 BIG AIR JUMP! +1 ⭐');
              setTimeout(() => setAirCallout(null), 1300);
            }
            if (events.bumped) sfx.soft();
            if (events.finished) {
              sfx.chest();
              const reward = Math.max(4, Math.min(10, 4 + Math.floor((next.stars + next.jumps) / 2)));
              awardStars(profile.id, reward);
              onComplete?.({ correct: 1, total: 1 });
              setPhase('finished');
              setHud({
                pct: 100,
                stars: next.stars,
                jumps: next.jumps,
                turbo: Math.round(next.turboCharge),
                turboOn: false,
                speedMph: Math.round(next.speed * 2.2),
                timeSec: Math.round(next.elapsedSec),
              });
              void speak(`Checkered flag! You collected ${next.stars} stars and did ${next.jumps} big jumps!`);
            }

            hudAccum += dt;
            if (hudAccum >= 0.08) {
              hudAccum = 0;
              setHud({
                pct: Math.min(100, Math.round((next.distance / track.distanceGoal) * 100)),
                stars: next.stars,
                jumps: next.jumps,
                turbo: Math.round(next.turboCharge),
                turboOn: next.turboTimer > 0,
                speedMph: Math.round(next.speed * 2.2),
                timeSec: Math.round(next.elapsedSec),
              });
            }
          }

          const st = stateRef.current;
          const baseS = st.distance;
          const baseCurveX = roadCurveX(baseS, track);
          const baseElev = roadElevation(baseS, track);

          // Update 3D Road Ribbon Slices relative to player Z = 0
          const firstSegIndex = Math.floor(baseS / SEG_LEN) - 2;
          for (let i = 0; i < SEGMENTS; i++) {
            const segIndex = firstSegIndex + i;
            const segS = segIndex * SEG_LEN;
            const relZ = -(segS - baseS);
            const sx = roadCurveX(segS, track) - baseCurveX;
            const sy = roadElevation(segS, track) - baseElev;
            const nextS = segS + SEG_LEN;
            const nx = roadCurveX(nextS, track) - baseCurveX;
            const ny = roadElevation(nextS, track) - baseElev;

            const sl = slices[i];
            sl.group.position.set(sx, sy, relZ);
            sl.group.rotation.y = Math.atan2(-(nx - sx), SEG_LEN);
            sl.group.rotation.x = Math.atan2(ny - sy, SEG_LEN);

            const even = ((segIndex % 2) + 2) % 2 === 0;
            sl.asphalt.material = even ? roadMatA : roadMatB;
            sl.curbL.material = even ? curbMatA : curbMatB;
            sl.curbR.material = even ? curbMatA : curbMatB;
            sl.dashL.visible = even;
            sl.dashR.visible = even;
          }

          // Update Roadside Scenery Props
          const propSpan = PROP_COUNT * 9;
          for (let i = 0; i < props.length; i++) {
            const p = props[i];
            const propS = Math.floor((baseS - p.offset) / propSpan) * propSpan + p.offset + propSpan;
            const relZ = -(propS - baseS);
            const px = roadCurveX(propS, track) - baseCurveX + p.side * (ROAD_WIDTH / 2 + 4.8);
            const py = roadElevation(propS, track) - baseElev;
            p.mesh.position.set(px, py, relZ);
          }

          // Update Finish Arch
          const finishRelZ = -(track.distanceGoal - baseS);
          finishArch.visible = finishRelZ > -205 && finishRelZ < 20;
          if (finishArch.visible) {
            finishArch.position.set(
              roadCurveX(track.distanceGoal, track) - baseCurveX,
              roadElevation(track.distanceGoal, track) - baseElev,
              finishRelZ
            );
          }

          // Sync 3D Road Item Meshes
          const activeIds = new Set<number>();
          for (let i = 0; i < st.items.length; i++) {
            const it = st.items[i];
            if (it.collected && it.kind === 'star') continue;
            activeIds.add(it.id);

            let mesh = itemMeshes.get(it.id);
            if (!mesh) {
              if (it.kind === 'rival') mesh = buildRivalMesh(THREE, it.color);
              else if (it.kind === 'ramp') mesh = buildRampMesh(THREE);
              else if (it.kind === 'boost') mesh = new THREE.Mesh(boostGeo, boostMat);
              else mesh = new THREE.Mesh(starGeo, starMat);
              scene.add(mesh);
              itemMeshes.set(it.id, mesh);
            }

            const relZ = -(it.s - baseS);
            const ix = roadCurveX(it.s, track) - baseCurveX + it.x;
            const iy = roadElevation(it.s, track) - baseElev;

            if (it.kind === 'star') {
              mesh.position.set(ix, iy + 1.45 + Math.sin(now * 0.006 + it.id) * 0.35, relZ);
              mesh.rotation.y = now * 0.004 + it.id;
            } else if (it.kind === 'boost') {
              mesh.position.set(ix, iy + 0.08, relZ);
            } else {
              mesh.position.set(ix, iy, relZ);
            }
          }

          // Clean up expired item meshes
          for (const [id, mesh] of itemMeshes.entries()) {
            if (!activeIds.has(id)) {
              scene.remove(mesh);
              itemMeshes.delete(id);
            }
          }

          // Position Sun/Planet
          sunOrb.position.set(34, 34, -155);

          // Animate Player Vehicle Rig
          const wheelSpin = st.phase === 'racing' ? st.speed * dt * 1.4 : dt * 2.0;
          for (let w = 0; w < playerRig.wheels.length; w++) {
            playerRig.wheels[w].rotation.x -= wheelSpin;
          }
          const showFlame = st.phase === 'racing' && st.turboTimer > 0;
          for (let f = 0; f < playerRig.flames.length; f++) {
            playerRig.flames[f].visible = showFlame;
            if (showFlame) {
              playerRig.flames[f].scale.set(1, 0.8 + Math.random() * 0.6, 1);
            }
          }

          if (st.phase === 'garage') {
            // Interactive 3D Spinning Showroom Pedestal!
            playerRig.root.position.set(0, 0.2, 0);
            playerRig.root.rotation.set(0, now * 0.0011, 0);
            camera.fov = 50;
            camera.updateProjectionMatrix();
            camera.position.set(0, 3.2, 7.6);
            camera.lookAt(0, 1.1, 0);
          } else {
            const slope = (roadElevation(baseS + 2, track) - baseElev) / 2;
            const airPitch = st.airY > 0 ? Math.max(-0.35, Math.min(0.45, st.velY * 0.025)) : Math.atan(slope);
            const leanRoll = -(st.lateralVel / vehicle.steerSpeed) * (vehicle.id === 'bike' ? 0.38 : 0.14);
            const bumpWobble = st.bumpTimer > 0 ? Math.sin(now * 0.045) * 0.15 : 0;

            playerRig.root.position.set(st.playerX, st.airY, 0);
            playerRig.root.rotation.set(airPitch, -st.lateralVel * 0.015, leanRoll + bumpWobble);

            // Dynamic 3D Chase Camera (pulls back during Nitro Boost & follows Big Air!)
            const targetFov = st.turboTimer > 0 ? 74 : 62;
            camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
            camera.updateProjectionMatrix();
            camera.position.set(st.playerX * 0.68, 4.6 + st.airY * 0.65, 9.6);
            camera.lookAt(st.playerX * 0.5, 1.6 + st.airY * 0.5, -24);
          }

          renderer.render(scene, camera);
          rafId = requestAnimationFrame(animate);
        };

        rafId = requestAnimationFrame(animate);

        return () => {
          window.removeEventListener('resize', onResize);
        };
      } catch (err) {
        if (!disposed) {
          setWebglError(err instanceof Error ? err.message : '3D WebGL is not available on this device.');
        }
      }
    })();

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (renderer) {
        renderer.dispose();
        renderer = null;
      }
    };
  }, [onComplete, profile.id, track, vehicle]);

  const legacy = isLegacyDevice();
  const tv = isTVMode();
  const mobile = isMobileMode();

  return (
    <div className="screen" style={{ paddingBottom: '12px' }}>
      {phase === 'finished' && !legacy && <Confetti />}
      <header className="topbar">
        <button
          className="back"
          onClick={() => {
            stopSpeaking();
            onExit();
          }}
          aria-label="Back"
        >
          ⬅
        </button>
        <h2>🏎️ Turbo Racer 3D — {track.name}</h2>
        <span className="pill" style={{ background: '#fde047', color: '#0f172a', fontWeight: 800 }}>
          ⭐ {hud.stars} · 🏁 {hud.pct}%
        </span>
      </header>

      {/* Live 3D WebGL Viewport (shows spinning 3D showroom in Garage, live 3D highway while racing!) */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: tv ? '860px' : '780px',
          height: tv ? '450px' : mobile ? '270px' : '400px',
          borderRadius: '20px',
          overflow: 'hidden',
          border: `3px solid ${track.accent}`,
          background: '#0f172a',
          touchAction: 'none',
        }}
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (t && phase === 'racing') steerRef.current.dragX = t.clientX;
        }}
        onTouchMove={(e) => {
          const t = e.touches[0];
          if (!t || steerRef.current.dragX === null || phase !== 'racing') return;
          const dx = t.clientX - steerRef.current.dragX;
          steerRef.current.left = dx < -14;
          steerRef.current.right = dx > 14;
        }}
        onTouchEnd={() => {
          steerRef.current.dragX = null;
          steerRef.current.left = false;
          steerRef.current.right = false;
        }}
      >
        <div ref={mountRef} style={{ width: '100%', height: '100%' }} />

        {webglError && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px',
              background: 'rgba(15, 23, 42, 0.92)',
              color: '#f8fafc',
              textAlign: 'center',
            }}
          >
            <div>
              <h3>3D WebGL Not Supported Here</h3>
              <p>{webglError}</p>
            </div>
          </div>
        )}

        {/* In-Race Top Overlay HUD */}
        {phase === 'racing' && (
          <div
            style={{
              position: 'absolute',
              top: '10px',
              left: '12px',
              right: '12px',
              display: 'flex',
              justifyContent: 'space-between',
              pointerEvents: 'none',
              fontWeight: 800,
              fontSize: '0.95rem',
            }}
          >
            <span style={{ background: 'rgba(15,23,42,0.75)', color: '#fff', padding: '5px 12px', borderRadius: '999px' }}>
              {vehicle.badge} {hud.speedMph} mph
            </span>
            <span style={{ background: 'rgba(15,23,42,0.75)', color: '#fde047', padding: '5px 12px', borderRadius: '999px' }}>
              🚀 Jumps: {hud.jumps} · ⭐ {hud.stars}
            </span>
            <span
              style={{
                background: hud.turboOn ? '#06b6d4' : 'rgba(15,23,42,0.75)',
                color: '#ffffff',
                padding: '5px 12px',
                borderRadius: '999px',
              }}
            >
              🔥 {hud.turboOn ? 'NITRO!' : `${hud.turbo}%`}
            </span>
          </div>
        )}

        {/* BIG AIR Callout */}
        {airCallout && (
          <div
            style={{
              position: 'absolute',
              top: '54px',
              left: '50%',
              transform: 'translateX(-50%)',
              background: '#f59e0b',
              color: '#0f172a',
              fontWeight: 900,
              fontSize: '1.2rem',
              padding: '6px 18px',
              borderRadius: '999px',
              border: '3px solid #ffffff',
              pointerEvents: 'none',
            }}
          >
            {airCallout}
          </div>
        )}
      </div>

      {/* GARAGE SELECTOR BELOW 3D SHOWROOM */}
      {phase === 'garage' && (
        <div
          className="card"
          style={{
            maxWidth: '780px',
            width: '100%',
            padding: '14px',
            marginTop: '8px',
            background: 'rgba(15, 23, 42, 0.9)',
            color: '#f8fafc',
            border: '2px solid rgba(255,255,255,0.2)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', marginBottom: '8px' }}>
            {VEHICLES.map((v) => {
              const active = v.id === vehicleId;
              return (
                <button
                  key={v.id}
                  type="button"
                  className="btn"
                  onClick={() => {
                    sfx.tap();
                    setVehicleId(v.id);
                  }}
                  style={{
                    margin: '4px',
                    padding: '8px 15px',
                    fontSize: '0.98rem',
                    fontWeight: 800,
                    background: active ? v.bodyColor : 'rgba(30, 41, 59, 0.9)',
                    color: '#ffffff',
                    border: active ? '3px solid #fde047' : '2px solid rgba(255,255,255,0.25)',
                  }}
                >
                  {v.badge} {v.name}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', marginBottom: '10px' }}>
            {TRACKS.map((t, idx) => {
              const active = idx === trackIdx;
              return (
                <button
                  key={t.id}
                  type="button"
                  className="btn"
                  onClick={() => {
                    sfx.tap();
                    setTrackIdx(idx);
                  }}
                  style={{
                    margin: '4px',
                    padding: '8px 14px',
                    fontSize: '0.94rem',
                    fontWeight: 800,
                    background: active ? t.accent : 'rgba(30, 41, 59, 0.9)',
                    color: active ? '#0f172a' : '#f8fafc',
                    border: active ? '3px solid #ffffff' : `2px solid ${t.accent}`,
                  }}
                >
                  {t.badge} {t.name} ({t.difficulty})
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="btn primary big"
            onClick={startRace}
            data-autofocus=""
            style={{ fontSize: '1.25rem', padding: '12px 34px' }}
          >
            🏁 Start 3D Race!
          </button>
        </div>
      )}

      {/* LIVE TOUCH / REMOTE STEERING BAR */}
      {phase === 'racing' && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            width: '100%',
            maxWidth: '640px',
            marginTop: '8px',
          }}
        >
          <button
            type="button"
            className="btn"
            onPointerDown={() => { steerRef.current.left = true; }}
            onPointerUp={() => { steerRef.current.left = false; }}
            onPointerLeave={() => { steerRef.current.left = false; }}
            onPointerCancel={() => { steerRef.current.left = false; }}
            style={{
              flex: 1,
              margin: '0 6px',
              padding: '14px 10px',
              fontSize: '1.25rem',
              fontWeight: 800,
              userSelect: 'none',
            }}
          >
            ⬅️ LEFT
          </button>
          <button
            type="button"
            className="btn"
            onClick={triggerNitro}
            disabled={hud.turbo < 45 && !hud.turboOn}
            style={{
              flex: 1,
              margin: '0 6px',
              padding: '14px 10px',
              fontSize: '1.1rem',
              fontWeight: 800,
              background: hud.turbo >= 45 || hud.turboOn ? '#06b6d4' : '#334155',
              color: '#ffffff',
              border: hud.turbo >= 45 ? '3px solid #fde047' : '2px solid #475569',
            }}
          >
            🔥 NITRO
          </button>
          <button
            type="button"
            className="btn"
            onPointerDown={() => { steerRef.current.right = true; }}
            onPointerUp={() => { steerRef.current.right = false; }}
            onPointerLeave={() => { steerRef.current.right = false; }}
            onPointerCancel={() => { steerRef.current.right = false; }}
            style={{
              flex: 1,
              margin: '0 6px',
              padding: '14px 10px',
              fontSize: '1.25rem',
              fontWeight: 800,
              userSelect: 'none',
            }}
          >
            RIGHT ➡️
          </button>
        </div>
      )}

      {/* FINISH TROPHY CARD */}
      {phase === 'finished' && (
        <div
          className="card"
          style={{
            marginTop: '10px',
            padding: '14px',
            background: 'linear-gradient(135deg, #14532d, #166534)',
            border: '3px solid #4ade80',
            color: '#ffffff',
            maxWidth: '540px',
            width: '100%',
          }}
        >
          <div style={{ fontSize: '2rem' }}>🏆🏁</div>
          <h3 style={{ margin: '4px 0' }}>Checkered Flag!</h3>
          <p style={{ margin: '0 0 10px', fontSize: '1rem', color: '#dcfce7' }}>
            Finished {track.name} in {hud.timeSec}s · ⭐ {hud.stars} stars · 🚀 {hud.jumps} big jumps!
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button type="button" className="btn primary" onClick={startRace} data-autofocus="" style={{ margin: '5px' }}>
              🔄 Race Again
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                sfx.tap();
                stateRef.current = createInitialRaceState();
                setPhase('garage');
              }}
              style={{ margin: '5px' }}
            >
              🏎️ Change Ride / Track
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
