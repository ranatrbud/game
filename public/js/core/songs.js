// The band's sheet music. Melodies are written in steps of the scale: 1 is home,
// ' an octave up, , an octave down, - holds the note, . is silence.
//
// chords   which step of the scale each bar is built on
// pick     the lute's pattern through a bar: 0 root, 1 third, 2 fifth, 3 root again...
// drum     D low, t high, s shaker, W war drum; `calm` plays while nobody is attacking
const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  mixo: [0, 2, 4, 5, 7, 9, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  harmonic: [0, 2, 3, 5, 7, 8, 11],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
};

const SHEETS = {
  map: {
    root: 62, scale: 'mixo', steps: 6, bpm: 88, beat: 3, lead: ['flute', 'lute', 'flute', 'bell'],
    chords: '1 7 4 1 1 7 4 1 4 1 7 1 4 1 7 1', pick: '0 2 3 4 3 2', drum: 'D . s t . s', calm: '. . s . . s',
    tune: `5 - 3 5 6 5 | 4 - 2 4 5 4 | 6 - 4 6 7 6 | 5 - - 3 - 5 | 1' - 5 3 4 5 | 4 - 2 7, - 2 | 1 4 6 5 4 2 | 1 - - 1 - .
      | 6 - 1' 6 5 4 | 5 - 3 1 - 3 | 2 - 4 7 6 4 | 5 - - - - . | 6 - 1' 2' 1' 6 | 5 - 6 5 3 1 | 2 3 4 2 - 7, | 1 - - - - .`,
  },
  meadow: {
    root: 67, scale: 'major', steps: 6, bpm: 112, beat: 3, lead: ['lute', 'flute', 'flute', 'lute'],
    chords: '1 4 1 5 1 4 5 1 6 4 1 5 6 4 5 1', pick: '0 2 3 0 2 3', drum: 'D s t D t s', calm: '. . s . . s',
    tune: `1 3 5 1' 5 3 | 4 6 1' 6 5 4 | 5 3 1 3 4 5 | 2 - 3 2 7, 5, | 1 3 5 1' 5 3 | 4 6 1' 2' 1' 6 | 5 4 3 2 5, 7, | 1 - 3 1 - .
      | 6 - 6 6 5 3 | 4 - 6 4 - . | 5 - 5 5 3 1 | 2 - 3 2 - . | 3 6 1' 6 3 1 | 4 6 1' 6 4 6 | 7 5 2 4 3 2 | 1 - 5, 1 - .`,
  },
  forest: {
    root: 69, scale: 'dorian', steps: 8, bpm: 94, beat: 2, lead: ['flute', 'lute', 'flute', 'bell'],
    chords: '1 1 4 1 7 1 4 5 3 7 1 4 3 7 5 1', pick: '0 2 3 4 5 4 3 2', drum: 'D . t . D D t .', calm: '. . s . . . s .',
    tune: `5 - - 4 3 - 4 - | 5 - 1' - 7 - 5 - | 6 - - 5 4 - 6 - | 5 - - - 3 - 1 - | 4 - - 3 2 - 4 - | 3 - 1 - 5, - 1 - | 4 - 3 - 4 - 6 - | 5 - - - - - . .
      | 7 - - 5 3 - 5 - | 4 - 2 - 4 - - - | 5 - 1' - 2' - 3' - | 1' - - - 6 - 4 - | 5 - - 7 5 - 3 - | 2 - 4 - 7 - 6 - | 5 - 2 - 4 - 2 - | 1 - - - - - . .`,
  },
  snow: {
    root: 74, scale: 'major', steps: 6, bpm: 104, beat: 2, lead: ['bell', 'flute', 'bell', 'lute'],
    chords: '1 6 4 5 1 6 5 1 4 5 3 6 4 1 2 5', pick: '0 2 3 4 3 2', drum: 'D . s t s s', calm: 's . . s . .',
    tune: `5 - 1' - 5 - | 3 - 6 - 3 - | 4 - 6 - 1' - | 2' - 7 - 5 - | 5 - 1' - 3' - | 1' - 6 - 3 - | 2 - 4 - 7, - | 1 - - - - .
      | 6 - - 5 4 - | 5 - - 4 2 - | 3 - 5 - 7 - | 6 - - - 1' - | 6 - - 5 4 - | 5 - 3 - 1 - | 2 - 4 - 6 - | 5 - - - - .`,
  },
  grave: {
    root: 62, scale: 'harmonic', steps: 8, bpm: 104, beat: 2, lead: ['lute', 'bell', 'flute', 'lute'],
    chords: '1 5 1 5 4 1 5 1 6 4 1 5 6 4 5 1', pick: '0 . 2 . 3 . 2 .', drum: 'D . t s D . t t', calm: 's . . . t . . .',
    tune: `1 . 1 3 . 3 5 . | 4 . 4 2 . 2 7, . | 1 . 1 3 . 3 5 . | 7 . 5 . 4 . 2 . | 1' . 6 4 . 4 6 . | 5 . 3 1 . 1 3 . | 2 . 4 . 7, . 2 . | 1 . . . 1 . . .
      | 6 - - - 5 - 6 - | 4 - - - 6 - 4 - | 3 - - - 5 - 3 - | 2 - - - - - . . | 1' - - - 6 - 3 - | 4 - 6 - 1' - 6 - | 5 - 4 - 2 - 7, - | 1 - - - - - . .`,
  },
  lava: {
    root: 64, scale: 'phrygian', steps: 8, bpm: 126, beat: 2, lead: ['lute', 'brass', 'flute', 'brass'],
    chords: '1 1 2 1 1 2 7 1 6 7 1 1 6 2 2 1', pick: '0 0 2 0 3 0 2 0', drum: 'W . t D . D t s', calm: 'D . . . D . t .',
    tune: `5 - 5 4 5 - 3 - | 4 - 4 3 1 - - - | 4 - 4 5 6 - 4 - | 5 - - - 3 - 5 - | 1' - 1' 7 5 - 3 - | 6 - 6 5 4 - 2 - | 4 - 2 - 7, - 2 - | 1 - - - 1 - . .
      | 6 - 1' - 3' - 1' - | 2' - 7 - 4 - 7 - | 1' - - 7 5 - 3 - | 5 - - - - - . . | 6 - 1' - 3' - 1' - | 2' - 1' - 6 - 4 - | 4 - 5 - 6 - 2 - | 1 - - - - - . .`,
  },
  boss: {
    root: 62, scale: 'harmonic', steps: 8, bpm: 150, beat: 2, lead: ['brass', 'brass', 'flute', 'brass'],
    chords: '1 1 6 5 1 1 4 5 1 6 4 5 1 6 5 1', pick: '0 0 3 0 0 2 0 3', drum: 'W s t W D s t t', calm: 'W s t W D s t t',
    tune: `1 - - 1 1 - 3 - | 5 - - 4 3 - 1 - | 6 - - 5 6 - 1' - | 7 - - - 5 - 2 - | 1' - - 5 3 - 5 - | 1' - - 5 3 - 1 - | 4 - 4 3 4 - 6 - | 5 - - - 2 - 7, -
      | 1 3 5 3 1 3 5 3 | 1 3 6 3 1 3 6 3 | 1 4 6 4 1 4 6 4 | 2 5 7 5 2 5 7 5 | 1' - 5 - 3 - 5 - | 1' - 6 - 3 - 6 - | 7 - 5 - 2 - 5 - | 1 - - - 1 - . .`,
  },
};

