import './styles.css';
import './mobile-overrides.css';
import { boardFromPattern, emptyBoard, isSolved, toggleAt } from './core/board.js';
import { DIGIT_PATTERNS } from './core/digits.js';
import { LEVELS } from './content/levels.js';
import { PACK_CATALOG, packAvailability } from './content/packs.js';
import { calculateScore } from './core/scoring.js';
import { gsap } from 'gsap';
import powerIcon from 'lucide-static/icons/power.svg?url';
import playIcon from 'lucide-static/icons/play.svg?url';
import resetIcon from 'lucide-static/icons/rotate-cw.svg?url';
import levelsIcon from 'lucide-static/icons/list.svg?url';

const app = document.querySelector('#app');
let state = { board: emptyBoard(), level: null, moves: 0, seconds: 0, totalMoves: 0, totalSeconds: 0, score: 0, powered: false, playing: false, completed: false, introDigit: null, demo: false, scrambling: false, demoCell: null, hinting: false, hintCell: null, levelsOpen: false, activePack: null, packMessage: null, activatingCells: [], resetting: false, resettingCell: null };
let timerId;
let introTimer;
let demoTimer;
let hintTimer;
let lightTimer;
const formatTime = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
// A physical seven-segment readout: values are digits and punctuation only.
// Labels live below the display, never inside the digit modules.
const SEGMENT_MAP = {
  '0': 'ab cdef'.replace(/\s/g, ''), '1': 'bc', '2': 'abdeg', '3': 'abcdg',
  '4': 'bcfg', '5': 'acdfg', '6': 'acdefg', '7': 'abc', '8': 'abcdefg',
  '9': 'abcdfg', '-': 'g'
};
const SEGMENT_NAMES = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
function createSegmentDisplay(value, { idle = false, time = false } = {}) {
  const display = document.createElement('strong');
  display.className = `readout-value segment-display${idle ? ' is-idle' : ''}`;
  display.setAttribute('aria-label', String(value));
  if (time) display.dataset.time = 'true';
  for (const character of String(value)) {
    if (character === ':') {
      const colon = document.createElement('span');
      colon.className = 'segment-colon';
      colon.setAttribute('aria-hidden', 'true');
      display.append(colon);
      continue;
    }
    const digit = document.createElement('span');
    digit.className = 'segment-digit';
    digit.setAttribute('aria-hidden', 'true');
    const activeSegments = SEGMENT_MAP[character] ?? '';
    for (const segmentName of SEGMENT_NAMES) {
      const segment = document.createElement('i');
      segment.className = `segment segment-${segmentName}${activeSegments.includes(segmentName) ? ' is-on' : ''}`;
      digit.append(segment);
    }
    display.append(digit);
  }
  return display;
}
function update(next) { state = { ...state, ...next }; render(); animateBoardInteractions(); }
function stopTimer() { clearInterval(timerId); timerId = undefined; }
function cancelIntro() { clearTimeout(introTimer); introTimer = undefined; }
function cancelDemo() { clearTimeout(demoTimer); demoTimer = undefined; }
function cancelHints() { clearTimeout(hintTimer); hintTimer = undefined; }
function activationCells(before, after) { return after.flatMap((row, rowIndex) => row.flatMap((on, columnIndex) => on && !before[rowIndex][columnIndex] ? [`${rowIndex}:${columnIndex}`] : [])); }
function clearActivationsSoon() { clearTimeout(lightTimer); lightTimer = window.setTimeout(() => update({ activatingCells: [] }), 360); }
const digitBoard = (digit) => boardFromPattern(DIGIT_PATTERNS[digit]);
const levelNumber = (level) => LEVELS.findIndex((item) => item.id === level.id) + 1;
const LEVEL_HINTS = { 'classic-1': [[2, 2]], 'classic-2': [[1, 1], [3, 3]], 'classic-3': [[0, 2], [4, 2]] };
const BONUS_RANGES = [[1, 2], [3, 4], [5, 8]];
const PACK_LEVELS = LEVELS.slice(0, 25);
const PACK_LIBRARY = PACK_CATALOG.map((pack) => pack.id === 'first-light' ? { ...pack, levels: PACK_LEVELS } : pack);
function beginHints(level) {
  const hints = LEVEL_HINTS[level.id] ?? [];
  if (!hints.length) { update({ playing: true, hinting: false, hintCell: null }); beginTimer(); return; }
  update({ hinting: true, hintCell: null });
  const showHint = (index) => {
    if (index >= hints.length) { update({ playing: true, hinting: false, hintCell: null }); beginTimer(); return; }
    const [row, column] = hints[index];
    update({ hintCell: { row, column } });
    hintTimer = window.setTimeout(() => {
      update({ hintCell: null });
      hintTimer = window.setTimeout(() => showHint(index + 1), 260);
    }, 360);
  };
  showHint(0);
}
function beginLevel(level) {
  cancelDemo(); cancelIntro(); cancelHints(); stopTimer();
  const digits = String(levelNumber(level)).split('');
  const reveal = (index) => {
    if (index >= digits.length) { update({ introDigit: null }); beginHints(level); return; }
    update({ introDigit: digits[index] });
    introTimer = window.setTimeout(() => reveal(index + 1), 1000);
  };
  update({ board: boardFromPattern(level.pattern), level, moves: 0, seconds: 0, powered: true, playing: false, completed: false, won: false, winOrigin: null, scrambling: false, levelsOpen: false, introDigit: digits[0] });
  introTimer = window.setTimeout(() => reveal(1), 1000);
}
function restartLevel(level) {
  cancelDemo(); cancelIntro(); cancelHints(); stopTimer();
  update({ board: boardFromPattern(level.pattern), level, moves: 0, seconds: 0, playing: false, completed: false, won: false, winOrigin: null, introDigit: null, demo: false, demoCell: null, hinting: false, hintCell: null, levelsOpen: false });
  beginHints(level);
}
function powerOff() {
  cancelDemo(); cancelIntro(); cancelHints(); stopTimer();
  update({ board: emptyBoard(), level: null, moves: 0, seconds: 0, totalMoves: 0, totalSeconds: 0, score: 0, powered: false, playing: false, completed: false, introDigit: null, demo: false, scrambling: false, demoCell: null, hinting: false, hintCell: null, levelsOpen: false });
}
function powerOn() {
  cancelDemo(); cancelIntro(); cancelHints(); stopTimer();
  update({ board: emptyBoard(), level: null, moves: 0, seconds: 0, totalMoves: 0, totalSeconds: 0, score: 0, powered: true, playing: false, completed: false, won: false, winOrigin: null, demo: true, scrambling: false, demoCell: null, hinting: false, hintCell: null, levelsOpen: false });
  const actions = [[2, 2], [2, 3], [2, 3], [2, 2]];
  const runAction = (actionIndex) => {
    if (actionIndex >= actions.length) {
      update({ demo: false, demoCell: null });
      return;
    }
    const [row, column] = actions[actionIndex];
    const targets = [[row - 1, column], [row, column + 1], [row + 1, column], [row, column - 1]];
    const board = state.board.map((line) => [...line]);
    board[row][column] = !board[row][column];
    update({ board, demoCell: { row, column } });
    demoTimer = window.setTimeout(() => {
      const nextBoard = state.board.map((line) => [...line]);
      targets.forEach(([targetRow, targetColumn]) => { nextBoard[targetRow][targetColumn] = !nextBoard[targetRow][targetColumn]; });
      if (actionIndex === actions.length - 1) {
        update({ board: nextBoard, demoCell: null, won: true, winOrigin: { row, column } });
        demoTimer = window.setTimeout(() => update({ demo: false, won: false, winOrigin: null }), 900);
        return;
      }
      update({ board: nextBoard, demoCell: null });
      demoTimer = window.setTimeout(() => runAction(actionIndex + 1), 380);
    }, 250);
  };
  runAction(0);
}
function beginBonusRound(tier) {
  cancelDemo(); cancelIntro(); cancelHints(); stopTimer();
  const [minimum, maximum] = BONUS_RANGES[tier - 1];
  const presses = Array.from({ length: minimum + Math.floor(Math.random() * (maximum - minimum + 1)) }, () => [Math.floor(Math.random() * 5), Math.floor(Math.random() * 5)]);
  const level = { id: `bonus-${tier}`, name: `Bonus ${tier}`, bonusTier: tier };
  update({ board: emptyBoard(), level, moves: 0, seconds: 0, playing: false, completed: false, won: false, winOrigin: null, introDigit: null, demo: false, scrambling: true, demoCell: null, hinting: false, hintCell: null, levelsOpen: false });
  const applyPress = (index) => {
    if (index >= presses.length) {
      const pattern = state.board.flat().map((light) => light ? '1' : '0').join('');
      update({ level: { ...level, pattern }, scrambling: false, demoCell: null, playing: true });
      beginTimer();
      return;
    }
    const [row, column] = presses[index];
    update({ board: toggleAt(state.board, row, column), demoCell: { row, column } });
    demoTimer = window.setTimeout(() => {
      update({ demoCell: null });
      demoTimer = window.setTimeout(() => applyPress(index + 1), 170);
    }, 230);
  };
  applyPress(0);
}
function finishGamePack() {
  cancelDemo(); cancelIntro(); cancelHints(); stopTimer();
  update({ board: emptyBoard(), level: null, moves: state.totalMoves, seconds: state.totalSeconds, score: calculateScore({ moves: state.totalMoves, seconds: state.totalSeconds }), powered: true, playing: false, completed: true, won: false, winOrigin: null, introDigit: null, demo: false, scrambling: false, demoCell: null, hinting: false, hintCell: null, levelsOpen: false });
}
function refreshTime() {
  const time = app.querySelector('[data-time]');
  if (time) time.replaceWith(createSegmentDisplay(formatTime(state.seconds), { time: true }));
}
function beginTimer() {
  if (timerId) return;
  timerId = window.setInterval(() => {
    state = { ...state, seconds: state.seconds + 1 };
    refreshTime();
  }, 1000);
}
function start() { if (state.demo || state.scrambling || state.hinting) return; if (!state.level) { beginLevel(LEVELS[0]); return; } if (state.playing || state.introDigit !== null) return; if (LEVELS.some((item) => item.id === state.level.id)) { beginLevel(state.level); return; } update({ playing: true }); beginTimer(); }
function load(level) { cancelDemo(); cancelIntro(); cancelHints(); stopTimer(); update({ board: boardFromPattern(level.pattern), level, moves: 0, seconds: 0, powered: true, playing: false, won: false, winOrigin: null, introDigit: null, demo: false, scrambling: false, demoCell: null, hinting: false, hintCell: null, levelsOpen: false }); }
/**
 * Clears the free-play sandbox as a small, readable event rather than an
 * instant state swap. The final light becomes the origin for the same win
 * ripple used elsewhere in the game, so Reset has a satisfying finish.
 */
