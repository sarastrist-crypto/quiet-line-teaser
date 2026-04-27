// Narration segments for the short-form video. Each segment maps a chunk of
// narration to an image prompt. The full narration is the joined text.
//
// wordCount is used to weight per-segment time within the total audio
// duration when we don't have per-segment audio files.

export interface Segment {
  id: string;
  text: string;
  imagePrompt: string;
  imageFile: string;
  wordCount: number;
}

const cinematicSuffix =
  ', photorealistic, cinematic, shot on 35mm film, soft natural light, restrained color palette, vertical 9:16 composition, contemplative stillness, no on-screen text';

export const segments: Segment[] = [
  {
    id: 'S01',
    text: 'What you are about to read is a fictionalization of true events.',
    imagePrompt:
      'Close-up of weathered hands resting on the cover of a hardbound book on a wooden table, single warm lamp glow from the right, deep shadows, shallow depth of field' +
      cinematicSuffix,
    imageFile: 'img-01.png',
    wordCount: 12,
  },
  {
    id: 'S02',
    text: 'The names are different. The places have been altered.',
    imagePrompt:
      'An empty doorway in an old house at dusk, soft amber light spilling into a darkened hallway, no people, slight haze' +
      cinematicSuffix,
    imageFile: 'img-02.png',
    wordCount: 9,
  },
  {
    id: 'S03',
    text: 'But the moments — the drift, the collapse, the slow and deliberate return — those are real. They happened.',
    imagePrompt:
      'A rain-streaked window viewed from inside a quiet room at evening, warm interior light bokeh blurred behind the glass, melancholy mood' +
      cinematicSuffix,
    imageFile: 'img-03.png',
    wordCount: 21,
  },
  {
    id: 'S04',
    text: "They have been shaped into narrative so that the truth inside them travels further than a single person's story ever could.",
    imagePrompt:
      'Open hardcover book on a desk, soft afternoon light from a tall window, dust motes drifting in the beam, no people' +
      cinematicSuffix,
    imageFile: 'img-04.png',
    wordCount: 22,
  },
  {
    id: 'S05',
    text: 'This is not a redemption arc. It is something quieter and more useful than that.',
    imagePrompt:
      'A single empty wooden chair facing a tall window with sheer curtains, late afternoon light, hardwood floor, restrained interior, no people' +
      cinematicSuffix,
    imageFile: 'img-05.png',
    wordCount: 16,
  },
  {
    id: 'S06',
    text: 'It is an account of how a high performer loses the thread without ever seeing it go, and what it actually takes, day by day, to find it again.',
    imagePrompt:
      'Silhouette of a man in business attire standing alone in a darkened high-rise office at night, only a desk lamp lit, city lights blurred outside floor-to-ceiling windows' +
      cinematicSuffix,
    imageFile: 'img-06.png',
    wordCount: 30,
  },
  {
    id: 'S07',
    text: 'It is for the person who is still holding everything together and carries, somewhere they have not yet admitted, the quiet knowledge that something has shifted.',
    imagePrompt:
      'Tightly clasped hands resting on a wooden desk, rolled-up shirtsleeves visible, low warm directional light from one side, no face shown, intimate' +
      cinematicSuffix,
    imageFile: 'img-07.png',
    wordCount: 26,
  },
  {
    id: 'S08',
    text: 'And it is for the person already in the hard moment, the one looking for proof that the way back exists.',
    imagePrompt:
      'A narrow earthen path through a misty forest at early dawn, soft diffused light filtering through trees, no people, contemplative' +
      cinematicSuffix,
    imageFile: 'img-08.png',
    wordCount: 22,
  },
  {
    id: 'S09',
    text: 'One percent is an unserious number, until you add it to itself, day after day, and discover that it has quietly become the shape of a life.',
    imagePrompt:
      'A small careful stack of five smooth gray stones balanced on wet sand at sunrise, calm water blurred behind, soft directional light, simple and meditative' +
      cinematicSuffix,
    imageFile: 'img-09.png',
    wordCount: 28,
  },
  {
    id: 'S10',
    text: 'The capability that carried the first version of you is still in the body that remains. It does not expire. It does not leave because you stopped using it.',
    imagePrompt:
      'An old acoustic guitar leaning against a textured plaster wall, beam of late sunlight catching dust in the air, well-worn wood, no people' +
      cinematicSuffix,
    imageFile: 'img-10.png',
    wordCount: 30,
  },
  {
    id: 'S11',
    text: 'The way back is not a door opened by courage. The way back is one percent today, and one percent tomorrow, and the patience to let the percentages compound into who you are becoming.',
    imagePrompt:
      'A single set of footprints in wet sand leading away from the camera toward soft morning light, calm tide receding behind them, quiet beach' +
      cinematicSuffix,
    imageFile: 'img-11.png',
    wordCount: 36,
  },
  {
    id: 'S12',
    text: 'Drift does not feel like failure. That is what makes it dangerous. And that is why I felt this story was worth telling.',
    imagePrompt:
      'A lone figure in a long dark coat walking away from camera into a foggy field at dawn, low contrast, soft diffused light, restrained hope, cinematic' +
      cinematicSuffix,
    imageFile: 'img-12.png',
    wordCount: 23,
  },
];

export const fullNarration = segments.map((s) => s.text).join(' ');

export const totalWordCount = segments.reduce((sum, s) => sum + s.wordCount, 0);
