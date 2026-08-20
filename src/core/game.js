import { BOARD_SIZE, boardFromPattern, emptyBoard, isSolved, makeSolvableBoard, toggleAt } from './board.js';

export class LightsOutGame {
  #elapsed = 0;
  #timerId = null;

  constructor(onChange) {
    this.onChange = onChange;
    this.state = { board: emptyBoard(), level: null, moves: 0, playing: false, power: false, won: false, elapsed: 0 };
  }

  emit() { this.onChange({ ...this.state, board: this.state.board.map((row) => [...row]) }); }
  powerOn() { this.state.power = true; this.emit(); }
  load(level) { this.stopTimer(); this.state = { ...this.state, power: true, board: boardFromPattern(level.pattern), level, moves: 0, playing: false, won: false, elapsed: 0 }; this.emit(); }
  start() { if (!this.state.level) return; this.state.playing = true; this.startTimer(); this.emit(); }
  pause() { this.state.playing = false; this.stopTimer(); this.emit(); }
  reset() { if (this.state.level) this.load(this.state.level); }
  tap(row, column) {
    if (!this.state.level) return;
    if (!this.state.playing) this.start();
    this.state.board = toggleAt(this.state.board, row, column);
    this.state.moves += 1;
    this.state.won = isSolved(this.state.board);
    if (this.state.won) { this.state.playing = false; this.stopTimer(); }
    this.emit();
  }
  random(difficulty = 4) {
    const presses = Array.from({ length: difficulty }, () => [Math.floor(Math.random() * BOARD_SIZE), Math.floor(Math.random() * BOARD_SIZE)]);
    this.stopTimer();
    this.state = { ...this.state, power: true, board: makeSolvableBoard(presses), level: { id: 'random', name: `Random ${difficulty}` }, moves: 0, playing: false, won: false, elapsed: 0 };
    this.emit();
  }
  startTimer() { if (this.#timerId) return; this.#timerId = window.setInterval(() => { this.#elapsed += 1; this.state.elapsed = this.#elapsed; this.emit(); }, 1000); }
  stopTimer() { if (this.#timerId) window.clearInterval(this.#timerId); this.#timerId = null; this.#elapsed = this.state.elapsed = 0; }
}
