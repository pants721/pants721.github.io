const oneko: Record<string, string | boolean | number> = {
  // Built-in skin (ignored when oneko2 is set). Options: calico, tuxedo, ginger, etc.
   skin: 'peach',

  // Uncomment to enable meow sound:
  // meow: true,

  // Pipe-separated messages shown in thought bubbles:
   'bubble-text': 'sometimes I wish I was a man and not a cat|I miss my mom|I want fish!|what would kant do?|garfield.',

   napWhileTyping: true,
   grabbable: true,
   followCursor: false,
   freerunChance: 0.8,
   freerunDuration: 60,
};

export default oneko;
