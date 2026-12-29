import { describe, expect, it } from 'vitest';

import { readHandTestText } from '../../harness/hand-tests/hand-test-format.domain';

const START = '## Hand test for #38: Scan folders\n\nSetup:\n1. Sign in.\n\n';

describe('the hand test format', () => {
  it('reads the setup, steps, code to copy, expected results, and assumptions', () => {
    const text = [
      '## Hand test for #38: Scan folders',
      '',
      'Setup:',
      '1. Use a small window.',
      '2. Sign in.',
      '',
      '### 1. Add notes',
      '',
      'Steps:',
      '1. Open the notes.',
      '2. Paste this text.',
      '',
      '   ```markdown',
      '   ## Title',
      '',
      '     - Indented item',
      '   ```',
      '',
      'Expected:',
      '- The notes show a title.',
      '- [assumption] The item is indented.',
    ].join('\n');

    const { handTest, problems } = readHandTestText(text);

    expect(problems).toEqual([]);
    expect(handTest).toEqual({
      title: 'Scan folders',
      setup: [{ text: 'Use a small window.' }, { text: 'Sign in.' }],
      cases: [
        {
          title: 'Add notes',
          steps: [
            { text: 'Open the notes.' },
            { text: 'Paste this text.', code: '## Title\n\n  - Indented item' },
          ],
          expected: ['The notes show a title.', '[assumption] The item is indented.'],
        },
      ],
    });
  });

  it.each([
    {
      problem: 'has no steps',
      text: '### 1. Scan a folder\nSteps:\nExpected:\n- Its songs show.',
      expected: ['Case 1 has no steps.'],
    },
    {
      problem: 'has no expected results',
      text: '### 1. Scan a folder\nSteps:\n1. Scan it.',
      expected: ['Case 1 has no expected results.'],
    },
    {
      problem: 'joins two goals with "and"',
      text: '### 1. Scan and play\nSteps:\n1. Scan it.\nExpected:\n- It plays.',
      expected: ['Case 1 joins two goals with "and". Split it into two test cases.'],
    },
    {
      problem: 'has a step with two actions',
      text: '### 1. Scan\nSteps:\n1. Open the folder, then scan it.\nExpected:\n- It plays.',
      expected: ['Case 1 has a step with two actions: Open the folder, then scan it.'],
    },
    {
      problem: 'has the wrong number',
      text: '### 2. Scan\nSteps:\n1. Scan it.\nExpected:\n- It plays.',
      expected: ['Start the heading "2. Scan" with "1. ", then its goal.'],
    },
  ])('refuses a test case that $problem', ({ text, expected }) => {
    const { problems } = readHandTestText(`${START}${text}`);

    expect(problems).toEqual(expected);
  });

  it.each([
    'Add 3 steps: "Work", "Rest", and "Set Break".',
    'Set the repeat to Monday, Wednesday, and Friday.',
    'Set the time to 5 p.m. Friday.',
    'Run `git add` and `git commit`.',
  ])('accepts the single action "%s"', step => {
    const { problems } = readHandTestText(
      `${START}### 1. Show \`a and b\`\nSteps:\n1. ${step}\nExpected:\n- It shows.`
    );

    expect(problems).toEqual([]);
  });

  it.each(['Open the task and delete it.', 'Open the task. Close it.', 'Save it; reload.'])(
    'refuses the two actions "%s"',
    step => {
      const { problems } = readHandTestText(
        `${START}### 1. Show\nSteps:\n1. ${step}\nExpected:\n- It shows.`
      );

      expect(problems).toEqual([`Case 1 has a step with two actions: ${step}`]);
    }
  );

  it('accepts "and" and "then" inside quotes', () => {
    const text = [
      '### 1. Play "Rock and Roll"',
      'Steps:',
      '1. Search for "now, then".',
      'Expected:',
      '- It plays.',
    ].join('\n');

    const { problems } = readHandTestText(`${START}${text}`);

    expect(problems).toEqual([]);
  });

  it('refuses a setup in a paragraph', () => {
    const { problems } = readHandTestText(
      [
        '## Hand test for #38: Scan folders',
        'Preconditions: Use a small window. Sign in.',
        '### 1. Scan a folder',
        'Steps:',
        '1. Scan it.',
        'Expected:',
        '- Its songs show.',
      ].join('\n')
    );

    expect(problems).toEqual([
      'Write "Preconditions: Use a small window. Sign in." as numbered steps under "Setup:".',
      'Add a "Setup:" list under the title.',
    ]);
  });

  it('refuses a setup step with two actions', () => {
    const { problems } = readHandTestText(
      [
        '## Hand test for #38: Scan folders',
        'Setup:',
        '1. Sign in.',
        '2. Create a playlist and add a song.',
        '### 1. Play a song',
        'Steps:',
        '1. Play it.',
        'Expected:',
        '- It plays.',
      ].join('\n')
    );

    expect(problems).toEqual([
      'Setup has a step with two actions: Create a playlist and add a song.',
    ]);
  });

  it('refuses a text with no title, setup, or test case', () => {
    const { problems } = readHandTestText('');

    expect(problems).toEqual([
      'Start with "## Hand test for #<number>: <title>".',
      'Add a "Setup:" list under the title.',
      'Add a test case, such as "### 1. <goal>".',
    ]);
  });
});
