// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import TrackBuilder from '../apps/TrackBuilder';
import {
  applyRotations,
  getTrackHint,
  solveTrackGrid,
  traceTrackPath,
  TRACK_BUILDER_LEVELS,
} from '../apps/trackBuilderLogic';
import { setGameLevel } from '../core/db';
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

const mockProfile: Profile = {
  id: 'rowan',
  name: 'Rowan',
  avatar: '🧒',
  themeId: 'pirate',
  stars: 35,
  placementDone: true,
  levels: {},
  focusSkills: [],
  stickers: [],
  settings: {
    dailyMinutes: 0,
    hintMode: 'full',
    speechRate: 0.9,
    allowedThemes: [],
    disabledApps: [],
  },
  createdAt: 1000,
};

const mockTheme = themeById('pirate');

describe('Track Builder Logic, Path Tracer & 86 Curated Levels', () => {
  it('verifies all 86 curated levels start unsolved and solve cleanly with solutionRotations', () => {
    expect(TRACK_BUILDER_LEVELS).toHaveLength(86);

    const tierCounts = {
      Junior: 0,
      Beginner: 0,
      Intermediate: 0,
      Advanced: 0,
      Master: 0,
      Grandmaster: 0,
      Legend: 0,
      Titan: 0,
      Cosmic: 0,
      Immortal: 0,
    };

    for (const lvl of TRACK_BUILDER_LEVELS) {
      tierCounts[lvl.difficulty]++;

      // 1. Initial scrambled state must NOT be solved
      const startGrid = applyRotations(lvl, lvl.startRotations);
      const startTrace = traceTrackPath(startGrid);
      expect(startTrace.isComplete, `Level ${lvl.id} should start unsolved`).toBe(false);
      expect(startTrace.breakPoint, `Level ${lvl.id} should report a breakPoint`).not.toBeNull();
      expect(startTrace.connectedCells.length).toBeGreaterThanOrEqual(1);

      // 2. Solution rotations MUST form a complete path from 'start' to 'end'
      const solvedGrid = applyRotations(lvl, lvl.solutionRotations);
      const solvedTrace = traceTrackPath(solvedGrid);
      expect(solvedTrace.isComplete, `Level ${lvl.id} should solve cleanly`).toBe(true);
      expect(solvedTrace.breakPoint).toBeNull();
      expect(solvedTrace.connectedCells).toEqual(lvl.solutionPath);

      // 3. Tier-specific constraints
      if (lvl.difficulty === 'Junior') {
        expect(lvl.size).toBe(4);
        expect(lvl.rotatableCount).toBeGreaterThanOrEqual(3);
        expect(lvl.rotatableCount).toBeLessThanOrEqual(5);
        expect(lvl.decoyCount).toBe(0);
      } else if (lvl.difficulty === 'Beginner') {
        expect([4, 5]).toContain(lvl.size);
        expect(lvl.rotatableCount).toBeGreaterThanOrEqual(5);
        expect(lvl.rotatableCount).toBeLessThanOrEqual(7);
        expect(lvl.decoyCount).toBe(0);
      } else if (lvl.difficulty === 'Intermediate') {
        expect(lvl.size).toBe(5);
        expect(lvl.rotatableCount).toBeGreaterThanOrEqual(7);
        expect(lvl.rotatableCount).toBeLessThanOrEqual(10);
        expect(lvl.decoyCount).toBeGreaterThanOrEqual(1);
        const hasBridge = lvl.grid.some((r) => r.some((c) => c.type === 'bridge'));
        expect(hasBridge, `Intermediate Level ${lvl.id} should include a bridge`).toBe(true);
      } else if (lvl.difficulty === 'Advanced') {
        expect(lvl.size).toBe(6);
        expect(lvl.rotatableCount).toBeGreaterThanOrEqual(10);
        expect(lvl.rotatableCount).toBeLessThanOrEqual(14);
      }

      // 4. Hint engine finds first broken tile along path with kid-friendly Why? explanation
      const hint = getTrackHint(lvl, lvl.startRotations);
      expect(hint, `Level ${lvl.id} should produce a valid hint`).not.toBeNull();
      expect(hint!.whyText).toMatch(/Row \d+, Column \d+/);
      expect(hint!.clicksNeeded).toBeGreaterThanOrEqual(1);

      // 5. DFS solver can independently solve the grid
      const dfsSolution = solveTrackGrid(lvl.grid);
      expect(dfsSolution, `DFS solver should solve Level ${lvl.id}`).not.toBeNull();
      expect(traceTrackPath(applyRotations(lvl, dfsSolution!)).isComplete).toBe(true);
    }

    expect(tierCounts).toEqual({
      Junior: 6,
      Beginner: 6,
      Intermediate: 6,
      Advanced: 6,
      Master: 12,
      Grandmaster: 10,
      Legend: 10,
      Titan: 10,
      Cosmic: 10,
      Immortal: 10,
    });
  });
});

