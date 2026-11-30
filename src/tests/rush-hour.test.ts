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

  it('BFS solver solves all curated challenge levels', () => {
    for (const lvl of RUSH_HOUR_LEVELS) {
      const solution = solveRushHour(lvl.vehicles);
      expect(solution, `Level ${lvl.id} should be solvable`).not.toBeNull();
      expect(solution!.length).toBeGreaterThan(0);
    }
  });
});
