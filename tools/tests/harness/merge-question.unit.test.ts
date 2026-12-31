import { describe, expect, it } from 'vitest';

import { isMergeQuestion } from '../../harness/hand-tests/merge-question.domain';

describe('whether a message only asks the developer for a merge', () => {
  it.each([
    'It is solved.\n\nCan you approve and merge pull request #939? https://example.com/939',
    'Every check passed. Will you review and merge [#804](https://example.com/804)?',
    'The next step is yours. **Will you merge #939 now?**',
    'Can you approve and merge it?',
  ])('says yes to %j', text => {
    expect(isMergeQuestion(text)).toBe(true);
  });

  it.each([
    'Please do not merge pull request #927 yet. Connect your phone.',
    'Should I make this change on the branch before you merge?',
    'Is one of these assumptions wrong?\n\nCan you approve and merge pull request #939?',
    'Can you approve and merge pull request #939? Which sound do you want?',
  ])('says no to %j', text => {
    expect(isMergeQuestion(text)).toBe(false);
  });
});
