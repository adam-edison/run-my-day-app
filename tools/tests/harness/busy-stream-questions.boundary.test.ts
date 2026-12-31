import { describe, expect, it } from 'vitest';

import { addStreamMessage } from '../../harness/hand-tests/stream-messages';
import { withProgressStore } from '../../harness/progress-store';
import { checkStreams } from '../../harness/stream-check';
import { minutesFromNow, readLastMessage } from '../_fixtures/harness/github';
import { changeFakeSession, listClaudeCalls } from '../_fixtures/harness/harness';
import {
  addToTranscript,
  readQuestion,
  sendAnswer,
  startWithQuestion,
  writeByDeveloper,
  writeByStream,
  writeCheckEnd,
} from '../_fixtures/harness/transcripts';

const SESSION = '#38 Scan folders';

describe('the question of a stream whose work still runs in the background', () => {
  it('lists a question that the stream asked while its subagent still works', async () => {
    const { harness, address } = await startWithQuestion([writeByStream('first', 'Which one?')]);
    await sendAnswer(address, 'Which one?', 'Folders.');
    await checkStreams(harness);
    const wake = (await listClaudeCalls(harness, '--bg')).at(-1);
    await changeFakeSession(harness, SESSION, { state: 'working', status: 'busy', startedAt: 0 });
    await addToTranscript(harness, [
      writeByDeveloper(wake?.at(-1) ?? ''),
      writeByStream('report', 'The review runs. I report its result.'),
    ]);
    const whileReporting = await readQuestion(address);
    await addToTranscript(harness, [writeByStream('second', 'Which sound?'), writeCheckEnd()]);

    const whileAsking = await readQuestion(address);
    await sendAnswer(address, 'Which sound?', 'K2');
    const whenAnswered = await readQuestion(address);

    expect(whileReporting).toMatchObject({ answer: { text: 'Folders.', state: 'working' } });
    expect(whileAsking).toMatchObject({ question: { id: 'second', text: 'Which sound?' } });
    expect(whenAnswered).toMatchObject({ answer: { text: 'K2', state: 'undeliveredWhileBusy' } });
  });

  it('lists the request of a stream while a message waits for the stream', async () => {
    const { harness, address } = await startWithQuestion([
      writeByStream('first', 'Connect your phone.'),
    ]);
    withProgressStore(harness.databasePath, database =>
      addStreamMessage(database, 38, 'The newest main conflicts.')
    );
    const whileIdle = await readQuestion(address);
    await changeFakeSession(harness, SESSION, { status: 'busy' });

    const whileBusy = await readQuestion(address);

    expect(whileIdle).toMatchObject({ replies: [{ text: 'Connect your phone.' }] });
    expect(whileBusy).toMatchObject({ replies: [{ text: 'Connect your phone.' }] });
  });

  it('stops a background program that runs 10 minutes after the last message, to give a text', async () => {
    const elevenMinutesAgo = minutesFromNow(-11);
    const { harness, address } = await startWithQuestion([
      writeByStream('first', 'Connect your phone.', elevenMinutesAgo),
    ]);
    await changeFakeSession(harness, SESSION, { status: 'busy' });
    await sendAnswer(address, 'Connect your phone.', 'It is connected.');

    const lines = await checkStreams(harness);

    expect(lines).toEqual(['Stream 1: woken with an answer from the developer']);
    expect(await listClaudeCalls(harness, 'stop')).toHaveLength(1);
    const message = await readLastMessage(harness);
    expect(message).toContain('This is their answer:\n\nIt is connected.\n\n');
    expect(message).toMatch(
      /\n\nThis message stopped your programs that still ran in the background/
    );
  });
});
