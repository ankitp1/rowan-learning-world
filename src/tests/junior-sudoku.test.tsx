// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import JuniorSudoku from '../apps/JuniorSudoku';
import {
  findConflicts,
  getSudokuHint,
  isSudokuSolved,
  JUNIOR_SUDOKU_PUZZLES,
} from '../apps/juniorSudokuLogic';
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
  id: 'rowan-sudoku-1',
  name: 'Rowan',
  avatar: '🧒',
  themeId: 'pirate',
  age: 5,
  stars: 90,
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

describe('Junior Sudoku Logic & UI (24 Puzzles, 4x4 & 6x6)', () => {
  afterEach(() => {
    cleanup();
  });

  it('verifies all 24 puzzles have valid solutions and non-conflicting givens', () => {
    expect(JUNIOR_SUDOKU_PUZZLES).toHaveLength(24);
    for (const p of JUNIOR_SUDOKU_PUZZLES) {
      expect(isSudokuSolved(p.solution, p.boxRows, p.boxCols), `Puzzle ${p.id} solution`).toBe(true);
      expect(findConflicts(p.givens, p.boxRows, p.boxCols).size, `Puzzle ${p.id} givens`).toBe(0);
      const hint = getSudokuHint(p, p.givens, 'animals');
      expect(hint, `Puzzle ${p.id} hint`).not.toBeNull();
      expect(hint!.targetValue).toBe(p.solution[hint!.row][hint!.col]);
    }
  });

  it('switches symbol modes, shows Hint + Why, and solves Puzzle 1 via Fill 1 Spot', () => {
    render(
      <JuniorSudoku
        profile={mockProfile}
        theme={mockTheme}
        onExit={() => {}}
        onComplete={() => {}}
      />
    );

    expect(screen.getByText(/Junior Sudoku/i)).toBeTruthy();

    // Switch symbol mode to Shapes and back to Numbers
    fireEvent.click(screen.getByRole('button', { name: /⭐ Shapes/i }));
    expect(screen.getByRole('button', { name: /Place Star/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /🔢 Numbers/i }));
    expect(screen.getByRole('button', { name: /Place Number 1/i })).toBeTruthy();

    // Ask for Hint + Why
    fireEvent.click(screen.getByRole('button', { name: /💡 Hint/i }));
    expect(screen.getByText(/Why this works:/i)).toBeTruthy();

    // Puzzle 1 has 4 empty spots; Fill 1 Spot 4 times solves it cleanly
    const fillBtn = screen.getByRole('button', { name: /▶ Fill 1 Spot/i });
    for (let i = 0; i < 4; i++) {
      fireEvent.click(fillBtn);
    }

    expect(screen.getByText(/\+5 Stars Earned!/i)).toBeTruthy();
  });

  it('switches to 6x6 Intermediate difficulty cleanly', () => {
    render(
      <JuniorSudoku
        profile={mockProfile}
        theme={mockTheme}
        onExit={() => {}}
        onComplete={() => {}}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Difficulty Intermediate 6×6/i }));
    expect(screen.getByRole('grid', { name: /6 by 6 Sudoku Board/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Place Fox/i })).toBeTruthy();
  });
});
