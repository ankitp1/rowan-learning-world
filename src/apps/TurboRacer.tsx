import { useCallback, useEffect, useRef, useState } from 'react';
import { getGameLevel, setGameLevel } from '../core/db';
import { awardStars } from '../core/engine';
import { isLegacyDevice } from '../core/legacyDevice';
import { sfx, speak, stopSpeaking } from '../core/speech';
import { isMobileMode, isTVMode } from '../core/tv';
import type { MiniAppProps } from '../core/types';
import { Confetti } from '../ui/Art';
import {
  createInitialRaceState,
  tickRace,
  TRACKS,
  vehicleById,
  VEHICLES,
  type RaceState,
  type TrackConfig,
  type VehicleConfig,
  type VehicleId,
} from './turboRacerLogic';

const CANVAS_W = 720;
const CANVAS_H = 420;
const HORIZON_Y = 148;

function drawStarShape(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const ang = (Math.PI / 5) * i - Math.PI / 2;
    const x = cx + Math.cos(ang) * rad;
    const y = cy + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawPlayerVehicle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  vehicle: VehicleConfig,
  lean: number,
  turbo: boolean,
  bumped: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  if (bumped) {
    ctx.rotate(Math.sin(Date.now() * 0.04) * 0.14);
  } else {
    ctx.rotate(lean * (vehicle.id === 'bike' ? 0.24 : 0.09));
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.ellipse(0, 26, vehicle.id === 'bike' ? 24 : 46, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Turbo exhaust flames!
  if (turbo) {
    const flicker = 14 + Math.random() * 14;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(-14, 24);
    ctx.lineTo(0, 28 + flicker);
    ctx.lineTo(14, 24);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(-7, 24);
    ctx.lineTo(0, 24 + flicker * 0.65);
    ctx.lineTo(7, 24);
    ctx.closePath();
    ctx.fill();
  }

  if (vehicle.id === 'bike') {
    // Superbike rear tire
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-10, 4, 20, 24);
    // Fairing body
    ctx.fillStyle = vehicle.bodyColor;
    ctx.beginPath();
    ctx.moveTo(-18, 12);
    ctx.lineTo(-14, -14);
    ctx.lineTo(14, -14);
    ctx.lineTo(18, 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Racing stripe
    ctx.fillStyle = vehicle.accentColor;
    ctx.fillRect(-4, -12, 8, 22);
    // Rider jacket + helmet
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(0, -18, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, -30, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Visor
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(-8, -33, 16, 6);
  } else if (vehicle.id === 'truck') {
    // Giant Monster Truck Tires
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-48, -10, 20, 38);
    ctx.fillRect(28, -10, 20, 38);
    ctx.fillStyle = '#475569';
    ctx.fillRect(-44, 0, 12, 18);
    ctx.fillRect(32, 0, 12, 18);
    // Raised chassis
    ctx.fillStyle = vehicle.bodyColor;
    ctx.fillRect(-34, -26, 68, 42);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(-34, -26, 68, 42);
    // Cab window
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(-24, -22, 48, 16);
    // Tailgate stripe & lights
    ctx.fillStyle = vehicle.accentColor;
    ctx.fillRect(-30, 2, 60, 8);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-30, 10, 12, 5);
    ctx.fillRect(18, 10, 12, 5);
  } else {
    // Sleek Turbo Race Car
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-42, 0, 14, 24);
    ctx.fillRect(28, 0, 14, 24);
    // Main aerodynamic body
    ctx.fillStyle = vehicle.bodyColor;
    ctx.beginPath();
    ctx.moveTo(-36, 18);
    ctx.lineTo(-28, -18);
    ctx.lineTo(28, -18);
    ctx.lineTo(36, 18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Racing stripe
    ctx.fillStyle = vehicle.accentColor;
    ctx.fillRect(-6, -18, 12, 36);
    // Windshield
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.moveTo(-20, -4);
    ctx.lineTo(-15, -16);
    ctx.lineTo(15, -16);
    ctx.lineTo(20, -4);
    ctx.closePath();
    ctx.fill();
    // Rear Spoiler Wing
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-38, 10, 76, 8);
    ctx.fillStyle = vehicle.accentColor;
    ctx.fillRect(-36, 12, 72, 3);
    // Glowing Taillights
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-30, 18, 12, 5);
    ctx.fillRect(18, 18, 12, 5);
  }

  ctx.restore();
}

