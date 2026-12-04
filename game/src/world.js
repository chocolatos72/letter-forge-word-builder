// Letter Forge rules, with no drawing and no browser in it: one 90-second round
// of building words from 7 tiles. The caller passes time in with tick(), so the
// logic is testable and a screenshot seed replays exactly.
import {
  ALL_TILES_BONUS,
  COMBO_CAP,
  HINTS_PER_ROUND,
  HINT_COST,
  MIN_WORD,
  POINTS_BY_LENGTH,
  ROUND_SECONDS,
  TARGET_BONUS,
  TILE_COUNT,
} from './config.js';
import { canForm, findWords, letterCounts, pickRack } from './letters.js';
import { WORD_SET } from './words.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export const GUESS_OK = 'ok';
export const GUESS_TOO_SHORT = 'too-short';
export const GUESS_NOT_WORD = 'not-word';
export const GUESS_NOT_FROM_TILES = 'not-from-tiles';
export const GUESS_ALREADY_FOUND = 'already-found';

function pointsFor(word, usesAllTiles) {
  const base = POINTS_BY_LENGTH[word.length] ?? 0;
  return base + (usesAllTiles ? ALL_TILES_BONUS : 0);
}

function usesAllTiles(word, letters) {
  if (word.length !== TILE_COUNT) return false;
  const have = letterCounts(letters.join(''));
  const need = letterCounts(word);
  return Object.keys(have).every((letter) => have[letter] === need[letter]);
}

