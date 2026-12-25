// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import RobotTurtles from '../apps/RobotTurtles';
import {
  ROBOT_TURTLES_LEVELS,
  simulateProgram,
  solveRobotTurtles,
  getNextHintDetails,
  coordKey,
} from '../apps/robotTurtlesLogic';
import { themeById } from '../core/themes';
import type { Profile } from '../core/types';

vi.mock('../core/speech', () => ({
  speak: vi.fn(),
  stopSpeaking: vi.fn(),
  sfx: {
    tap: vi.fn(),
    soft: vi.fn(),
    good: vi.fn(),
    star: vi.fn(),
    chest: vi.fn(),
  },
}));

vi.mock('../core/engine', () => ({
  awardStars: vi.fn(),
}));

const mockProfile: Profile = {
  id: 'rowan-rt-1',
  name: 'Rowan',
  avatar: '🧒',
  themeId: 'pirate',
  age: 5,
  stars: 80,
  levels: { reading: 3, math: 4 },
  focusSkills: [],
  stickers: [],
  settings: {
    dailyMinutes: 0,
    hintMode: 'full',
    speechRate: 0.9,
    allowedThemes: [],
    disabledApps: [],
  },
  placementDone: true,
  createdAt: 1000,
};

const mockTheme = themeById('pirate');

