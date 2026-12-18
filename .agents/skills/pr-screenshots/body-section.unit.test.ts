import { describe, expect, it } from 'vitest';

import { captionFor, screenshotSection, withSection } from './body-section.mts';

describe('pull request screenshots section', () => {
  it('captions each image from its file name without the order number', () => {
    expect(captionFor('01-run-screen-with-previous-and-next-step.png')).toBe(
      'Run screen with previous and next step'
    );
    expect(captionFor('dark_theme.PNG')).toBe('Dark theme');
  });

  it('writes a Screenshots heading with a caption line above each image', () => {
    const first = 'https://raw.githubusercontent.com/o/r/abc/500/01-run-screen.png';
    const second = 'https://raw.githubusercontent.com/o/r/abc/500/02-step-sheet.png';

    const section = screenshotSection([
      { fileName: '01-run-screen.png', url: first },
      { fileName: '02-step-sheet.png', url: second },
    ]);

    expect(section.split('\n\n')).toEqual([
      '<!-- pr-screenshots:start -->',
      '## Screenshots',
      'Run screen',
      `![Run screen](${first})`,
      'Step sheet',
      `![Step sheet](${second})`,
      '<!-- pr-screenshots:end -->',
    ]);
  });

  it('adds the section after the body when the body has none', () => {
    const section = '<!-- pr-screenshots:start -->\nNEW\n<!-- pr-screenshots:end -->';

    const body = withSection('Shows the step sheet.\n\nCloses #488\n', section);

    expect(body.split('\n')).toEqual([
      'Shows the step sheet.',
      '',
      'Closes #488',
      '',
      '<!-- pr-screenshots:start -->',
      'NEW',
      '<!-- pr-screenshots:end -->',
      '',
    ]);
  });

  it('makes the section the whole body when the body is empty', () => {
    const section = '<!-- pr-screenshots:start -->\nNEW\n<!-- pr-screenshots:end -->';

    expect(withSection('', section)).toBe(`${section}\n`);
  });

  it('replaces only the old section and keeps the text before and after it', () => {
    const section = '<!-- pr-screenshots:start -->\nNEW\n<!-- pr-screenshots:end -->';
    const old = 'Shows the step sheet.\n\n<!-- pr-screenshots:start -->\nOLD\n';

    const body = withSection(`${old}<!-- pr-screenshots:end -->\n\nCloses #488`, section);

    expect(body.split('\n')).toEqual([
      'Shows the step sheet.',
      '',
      '<!-- pr-screenshots:start -->',
      'NEW',
      '<!-- pr-screenshots:end -->',
      '',
      'Closes #488',
    ]);
  });
});