export function createGame(random) {
  const rack = pickRack(random);
  const state = {
    letters: rack.letters,
    displayLetters: rack.letters.slice(),
    totalWords: rack.total,
    allWords: rack.words,
    found: [],
    foundSet: new Set(),
    current: '',
    score: 0,
    combo: 0,
    bestCombo: 0,
    hintsLeft: HINTS_PER_ROUND,
    hintShown: '',
    timeLeft: ROUND_SECONDS,
    screen: SCREEN_TITLE,
    message: '',
    messageKind: '',
    longest: '',
    timeUp: false,
    // Letter wheel selection: tile indices tapped / swiped so far, in order.
    // The current word is the letters of these tiles. Cleared on every submit.
    selected: [],
    // Live drag point (x, y relative to the wheel) while the player swipes;
    // the renderer draws the drag line through the selected tiles to it.
    dragPoint: null,
    // Hunt target: the first 7-letter word found on a rack pays TARGET_BONUS.
    targetDone: false,
    // Fresh racks: clearing a rack deals a new one mid-round; the clock, the
    // score and the combo all carry over. These counters span the whole round.
    rackNumber: 1,
    racksCleared: 0,
    totalFound: 0,
    totalPossible: rack.total,
    allFound: [],
  };

  // Deal a fresh rack after the current one is cleared. Only per-rack state is
  // reset — score, combo, hints and the clock carry over to the new rack.
  function dealFreshRack() {
    const next = pickRack(random);
    state.letters = next.letters;
    state.displayLetters = next.letters.slice();
    state.totalWords = next.total;
    state.allWords = next.words;
    state.totalPossible += next.total;
    state.found = [];
    state.foundSet = new Set();
    state.current = '';
    state.hintShown = '';
    state.targetDone = false;
    state.selected = [];
    state.dragPoint = null;
    state.racksCleared += 1;
    state.rackNumber += 1;
  }

  function reset() {
    // A fresh round always starts on the seeded first rack, even after a
    // previous round dealt fresh racks.
    state.letters = rack.letters;
    state.displayLetters = rack.letters.slice();
    state.totalWords = rack.total;
    state.allWords = rack.words;
    state.found = [];
    state.foundSet = new Set();
    state.current = '';
    state.score = 0;
    state.combo = 0;
    state.bestCombo = 0;
    state.hintsLeft = HINTS_PER_ROUND;
    state.hintShown = '';
    state.timeLeft = ROUND_SECONDS;
    state.screen = SCREEN_PLAY;
    state.selected = [];
    state.dragPoint = null;
    state.message = 'Type a word, or tap the tiles. 90 seconds — go!';
    state.messageKind = 'info';
    state.longest = '';
    state.timeUp = false;
    state.targetDone = false;
    state.rackNumber = 1;
    state.racksCleared = 0;
    state.totalFound = 0;
    state.totalPossible = rack.total;
    state.allFound = [];
  }

  function finish() {
    state.screen = SCREEN_OVER;
    state.timeUp = true;
    state.current = '';
    state.message = '';
  }

  // Advance the clock by dt seconds. Returns true the moment time runs out.
  function tick(dt) {
    if (state.screen !== SCREEN_PLAY) return false;
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.timeLeft <= 0) {
      finish();
      return true;
    }
    return false;
  }

  // Score one guess. Returns { kind, word, points, combo } so the caller can
  // play the right sound and show the right feedback.
  function guess(rawWord) {
    if (state.screen !== SCREEN_PLAY) return { kind: 'not-playing', word: '', points: 0, combo: state.combo };
    const word = rawWord.toUpperCase().replace(/[^A-Z]/g, '');
    state.current = '';
    state.selected = [];
    state.dragPoint = null;
    if (word.length < MIN_WORD) {
      state.combo = 0;
      state.message = `"${word || '…'}" is too short — words need ${MIN_WORD} letters or more. Combo lost.`;
      state.messageKind = 'bad';
      return { kind: GUESS_TOO_SHORT, word, points: 0, combo: 0 };
    }
    if (!canForm(word, letterCounts(state.letters.join('')))) {
      state.combo = 0;
      state.message = `"${word}" uses letters you do not have. Combo lost.`;
      state.messageKind = 'bad';
      return { kind: GUESS_NOT_FROM_TILES, word, points: 0, combo: 0 };
    }
    if (!WORD_SET.has(word)) {
      state.combo = 0;
      state.message = `"${word}" is not in the word list. Combo lost.`;
      state.messageKind = 'bad';
      return { kind: GUESS_NOT_WORD, word, points: 0, combo: 0 };
    }
    if (state.foundSet.has(word)) {
      state.combo = 0;
      state.message = `"${word}" is already found. Combo lost.`;
      state.messageKind = 'bad';
      return { kind: GUESS_ALREADY_FOUND, word, points: 0, combo: 0 };
    }
    const allTiles = usesAllTiles(word, state.letters);
    const base = pointsFor(word, allTiles);
    state.combo += 1;
    const multiplier = Math.min(state.combo, COMBO_CAP);
    // Hunt target: the first 7-letter word on a rack pays +150 on top of its
    // normal score. A rack always holds at least one 7-letter word — its own
    // seed word — so the target is always reachable.
    let targetBonus = 0;
    if (word.length === TILE_COUNT && !state.targetDone) {
      state.targetDone = true;
      targetBonus = TARGET_BONUS;
    }
    const points = base * multiplier + targetBonus;
    state.score += points;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    state.foundSet.add(word);
    state.found.push({ word, points, combo: state.combo });
    state.allFound.push({ word, points, combo: state.combo });
    state.totalFound += 1;
    if (word.length > state.longest.length) state.longest = word;
    const comboText = multiplier > 1 ? ` Combo x${multiplier}!` : '';
    const allText = allTiles ? ' All 7 tiles! +100.' : '';
    const targetText = targetBonus > 0 ? ` 🎯 7-letter word found! +${targetBonus} bonus.` : '';
    state.message = `${word} +${points}.${comboText}${allText}${targetText}`;
    state.messageKind = 'good';
    // Clearing a rack deals a fresh one at once: the clock keeps running, the
    // score and combo carry over, and the hunt target resets for the new rack.
    let freshRack = false;
    if (state.found.length >= state.totalWords) {
      dealFreshRack();
      freshRack = true;
      state.message += ` ✨ New rack! Rack ${state.rackNumber} — fresh letters, same clock.`;
    }
    return { kind: GUESS_OK, word, points, combo: state.combo, targetBonus, freshRack };
  }

  // Reveal one word not yet found. Costs points, limited per round. The word is
  // shown, not scored — the player still types it to earn its points.
  function hint(random) {
    if (state.screen !== SCREEN_PLAY) return null;
    if (state.hintsLeft <= 0) {
      state.message = 'No hints left this round.';
      state.messageKind = 'bad';
      return null;
    }
    const remaining = state.allWords.filter((word) => !state.foundSet.has(word));
    if (remaining.length === 0) {
      state.message = 'You found every word!';
      state.messageKind = 'good';
      return null;
    }
    const pick = remaining[Math.floor(random() * remaining.length)];
    state.hintsLeft -= 1;
    state.score = Math.max(0, state.score - HINT_COST);
    state.hintShown = pick;
    state.message = `Hint (-${HINT_COST} pts): try ${pick}. Type it to score it.`;
    state.messageKind = 'info';
    return pick;
  }

  // Reorder the tiles on screen. Free, but it breaks the combo — shuffling is a
  // fresh look, not a free keep-streak button.
  function shuffle(random) {
    if (state.screen !== SCREEN_PLAY) return;
    const tiles = state.displayLetters.slice();
    for (let index = tiles.length - 1; index > 0; index -= 1) {
      const pick = Math.floor(random() * (index + 1));
      const held = tiles[index];
      tiles[index] = tiles[pick];
      tiles[pick] = held;
    }
    state.displayLetters = tiles;
    if (state.combo > 0) {
      state.combo = 0;
      state.message = 'Tiles shuffled — combo reset.';
      state.messageKind = 'info';
    }
  }

  // What the player typed (or tapped) so far, letters only, at most 7.
  function setCurrent(text) {
    state.current = text.toUpperCase().replace(/[^A-Z]/g, '').slice(0, TILE_COUNT);
  }

  // Best words across every rack of the round, for the end screen.
  function topWords(count) {
    return state.allFound.slice().sort((a, b) => b.points - a.points).slice(0, count);
  }

  // A fresh game waits on the title screen; reset() starts the round.
  state.screen = SCREEN_TITLE;
  state.message = '';
  return {
    state,
    reset,
    tick,
    guess,
    hint,
    shuffle,
    setCurrent,
    topWords,
    findWords: () => findWords(state.letters),
  };
}
