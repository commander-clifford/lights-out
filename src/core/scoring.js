export const SCORE_BASE = 100000;
export const MOVE_COST = 200;
export const SECOND_COST = 20;

export function calculateScore({ moves, seconds }) {
  return Math.max(0, SCORE_BASE - moves * MOVE_COST - seconds * SECOND_COST);
}
