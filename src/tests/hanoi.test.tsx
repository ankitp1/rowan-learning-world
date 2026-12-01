// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import Hanoi from '../apps/Hanoi.tsx';
import { getHanoiGuidance, startState, optimalMoves } from '../apps/hanoi.ts';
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
  id: 'rowan-hanoi-1',
  name: 'Rowan',
  avatar: '🧒',
  themeId: 'pirate',
  age: 5,
  stars: 100,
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

describe('Tower of Hanoi Anti-Frustration Guidance & 6-Disk Support', () => {
  afterEach(() => {
    cleanup();
    if (typeof localStorage !== 'undefined' && typeof localStorage.removeItem === 'function') {
      localStorage.removeItem('rlw.hanoi.rowan-hanoi-1');
    }
  });

  it('computes exact sub-goal, steps remaining, and why explanation for 6 disks', () => {
    const s6 = startState(6);
    const g = getHanoiGuidance(s6);

    expect(g.stepsRemaining).toBe(optimalMoves(6)); // 63
    expect(g.lockedOnGoal).toBe(0);
    expect(g.targetBigDisk).toBe(6);
    expect(g.nextStep).not.toBeNull();
    expect(g.subGoal).toContain('Disk 6');
    expect(g.why.length).toBeGreaterThan(10);

    // When Disk 6 is safely parked on Flag Peg (2), lockedOnGoal becomes 1 and sub-goal shifts to Disk 5
    const s6Mid = [1, 1, 1, 1, 1, 2];
    const gMid = getHanoiGuidance(s6Mid);
    expect(gMid.lockedOnGoal).toBe(1);
    expect(gMid.targetBigDisk).toBe(5);
    expect(gMid.subGoal).toContain('Disk 5');
  });

  it('allows switching to 6 disks and provides unlimited hints, Do 1 Step, and Undo', () => {
    render(
      <Hanoi
        profile={mockProfile}
        theme={mockTheme}
        onExit={() => {}}
        onComplete={() => {}}
      />
    );

    // Switch to 6 Disks
    const sixDiskBtn = screen.getByRole('button', { name: '6 disks' });
    fireEvent.click(sixDiskBtn);

    expect(screen.getByText(/6 disks · 0 moves · best 63/i)).toBeTruthy();
    expect(screen.getByText(/Mini-Goal: Free Disk 6/i)).toBeTruthy();
    expect(screen.getByText(/63 left/i)).toBeTruthy();

    // Tap 1 on Hint: glows source peg ("👆 Pick Up")
    const hintBtn = screen.getByRole('button', { name: /💡 Hint/i });
    fireEvent.click(hintBtn);
    expect(screen.getByText(/👆 Pick Up/i)).toBeTruthy();

    // Tap 2 on Hint: also glows destination peg ("👇 Drop Here")
    const targetBtn = screen.getByRole('button', { name: /💡 Show Target Peg/i });
    fireEvent.click(targetBtn);
    expect(screen.getByText(/👇 Drop Here/i)).toBeTruthy();

    // Use Do 1 Step helper to move 1 disk cleanly
    const stepBtn = screen.getByRole('button', { name: /▶ Do 1 Step/i });
    fireEvent.click(stepBtn);
    expect(screen.getByText(/6 disks · 1 moves · best 63/i)).toBeTruthy();
    expect(screen.getByText(/62 left/i)).toBeTruthy();

    // Undo steps back to 0 moves cleanly without losing the board
    const undoBtn = screen.getByRole('button', { name: /↩ Undo/i });
    fireEvent.click(undoBtn);
    expect(screen.getByText(/6 disks · 0 moves · best 63/i)).toBeTruthy();
  });
});
