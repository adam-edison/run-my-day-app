import { describe, expect, it } from 'vitest';

import { sendToPage } from '../_fixtures/harness/hand-tests';
import {
  readQuestion,
  sendAnswer,
  startWithQuestion,
  writeByStream,
} from '../_fixtures/harness/transcripts';

describe('the answers that the hand test page refuses', () => {
  it('are a second text before the first arrives, an empty text, and texts of an old page or another website', async () => {
    const { address } = await startWithQuestion([writeByStream('first', 'Which one?')]);
    const path = '/api/questions/38/answer';
    const oldBody = JSON.stringify({ questionId: 'first', text: 'Folders.' });
    const body = JSON.stringify({ question: 'Which one?', text: 'Folders.' });

    const empty = await sendAnswer(address, 'Which one?', '  ');
    const oldPage = await sendToPage(address, path, { method: 'POST', body: oldBody });
    const foreign = await sendToPage(address, path, {
      method: 'POST',
      body,
      origin: 'https://example.com',
    });
    const first = await sendAnswer(address, 'Which one?', 'Folders.');
    const second = await sendAnswer(address, 'Which one?', 'Files.');

    expect([empty, oldPage.status, foreign.status]).toEqual([400, 400, 403]);
    expect([first, second]).toEqual([200, 409]);
    expect(await readQuestion(address)).toMatchObject({ answer: { text: 'Folders.' } });
  });

  it('are texts for a ticket that no stream works on', async () => {
    const { address } = await startWithQuestion([]);
    const body = JSON.stringify({ question: 'Which one?', text: 'Folders.' });

    const { status } = await sendToPage(address, '/api/questions/99/answer', {
      method: 'POST',
      body,
    });

    expect(status).toBe(409);
  });
});
