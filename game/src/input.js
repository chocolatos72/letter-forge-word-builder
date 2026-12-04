// Letter Forge input: keyboard and the buttons the renderer wires up.
// Shortcuts (H hint, S shuffle, M mute) only fire when the player is NOT typing
// in the word box — typing an H must never spend a hint.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

export function createInput(renderer, actions, getScreen) {
  function isTyping(event) {
    const target = event.target;
    return target !== null && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');
  }

  function onKeyDown(event) {
    const screen = getScreen();
    if (isTyping(event)) {
      if (event.key === 'Enter' && screen === SCREEN_PLAY) {
        event.preventDefault();
        actions.guess(renderer.readInput());
      }
      return;
    }
    if (screen === SCREEN_PLAY) {
      const key = event.key.toLowerCase();
      if (key === 'h') actions.hint();
      else if (key === 's') actions.shuffle();
      else if (key === 'm') actions.toggleMute();
      return;
    }
    if ((screen === SCREEN_TITLE || screen === SCREEN_OVER) && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      actions.confirm();
    }
  }

  document.addEventListener('keydown', onKeyDown);

  // Keep the game's current word in sync with what the player types, letters only.
  const input = document.querySelector('.word-input');
  if (input !== null) {
    input.addEventListener('input', () => {
      const cleaned = input.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 7);
      if (input.value !== cleaned) input.value = cleaned;
      actions.type(cleaned);
    });
  }
}