describe('Track Builder UI & Interactions', () => {
  afterEach(() => {
    vi.useRealTimers();
    cleanup();
    setGameLevel('rlw.trackBuilder.rowan', 0);
    try {
      localStorage.removeItem('rlw.trackBuilder.done.rowan');
    } catch {
      // ignore
    }
  });

  it('renders Track Builder board, stations, difficulty pills, and focusable option-tile track buttons', () => {
    render(
      <TrackBuilder
        profile={mockProfile}
        theme={mockTheme}
        onExit={() => {}}
        onComplete={() => {}}
      />
    );

    expect(screen.getByRole('heading', { name: /Track Builder/i })).toBeTruthy();
    expect(screen.getByText(/Level 1: Sunny Meadow Run/i)).toBeTruthy();
    expect(screen.getByText('START')).toBeTruthy();
    expect(screen.getByText('FINISH')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Levels \(1\/86\)/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /🌱 Junior/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /🚂 Beginner/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /🌉 Intermediate/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /🏆 Advanced/i })).toBeTruthy();

    // Level 1 has 3 rotatable track buttons with .option-tile class for TV focus
    const tileBtn = screen.getByRole('button', { name: /Row 2 Column 2 straight track/i });
    expect(tileBtn.className).toContain('option-tile');
  });

  it('rotates a track tile on click, powers connected golden rails, and supports Undo and Reset', () => {
    render(
      <TrackBuilder
        profile={mockProfile}
        theme={mockTheme}
        onExit={() => {}}
        onComplete={() => {}}
      />
    );

    // Initially Row 2 Column 2 straight track is at 0 degrees (N-S, disconnected from Start at (1,0) pointing East)
    const firstTrack = screen.getByRole('button', {
      name: /Row 2 Column 2 straight track 0 degrees/i,
    });
    fireEvent.click(firstTrack);

    // After 1 click, rotates to 90 degrees (E-W) and lights up connected!
    expect(
      screen.getByRole('button', {
        name: /Row 2 Column 2 straight track 90 degrees, connected/i,
      })
    ).toBeTruthy();
    expect(screen.getByText(/Rotations: 1/i)).toBeTruthy();

    // Undo restores 0 degrees & Rotations: 0
    fireEvent.click(screen.getByRole('button', { name: /↩ Undo/i }));
    expect(screen.getByText(/Rotations: 0/i)).toBeTruthy();
    expect(
      screen.getByRole('button', {
        name: /Row 2 Column 2 straight track 0 degrees/i,
      })
    ).toBeTruthy();

    // Click again then Reset
    fireEvent.click(
      screen.getByRole('button', {
        name: /Row 2 Column 2 straight track 0 degrees/i,
      })
    );
    expect(screen.getByText(/Rotations: 1/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /↺ Reset/i }));
    expect(screen.getByText(/Rotations: 0/i)).toBeTruthy();
  });

  it('supports 💡 Hint, ❓ Why?, and ▶ Fix 1 Tile helpers', () => {
    render(
      <TrackBuilder
        profile={mockProfile}
        theme={mockTheme}
        onExit={() => {}}
        onComplete={() => {}}
      />
    );

    // Click 💡 Hint -> highlights Row 2, Column 2
    fireEvent.click(screen.getByRole('button', { name: /💡 Hint/i }));
    expect(
      screen.getByRole('button', {
        name: /Row 2 Column 2 straight track 0 degrees, hinted/i,
      })
    ).toBeTruthy();

    // Click ❓ Why? -> displays kid-friendly Why explanation box
    fireEvent.click(screen.getByRole('button', { name: /❓ Why\?/i }));
    const whyBox = screen.getByTestId('why-explanation-box');
    expect(whyBox.textContent).toMatch(/Look at Row 2, Column 2!/i);

    // Click ▶ Fix 1 Tile -> rotates Row 2, Column 2 directly into connected place!
    fireEvent.click(screen.getByRole('button', { name: /▶ Fix 1 Tile/i }));
    expect(
      screen.getByRole('button', {
        name: /Row 2 Column 2 straight track 90 degrees, connected/i,
      })
    ).toBeTruthy();
    expect(screen.getByText(/Rotations: 1/i)).toBeTruthy();
  });

  it('solves Level 1, animates the SVG Steam Locomotive, and shows the celebration win overlay', () => {
    vi.useFakeTimers();

    render(
      <TrackBuilder
        profile={mockProfile}
        theme={mockTheme}
        onExit={() => {}}
        onComplete={() => {}}
      />
    );

    // Level 1 path: (1,0) start -> (1,1) -> (1,2) -> (2,2) -> (2,3) end (each needs 1 click!)
    fireEvent.click(screen.getByRole('button', { name: /Row 2 Column 2 straight track/i }));
    fireEvent.click(screen.getByRole('button', { name: /Row 2 Column 3 curve track/i }));
    fireEvent.click(screen.getByRole('button', { name: /Row 3 Column 3 curve track/i }));

    // Immediately enters All Aboard win state and drives steam locomotive cell-by-cell
    expect(screen.getByText(/🚂 All Aboard!/i)).toBeTruthy();
    expect(screen.getByTestId('steam-locomotive')).toBeTruthy();

    // Advance timers so locomotive finishes driving from Start to Finish Depot
    act(() => {
      vi.advanceTimersByTime(1500);
    });

    // Celebration overlay appears with +5 Stars and clean Mastery Unlocked!
    expect(screen.getByText(/Master Engineer Unlocked!/i)).toBeTruthy();
    expect(screen.getByText(/⭐ \+5 Stars Earned! ⭐/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Next Track ▶/i })).toBeTruthy();
  });

  it('recommends peer practice in the same tier when hints were used', () => {
    vi.useFakeTimers();

    render(
      <TrackBuilder
        profile={mockProfile}
        theme={mockTheme}
        onExit={() => {}}
        onComplete={() => {}}
      />
    );

    // Use ▶ Fix 1 Tile on first piece, then solve remaining 2 pieces
    fireEvent.click(screen.getByRole('button', { name: /▶ Fix 1 Tile/i }));
    fireEvent.click(screen.getByRole('button', { name: /Row 2 Column 3 curve track/i }));
    fireEvent.click(screen.getByRole('button', { name: /Row 3 Column 3 curve track/i }));

    act(() => {
      vi.advanceTimersByTime(1500);
    });

    expect(screen.getByText(/Great Effort & Perseverance!/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Practice Similar Track ▶/i })).toBeTruthy();
  });

  it('switches difficulty tiers via pills and switches levels via the Levels modal', () => {
    render(
      <TrackBuilder
        profile={mockProfile}
        theme={mockTheme}
        onExit={() => {}}
        onComplete={() => {}}
      />
    );

    // Switch to Intermediate tier
    fireEvent.click(screen.getByRole('button', { name: /🌉 Intermediate/i }));
    expect(screen.getAllByText(/Level 13: Blue River Bridge/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Intermediate \(5×5\)/i)).toBeTruthy();

    // Switch to Advanced tier
    fireEvent.click(screen.getByRole('button', { name: /🏆 Advanced/i }));
    expect(screen.getAllByText(/Level 19: Rocky Mountain Pass/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Advanced \(6×6\)/i)).toBeTruthy();

    // Open Levels modal and pick Level #8 (Beginner)
    fireEvent.click(screen.getByRole('button', { name: /📋 Levels/i }));
    expect(screen.getByText(/Choose a Railroad Level/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Level #8,/i }));
    expect(screen.getAllByText(/Level 8: Lilypad Lagoon/i).length).toBeGreaterThan(0);
  });
});
