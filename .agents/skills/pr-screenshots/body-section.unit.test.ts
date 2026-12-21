import { describe, expect, it } from 'vitest';

import {
  captionFor,
  screenshotAddresses,
  screenshotSection,
  withSection,
} from './body-section.mts';

describe('pull request screenshots section', () => {
  it('captions each image from its file name without the order number', () => {
    expect(captionFor('01-run-screen-with-previous-and-next-step.png')).toBe(
      'Run screen with previous and next step'
    );
    expect(captionFor('dark_theme.PNG')).toBe('Dark theme');
  });

  it('writes a Screenshots heading with a caption line above each local image', () => {
    const section = screenshotSection([
      'test-results/run-steps/pr-screenshots/01-run-screen.png',
      'test-results/run-steps/pr-screenshots/02-step-sheet.png',
    ]);

    expect(section.split('\n\n')).toEqual([
      '<!-- pr-screenshots:start -->',
      '## Screenshots',
      'Run screen',
      '![Run screen](test-results/run-steps/pr-screenshots/01-run-screen.png)',
      'Step sheet',
      '![Step sheet](test-results/run-steps/pr-screenshots/02-step-sheet.png)',
      '<!-- pr-screenshots:end -->',
    ]);
  });

  it('lists only the uploaded addresses inside the section', () => {
    const body = [
      '![Other](https://github.com/user-attachments/assets/other)',
      '<!-- pr-screenshots:start -->',
      '![Run screen](https://github.com/user-attachments/assets/run-screen)',
      '![Step sheet](test-results/run-steps/pr-screenshots/02-step-sheet.png)',
      '<!-- pr-screenshots:end -->',
      '![Later](https://github.com/user-attachments/assets/later)',
    ].join('\n\n');

    expect(screenshotAddresses(body)).toEqual([
      'https://github.com/user-attachments/assets/run-screen',
    ]);
  });

  it('lists no address when the body has no section', () => {
    expect(
      screenshotAddresses('![Other](https://github.com/user-attachments/assets/other)')
    ).toEqual([]);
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
