// @vitest-environment jsdom
import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import RushHour from '../apps/RushHour';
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
  stars: 42,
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

describe('Rush Hour UI & Interaction', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders Rush Hour header, companion bar, and exit gate', () => {
    render(
      <RushHour
        profile={mockProfile}
        theme={mockTheme}
        onExit={() => {}}
        onComplete={() => {}}
      />
    );

    expect(screen.getByText(/Rush Hour: Traffic Jam/i)).toBeTruthy();
    expect(screen.getByText(/Level 1: Clear the Road/i)).toBeTruthy();
    expect(screen.getByText('EXIT')).toBeTruthy();
    expect(screen.getByText(/Moves: 0/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Hint/i })).toBeTruthy();
  });

  it('allows selecting vehicles and displays slide buttons', () => {
    render(
      <RushHour
        profile={mockProfile}
        theme={mockTheme}
        onExit={() => {}}
        onComplete={() => {}}
      />
    );

    // Initial selected car is red racer
    expect(screen.getByText(/Slide Red Racer:/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /◀ Left/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Right ▶/i })).toBeTruthy();

    // Select Yellow Taxi
    const taxiBtn = screen.getByRole('button', { name: /Yellow Taxi/i });
    fireEvent.click(taxiBtn);

    expect(screen.getByText(/Slide Yellow Taxi:/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /▲ Up/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /▼ Down/i })).toBeTruthy();
  });

  it('slides vehicle, updates move count, and supports undo/reset', () => {
    render(
      <RushHour
        profile={mockProfile}
        theme={mockTheme}
        onExit={() => {}}
        onComplete={() => {}}
      />
    );

    // Select Yellow Taxi
    const taxiBtn = screen.getByRole('button', { name: /Yellow Taxi/i });
    fireEvent.click(taxiBtn);

    // Slide down
    const downBtn = screen.getByRole('button', { name: /▼ Down/i });
    fireEvent.click(downBtn);

    expect(screen.getByText(/Moves: 1/i)).toBeTruthy();

    // Undo
    const undoBtn = screen.getByRole('button', { name: /↩ Undo/i });
    fireEvent.click(undoBtn);
    expect(screen.getByText(/Moves: 0/i)).toBeTruthy();

    // Reset board
    const resetBtn = screen.getByRole('button', { name: /↺ Reset Board/i });
    fireEvent.click(resetBtn);
    expect(screen.getByText(/Moves: 0/i)).toBeTruthy();
  });

  it('provides smart BFS hints', () => {
    render(
      <RushHour
        profile={mockProfile}
        theme={mockTheme}
        onExit={() => {}}
        onComplete={() => {}}
      />
    );

    const hintBtn = screen.getByRole('button', { name: /Hint/i });
    fireEvent.click(hintBtn);

    // Hint step button should appear
    expect(screen.getByText(/💡 Hint Ready/i)).toBeTruthy();
    expect(screen.getByText(/Why this helps:/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Why\?/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /▶ Step/i })).toBeTruthy();

    // Click Why? button to re-trigger explanation
    const whyBtn = screen.getByRole('button', { name: /Why\?/i });
    fireEvent.click(whyBtn);
    expect(screen.getByText(/Why this helps:/i)).toBeTruthy();

    // Apply step
    const stepBtn = screen.getByRole('button', { name: /▶ Step/i });
    fireEvent.click(stepBtn);

    expect(screen.getByText(/Moves: 1/i)).toBeTruthy();
  });

  it('completes Level 1 and triggers victory celebration', () => {
    render(
      <RushHour
        profile={mockProfile}
        theme={mockTheme}
        onExit={() => {}}
        onComplete={() => {}}
      />
    );

    // Step 1: Slide Yellow Taxi UP out of row 2 (row 1 -> row 0)
    const taxiBtn = screen.getByRole('button', { name: /Yellow Taxi/i });
    fireEvent.click(taxiBtn);
    const upBtn = screen.getByRole('button', { name: /▲ Up/i });
    fireEvent.click(upBtn);

    // Step 2: Select Red Racer and slide Right to exit (col 1 -> col 4)
    const redBtn = screen.getByRole('button', { name: /Red Racer/i });
    fireEvent.click(redBtn);
    const rightBtn = screen.getByRole('button', { name: /Right ▶/i });
    fireEvent.click(rightBtn);
    fireEvent.click(rightBtn);
    fireEvent.click(rightBtn);

    expect(screen.getByText(/Mastery Unlocked!/i)).toBeTruthy();
    expect(screen.getByText(/⭐ \+5 Stars Earned! ⭐/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Next Challenge ▶/i })).toBeTruthy();
  });

  it('adapts difficulty when user struggles, recommending similar card in same tier', () => {
    render(
      <RushHour
        profile={mockProfile}
        theme={mockTheme}
        onExit={() => {}}
        onComplete={() => {}}
      />
    );

    // Ask for a hint (flags hint usage as struggle/learning indicator)
    const hintBtn = screen.getByRole('button', { name: /Hint/i });
    fireEvent.click(hintBtn);

    // Solve Level 1:
    // Step 1: Slide Yellow Taxi UP out of row 2
    const taxiBtn = screen.getByRole('button', { name: /Yellow Taxi/i });
    fireEvent.click(taxiBtn);
    const upBtn = screen.getByRole('button', { name: /▲ Up/i });
    fireEvent.click(upBtn);

    // Step 2: Red Racer slides right to exit
    const redBtn = screen.getByRole('button', { name: /Red Racer/i });
    fireEvent.click(redBtn);
    const rightBtn = screen.getByRole('button', { name: /Right ▶/i });
    fireEvent.click(rightBtn);
    fireEvent.click(rightBtn);
    fireEvent.click(rightBtn);

    // Should recommend adaptive practice in the same difficulty tier
    expect(screen.getByText(/Great Effort & Perseverance!/i)).toBeTruthy();
    expect(screen.getByText(/Adaptive Practice:/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Practice Similar Card ▶/i })).toBeTruthy();

    // Clicking Practice Similar Card loads next peer card in same Junior tier
    const practiceBtn = screen.getByRole('button', { name: /Practice Similar Card ▶/i });
    fireEvent.click(practiceBtn);

    expect(screen.getAllByText(/Junior/i).length).toBeGreaterThan(0);
  });

  it('opens challenge card modal and switches levels', () => {
    render(
      <RushHour
        profile={mockProfile}
        theme={mockTheme}
        onExit={() => {}}
        onComplete={() => {}}
      />
    );

    const cardsBtn = screen.getByRole('button', { name: /📋 Cards/i });
    fireEvent.click(cardsBtn);

    expect(screen.getByText(/Choose a Challenge Card/i)).toBeTruthy();
    expect(screen.getByText(/Junior Cards/i)).toBeTruthy();
    expect(screen.getByText(/Beginner Cards/i)).toBeTruthy();

    // Select Level 2
    const lvl2Btn = screen.getByRole('button', { name: /Card #2,/i });
    fireEvent.click(lvl2Btn);

    expect(screen.getAllByText(/Level 2: Cross Traffic/i).length).toBeGreaterThan(0);
  });

  it('supports Chromecast Grab & Drive mode with navLock, lane arrows, and blocking-car wiggle', () => {
    render(
      <RushHour
        profile={mockProfile}
        theme={mockTheme}
        onExit={() => {}}
        onComplete={() => {}}
      />
    );

    const redCar = screen.getByRole('button', { name: /Red Racer/i });

    // Press Enter on Red Racer to enter Grab & Drive mode
    fireEvent.keyDown(redCar, { key: 'Enter' });
    expect(document.body.dataset.navLock).toBe('1');
    expect(screen.getByText(/Driving/i)).toBeTruthy();

    // Push right into Yellow Taxi -> triggers blocking wiggle + commentary
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByText(/Yellow Taxi is blocking the lane/i)).toBeTruthy();
    const taxiCar = screen.getByRole('button', { name: /Yellow Taxi/i });
    expect(taxiCar.className).toContain('rush-blocking-wiggle');

    // Slide left into open space (col 1 -> col 0)
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByText(/Moves: 1/i)).toBeTruthy();

    // Press Enter to park & release navLock
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(document.body.dataset.navLock).toBeUndefined();
  });

  it('allows switching difficulty tiers via quick difficulty options bar', () => {
    render(
      <RushHour
        profile={mockProfile}
        theme={mockTheme}
        onExit={() => {}}
        onComplete={() => {}}
      />
    );

    expect(screen.getByText(/📋 Cards \(1\/40\)/i)).toBeTruthy();

    // Jump to Beginner tier (Card #11)
    fireEvent.click(screen.getByRole('button', { name: 'Difficulty Beginner' }));
    expect(screen.getAllByText(/Level 11: Main Street Gridlock/i).length).toBeGreaterThan(0);

    // Jump to Advanced tier (Card #31)
    fireEvent.click(screen.getByRole('button', { name: 'Difficulty Advanced' }));
    expect(screen.getAllByText(/Level 31: Grand Central Lockup/i).length).toBeGreaterThan(0);
  });
});
