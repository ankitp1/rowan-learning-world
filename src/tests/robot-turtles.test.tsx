// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import RobotTurtles from '../apps/RobotTurtles';
import {
  ROBOT_TURTLES_LEVELS,
  simulateProgram,
  solveRobotTurtles,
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

describe('Robot Turtles Coding Engine & 20 Curated Levels', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('verifies all 20 levels have non-overlapping cells and solve via BFS', () => {
    expect(ROBOT_TURTLES_LEVELS).toHaveLength(20);
    for (const lvl of ROBOT_TURTLES_LEVELS) {
      const used = new Set<string>();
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

      const sol = solveRobotTurtles(lvl);
      expect(sol, `Level ${lvl.id} should be solvable`).not.toBeNull();
      const frames = simulateProgram(lvl, sol!);
      expect(frames[frames.length - 1].status).toBe('won');
    }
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
      vi.advanceTimersByTime(1000);
    });

    expect(screen.getByText(/\+5 Stars Earned!/i)).toBeTruthy();
  });

  it('switches difficulty tiers cleanly', () => {
    render(
      <RobotTurtles
        profile={mockProfile}
        theme={mockTheme}
        onExit={() => {}}
        onComplete={() => {}}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Difficulty Intermediate' }));
    expect(screen.getAllByText(/Intermediate/i).length).toBeGreaterThan(0);
  });
});