describe('Robot Turtles Coding Engine & 35 Curated Levels', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('verifies all 35 levels have non-overlapping cells and solve optimally via BFS', () => {
    expect(ROBOT_TURTLES_LEVELS).toHaveLength(35);
    for (const lvl of ROBOT_TURTLES_LEVELS) {
      const used = new Set<string>();
      const waterCells = new Set<string>((lvl.water ?? []).map((w) => coordKey(w.row, w.col)));

      used.add(coordKey(lvl.startRow, lvl.startCol));
      const gemKey = coordKey(lvl.gem.row, lvl.gem.col);
      expect(used.has(gemKey)).toBe(false);
      used.add(gemKey);

      for (const r of lvl.rocks) {
        const k = coordKey(r.row, r.col);
        expect(used.has(k), `Level ${lvl.id} rock overlap at ${k}`).toBe(false);
        used.add(k);
      }
      for (const i of lvl.ice) {
        const k = coordKey(i.row, i.col);
        expect(used.has(k), `Level ${lvl.id} ice overlap at ${k}`).toBe(false);
        used.add(k);
      }
      for (const c of lvl.crates ?? []) {
        const k = coordKey(c.row, c.col);
        expect(used.has(k), `Level ${lvl.id} crate overlap at ${k}`).toBe(false);
        used.add(k);
      }
      if (lvl.gate) {
        const gk = coordKey(lvl.gate.row, lvl.gate.col);
        expect(used.has(gk), `Level ${lvl.id} gate overlap at ${gk}`).toBe(false);
        used.add(gk);
      }
      for (const w of lvl.water ?? []) {
        const k = coordKey(w.row, w.col);
        expect(used.has(k), `Level ${lvl.id} water overlap at ${k}`).toBe(false);
        used.add(k);
      }
      if (lvl.keyPos) {
        const kk = coordKey(lvl.keyPos.row, lvl.keyPos.col);
        // Keys may sit on open land OR float in open river water!
        const nonWaterUsed = used.has(kk) && !waterCells.has(kk);
        expect(nonWaterUsed, `Level ${lvl.id} key overlap at ${kk}`).toBe(false);
      }

      const sol = solveRobotTurtles(lvl);
      expect(sol, `Level ${lvl.id} should be solvable`).not.toBeNull();
      expect(sol!.length, `Level ${lvl.id} minCommands match`).toBe(lvl.minCommands);
      const frames = simulateProgram(lvl, sol!);
      expect(frames[frames.length - 1].status).toBe('won');
    }
  });

  it('glides across wide rivers with SWIM, stops at river rocks, and splashes if walking into water', () => {
    const lvl21 = ROBOT_TURTLES_LEVELS.find((l) => l.id === 21)!;
    // Walking straight into river bumps with water splash
    const bumpFrames = simulateProgram(lvl21, ['F', 'F']);
    expect(bumpFrames[1].status).toBe('bump');
    expect(bumpFrames[1].bumpReason).toBe('water');
    expect(getNextHintDetails(lvl21, ['F', 'F']).action).toBe('remove_bump');

    // Swimming on dry land bumps with dry warning
    const drySwim = simulateProgram(lvl21, ['SWIM']);
    expect(drySwim[0].status).toBe('bump');
    expect(drySwim[0].bumpReason).toBe('dry');

    // Valid swim glides across 2 water tiles onto far shore (row 0)
    const glideFrames = simulateProgram(lvl21, ['F', 'SWIM']);
    expect(glideFrames[1].status).toBe('ok');
    expect(glideFrames[1].row).toBe(0);
    expect(glideFrames[1].col).toBe(1);
    expect(glideFrames[1].swimPath?.length).toBe(4);

    // Level 22: Swim glides North into river and stops floating before rock at (1,1)
    const lvl22 = ROBOT_TURTLES_LEVELS.find((l) => l.id === 22)!;
    const bendFrames = simulateProgram(lvl22, ['SWIM']);
    expect(bendFrames[0].status).toBe('ok');
    expect(bendFrames[0].row).toBe(2);
    expect(bendFrames[0].col).toBe(1);
    expect(bendFrames[0].isSwimming).toBe(true);
  });

  it('pushes Wooden Crates onto land and into water to build Floating Bridges', () => {
    const lvl23 = ROBOT_TURTLES_LEVELS.find((l) => l.id === 23)!;
    const frames = simulateProgram(lvl23, ['F', 'F', 'F', 'F']);
    expect(frames[0].pushedCrate?.madeBridge).toBe(true);
    expect(frames[0].bridges.has(coordKey(2, 2))).toBe(true);
    expect(frames[3].status).toBe('won');

    // Level 25 slides first crate on land, then stops if pushed into rock
    const lvl25 = ROBOT_TURTLES_LEVELS.find((l) => l.id === 25)!;
    const jamFrames = simulateProgram(lvl25, ['F', 'F']);
    expect(jamFrames[0].pushedCrate?.madeBridge).toBe(false);
    expect(jamFrames[1].status).toBe('bump');
    expect(jamFrames[1].bumpReason).toBe('crate_blocked');
  });

  it('vaults boulders with Super Jump and unlocks Treasure Gates with Golden Keys (land & water)', () => {
    // Level 26: Super Jump over stone wall
    const lvl26 = ROBOT_TURTLES_LEVELS.find((l) => l.id === 26)!;
    const jumpFrames = simulateProgram(lvl26, ['F', 'JUMP', 'F']);
    expect(jumpFrames[1].jumpArc).toEqual({
      fromRow: 3,
      fromCol: 2,
      overRow: 2,
      overCol: 2,
      toRow: 1,
      toCol: 2,
    });
    expect(jumpFrames[2].status).toBe('won');

    // Level 28: Hitting locked gate without key bumps; jumping to key unlocks gate!
    const lvl28 = ROBOT_TURTLES_LEVELS.find((l) => l.id === 28)!;
    const gateBump = simulateProgram(lvl28, ['R', 'JUMP', 'R', 'JUMP']);
    expect(gateBump[gateBump.length - 1].status).toBe('bump');
    expect(gateBump[gateBump.length - 1].bumpReason).toBe('gate');

    // Level 29: Scoops up Golden Key while swimming across the river!
    const lvl29 = ROBOT_TURTLES_LEVELS.find((l) => l.id === 29)!;
    const riverKeyFrames = simulateProgram(lvl29, ['F', 'SWIM', 'R', 'F', 'JUMP']);
    expect(riverKeyFrames[1].hasKey).toBe(true);
    expect(riverKeyFrames[1].gateOpen).toBe(true);
    expect(riverKeyFrames[4].status).toBe('won');
  });

  it('queues commands, provides Hint + Why explanations, and wins Level 1 on Run', () => {
    vi.useFakeTimers();
    render(
      <RobotTurtles
        profile={mockProfile}
        theme={mockTheme}
        onExit={() => {}}
        onComplete={() => {}}
      />
    );

    expect(screen.getByText(/Robot Turtles: Code & Go/i)).toBeTruthy();

    // Ask Hint & Why
    fireEvent.click(screen.getByRole('button', { name: /💡 Hint/i }));
    expect(screen.getByText(/Why this helps:/i)).toBeTruthy();

    // Add Hint Step twice (Level 1 needs 2 Forward steps)
    fireEvent.click(screen.getByRole('button', { name: /➕ Add Hint Step/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Forward' }));

    expect(screen.getByText(/Your Program \(2 steps\)/i)).toBeTruthy();

    // Run Code!
    fireEvent.click(screen.getByRole('button', { name: /▶ Run Code!/i }));
    act(() => {
      vi.advanceTimersByTime(1100);
    });

    expect(screen.getByText(/\+5 Stars Earned!/i)).toBeTruthy();
  });

  it('switches to River Swim, Super Jump, and Grand Quest tiers and renders new power buttons', () => {
    vi.useFakeTimers();
    render(
      <RobotTurtles
        profile={mockProfile}
        theme={mockTheme}
        onExit={() => {}}
        onComplete={() => {}}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Difficulty Intermediate' }));
    expect(screen.getByRole('button', { name: 'Add Laser' })).toBeTruthy();

    // Switch to River Swim -> Level 21 shows Add Swim!
    fireEvent.click(screen.getByRole('button', { name: 'Difficulty River Swim' }));
    expect(screen.getByRole('button', { name: 'Add Swim' })).toBeTruthy();

    // Solve Level 21 (F, SWIM, R, F) right through the UI!
    fireEvent.click(screen.getByRole('button', { name: 'Add Forward' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Swim' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Turn Right' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Forward' }));
    fireEvent.click(screen.getByRole('button', { name: /▶ Run Code!/i }));
    act(() => {
      vi.advanceTimersByTime(2500);
    });
    expect(screen.getByText(/\+5 Stars Earned!/i)).toBeTruthy();

    // Replay / close win modal by switching to Super Jump tier -> shows Add Super Jump!
    fireEvent.click(screen.getByRole('button', { name: 'Difficulty Super Jump' }));
    expect(screen.getByRole('button', { name: 'Add Super Jump' })).toBeTruthy();

    // Switch to Grand Quest -> Level 31 has Laser + Swim!
    fireEvent.click(screen.getByRole('button', { name: 'Difficulty Grand Quest' }));
    expect(screen.getByRole('button', { name: 'Add Laser' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add Swim' })).toBeTruthy();
  });
});
