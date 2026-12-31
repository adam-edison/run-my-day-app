import { describe, expect, it } from 'vitest';

import {
  isHarnessNotice,
  writeAnswerMessage,
  writeConflictMessage,
  writeFailedCheckMessage,
  writeProblemMessage,
} from '../../harness/hand-tests/hand-test-message.domain';

describe('a message that the harness wrote by itself', () => {
  it('is each message about a conflict, a failed check, or a broken app', () => {
    const messages = [
      writeConflictMessage(38),
      writeFailedCheckMessage(38, 801),
      writeProblemMessage(38, 'The app did not start.'),
    ];

    expect(messages.map(isHarnessNotice)).toEqual([true, true, true]);
  });

  it('is not a message that also holds an answer, results, or posts of the developer', () => {
    const conflict = writeConflictMessage(38);
    const answer = writeAnswerMessage({ question: 'Which one?', text: 'Folders.' });
    const results = 'The developer sent the results of the hand test for #38:\n\n1. Scan: passed';
    const posts = 'New on GitHub from the developer:\n\n1. Use folders.';

    const mixed = [answer, results, posts].map(text => isHarnessNotice(`${conflict}\n\n${text}`));

    expect(mixed).toEqual([false, false, false]);
  });

  it('is not a text that the developer typed in the chat', () => {
    expect(isHarnessNotice('Solve the conflict now.')).toBe(false);
  });
});
