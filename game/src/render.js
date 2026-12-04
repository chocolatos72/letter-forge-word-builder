// Letter Forge renderer: builds the page once and updates it in place, so the
// word input never loses focus while the timer ticks. Three screens — title,
// play, over — all bright cream, dark text, big bold tiles, orange ember accent.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { ROUND_SECONDS, TARGET_BONUS } from './config.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function formatTime(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

export function createRenderer(root, actions) {
  // ---- header: brand, seed, sound, best — on every screen ----
  const header = el('header', 'brand');
  const brand = el('div', 'brand-name');
  brand.append(el('span', 'brand-flame', '◆'), document.createTextNode(' LETTER FORGE'));
  const seedLabel = el('div', 'brand-seed', '');
  const soundButton = el('button', 'sound-button', 'Sound: on');
  soundButton.type = 'button';
  soundButton.addEventListener('click', () => actions.toggleMute());
  const bestLabel = el('div', 'brand-best', '');
  header.append(brand, seedLabel, soundButton, bestLabel);

  // ---- title screen ----
  const titleScreen = el('section', 'screen title-screen');
  const titleParticles = el('div', 'particles');
  for (let index = 0; index < 12; index += 1) {
    const dot = el('span', `particle p${index + 1}`);
    titleParticles.append(dot);
  }
  const bigTitle = el('h1', 'game-title', 'Build words in 90 seconds.');
  const tagline = el('p', 'tagline', 'Seven letters. One rack at a time — clear it and a fresh rack is dealt. How many words can you forge before the clock runs out?');
  const howTo = el('div', 'panel how-to');
  howTo.append(el('h2', 'panel-title', 'How to play'));
  const rules = el('ol', 'rules');
  rules.append(
    el('li', '', 'Tap the letters on the wheel one by one, or swipe across them to spell a word — then press Guess. A swipe submits when you lift your finger. Every letter is used at most as often as it shows.'),
    el('li', '', 'Longer words score more: 3 letters 30, 4 letters 60, 5 letters 100, 6 letters 150, 7 letters 220. Using all 7 tiles adds 100.'),
    el('li', '', 'Valid words in a row build a combo — up to x3 points. One wrong word, or a shuffle, drops it back to x1.'),
    el('li', '', '🎯 Hunt target: find a 7-letter word for a +150 bonus. Clear every word on a rack and a fresh rack is dealt — the clock keeps running, your score and combo carry over.'),
    el('li', '', 'Hint reveals a word you have not found yet (-50 points, 2 per round). Shuffle is free but resets your combo.'),
  );
  howTo.append(rules);
  const controls = el('p', 'controls', 'Controls: tap or swipe the letters on the wheel — a swipe submits when you lift your finger. You can also type a word and press Enter or Guess. H = hint, S = shuffle, M = mute.');
  howTo.append(controls);
  const startForm = el('form', 'start-form');
  const startButton = el('button', 'primary-button', 'Start forging');
  startButton.type = 'submit';
  startForm.append(startButton);
  startForm.addEventListener('submit', (event) => {
    event.preventDefault();
    actions.start();
  });
  const bestLine = el('p', 'best-line', '');
  titleScreen.append(titleParticles, bigTitle, tagline, howTo, startForm, bestLine);

  // ---- play screen ----
  const playScreen = el('section', 'screen play-screen');
  const playTop = el('div', 'play-top');
  const timerWrap = el('div', 'timer-wrap');
  const timerLabel = el('div', 'timer-label', 'Time left');
  const timerValue = el('div', 'timer-value', '1:30');
  const timerBar = el('div', 'timer-bar');
  const timerFill = el('div', 'timer-fill');
  timerBar.append(timerFill);
  timerWrap.append(timerLabel, timerValue, timerBar);
  const scoreWrap = el('div', 'score-wrap');
  const scoreLabel = el('div', 'score-label', 'Score');
  const scoreValue = el('div', 'score-value', '0');
  const comboLine = el('div', 'combo-line', '');
  scoreWrap.append(scoreLabel, scoreValue, comboLine);
  playTop.append(timerWrap, scoreWrap);

  // Hunt target banner: the goal to chase on this rack.
  const targetBanner = el('div', 'target-banner', '');

  // Letter wheel: one tile in the centre, six around it in a circle. An SVG
  // under the tiles draws the drag line through the selected letters.
  const WHEEL_SIZE = 280;
  const TILE_SIZE = 60;
  const WHEEL_RADIUS = 98;
  const wheelCenters = [{ x: 140, y: 140 }];
  for (let ring = 0; ring < 6; ring += 1) {
    const angle = (-90 + ring * 60) * (Math.PI / 180);
    wheelCenters.push({
      x: 140 + WHEEL_RADIUS * Math.cos(angle),
      y: 140 + WHEEL_RADIUS * Math.sin(angle),
    });
  }
  const wheel = el('div', 'wheel');
  wheel.style.width = `${WHEEL_SIZE}px`;
  wheel.style.height = `${WHEEL_SIZE}px`;
  const wheelSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  wheelSvg.setAttribute('class', 'wheel-lines');
  wheelSvg.setAttribute('viewBox', `0 0 ${WHEEL_SIZE} ${WHEEL_SIZE}`);
  const dragLine = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  dragLine.setAttribute('class', 'drag-line');
  wheelSvg.append(dragLine);
  const dragDots = [];
  for (let index = 0; index < 7; index += 1) {
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('class', 'drag-dot');
    dot.setAttribute('r', '7');
    wheelSvg.append(dot);
    dragDots.push(dot);
  }
  wheel.append(wheelSvg);
  const tileButtons = [];
  for (let index = 0; index < 7; index += 1) {
    const tile = el('button', 'tile', '·');
    tile.type = 'button';
    tile.dataset.index = String(index);
    tile.style.left = `${wheelCenters[index].x - TILE_SIZE / 2}px`;
    tile.style.top = `${wheelCenters[index].y - TILE_SIZE / 2}px`;
    tile.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        actions.pressTile(index);
      }
    });
    wheel.append(tile);
    tileButtons.push(tile);
  }

  const currentRow = el('div', 'current-row');
  const currentLabel = el('div', 'current-label', 'Your word');
  const currentWord = el('div', 'current-word', '');
  const clearButton = el('button', 'small-button', 'Clear');
  clearButton.type = 'button';
  clearButton.addEventListener('click', () => actions.clear());
  currentRow.append(currentLabel, currentWord, clearButton);

  const guessRow = el('div', 'guess-row');
  const wordInput = el('input', 'word-input');
  wordInput.type = 'text';
  wordInput.placeholder = 'TYPE A WORD';
  wordInput.maxLength = 7;
  wordInput.setAttribute('aria-label', 'Type a word from the tiles');
  const guessButton = el('button', 'primary-button guess-button', 'Guess');
  guessButton.type = 'button';
  guessButton.addEventListener('click', () => actions.guess(wordInput.value));
  guessRow.append(wordInput, guessButton);

  const feedback = el('div', 'feedback', '');

  const toolRow = el('div', 'tool-row');
  const hintButton = el('button', 'small-button', 'Hint (2 left, -50)');
  hintButton.type = 'button';
  hintButton.addEventListener('click', () => actions.hint());
  const shuffleButton = el('button', 'small-button', 'Shuffle (resets combo)');
  shuffleButton.type = 'button';
  shuffleButton.addEventListener('click', () => actions.shuffle());
  toolRow.append(hintButton, shuffleButton);

  const foundPanel = el('div', 'panel found-panel');
  const foundTitle = el('div', 'found-title', 'Words found');
  const foundList = el('ul', 'found-list');
  foundPanel.append(foundTitle, foundList);

  const statsRow = el('div', 'stats-row');
  const longestStat = el('div', 'stat', '');
  const comboStat = el('div', 'stat', '');
  const countStat = el('div', 'stat', '');
  const rackStat = el('div', 'stat', '');
  statsRow.append(longestStat, comboStat, countStat, rackStat);

  // Two columns under the timer + target banner: the wheel on the left, the
  // found words on the right — both visible at 1280x720 with no scrolling.
  const playMain = el('div', 'play-main');
  const playLeft = el('div', 'play-left');
  playLeft.append(wheel, currentRow, guessRow, feedback, toolRow);
  const playRight = el('div', 'play-right');
  playRight.append(foundPanel, statsRow);
  playMain.append(playLeft, playRight);

  playScreen.append(playTop, targetBanner, playMain);

  // ---- end screen ----
  const endScreen = el('section', 'screen end-screen');
  const endConfetti = el('div', 'confetti');
  for (let index = 0; index < 24; index += 1) {
    endConfetti.append(el('span', `confetto c${(index % 6) + 1}`));
  }
  const endTitle = el('h1', 'game-title', "Time's up!");
  const endScore = el('div', 'end-score', '');
  const endStats = el('div', 'end-stats');
  const endTop = el('div', 'panel end-top');
  endTop.append(el('h2', 'panel-title', 'Your best words'));
  const endTopList = el('ul', 'found-list');
  endTop.append(endTopList);
  const againButton = el('button', 'primary-button', 'Play again');
  againButton.type = 'button';
  againButton.addEventListener('click', () => actions.again());
  endScreen.append(endConfetti, endTitle, endScore, endStats, endTop, againButton);

  root.append(header, titleScreen, playScreen, endScreen);

  let lastScreen = '';
  let lastFoundCount = -1;

  function draw(state, best, soundOn, seed) {
    seedLabel.textContent = `Daily Forge #${seed}`;
    bestLabel.textContent = `Best: ${best}`;
    soundButton.textContent = soundOn ? 'Sound: on' : 'Sound: off';
    const screen = state.screen;
    titleScreen.hidden = screen !== SCREEN_TITLE;
    playScreen.hidden = screen !== SCREEN_PLAY;
    endScreen.hidden = screen !== SCREEN_OVER;
    if (screen === SCREEN_TITLE) {
      bestLine.textContent = best > 0 ? `Your best so far: ${best} points. Beat it!` : 'First time? Every round deals a fresh rack of 7 letters.';
      return;
    }
    if (screen === SCREEN_OVER) {
      endScore.innerHTML = '';
      endScore.append(el('span', 'end-score-label', 'Final score: '), el('span', 'end-score-value', String(state.score)));
      endStats.innerHTML = '';
      const stats = [
        ['Words found', `${state.totalFound} of ${state.totalPossible}`],
        ['Longest word', state.longest || '—'],
        ['Best combo', state.bestCombo > 1 ? `x${Math.min(state.bestCombo, 3)} (${state.bestCombo} in a row)` : '—'],
        ['Racks cleared', String(state.racksCleared)],
        ['Hints left', String(state.hintsLeft)],
      ];
      for (const [label, value] of stats) {
        const stat = el('div', 'end-stat');
        stat.append(el('div', 'end-stat-label', label), el('div', 'end-stat-value', value));
        endStats.append(stat);
      }
      endTopList.innerHTML = '';
      const top = state.allFound.slice().sort((a, b) => b.points - a.points).slice(0, 5);
      if (top.length === 0) endTopList.append(el('li', '', 'No words found — try again!'));
      for (const entry of top) {
        const item = el('li', '');
        item.append(el('span', 'found-word', entry.word), document.createTextNode(` — ${entry.points} pts`));
        endTopList.append(item);
      }
      lastFoundCount = -1;
      return;
    }

    // Play screen: update only what changed, keep the input focused.
    timerValue.textContent = formatTime(state.timeLeft);
    const fraction = state.timeLeft / ROUND_SECONDS;
    timerFill.style.width = `${Math.round(fraction * 100)}%`;
    timerFill.classList.toggle('amber', state.timeLeft <= 30 && state.timeLeft > 10);
    timerFill.classList.toggle('red', state.timeLeft <= 10);
    timerBar.classList.toggle('danger', state.timeLeft <= 10);
    if (state.targetDone) {
      targetBanner.textContent = `🎯 7-letter word found! ✓ +${TARGET_BONUS} bonus`;
      targetBanner.classList.add('done');
    } else {
      targetBanner.textContent = `🎯 Find the 7-letter word! ??????? — +${TARGET_BONUS} bonus`;
      targetBanner.classList.remove('done');
    }
    scoreValue.textContent = String(state.score);
    const multiplier = Math.min(state.combo, 3);
    comboLine.innerHTML = '';
    if (state.combo >= 2) {
      comboLine.append(el('span', 'combo-flame', '🔥'), document.createTextNode(` Combo x${multiplier} — ${state.combo} in a row`));
    } else if (state.combo === 1) {
      comboLine.textContent = 'Combo x1 — keep going!';
    } else {
      comboLine.textContent = 'No combo — find a word to start one.';
    }
    const selectedSet = new Set(state.selected);
    state.displayLetters.forEach((letter, index) => {
      const tile = tileButtons[index];
      tile.textContent = letter;
      tile.classList.toggle('selected', selectedSet.has(index));
      // Typed words (no wheel selection yet) light tiles up by letter count.
      const usedCount = state.current.split('').filter((c) => c === letter).length;
      const rackCount = state.displayLetters.filter((c) => c === letter).length;
      tile.classList.toggle('used', !selectedSet.has(index) && state.selected.length === 0 && usedCount > 0 && usedCount <= rackCount);
      tile.setAttribute('aria-pressed', selectedSet.has(index) ? 'true' : 'false');
    });
    // Drag line: through the selected tile centres, on to the live drag point.
    const linePoints = state.selected.map((index) => wheelCenters[index]);
    if (state.dragPoint) linePoints.push(state.dragPoint);
    dragLine.setAttribute('points', linePoints.map((p) => `${p.x},${p.y}`).join(' '));
    dragDots.forEach((dot, index) => {
      const point = state.selected[index];
      if (point === undefined) {
        dot.setAttribute('cx', '-20');
        dot.setAttribute('cy', '-20');
      } else {
        dot.setAttribute('cx', String(wheelCenters[point].x));
        dot.setAttribute('cy', String(wheelCenters[point].y));
      }
    });
    currentWord.textContent = state.current || '—';
    if (wordInput.value !== state.current) wordInput.value = state.current;
    feedback.textContent = state.message;
    feedback.className = `feedback ${state.messageKind || 'info'}`;
    hintButton.textContent = `Hint (${state.hintsLeft} left, -50)`;
    hintButton.disabled = state.hintsLeft <= 0;
    longestStat.textContent = `Longest: ${state.longest || '—'}`;
    comboStat.textContent = `Best combo: ${state.bestCombo > 0 ? `x${Math.min(state.bestCombo, 3)}` : '—'}`;
    countStat.textContent = `Found: ${state.found.length} of ${state.totalWords}`;
    rackStat.textContent = `Rack ${state.rackNumber} · Cleared: ${state.racksCleared}`;
    foundTitle.textContent = `Words found — Rack ${state.rackNumber} — ${state.found.length} of ${state.totalWords} possible`;
    if (state.found.length !== lastFoundCount) {
      lastFoundCount = state.found.length;
      foundList.innerHTML = '';
      const shown = state.found.slice(-14).reverse();
      if (shown.length === 0) foundList.append(el('li', 'found-empty', 'No words yet — the rack is waiting.'));
      for (const entry of shown) {
        const item = el('li', '');
        item.append(el('span', 'found-word', entry.word), document.createTextNode(` — ${entry.points} pts`));
        foundList.append(item);
      }
    }
    if (screen !== lastScreen) {
      wordInput.focus();
      lastScreen = screen;
    }
  }

  return {
    draw,
    wheelEl: wheel,
    tileButtons,
    focusInput() {
      wordInput.focus();
    },
    readInput() {
      return wordInput.value;
    },
    clearInput() {
      wordInput.value = '';
    },
  };
}
