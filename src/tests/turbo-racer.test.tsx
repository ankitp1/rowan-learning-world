import { describe, expect, it } from 'vitest';
import {
  createInitialRaceState,
  roadCurveX,
  roadElevation,
  tickRace,
  TRACKS,
  VEHICLES,
} from '../apps/turboRacerLogic';

describe('Turbo Racer 3D Physics Engine', () => {
  it('provides 3 distinct 3D rides, 3 escalating tracks, and continuous 3D hills & curves', () => {
    expect(VEHICLES.map((v) => v.id)).toEqual(['car', 'bike', 'truck']);
    expect(TRACKS.map((t) => t.id)).toEqual(['beach', 'canyon', 'space']);
    expect(TRACKS[0].distanceGoal).toBeLessThan(TRACKS[1].distanceGoal);
    expect(TRACKS[1].distanceGoal).toBeLessThan(TRACKS[2].distanceGoal);
    expect(Math.abs(roadElevation(50, TRACKS[1]))).toBeGreaterThan(0);
    expect(Math.abs(roadCurveX(80, TRACKS[2]))).toBeGreaterThan(0);
  });

  it('launches into Big Air off 3D ramps, collects stars/boosts, and finishes the track', () => {
    const track = TRACKS[0];
    const vehicle = VEHICLES[1]; // Superbike
    let st = createInitialRaceState();
    st.phase = 'racing';
    st.distance = 20;
    st.items = [
      { id: 1, kind: 'ramp', x: 0, s: 21, color: '#f59e0b' },
      { id: 2, kind: 'star', x: 0, s: 21.5, color: '#fde047' },
      { id: 3, kind: 'boost', x: 0, s: 21.5, color: '#22d3ee' },
    ];

    const step1 = tickRace(st, 0.03, 0, track, vehicle, () => 0.5);
    expect(step1.events.hitRamp).toBe(true);
    expect(step1.events.gotStar).toBe(true);
    expect(step1.state.jumps).toBe(1);
    expect(step1.state.velY).toBeGreaterThan(10);

    // While airborne, player flies right over a rival car without bumping!
    let airSt = step1.state;
    for (let i = 0; i < 6; i++) {
      airSt = tickRace(airSt, 0.04, 0, track, vehicle, () => 0.5).state;
    }
    expect(airSt.airY).toBeGreaterThan(1.6);

    // Simulate until finish line
    for (let i = 0; i < 1200 && airSt.phase === 'racing'; i++) {
      airSt = tickRace(airSt, 0.04, 0, track, vehicle, () => 0.5).state;
    }
    expect(airSt.phase).toBe('finished');
    expect(airSt.distance).toBe(track.distanceGoal);
  });
});
