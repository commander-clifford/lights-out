import { describe, expect, it } from 'vitest';
import { boardFromPattern, emptyBoard, isSolved, makeSolvableBoard, toggleAt } from '../src/core/board.js';
import { DIGIT_PATTERNS } from '../src/core/digits.js';
import { calculateScore } from '../src/core/scoring.js';

describe('Lights Out board', () => {
  it('keeps every level-card digit compatible with the 5 by 5 board', () => Object.values(DIGIT_PATTERNS).forEach((pattern) => expect(() => boardFromPattern(pattern)).not.toThrow()));
  it('toggles a centre light and four neighbors', () => expect(toggleAt(emptyBoard(), 2, 2).flat().filter(Boolean)).toHaveLength(5));
  it('does not toggle beyond an edge', () => expect(toggleAt(emptyBoard(), 0, 0).flat().filter(Boolean)).toHaveLength(3));
  it('makes solvable random boards', () => expect(isSolved(toggleAt(toggleAt(makeSolvableBoard([[0, 0], [2, 2]]), 0, 0), 2, 2))).toBe(true));
  it('rewards fewer moves and less time', () => expect(calculateScore({ moves: 20, seconds: 60 })).toBeGreaterThan(calculateScore({ moves: 21, seconds: 61 })));
});