function resetSandbox() {
  const litCells = state.board.flatMap((row, rowIndex) => row.flatMap((on, columnIndex) => on ? [[rowIndex, columnIndex]] : []));
  if (!litCells.length) {
    update({ board: emptyBoard(), moves: 0, seconds: 0, won: true, winOrigin: { row: 2, column: 2 } });
    window.setTimeout(() => update({ won: false, winOrigin: null }), 900);
    return;
  }
  // A diagonal sweep makes the last fading pad feel like it releases the ripple.
  const sweep = litCells.sort(([rowA, columnA], [rowB, columnB]) => (rowA + columnA) - (rowB + columnB) || rowA - rowB);
  update({ resetting: true, resettingCell: null, won: false, winOrigin: null });
  const fadeNext = (index) => {
    const [row, column] = sweep[index];
    update({ resettingCell: { row, column } });
    window.setTimeout(() => {
      const board = state.board.map((line) => [...line]);
      board[row][column] = false;
      const last = index === sweep.length - 1;
      update({ board, resettingCell: null, ...(last ? { moves: 0, seconds: 0, resetting: false, won: true, winOrigin: { row, column } } : {}) });
      if (last) {
        window.setTimeout(() => update({ won: false, winOrigin: null }), 900);
        return;
      }
      window.setTimeout(() => fadeNext(index + 1), 34);
    }, 140);
  };
  fadeNext(0);
}
function reset() { if (state.level) { restartLevel(state.level); return; } resetSandbox(); }
function tap(row, column) {
  if (state.won || state.resetting || state.demo || state.scrambling || state.hinting || state.introDigit !== null) return;
  if (!state.level) {
    const board = toggleAt(state.board, row, column);
    const won = isSolved(board);
    update({ board, moves: state.moves + 1, won, winOrigin: won ? { row, column } : null, activatingCells: activationCells(state.board, board) });
    if (!won) clearActivationsSoon();
    if (won) window.setTimeout(() => update({ won: false, winOrigin: null }), 900);
    return;
  }
  const board = toggleAt(state.board, row, column);
  const won = isSolved(board);
  if (won) {
    stopTimer();
    const moves = state.moves + 1;
    update({ board, moves, totalMoves: state.totalMoves + moves, totalSeconds: state.totalSeconds + state.seconds, playing: false, won: true, winOrigin: { row, column }, activatingCells: [] });
    window.setTimeout(() => {
      if (state.level.bonusTier) {
        if (state.level.bonusTier < BONUS_RANGES.length) { beginBonusRound(state.level.bonusTier + 1); return; }
        finishGamePack();
        return;
      }
      const index = LEVELS.findIndex((level) => level.id === state.level.id);
      if (index === PACK_LEVELS.length - 1) { beginBonusRound(1); return; }
      beginLevel(LEVELS[index + 1]);
    }, 900);
    return;
  }
  update({ board, moves: state.moves + 1, playing: true, won: false, activatingCells: activationCells(state.board, board) });
  clearActivationsSoon();
  beginTimer();
}
function animateBoardInteractions() {
  const activations = [...app.querySelectorAll('.is-activating')];
  if (activations.length) {
    gsap.killTweensOf(activations);
    gsap.fromTo(activations, { scale: 0.94, filter: 'brightness(.88)' }, { scale: 1, filter: 'brightness(1)', duration: 0.16, delay: 0.11, ease: 'power2.out', stagger: 0.025 });
  }
  const shuttingDown = [...app.querySelectorAll('.is-resetting')];
  if (shuttingDown.length) {
    gsap.killTweensOf(shuttingDown);
    gsap.to(shuttingDown, { scale: 0.9, filter: 'brightness(.58) saturate(.55)', duration: 0.14, ease: 'power2.in', overwrite: true });
  }
  const winning = [...app.querySelectorAll('.is-winning')];
  if (!winning.length) return;
  gsap.killTweensOf(winning);
  const distribute = gsap.utils.distribute({ grid: [5, 5], from: 'center', amount: 0.42 });
  const ripple = gsap.timeline();
  winning.forEach((cell, index) => {
    const delay = distribute(index, cell, winning);
    ripple.call(() => cell.classList.add('ripple-lit'), null, delay);
    ripple.call(() => cell.classList.remove('ripple-lit'), null, delay + 0.18);
  });
}
function createButton(label, action, className = 'console-button', disabled = false) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = label;
  button.disabled = disabled;
  button.addEventListener('click', action);
  if (className.includes('light')) {
    const rest = () => { button.classList.remove('is-hovered'); if (!button.classList.contains('is-pressing')) gsap.to(button, { scale: 1, duration: 0.14, ease: 'power2.out', overwrite: true }); };
    button.addEventListener('pointerenter', () => { if (!button.disabled) { button.classList.add('is-hovered'); gsap.to(button, { scale: 1.018, duration: 0.14, ease: 'power2.out', overwrite: true }); } });
    button.addEventListener('pointerleave', rest);
    button.addEventListener('focus', () => { button.classList.add('is-hovered'); });
    button.addEventListener('blur', rest);
  }
  return button;
}
function createControlButton(label, icon, action, className = 'console-button', disabled = false) {
  const cluster = document.createElement('div');
  cluster.className = 'control-cluster';
  const button = createButton('', action, `${className} console-control`, disabled);
  button.setAttribute('aria-label', label);
  const text = document.createElement('span');
  text.className = 'control-label';
  text.textContent = label;
  const image = document.createElement('img');
  image.className = 'control-icon';
  image.src = icon;
  image.alt = '';
  image.setAttribute('aria-hidden', 'true');
  button.append(image);
  cluster.append(text, button);
  return cluster;
}
function render() {
  app.replaceChildren(); const shell = document.createElement('section'); shell.className = 'console-shell';
  const hasActiveReadout = Boolean(state.level || state.demo || state.playing || state.scrambling || state.completed);
  const levelReadout = state.level ? String(levelNumber(state.level)) : '--';
  const moveReadout = hasActiveReadout ? state.moves : '--';
  const timeReadout = hasActiveReadout ? formatTime(state.seconds) : '--';
  const readout = document.createElement('section'); readout.className = 'readout band';
  [['Level', levelReadout, levelReadout === '--', false], ['Moves', moveReadout, !hasActiveReadout, false], ['Time', timeReadout, !hasActiveReadout, true]].forEach(([label, value, idle, time]) => {
    const group = document.createElement('div');
    group.append(createSegmentDisplay(value, { idle, time }));
    const caption = document.createElement('span');
    caption.textContent = label;
    group.append(caption);
    readout.append(group);
  });
  const title = document.createElement('header'); title.className = 'brand band'; title.textContent = 'Lights Out'; shell.append(title);
  const board = document.createElement('div'); board.className = 'board band'; board.setAttribute('role', 'grid'); board.setAttribute('aria-label', state.completed ? 'Game pack complete' : !state.powered ? 'Free-play sandbox, power off' : state.introDigit !== null ? `Level ${state.introDigit}` : state.demo ? 'Game mechanics demonstration' : state.scrambling ? 'Bonus round scramble' : state.level ? `${state.level.name} game board` : 'Playground board');
  const visibleBoard = state.introDigit !== null ? digitBoard(state.introDigit) : state.board;
  visibleBoard.forEach((row, r) => row.forEach((on, c) => { const origin = state.winOrigin ?? { row: 2, column: 2 }; const distance = Math.abs(r - origin.row) + Math.abs(c - origin.column); const pressed = state.demoCell?.row === r && state.demoCell?.column === c; const hinted = state.hintCell?.row === r && state.hintCell?.column === c; const resetting = state.resettingCell?.row === r && state.resettingCell?.column === c; const activating = !state.won && state.activatingCells.includes(`${r}:${c}`); const cell = createButton('', () => tap(r, c), `light ${on ? 'is-on' : ''} ${activating ? 'is-activating' : ''} ${state.won ? 'is-winning' : ''} ${resetting ? 'is-resetting' : ''} ${pressed ? 'demo-press' : ''} ${hinted ? 'hint-pulse' : ''}`, state.completed || state.resetting || state.demo || state.scrambling || state.hinting || state.introDigit !== null); const release = () => { cell.classList.remove('is-pressing'); gsap.to(cell, { scale: 1, duration: 0.12, ease: 'power2.out' }); }; cell.addEventListener('pointerdown', () => { if (cell.disabled) return; cell.classList.add('is-pressing'); gsap.to(cell, { scale: 0.9, duration: 0.08, ease: 'power2.out' }); }); cell.addEventListener('pointerup', release); cell.addEventListener('pointercancel', release); cell.addEventListener('pointerleave', release); cell.style.setProperty('--wave-delay', `${distance * 85}ms`); cell.setAttribute('aria-label', `Row ${r + 1}, column ${c + 1}: ${on ? 'on' : 'off'}`); cell.setAttribute('aria-pressed', String(on)); board.append(cell); })); shell.append(board);
  const controls = document.createElement('nav'); controls.className = 'controls band'; controls.setAttribute('aria-label', 'Game controls');
  const startLabel = state.introDigit !== null || state.demo || state.scrambling || state.hinting ? 'Loading' : state.playing ? 'Pause' : 'Start';
  controls.append(
    createControlButton('Power', powerIcon, () => state.powered ? powerOff() : powerOn(), `console-button power ${state.powered ? '' : 'power-pulse'}`),
    createControlButton(startLabel, playIcon, () => state.playing ? (stopTimer(), update({ playing: false })) : start(), 'console-button', state.completed || state.resetting || state.introDigit !== null || state.demo || state.scrambling || state.hinting),
    createControlButton('Reset', resetIcon, reset, 'console-button', state.completed || state.resetting || state.demo || state.scrambling || state.hinting || state.introDigit !== null),
    createControlButton('Levels', levelsIcon, () => update({ levelsOpen: !state.levelsOpen, activePack: null, packMessage: null }), 'console-button', state.completed || state.resetting || state.demo || state.scrambling || state.hinting || state.introDigit !== null)
  );
  shell.append(readout, controls);
  if (state.completed) { const ending = document.createElement('p'); ending.className = 'win-message'; ending.textContent = `Classic 25 complete. Score: ${state.score}. New game packs coming soon.`; shell.append(ending); }
  if (state.levelsOpen) {
    const picker = document.createElement('section'); picker.className = 'level-picker';
    const pickerHeader = document.createElement('header'); pickerHeader.className = 'level-picker-header';
    const title = document.createElement('h1'); title.textContent = state.activePack ? state.activePack.title : 'Level Packs';
    const close = createButton('Close', () => update({ levelsOpen: false, activePack: null, packMessage: null }), 'picker-close'); close.setAttribute('aria-label', 'Close level packs');
    pickerHeader.append(title, close); picker.append(pickerHeader);
    if (state.activePack) {
      const back = createButton('All packs', () => update({ activePack: null, packMessage: null }), 'picker-back'); picker.append(back);
      const list = document.createElement('div'); list.className = 'level-list';
      state.activePack.levels.forEach((level) => list.append(createButton(level.name, () => load(level), 'level-button')));
      picker.append(list);
    } else {
      const packList = document.createElement('div'); packList.className = 'pack-list';
      PACK_LIBRARY.forEach((pack) => {
        const availability = packAvailability(pack);
        const button = createButton('', () => {
          if (availability.state === 'owned' && pack.levels) update({ activePack: pack, packMessage: null });
          else if (availability.state === 'premium') update({ packMessage: `${pack.title} is planned as a ${pack.price} one-time purchase. The StoreKit purchase flow will appear here in the iPhone build.` });
          else update({ packMessage: `${pack.detail} to unlock ${pack.title}.` });
        }, `pack-button is-${availability.state}`);
        button.innerHTML = `<strong>${pack.title}</strong><span>${pack.detail}</span><em>${availability.callToAction}</em>`;
        packList.append(button);
      });
      picker.append(packList);
      if (state.packMessage) { const message = document.createElement('p'); message.className = 'pack-message'; message.textContent = state.packMessage; picker.append(message); }
    }
    shell.append(picker);
  }
  app.append(shell);
}
render();
