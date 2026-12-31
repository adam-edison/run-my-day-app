import { describe, expect, it } from 'vitest';

import {
  describeProblems,
  readProblems,
  readWritingRules,
} from '../../plain-language/plain-language.domain';

describe('the plain language rules', () => {
  it('are the "Writing" section of the instructions, wherever it stands', () => {
    const middle = readWritingRules('# Code\n\n- One\n\n# Writing\n\n- Two\n- Three\n\n# Tests\n');
    const last = readWritingRules('# Code\n\n- One\n\n# Writing\n\n- Two\n\n- Three\n');

    expect(middle).toBe('- Two\n- Three');
    expect(last).toBe('- Two\n\n- Three');
  });

  it('are required, so that the check never runs without them', () => {
    expect(() => readWritingRules('# Code\n\n- One\n')).toThrow(
      'CLAUDE.md has no section "Writing"'
    );
  });
});

describe('the answer of the plain language check', () => {
  it('is an error when it holds no list of problems', () => {
    expect(() => readProblems('{"result":"Fine"}')).toThrow('The check of the text gave no answer');
  });

  it('leaves out each sentence where only the style could be better', () => {
    const nicer = { quote: 'It is done.', kind: 'only style', rewrite: 'Done.' };
    const unclear = {
      quote: 'It opens to it.',
      kind: 'needs a second reading',
      rewrite: 'Open it.',
    };
    const output = JSON.stringify({ structured_output: { problems: [nicer, unclear] } });

    const problems = readProblems(output);

    expect(problems).toEqual([unclear]);
  });

  it('tells the agent to leave out a sentence that says nothing useful', () => {
    const quote = 'The rules do not mention this.';
    const problems = [{ quote, kind: 'needs a second reading' as const, rewrite: '' }];

    const reason = describeProblems('message', problems);

    expect(reason).toContain('- Leave out: "The rules do not mention this."');
  });
});
