import { describe, expect, it } from 'vitest';

import { readAssumption, writeAnswerText } from '../../harness/hand-tests/assumption-notes.domain';

describe('the notes under the assumptions of a stream', () => {
  it('reads a numbered item that starts in bold as an assumption', () => {
    const assumption = readAssumption(
      5,
      '**A run is listed at its start.** The rules say nothing.'
    );

    expect(assumption).toEqual({ number: 5, sentence: 'A run is listed at its start.' });
  });

  it('reads no assumption from a numbered item without bold text at its start', () => {
    const assumption = readAssumption(1, 'Open the **History** page.');

    expect(assumption).toBeUndefined();
  });

  it('puts each written note under its assumption, before the text of the whole answer', () => {
    const notes = [
      { number: 1, sentence: 'A finished run says "Complete".', text: ' ' },
      {
        number: 2,
        sentence: 'A run is listed at its start.',
        text: 'No, at its end.\nLike before.\n',
      },
      { number: 4, sentence: 'Older runs open to a plain list.', text: 'Hide them.' },
    ];

    const answer = writeAnswerText(notes, ' Then build.\n');

    expect(answer).toBe(
      [
        '2. A run is listed at its start.',
        '   Note: No, at its end.',
        '   Like before.',
        '',
        '4. Older runs open to a plain list.',
        '   Note: Hide them.',
        '',
        'Then build.',
      ].join('\n')
    );
  });

  it('sends only the text when no assumption has a note', () => {
    const notes = [{ number: 1, sentence: 'A finished run says "Complete".', text: '' }];

    const answer = writeAnswerText(notes, 'build');

    expect(answer).toBe('build');
  });
});