function renderRaceFrame(
  ctx: CanvasRenderingContext2D,
  state: RaceState,
  track: TrackConfig,
  vehicle: VehicleConfig
) {
  // 1. Sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, HORIZON_Y);
  skyGrad.addColorStop(0, track.skyTop);
  skyGrad.addColorStop(1, track.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, CANVAS_W, HORIZON_Y);

  // Sun / Planet / Stars
  if (track.id === 'space') {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 28; i++) {
      const sx = ((i * 97) % CANVAS_W);
      const sy = ((i * 53) % (HORIZON_Y - 20)) + 8;
      ctx.fillRect(sx, sy, i % 3 === 0 ? 3 : 2, i % 3 === 0 ? 3 : 2);
    }
    ctx.fillStyle = '#e879f9';
    ctx.beginPath();
    ctx.arc(CANVAS_W * 0.74, 58, 28, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = track.id === 'beach' ? '#fef08a' : '#fdba74';
    ctx.beginPath();
    ctx.arc(CANVAS_W * 0.76, 56, 30, 0, Math.PI * 2);
    ctx.fill();
  }

  // Horizon silhouette hills
  ctx.fillStyle = track.groundB;
  ctx.beginPath();
  ctx.moveTo(0, HORIZON_Y);
  for (let x = 0; x <= CANVAS_W; x += 60) {
    const h = 14 + Math.sin(x * 0.015 + state.distance * 0.002) * 12;
    ctx.lineTo(x, HORIZON_Y - h);
  }
  ctx.lineTo(CANVAS_W, HORIZON_Y);
  ctx.closePath();
  ctx.fill();

  // 2. Pseudo-3D perspective road slices
  const slices = 28;
  const roadTopW = 68;
  const roadBotW = 580;
  const curve = Math.sin(state.distance * 0.0065) * track.curveAmp;
  const stripePhase = state.distance * 0.14;

  const roadCenterAt = (t: number) =>
    CANVAS_W / 2 + curve * (1 - t) * (1 - t) * 190 - state.playerX * 36 * t;
  const roadHalfWAt = (t: number) => (roadTopW + (roadBotW - roadTopW) * t) * 0.5;

  for (let i = 0; i < slices; i++) {
    const t0 = i / slices;
    const t1 = (i + 1) / slices;
    // Non-linear depth projection for realistic speed sensation
    const y0 = HORIZON_Y + Math.pow(t0, 1.55) * (CANVAS_H - HORIZON_Y);
    const y1 = HORIZON_Y + Math.pow(t1, 1.55) * (CANVAS_H - HORIZON_Y);

    const band = Math.floor(stripePhase - (1 - t0) * 14) % 2 === 0;

    // Ground strip
    ctx.fillStyle = band ? track.groundA : track.groundB;
    ctx.fillRect(0, y0, CANVAS_W, y1 - y0 + 1);

    const cx0 = roadCenterAt(t0);
    const cx1 = roadCenterAt(t1);
    const hw0 = roadHalfWAt(t0);
    const hw1 = roadHalfWAt(t1);
    const curb0 = Math.max(4, hw0 * 0.11);
    const curb1 = Math.max(4, hw1 * 0.11);

    // Rumble curbs
    ctx.fillStyle = band ? track.curbA : track.curbB;
    ctx.beginPath();
    ctx.moveTo(cx0 - hw0 - curb0, y0);
    ctx.lineTo(cx0 + hw0 + curb0, y0);
    ctx.lineTo(cx1 + hw1 + curb1, y1 + 1);
    ctx.lineTo(cx1 - hw1 - curb1, y1 + 1);
    ctx.closePath();
    ctx.fill();

    // Asphalt road
    ctx.fillStyle = band ? track.roadA : track.roadB;
    ctx.beginPath();
    ctx.moveTo(cx0 - hw0, y0);
    ctx.lineTo(cx0 + hw0, y0);
    ctx.lineTo(cx1 + hw1, y1 + 1);
    ctx.lineTo(cx1 - hw1, y1 + 1);
    ctx.closePath();
    ctx.fill();

    // Dashed lane dividers (3 lanes => 2 divider lines at +/- 1/3 width)
    if (band) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      for (const frac of [-1 / 3, 1 / 3]) {
        const lx0 = cx0 + hw0 * frac;
        const lx1 = cx1 + hw1 * frac;
        const lw0 = Math.max(1.5, hw0 * 0.025);
        const lw1 = Math.max(1.5, hw1 * 0.025);
        ctx.beginPath();
        ctx.moveTo(lx0 - lw0, y0);
        ctx.lineTo(lx0 + lw0, y0);
        ctx.lineTo(lx1 + lw1, y1 + 1);
        ctx.lineTo(lx1 - lw1, y1 + 1);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Roadside scenery props every 4 slices
    if (i % 4 === 1 && band) {
      const propScale = 0.25 + t0 * 0.95;
      for (const side of [-1, 1]) {
        const px = cx0 + side * (hw0 + curb0 + 36 * propScale);
        const py = y0;
        if (track.id === 'beach') {
          // Palm tree
          ctx.fillStyle = '#78350f';
          ctx.fillRect(px - 3 * propScale, py - 34 * propScale, 6 * propScale, 34 * propScale);
          ctx.fillStyle = '#16a34a';
          ctx.beginPath();
          ctx.arc(px, py - 36 * propScale, 15 * propScale, 0, Math.PI * 2);
          ctx.fill();
        } else if (track.id === 'canyon') {
          // Canyon rock spire
          ctx.fillStyle = '#451a03';
          ctx.beginPath();
          ctx.moveTo(px - 14 * propScale, py);
          ctx.lineTo(px, py - 34 * propScale);
          ctx.lineTo(px + 14 * propScale, py);
          ctx.closePath();
          ctx.fill();
        } else {
          // Neon Space Pylon
          ctx.fillStyle = '#22d3ee';
          ctx.fillRect(px - 3 * propScale, py - 36 * propScale, 6 * propScale, 36 * propScale);
          ctx.fillStyle = '#f0abfc';
          ctx.beginPath();
          ctx.arc(px, py - 38 * propScale, 6 * propScale, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // 3. Checkered Finish Line Banner when approaching goal!
  const remMeters = track.distanceGoal - state.distance;
  if (remMeters < 160 && remMeters >= 0) {
    const fz = Math.max(0.05, Math.min(1.0, 1 - remMeters / 160));
    const fy = HORIZON_Y + Math.pow(fz, 1.55) * (CANVAS_H - HORIZON_Y);
    const fcx = roadCenterAt(fz);
    const fhw = roadHalfWAt(fz);
    const archH = 54 * (0.3 + fz * 0.85);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(fcx - fhw, fy - archH, fhw * 2, 14 * (0.4 + fz * 0.7));
    ctx.fillStyle = '#0f172a';
    const squares = 8;
    const sqW = (fhw * 2) / squares;
    for (let s = 0; s < squares; s += 2) {
      ctx.fillRect(fcx - fhw + s * sqW, fy - archH, sqW, 14 * (0.4 + fz * 0.7));
    }
    ctx.fillStyle = '#fde047';
    ctx.fillRect(fcx - fhw - 6, fy - archH, 8, archH);
    ctx.fillRect(fcx + fhw - 2, fy - archH, 8, archH);
  }

  // 4. Draw road items sorted far -> near
  const sorted = state.items.slice().sort((a, b) => a.z - b.z);
  for (let i = 0; i < sorted.length; i++) {
    const it = sorted[i];
    const z = Math.max(0.02, Math.min(1.12, it.z));
    const iy = HORIZON_Y + Math.pow(z, 1.55) * (CANVAS_H - HORIZON_Y);
    const cx = roadCenterAt(z);
    const hw = roadHalfWAt(z);
    const ix = cx + it.lane * hw * 0.62;
    const sc = 0.22 + z * 0.92;

    if (it.kind === 'boost') {
      // Glowing Cyan Turbo Chevron Pad
      ctx.save();
      ctx.translate(ix, iy);
      ctx.fillStyle = 'rgba(34, 211, 238, 0.45)';
      ctx.fillRect(-28 * sc, -10 * sc, 56 * sc, 20 * sc);
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = Math.max(2, 4 * sc);
      ctx.beginPath();
      ctx.moveTo(-18 * sc, 4 * sc);
      ctx.lineTo(0, -8 * sc);
      ctx.lineTo(18 * sc, 4 * sc);
      ctx.stroke();
      ctx.restore();
    } else if (it.kind === 'star') {
      const bob = Math.sin(Date.now() * 0.008 + it.id) * 4 * sc;
      ctx.save();
      ctx.translate(ix, iy - 16 * sc + bob);
      drawStarShape(ctx, 0, 0, 18 * sc);
      ctx.fillStyle = '#fde047';
      ctx.fill();
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = Math.max(1.5, 2.5 * sc);
      ctx.stroke();
      ctx.restore();
    } else if (it.kind === 'rival') {
      // Friendly Rival Racer
      ctx.save();
      ctx.translate(ix, iy - 12 * sc);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(0, 14 * sc, 32 * sc, 8 * sc, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = it.color;
      ctx.fillRect(-26 * sc, -16 * sc, 52 * sc, 28 * sc);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.5, 2 * sc);
      ctx.strokeRect(-26 * sc, -16 * sc, 52 * sc, 28 * sc);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(-18 * sc, -12 * sc, 36 * sc, 11 * sc);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-22 * sc, 5 * sc, 9 * sc, 4 * sc);
      ctx.fillRect(13 * sc, 5 * sc, 9 * sc, 4 * sc);
      ctx.restore();
    }
  }

  // 5. Turbo speed lines on screen edges!
  if (state.turboTimer > 0) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 3;
    for (let s = 0; s < 8; s++) {
      const side = s % 2 === 0 ? 1 : -1;
      const sx = CANVAS_W / 2 + side * (220 + ((s * 37) % 130));
      const sy = HORIZON_Y + ((Date.now() * 0.6 + s * 60) % (CANVAS_H - HORIZON_Y));
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + side * 24, sy + 28);
      ctx.stroke();
    }
  }

  // 6. Player Vehicle near bottom center
  const playerScreenX = roadCenterAt(0.95) + state.playerX * roadHalfWAt(0.95) * 0.62;
  const playerScreenY = CANVAS_H - 58;
  const lean = state.targetLane - state.playerX;
  drawPlayerVehicle(
    ctx,
    playerScreenX,
    playerScreenY,
    vehicle,
    lean,
    state.turboTimer > 0,
    state.bumpTimer > 0
  );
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
  const [hud, setHud] = useState({ pct: 0, stars: 0, turbo: 40, turboOn: false, speedMph: 0, timeSec: 0 });
  const stateRef = useRef<RaceState>(createInitialRaceState());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const swipeRef = useRef<{ x: number; y: number } | null>(null);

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

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const steer = useCallback((delta: -1 | 1) => {
    const st = stateRef.current;
    if (st.phase !== 'racing') return;
    const next = Math.max(-1, Math.min(1, st.targetLane + delta)) as -1 | 0 | 1;
    if (next !== st.targetLane) {
      st.targetLane = next;
      sfx.tap();
    }
  }, []);

  const triggerNitro = useCallback(() => {
    const st = stateRef.current;
    if (st.phase !== 'racing') return;
    if (st.turboCharge >= 50 && st.turboTimer <= 0) {
      st.turboCharge = 0;
      st.turboTimer = 2.6;
      sfx.star();
    }
  }, []);

  const startRace = useCallback(() => {
    const fresh = createInitialRaceState();
    fresh.phase = 'racing';
    stateRef.current = fresh;
    setPhase('racing');
    setHud({ pct: 0, stars: 0, turbo: 40, turboOn: false, speedMph: 0, timeSec: 0 });
    sfx.good();
    void speak(`3, 2, 1, GO! Race the ${vehicle.name} on ${track.name}!`);
  }, [track.name, vehicle.name]);

  // Keyboard & TV Remote controls
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (stateRef.current.phase !== 'racing') return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        steer(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        steer(1);
      } else if (e.key === 'ArrowUp' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        triggerNitro();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [steer, triggerNitro]);

  // 60fps Canvas Animation Loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let hudAccum = 0;

    const loop = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;

      const cur = stateRef.current;
      if (cur.phase === 'racing') {
        const { state: next, events } = tickRace(cur, dt, track, vehicle);
        stateRef.current = next;

        if (events.gotStar) sfx.good();
        if (events.gotBoost) sfx.star();
        if (events.bumped) sfx.soft();
        if (events.finished) {
          sfx.chest();
          const reward = Math.max(3, Math.min(8, 3 + Math.floor(next.stars / 2)));
          awardStars(profile.id, reward);
          onComplete?.({ correct: 1, total: 1 });
          setPhase('finished');
          setHud({
            pct: 100,
            stars: next.stars,
            turbo: Math.round(next.turboCharge),
            turboOn: false,
            speedMph: Math.round(next.speed),
            timeSec: Math.round(next.elapsedSec),
          });
          void speak(`Checkered flag! Amazing racing! You collected ${next.stars} stars!`);
        }

        hudAccum += dt;
        if (hudAccum >= 0.08) {
          hudAccum = 0;
          setHud({
            pct: Math.min(100, Math.round((next.distance / track.distanceGoal) * 100)),
            stars: next.stars,
            turbo: Math.round(next.turboCharge),
            turboOn: next.turboTimer > 0,
            speedMph: Math.round(next.speed),
            timeSec: Math.round(next.elapsedSec),
          });
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderRaceFrame(ctx, stateRef.current, track, vehicle);
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [onComplete, profile.id, track, vehicle]);

  const legacy = isLegacyDevice();
  const tv = isTVMode();
  const mobile = isMobileMode();

  return (
    <div className="screen" style={{ paddingBottom: '14px' }}>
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
        <h2>🏎️ Turbo Racer — {track.name}</h2>
        <span className="pill" style={{ background: '#fde047', color: '#0f172a', fontWeight: 800 }}>
          ⭐ {hud.stars} · 🏁 {hud.pct}%
        </span>
      </header>

      {/* GARAGE: Pick Ride + Pick Track */}
      {phase === 'garage' && (
        <div
          className="card"
          style={{
            maxWidth: '760px',
            width: '100%',
            padding: '18px 16px',
            background: 'rgba(15, 23, 42, 0.92)',
            color: '#f8fafc',
            border: '3px solid #38bdf8',
          }}
        >
          <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#fde047', marginBottom: '6px' }}>
            1. Pick Your Ride!
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', marginBottom: '12px' }}>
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
                    margin: '5px',
                    padding: '10px 18px',
                    fontSize: '1.05rem',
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

          <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#38bdf8', marginBottom: '6px' }}>
            2. Pick Your Track!
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', marginBottom: '14px' }}>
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
                    margin: '5px',
                    padding: '10px 16px',
                    fontSize: '1rem',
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
            style={{ fontSize: '1.35rem', padding: '14px 36px' }}
          >
            🏁 Start Race!
          </button>
          <p style={{ margin: '10px 0 0', fontSize: '0.9rem', color: '#cbd5e1' }}>
            {tv
              ? 'TV Remote: ⬅️ ➡️ to steer lanes · OK / ⬆️ for 🔥 Nitro Boost!'
              : 'Tap Left / Right buttons (or swipe the road) to steer & grab ⭐ Stars and ⚡ Boost Pads!'}
          </p>
        </div>
      )}

      {/* LIVE 60FPS CANVAS STAGE */}
      {phase !== 'garage' && (
        <div
          style={{
            width: '100%',
            maxWidth: tv ? '840px' : '740px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          {/* Progress & Nitro HUD Bar */}
          <div
            style={{
              width: '100%',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '6px',
              padding: '6px 12px',
              borderRadius: '14px',
              background: 'rgba(15, 23, 42, 0.82)',
              color: '#f8fafc',
              fontWeight: 800,
              fontSize: '0.92rem',
            }}
          >
            <span>
              {vehicle.badge} {hud.speedMph} mph
            </span>
            <span>
              🏁 {hud.pct}%
            </span>
            <span style={{ color: hud.turbo >= 50 || hud.turboOn ? '#22d3ee' : '#94a3b8' }}>
              🔥 Nitro: {hud.turboOn ? 'BOOST!' : `${hud.turbo}%`}
            </span>
          </div>

          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            onClick={(e) => {
              if (phase !== 'racing') return;
              const rect = e.currentTarget.getBoundingClientRect();
              const relX = e.clientX - rect.left;
              steer(relX < rect.width / 2 ? -1 : 1);
            }}
            onTouchStart={(e) => {
              const t = e.touches[0];
              if (t) swipeRef.current = { x: t.clientX, y: t.clientY };
            }}
            onTouchEnd={(e) => {
              const s = swipeRef.current;
              swipeRef.current = null;
              const t = e.changedTouches[0];
              if (!s || !t) return;
              const dx = t.clientX - s.x;
              if (Math.abs(dx) >= 24) steer(dx > 0 ? 1 : -1);
            }}
            style={{
              width: '100%',
              maxWidth: tv ? '780px' : mobile ? '100%' : '700px',
              height: 'auto',
              borderRadius: '18px',
              border: `3px solid ${track.accent}`,
              display: 'block',
              touchAction: 'none',
            }}
          />

          {/* Touch Steering + Nitro Controls OR Finish Trophy Banner */}
          {phase === 'racing' ? (
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                width: '100%',
                marginTop: '10px',
              }}
            >
              <button
                type="button"
                className="btn"
                onClick={() => steer(-1)}
                style={{
                  flex: 1,
                  maxWidth: '180px',
                  margin: '0 6px',
                  padding: '14px 10px',
                  fontSize: '1.25rem',
                  fontWeight: 800,
                }}
              >
                ⬅️ LEFT
              </button>
              <button
                type="button"
                className="btn"
                onClick={triggerNitro}
                disabled={hud.turbo < 50 && !hud.turboOn}
                style={{
                  flex: 1,
                  maxWidth: '170px',
                  margin: '0 6px',
                  padding: '14px 10px',
                  fontSize: '1.1rem',
                  fontWeight: 800,
                  background: hud.turbo >= 50 || hud.turboOn ? '#06b6d4' : '#334155',
                  color: '#ffffff',
                  border: hud.turbo >= 50 ? '3px solid #fde047' : '2px solid #475569',
                }}
              >
                🔥 NITRO
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => steer(1)}
                style={{
                  flex: 1,
                  maxWidth: '180px',
                  margin: '0 6px',
                  padding: '14px 10px',
                  fontSize: '1.25rem',
                  fontWeight: 800,
                }}
              >
                RIGHT ➡️
              </button>
            </div>
          ) : (
            <div
              className="card"
              style={{
                marginTop: '12px',
                padding: '16px',
                background: 'linear-gradient(135deg, #14532d, #166534)',
                border: '3px solid #4ade80',
                color: '#ffffff',
                maxWidth: '520px',
                width: '100%',
              }}
            >
              <div style={{ fontSize: '2.2rem' }}>🏆🏁</div>
              <h3 style={{ margin: '4px 0' }}>Checkered Flag!</h3>
              <p style={{ margin: '0 0 12px', fontSize: '1rem', color: '#dcfce7' }}>
                Finished {track.name} in {hud.timeSec}s with ⭐ {hud.stars} stars!
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center' }}>
                <button
                  type="button"
                  className="btn primary"
                  onClick={startRace}
                  data-autofocus=""
                  style={{ margin: '5px' }}
                >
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
      )}
    </div>
  );
}
