// Letter Forge boot and the one loop: the clock advances in real time, the world
// ticks with it, and the renderer paints what is there. The game moves between
// three screens: title, play and over.
//
// ?seed=N fixes the rack. ?shot=start|play|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot.
import { BEST_KEY, ROUND_SECONDS } from './config.js';
import { createRandom } from './random.js';
import { GUESS_OK, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, createGame } from './world.js';
import { createSound } from './sound.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const random = createRandom(seed);
const game = createGame(random);
const sound = createSound();
const root = document.getElementById('app');

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

let best = readBest();

function syncCurrentFromSelection() {
  game.setCurrent(game.state.selected.map((index) => game.state.displayLetters[index]).join(''));
}

function letterAvailable(letter) {
  const inRack = game.state.letters.filter((c) => c === letter).length;
  const inCurrent = game.state.current.split('').filter((c) => c === letter).length;
  return inCurrent < inRack;
}

const actions = {
  start() {
    game.reset();
    sound.click();
    renderer.focusInput();
  },
  again() {
    game.reset();
    sound.click();
    renderer.focusInput();
  },
  confirm() {
    if (game.state.screen === SCREEN_TITLE || game.state.screen === SCREEN_OVER) {
      game.reset();
      sound.click();
      renderer.focusInput();
    }
  },
  guess(rawWord) {
    const word = (rawWord ?? renderer.readInput()).toUpperCase();
    if (word.length === 0) return;
    const result = game.guess(word);
    if (result.kind === GUESS_OK) {
      if (result.freshRack) sound.fanfare();
      else if (result.targetBonus > 0 || result.points >= 200) sound.great();
      else sound.good();
    } else {
      sound.bad();
    }
    renderer.clearInput();
    renderer.focusInput();
  },
  // Tap one tile: append its letter, or pull it back out if it is already in
  // the word. A letter is only offered while a spare copy sits on the rack.
  pressTile(index) {
    if (game.state.screen !== SCREEN_PLAY) return;
    const selected = game.state.selected;
    const at = selected.indexOf(index);
    if (at !== -1) {
      selected.splice(at, 1);
      syncCurrentFromSelection();
      return;
    }
    const letter = game.state.displayLetters[index];
    if (!letter || !letterAvailable(letter)) return;
    selected.push(index);
    syncCurrentFromSelection();
    sound.click();
  },
  clear() {
    game.state.selected = [];
    game.state.dragPoint = null;
    game.setCurrent('');
    renderer.clearInput();
  },
  hint() {
    const revealed = game.hint(random);
    if (revealed !== null) sound.click();
    else sound.bad();
  },
  shuffle() {
    game.state.selected = [];
    game.state.dragPoint = null;
    game.shuffle(random);
    sound.click();
  },
  toggleMute() {
    sound.toggleMute();
  },
  type(cleaned) {
    // Typing replaces the wheel selection: the tiles light up by letter count.
    game.state.selected = [];
    game.state.dragPoint = null;
    game.setCurrent(cleaned);
  },
};

const renderer = createRenderer(root, actions);
createInput(renderer, actions, () => game.state.screen);

// ---- Wheel swipe: pointerdown on a tile starts a drag, moving across tiles
// appends their letters and draws the line, lifting the finger submits the
// word (a plain tap just appends one letter and does not submit). ----
let dragging = false;
let dragMoved = false;
let dragPointerId = null;

function wheelPoint(event) {
  const rect = renderer.wheelEl.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

function tileFromEvent(event) {
  const target = document.elementFromPoint(event.clientX, event.clientY);
  const tile = target ? target.closest('.tile') : null;
  if (!tile) return -1;
  const index = Number.parseInt(tile.dataset.index, 10);
  return Number.isInteger(index) ? index : -1;
}

renderer.wheelEl.addEventListener('pointerdown', (event) => {
  if (game.state.screen !== SCREEN_PLAY) return;
  const index = tileFromEvent(event);
  if (index < 0) return;
  event.preventDefault();
  dragging = true;
  dragMoved = false;
  dragPointerId = event.pointerId;
  try {
    renderer.wheelEl.setPointerCapture(event.pointerId);
  } catch {
    // Pointer capture is best-effort; the move/up handlers still run.
  }
  actions.pressTile(index);
  game.state.dragPoint = wheelPoint(event);
});

renderer.wheelEl.addEventListener('pointermove', (event) => {
  if (!dragging || event.pointerId !== dragPointerId) return;
  game.state.dragPoint = wheelPoint(event);
  const index = tileFromEvent(event);
  if (index < 0 || game.state.selected.includes(index)) return;
  const letter = game.state.displayLetters[index];
  if (!letter || !letterAvailable(letter)) return;
  game.state.selected.push(index);
  dragMoved = true;
  syncCurrentFromSelection();
});

function endDrag(event, submit) {
  if (!dragging || event.pointerId !== dragPointerId) return;
  dragging = false;
  dragPointerId = null;
  game.state.dragPoint = null;
  // A real swipe (two or more tiles) submits when the finger lifts; a tap
  // leaves the letter in the word for the Guess button or Enter.
  if (submit && dragMoved && game.state.selected.length >= 2) {
    actions.guess(game.state.current);
  }
}

renderer.wheelEl.addEventListener('pointerup', (event) => endDrag(event, true));
renderer.wheelEl.addEventListener('pointercancel', (event) => endDrag(event, false));

function runShot(name) {
  const scene = stageShot(name, game, random);
  let painted = 0;
  function paint() {
    renderer.draw(game.state, scene.best, !sound.muted, seed);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let last = performance.now();
  let lastWholeSecond = ROUND_SECONDS;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (game.state.screen === SCREEN_PLAY) {
      const ended = game.tick(dt);
      const whole = Math.ceil(game.state.timeLeft);
      if (whole !== lastWholeSecond) {
        lastWholeSecond = whole;
        if (whole <= 10 && whole > 0) sound.tick();
      }
      if (ended) {
        if (game.state.score > best) {
          best = game.state.score;
          saveBest(best);
        }
        sound.fanfare();
      }
    } else {
      lastWholeSecond = ROUND_SECONDS;
    }
    renderer.draw(game.state, best, !sound.muted, seed);
  }

  document.addEventListener('visibilitychange', () => {
    // A hidden tab stops the animation frames, and the dt cap above drops the
    // gap instead of replaying it — the clock never runs while unseen.
  });

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
