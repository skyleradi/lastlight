// Keyboard only: letters build the word, Enter lights it, Backspace takes a letter back, H spends a
// hint, Esc opens the menu. The game owns no text field, so the page never steals a key.
const LETTERS = /^[a-z]$/;

export function attachInput(handlers) {
  const onKey = (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;

    if (handlers.onAnyKey) handlers.onAnyKey(key);

    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      handlers.onSubmit();
      return;
    }
    if (key === 'Backspace') {
      event.preventDefault();
      handlers.onBackspace();
      return;
    }
    if (key === 'Escape') {
      handlers.onEscape();
      return;
    }
    // H is the one letter that is a command, so it is read before the alphabet.
    if (key === 'h' || key === 'H') {
      event.preventDefault();
      handlers.onHint();
      return;
    }
    if (LETTERS.test(key.toLowerCase())) {
      event.preventDefault();
      handlers.onLetter(key.toLowerCase());
    }
  };

  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
}
