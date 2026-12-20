// The cat's phrases live in cat-phrases.txt (one per line, # for comments).
import phrasesFile from './cat-phrases.txt?raw';

// Skin per site theme. Swapped live when the theme toggle is clicked.
// Options: classic, ghost, silver, spirit, valentine, maia, vaporwave, ginger,
// sage, siamese, strawberry-milk, blue-frost, lavender, tuxedo, peach, honey,
// mocha, mint, midnight-blue
export const skins = {
  light: 'ginger',
  dark: 'strawberry-milk',
};

const phrases = phrasesFile
  .split('\n')
  .map(line => line.trim())
  .filter(line => line && !line.startsWith('#'));

const oneko = {
  bubbleText: phrases,
  followCursor: false,
  napWhileTyping: true,
  grabbable: true,
  speed: 5,
  idleThreshold: 500,
  animationSpeed: 0.7,
};

export default oneko;
