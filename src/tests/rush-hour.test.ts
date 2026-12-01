import { describe, expect, it } from 'vitest';
import {
  buildOccupancyGrid,
  getSlideRange,
  isLevelSolved,
  RUSH_HOUR_LEVELS,
  solveRushHour,
  type Vehicle,
} from '../apps/rushHourLogic';

describe('Rush Hour Logic & Solver', () => {
  it('correctly maps grid occupancy', () => {
    const vehicles: Vehicle[] = [
      { id: 'red', name: 'Red Racer', icon: '🚗', row: 2, col: 1, length: 2, orientation: 'H', color: '#ef4444', isTarget: true },
      { id: 'c1', name: 'Yellow Taxi', icon: '🚕', row: 1, col: 3, length: 2, orientation: 'V', color: '#eab308' },
    ];
    const grid = buildOccupancyGrid(vehicles);
    expect(grid[2][1]).toBe('red');
    expect(grid[2][2]).toBe('red');
    expect(grid[1][3]).toBe('c1');
    expect(grid[2][3]).toBe('c1');
    expect(grid[0][0]).toBeNull();
  });

  it('determines valid sliding range for horizontal and vertical cars', () => {
    const vehicles: Vehicle[] = [
      { id: 'red', name: 'Red Racer', icon: '🚗', row: 2, col: 1, length: 2, orientation: 'H', color: '#ef4444', isTarget: true },
      { id: 'c1', name: 'Yellow Taxi', icon: '🚕', row: 1, col: 3, length: 2, orientation: 'V', color: '#eab308' },
    ];
    // Red car at row 2, col 1-2. Blocked at col 3 by c1. Can move left to col 0.
    const redRange = getSlideRange(vehicles[0], vehicles);
    expect(redRange.min).toBe(0);
    expect(redRange.max).toBe(1); // col 1 + 2 = 3, blocked at col 3

    // c1 is vertical at col 3, row 1-2. Can move up to row 0 and down to row 4 (4+2=6).
    const c1Range = getSlideRange(vehicles[1], vehicles);
    expect(c1Range.min).toBe(0);
    expect(c1Range.max).toBe(4);
  });

  it('detects winning position when red car reaches exit', () => {
    const winningVehicles: Vehicle[] = [
      { id: 'red', name: 'Red Racer', icon: '🚗', row: 2, col: 4, length: 2, orientation: 'H', color: '#ef4444', isTarget: true },
    ];
    expect(isLevelSolved(winningVehicles)).toBe(true);

    const notYetVehicles: Vehicle[] = [
      { id: 'red', name: 'Red Racer', icon: '🚗', row: 2, col: 3, length: 2, orientation: 'H', color: '#ef4444', isTarget: true },
    ];
    expect(isLevelSolved(notYetVehicles)).toBe(false);
  });

  it('BFS solver solves Level 1 in 2 moves', () => {
    const level1 = RUSH_HOUR_LEVELS[0];
    const solution = solveRushHour(level1.vehicles);
    expect(solution).toBeTruthy();
    expect(solution?.length).toBe(2);
    // Move 1: Yellow Taxi moves up or down out of row 2
    // Move 2: Red Racer moves right to exit
    expect(solution?.[0].vehicleId).toBe('c1');
    expect(solution?.[1].vehicleId).toBe('red');
  });

  it('BFS solver solves all 40 curated challenge levels with zero overlaps and exact minMoves', () => {
    expect(RUSH_HOUR_LEVELS).toHaveLength(40);
    const counts = { Junior: 0, Beginner: 0, Intermediate: 0, Advanced: 0 };

    for (const lvl of RUSH_HOUR_LEVELS) {
      counts[lvl.difficulty]++;

      // Verify zero overlaps & in-bounds placement
      const occupied = new Set<string>();
      for (const v of lvl.vehicles) {
        for (let i = 0; i < v.length; i++) {
          const r = v.orientation === 'H' ? v.row : v.row + i;
          const c = v.orientation === 'H' ? v.col + i : v.col;
          expect(r).toBeGreaterThanOrEqual(0);
          expect(r).toBeLessThan(6);
          expect(c).toBeGreaterThanOrEqual(0);
          expect(c).toBeLessThan(6);
          const key = `${r},${c}`;
          expect(occupied.has(key), `Level ${lvl.id} has overlap at ${key}`).toBe(false);
          occupied.add(key);
        }
      }

      const solution = solveRushHour(lvl.vehicles);
      expect(solution, `Level ${lvl.id} should be solvable`).not.toBeNull();
      expect(solution!.length, `Level ${lvl.id} minMoves mismatch`).toBe(lvl.minMoves);
    }

    expect(counts).toEqual({ Junior: 10, Beginner: 10, Intermediate: 10, Advanced: 10 });
  });
});
