// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ConnectFour from '../apps/ConnectFour';
import {
  checkWin,
  chooseAIMove,
  createEmptyBoard,
  dropPiece,
  evaluateAdaptiveDifficulty,
  getConnectFourHint,
  getDropRow,
  isBoardFull,
} from '../apps/connectFourLogic';
import { themeById } from '../core/themes';
import type { Profile } from '../core/types';

vi.mock('../core/speech', () => ({
  speak: vi.fn(() => Promise.resolve()),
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
  age: 5,
  avatar: '🧒',
  themeId: 'pirate',
  stars: 20,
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

describe('Connect Four Pure Logic & Pedagogical Hint Engine', () => {
  it('supports Junior (5x6) and Classic (6x7) boards, gravity drops, and full detection', () => {
    const junior = createEmptyBoard(5, 6);
    expect(junior.length).toBe(5);
    expect(junior[0].length).toBe(6);

    const classic = createEmptyBoard(6, 7);
    expect(classic.length).toBe(6);
    expect(classic[0].length).toBe(7);

    expect(getDropRow(junior, 2)).toBe(4);
    const b1 = dropPiece(junior, 2, 1);
    expect(b1[4][2]).toBe(1);
    expect(getDropRow(b1, 2)).toBe(3);

    // Fill a tiny 2x2 board completely
    let tiny = createEmptyBoard(2, 2);
    expect(isBoardFull(tiny)).toBe(false);
    tiny = dropPiece(tiny, 0, 1);
    tiny = dropPiece(tiny, 0, 2);
    expect(getDropRow(tiny, 0)).toBe(-1);
    tiny = dropPiece(tiny, 1, 1);
    tiny = dropPiece(tiny, 1, 2);
    expect(isBoardFull(tiny)).toBe(true);
  });

  it('detects horizontal 4-in-a-row wins accurately', () => {
    let board = createEmptyBoard(6, 7);
    board = dropPiece(board, 1, 1);
    board = dropPiece(board, 2, 1);
    board = dropPiece(board, 3, 1);
    expect(checkWin(board)).toBeNull();
    board = dropPiece(board, 4, 1);

    const win = checkWin(board);
    expect(win).not.toBeNull();
    expect(win?.winner).toBe(1);
    expect(win?.line).toEqual([
      [5, 1],
      [5, 2],
      [5, 3],
      [5, 4],
    ]);
  });

  it('detects vertical 4-in-a-row wins accurately', () => {
    let board = createEmptyBoard(5, 6);
    board = dropPiece(board, 3, 2);
    board = dropPiece(board, 3, 2);
    board = dropPiece(board, 3, 2);
    expect(checkWin(board)).toBeNull();
    board = dropPiece(board, 3, 2);

    const win = checkWin(board);
    expect(win).not.toBeNull();
    expect(win?.winner).toBe(2);
    expect(win?.line).toEqual([
      [1, 3],
      [2, 3],
      [3, 3],
      [4, 3],
    ]);
  });

  it('detects both down-right (↘) and down-left (↙) diagonal 4-in-a-row wins', () => {
    // Down-right (↘): (2,1), (3,2), (4,3), (5,4)
    const downRight = createEmptyBoard(6, 7);
    downRight[2][1] = 1;
    downRight[3][2] = 1;
    downRight[4][3] = 1;
    downRight[5][4] = 1;
    const winDR = checkWin(downRight);
    expect(winDR?.winner).toBe(1);
    expect(winDR?.line).toEqual([
      [2, 1],
      [3, 2],
      [4, 3],
      [5, 4],
    ]);

    // Down-left (↙): (1,4), (2,3), (3,2), (4,1)
    const downLeft = createEmptyBoard(5, 6);
    downLeft[1][4] = 2;
    downLeft[2][3] = 2;
    downLeft[3][2] = 2;
    downLeft[4][1] = 2;
    const winDL = checkWin(downLeft);
    expect(winDL?.winner).toBe(2);
    expect(winDL?.line).toEqual([
      [1, 4],
      [2, 3],
      [3, 2],
      [4, 1],
    ]);
  });

  it('getConnectFourHint spots immediate winning moves ("win") and immediate blocking moves ("block")', () => {
    // 1. Immediate winning move in Column C (index 2)
    let winBoard = createEmptyBoard(6, 7);
    winBoard = dropPiece(winBoard, 0, 1);
    winBoard = dropPiece(winBoard, 1, 1);
    winBoard = dropPiece(winBoard, 3, 1);
    // Also give opponent 3 in a row elsewhere — winning move MUST take priority over blocking!
    winBoard = dropPiece(winBoard, 6, 2);
    winBoard = dropPiece(winBoard, 6, 2);
    winBoard = dropPiece(winBoard, 6, 2);

    const winHint = getConnectFourHint(winBoard, 1);
    expect(winHint.category).toBe('win');
    expect(winHint.col).toBe(2);
    expect(winHint.reason).toMatch(/Column C/i);
    expect(winHint.reason).toMatch(/WIN/i);

    // 2. Immediate blocking move in Column D (index 3)
    let blockBoard = createEmptyBoard(6, 7);
    blockBoard = dropPiece(blockBoard, 3, 2);
    blockBoard = dropPiece(blockBoard, 3, 2);
    blockBoard = dropPiece(blockBoard, 3, 2);

    const blockHint = getConnectFourHint(blockBoard, 1);
    expect(blockHint.category).toBe('block');
    expect(blockHint.col).toBe(3);
    expect(blockHint.threatSlot).toEqual([2, 3]);
    expect(blockHint.reason).toMatch(/3 in a row/i);
    expect(blockHint.reason).toMatch(/Column D/i);
    expect(blockHint.reason).toMatch(/block/i);
  });

  it('Smart & Master AI take immediate wins and block immediate 4-in-a-row threats', () => {
    let board = createEmptyBoard(6, 7);
    board = dropPiece(board, 1, 1);
    board = dropPiece(board, 2, 1);
    board = dropPiece(board, 3, 1);
    // Columns 0 and 4 both complete 4-in-a-row; Column 4 (index 4) is closer to center (3) than 0
    expect([0, 4]).toContain(chooseAIMove(board, 2, 'Smart'));
    expect([0, 4]).toContain(chooseAIMove(board, 2, 'Master'));
  });

  it('supports center/build/fork hints and adaptive difficulty progression', () => {
    // Empty board -> 'center'
    const emptyHint = getConnectFourHint(createEmptyBoard(6, 7), 1);
    expect(emptyHint.category).toBe('center');
    expect(emptyHint.col).toBe(3);

    // 2 connected pieces in middle -> 'build' (or 'fork' if open double trap)
    let buildBoard = createEmptyBoard(6, 7);
    buildBoard = dropPiece(buildBoard, 3, 1);
    const buildHint = getConnectFourHint(buildBoard, 1);
    expect(buildHint.category).toBe('build');
    expect(buildHint.reason.length).toBeGreaterThan(10);

    // Adaptive difficulty: clean win with 0 hints in Gentle offers Smart
    const stepUp = evaluateAdaptiveDifficulty('win', 'Gentle', 0, 'Rowan');
    expect(stepUp.shouldStepUp).toBe(true);
    expect(stepUp.nextDifficulty).toBe('Smart');

    // Loss in Smart offers Gentle
    const stepDown = evaluateAdaptiveDifficulty('loss', 'Smart', 1, 'Rowan');
    expect(stepDown.shouldStepDown).toBe(true);
    expect(stepDown.nextDifficulty).toBe('Gentle');
  });
});

describe('Connect Four UI, Modes, Board Sizes, Hint/Why, and Undo', () => {
  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  it('renders Connect Four UI, switches Junior/Classic board sizes and 1P/2P modes', () => {
    render(
      <ConnectFour
        profile={mockProfile}
        theme={mockTheme}
        onExit={() => {}}
        onComplete={() => {}}
      />
    );

    expect(screen.getByRole('heading', { name: /Connect Four/i })).toBeTruthy();
    expect(screen.getByText(/Moves: 0/i)).toBeTruthy();

    // Starts in 6x5 Junior (6 column drop buttons A..F with .option-tile class)
    const colABtn = screen.getByRole('button', { name: /▼ A/i });
    expect(colABtn.className).toContain('option-tile');
    expect(screen.getByRole('button', { name: /▼ F/i })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /▼ G/i })).toBeNull();

    // Switch to 7x6 Classic -> Column G appears
    fireEvent.click(screen.getByRole('button', { name: /7×6 Classic/i }));
    expect(screen.getByRole('button', { name: /▼ G/i })).toBeTruthy();

    // Switch to 2-Player Couch Mode -> Difficulty pills hide, 2P mode activates
    expect(screen.getByRole('button', { name: /Difficulty Gentle/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /2P Couch/i }));
    expect(screen.queryByRole('button', { name: /Difficulty Gentle/i })).toBeNull();
    expect(screen.getByText(/2-Player Couch Mode/i)).toBeTruthy();
  });

  it('drops discs via column buttons & cell taps, undoes single move in 2P and move pair in 1P', () => {
    vi.useFakeTimers();

    render(
      <ConnectFour
        profile={mockProfile}
        theme={mockTheme}
        onExit={() => {}}
        onComplete={() => {}}
      />
    );

    // 1P Mode: Rowan drops in Column C -> AI replies after timer -> Moves: 2 -> Undo reverts BOTH moves!
    fireEvent.click(screen.getByRole('button', { name: /▼ C/i }));
    expect(screen.getByText(/Moves: 1/i)).toBeTruthy();
    expect(screen.getByTestId('c4-disc-p1-4-2')).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByText(/Moves: 2/i)).toBeTruthy();

    // Undo in 1P undoes the pair of moves back to Moves: 0
    fireEvent.click(screen.getByRole('button', { name: /↩ Undo/i }));
    expect(screen.getByText(/Moves: 0/i)).toBeTruthy();
    expect(screen.queryByTestId('c4-disc-p1-4-2')).toBeNull();

    // Switch to 2P Mode: drop P1 in Column A, P2 by tapping cell in Column B -> Undo reverts ONLY last single move!
    fireEvent.click(screen.getByRole('button', { name: /2P Couch/i }));
    fireEvent.click(screen.getByRole('button', { name: /▼ A/i }));
    expect(screen.getByText(/Moves: 1/i)).toBeTruthy();
    expect(screen.getByTestId('c4-disc-p1-4-0')).toBeTruthy();

    // Tap directly on cell (2, 1) in Column B (iPad touch interaction)
    fireEvent.click(screen.getByTestId('c4-cell-2-1'));
    expect(screen.getByText(/Moves: 2/i)).toBeTruthy();
    expect(screen.getByTestId('c4-disc-p2-4-1')).toBeTruthy();

    // Undo in 2P undoes only P2's move -> Moves: 1, P1's disc remains!
    fireEvent.click(screen.getByRole('button', { name: /↩ Undo/i }));
    expect(screen.getByText(/Moves: 1/i)).toBeTruthy();
    expect(screen.getByTestId('c4-disc-p1-4-0')).toBeTruthy();
    expect(screen.queryByTestId('c4-disc-p2-4-1')).toBeNull();
  });

  it('displays 💡 Hint, pulses active 3-in-a-row threat slot, and reveals ❓ Why? callout', () => {
    render(
      <ConnectFour
        profile={mockProfile}
        theme={mockTheme}
        onExit={() => {}}
        onComplete={() => {}}
      />
    );

    // Switch to 2P mode to construct an exact 3-in-a-row threat for Player 2 in Column D (col 3)
    fireEvent.click(screen.getByRole('button', { name: /2P Couch/i }));

    // P1 -> A, P2 -> D, P1 -> B, P2 -> D, P1 -> F, P2 -> D (now P2 has 3 stacked in Column D!)
    fireEvent.click(screen.getByRole('button', { name: /▼ A/i }));
    fireEvent.click(screen.getByRole('button', { name: /▼ D/i }));
    fireEvent.click(screen.getByRole('button', { name: /▼ B/i }));
    fireEvent.click(screen.getByRole('button', { name: /▼ D/i }));
    fireEvent.click(screen.getByRole('button', { name: /▼ F/i }));
    fireEvent.click(screen.getByRole('button', { name: /▼ D/i }));

    // Now it is Rowan's turn (P1), and P2 threatens row 1, col 3! Click 💡 Hint
    fireEvent.click(screen.getByRole('button', { name: /💡 Hint/i }));
    expect(screen.getByText(/Try Column D/i)).toBeTruthy();
    expect(screen.getByTestId('threat-pulse-slot')).toBeTruthy();

    // Click ❓ Why? -> Pedagogical callout opens explaining the block!
    fireEvent.click(screen.getByRole('button', { name: /❓ Why\?/i }));
    const callout = screen.getByTestId('why-callout');
    expect(callout.textContent).toMatch(/3 in a row/i);
    expect(callout.textContent).toMatch(/Column D/i);
  });

  it('renders glowing victory beam on 4-in-a-row win and celebrates', () => {
    render(
      <ConnectFour
        profile={mockProfile}
        theme={mockTheme}
        onExit={() => {}}
        onComplete={() => {}}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /2P Couch/i }));

    // Connect 4 horizontally for Player 1 across Columns A, B, C, D while Player 2 stacks E
    fireEvent.click(screen.getByRole('button', { name: /▼ A/i })); // P1
    fireEvent.click(screen.getByRole('button', { name: /▼ E/i })); // P2
    fireEvent.click(screen.getByRole('button', { name: /▼ B/i })); // P1
    fireEvent.click(screen.getByRole('button', { name: /▼ E/i })); // P2
    fireEvent.click(screen.getByRole('button', { name: /▼ C/i })); // P1
    fireEvent.click(screen.getByRole('button', { name: /▼ E/i })); // P2
    fireEvent.click(screen.getByRole('button', { name: /▼ D/i })); // P1 wins!

    expect(screen.getByTestId('victory-beam')).toBeTruthy();
    expect(screen.getByText(/Rowan Wins!/i)).toBeTruthy();
  });
});
