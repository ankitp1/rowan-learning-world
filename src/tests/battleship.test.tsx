// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import Battleship, {
  placeFleet,
  chooseCompanionTarget,
  getShipSegmentVisual,
  FLEETS,
  type PlacedShip,
} from '../apps/Battleship';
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
  id: 'rowan-1',
  name: 'Rowan',
  avatar: '🧒',
  themeId: 'pirate',
  age: 5,
  stars: 120,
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

describe('Battleship Logic - Fleet Placement & AI', () => {
  it('places valid non-overlapping fleet for 5x5 grid', () => {
    const fleet = placeFleet(5);
    expect(fleet).toHaveLength(FLEETS[5].length);

    const allOccupied = new Set<string>();
    for (const ship of fleet) {
      expect(ship.cells).toHaveLength(ship.def.length);
      for (const cell of ship.cells) {
        expect(allOccupied.has(cell)).toBe(false);
        allOccupied.add(cell);
        const [r, c] = cell.split(',').map(Number);
        expect(r).toBeGreaterThanOrEqual(0);
        expect(r).toBeLessThan(5);
        expect(c).toBeGreaterThanOrEqual(0);
        expect(c).toBeLessThan(5);
      }
    }
  });

  it('places valid fleet for 6x6 and 7x7 grids', () => {
    const fleet6 = placeFleet(6);
    expect(fleet6).toHaveLength(FLEETS[6].length);

    const fleet7 = placeFleet(7);
    expect(fleet7).toHaveLength(FLEETS[7].length);
  });

  it('companion AI explores unattacked cells when no ship is damaged', () => {
    const shots = new Map<string, 'hit' | 'miss'>();
    shots.set('0,0', 'miss');
    shots.set('0,1', 'miss');

    const playerFleet: PlacedShip[] = [
      { def: FLEETS[5][0], cells: ['2,2', '2,3'], hits: [] },
    ];

    const target = chooseCompanionTarget(5, shots, playerFleet);
    expect(target.r).toBeGreaterThanOrEqual(0);
    expect(target.r).toBeLessThan(5);
    expect(target.c).toBeGreaterThanOrEqual(0);
    expect(target.c).toBeLessThan(5);
    expect(shots.has(`${target.r},${target.c}`)).toBe(false);
  });

  it('companion AI hunts adjacent neighbors when a ship is partially hit', () => {
    const shots = new Map<string, 'hit' | 'miss'>();
    shots.set('2,2', 'hit');

    const playerFleet: PlacedShip[] = [
      { def: FLEETS[5][0], cells: ['2,2', '2,3'], hits: ['2,2'] },
    ];

    const target = chooseCompanionTarget(5, shots, playerFleet);
    const validNeighbors = ['1,2', '3,2', '2,1', '2,3'];
    expect(validNeighbors).toContain(`${target.r},${target.c}`);
  });

  it('generates connected curved hull visuals with enlarged icons for ships', () => {
    const horizontalShip: PlacedShip = {
      def: FLEETS[5][2], // flagship (length 3)
      cells: ['1,0', '1,1', '1,2'],
      hits: [],
    };
    const bow = getShipSegmentVisual(horizontalShip, 1, 0, false);
    const mid = getShipSegmentVisual(horizontalShip, 1, 1, false);
    const stern = getShipSegmentVisual(horizontalShip, 1, 2, false);
    const hitMid = getShipSegmentVisual(horizontalShip, 1, 1, true);

    expect(bow.borderRadius).toBe('22px 4px 4px 22px');
    expect(mid.borderRadius).toBe('4px');
    expect(stern.borderRadius).toBe('4px 22px 22px 4px');
    expect(bow.icon).toBe('👑');
    expect(hitMid.icon).toBe('💥');
  });
});

describe('Battleship UI - Setup & Gameplay', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders setup screen with grid size selectors and shuffle button', () => {
    render(<Battleship profile={mockProfile} theme={mockTheme} onExit={() => {}} />);

    expect(screen.getByText(/Fleet Deployment/i)).toBeTruthy();
    expect(screen.getByText(/5×5/i)).toBeTruthy();
    expect(screen.getByText(/6×6/i)).toBeTruthy();
    expect(screen.getByText(/7×7/i)).toBeTruthy();
    expect(screen.getByText(/Shuffle My Fleet/i)).toBeTruthy();
    expect(screen.getByText(/Start Battle!/i)).toBeTruthy();
  });

  it('transitions to playing stage when Start Battle is clicked', () => {
    render(<Battleship profile={mockProfile} theme={mockTheme} onExit={() => {}} />);

    const startBtn = screen.getByText(/Start Battle!/i);
    fireEvent.click(startBtn);

    expect(screen.getByText(/Target Radar \(Enemy Waters\)/i)).toBeTruthy();
    expect(screen.getByText(/Your Ocean Fleet/i)).toBeTruthy();
    expect(screen.getByText(/Sonar Ping/i)).toBeTruthy();
  });

  it('allows firing on the radar grid and updates shot state', () => {
    render(<Battleship profile={mockProfile} theme={mockTheme} onExit={() => {}} />);

    const startBtn = screen.getByText(/Start Battle!/i);
    fireEvent.click(startBtn);

    const cell00 = screen.getByLabelText(/Target A1/i) as HTMLButtonElement;
    expect(cell00).toBeTruthy();
    expect(cell00.disabled).toBe(false);

    fireEvent.click(cell00);
    expect(cell00.disabled).toBe(true);
  });
});
