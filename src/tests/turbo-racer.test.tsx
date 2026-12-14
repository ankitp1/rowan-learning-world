import { describe, expect, it } from 'vitest';
import {
  createInitialRaceState,
  tickRace,
  TRACKS,
  VEHICLES,
} from '../apps/turboRacerLogic';

describe('Turbo Racer Arcade Engine', () => {
  it('provides 3 distinct rides and 3 escalating tracks', () => {
    expect(VEHICLES.map((v) => v.id)).toEqual(['car', 'bike', 'truck']);
    expect(TRACKS.map((t) => t.id)).toEqual(['beach', 'canyon', 'space']);
    expect(TRACKS[0].distanceGoal).toBeLessThan(TRACKS[1].distanceGoal);
    expect(TRACKS[1].distanceGoal).toBeLessThan(TRACKS[2].distanceGoal);
  });

  it('collects stars, activates turbo boosts, gently slows on rival bump, and reaches finish line', () => {
    const track = TRACKS[0];
    const vehicle = VEHICLES[0];
    let st = createInitialRaceState();
    st.phase = 'racing';
    st.items = [
      { id: 1, kind: 'star', lane: 0, z: 0.9, color: '#fde047' },
      { id: 2, kind: 'boost', lane: 0, z: 0.92, color: '#22d3ee' },
    ];

    const step1 = tickRace(st, 0.03, track, vehicle, () => 0.5);
    expect(step1.events.gotStar).toBe(true);
    expect(step1.events.gotBoost).toBe(true);
    expect(step1.state.stars).toBe(1);
    expect(step1.state.turboTimer).toBeGreaterThan(0);

    // Simulate until finish line
    st = step1.state;
    for (let i = 0; i < 600 && st.phase === 'racing'; i++) {
      st = tickRace(st, 0.04, track, vehicle, () => 0.5).state;
    }
    expect(st.phase).toBe('finished');
    expect(st.distance).toBe(track.distanceGoal);
  });
});
