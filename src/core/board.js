export const BOARD_SIZE = 5;

export function emptyBoard(size = BOARD_SIZE) {
  return Array.from({ length: size }, () => Array(size).fill(false));
}

export function boardFromPattern(pattern, size = BOARD_SIZE) {
  if (pattern.length !== size * size || /[^01]/.test(pattern)) throw new Error('Invalid level pattern.');
  return Array.from({ length: size }, (_, row) => Array.from({ length: size }, (_, column) => pattern[row * size + column] === '1'));
}

export function toggleAt(board, row, column) {
  const next = board.map((line) => [...line]);
  for (const [r, c] of [[row, column], [row - 1, column], [row + 1, column], [row, column - 1], [row, column + 1]]) {
    if (next[r]?.[c] !== undefined) next[r][c] = !next[r][c];
  }
  return next;
}

export const isSolved = (board) => board.every((row) => row.every((light) => !light));

export const makeSolvableBoard = (presses, size = BOARD_SIZE) => presses.reduce((board, [row, column]) => toggleAt(board, row, column), emptyBoard(size));