// Step of the scale (0 is home, 7 the octave) to a midi pitch.
const pitch = (root, scale, n) => root + 12 * Math.floor(n / 7) + scale[((n % 7) + 7) % 7];

function read(s) {
  const scale = SCALES[s.scale];
  const bars = s.tune.split('|').map((b) => b.trim().split(/\s+/));
  const tune = [];
  bars.flat().forEach((tok, i) => {
    if (tok === '-') {
      const held = tune.findLast((n) => n);
      if (held) held.len++;
      tune[i] = null;
    } else if (tok === '.') tune[i] = null;
    else tune[i] = { midi: pitch(s.root, scale, Number(tok[0]) - 1 + (tok[1] === "'" ? 7 : tok[1] === ',' ? -7 : 0)), len: 1 };
  });
  // The accompaniment sits around the middle of the keyboard whatever the key.
  let low = s.root;
  while (low > 59) low -= 12;
  const chords = s.chords.split(' ').map((d) => Number(d) - 1);
  const pick = s.pick.split(' ').map((t) => (t === '.' ? null : Number(t)));
  const tones = [0, 2, 4, 7, 9, 11];
  return {
    steps: s.steps, step: 60 / s.bpm / s.beat, bars: chords.length, tune, lead: s.lead,
    drum: s.drum.split(' '), calm: s.calm.split(' '),
    chord: chords.map((d) => ({
      bass: pitch(low - 12, scale, d > 4 ? d - 7 : d),
      fifth: pitch(low - 12, scale, (d > 4 ? d - 7 : d) + 4),
      pick: pick.map((p) => (p === null ? null : pitch(low, scale, (d > 4 ? d - 7 : d) + tones[p]))),
    })),
    lengths: bars.map((b) => b.length),
  };
}

export const SONGS = Object.fromEntries(Object.entries(SHEETS).map(([name, s]) => [name, read(s)]));
