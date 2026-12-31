import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { checkStreams } from '../../harness/stream-check';
import { readPageList, sendToPage } from '../_fixtures/harness/hand-tests';
import { changeFakeSession, listClaudeCalls } from '../_fixtures/harness/harness';
import {
  addToTranscript,
  readQuestion,
  sendAnswer,
  startWithQuestion,
  waitForDeveloper,
  writeByDeveloper,
  writeByStream,
  writeRejection,
  writeSentFile,
} from '../_fixtures/harness/transcripts';

const SESSION = '#38 Scan folders';
const PNG = Buffer.from('89504e470d0a1a0a0000000d', 'hex');

describe('the questions of the streams on the hand test page', () => {
  it('lists the whole question of a ticket without a hand test, only while its stream waits', async () => {
    const { harness, address } = await startWithQuestion([
      writeByStream('old', 'An older message.'),
      writeByDeveloper('Plan the ticket.'),
      writeByStream('early', 'The research is done.'),
      { ...writeByStream('helper', 'A text of a subagent.'), isSidechain: true },
      { type: 'user', message: { content: 'A tool result with "end_turn" in it.' } },
      writeByStream('newest', 'Which one?\n\n- A. Folders\n- B. Files'),
    ]);

    const whileWaiting = await readPageList(address);
    await addToTranscript(harness, [{ type: 'user', message: { content: 'A finished task.' } }]);
    await changeFakeSession(harness, SESSION, { state: 'working', status: 'busy' });
    const whileWorking = await readPageList(address);

    expect(whileWaiting).toMatchObject({
      pullRequests: [],
      questions: [
        {
          ticketNumber: 38,
          title: 'Scan folders',
          question: {
            id: 'newest',
            text: 'Which one?\n\n- A. Folders\n- B. Files',
            earlier: ['The research is done.'],
            pictures: [],
          },
        },
      ],
      tests: [],
    });
    expect(whileWorking).toEqual({ pullRequests: [], questions: [], tests: [] });
  });

  it('gives the text to the stream as a message, then lists the reply in the same place', async () => {
    const { harness, address } = await startWithQuestion([
      writeByDeveloper('Plan the ticket.'),
      writeByStream('first', 'Which one?'),
    ]);

    const status = await sendAnswer(address, 'first', '  Show me three designs.\n');
    const whenSent = await readQuestion(address);
    const lines = await checkStreams(harness);
    const whenDelivered = await readQuestion(address);
    const wake = (await listClaudeCalls(harness, '--bg')).at(-1);
    await waitForDeveloper(harness, [
      writeByDeveloper(wake?.at(-1) ?? ''),
      writeByStream('second', 'Here are three designs.'),
    ]);
    const whenReplied = await readQuestion(address);

    const text = 'Show me three designs.';
    expect(status).toBe(200);
    expect(whenSent).toMatchObject({ answer: { text, state: 'undelivered' } });
    expect(whenSent).not.toHaveProperty('question');
    expect(lines).toEqual(['Stream 1: woken with an answer from the developer']);
    expect(wake?.at(-1)).toContain(`that starts with:\n\n> Which one?\n\n`);
    expect(wake?.at(-1)).toContain(`This is their answer:\n\n${text}`);
    expect(whenDelivered).toMatchObject({ answer: { text, state: 'working' } });
    expect(whenReplied).toMatchObject({ question: { id: 'second', earlier: [] } });
    expect(whenReplied).not.toHaveProperty('answer');
  });

  it('never interrupts the background work of a stream to give it a text', async () => {
    const { harness, address } = await startWithQuestion([writeByStream('first', 'Which one?')]);
    await changeFakeSession(harness, SESSION, { status: 'busy' });
    await sendAnswer(address, 'first', 'Folders.');

    const linesWhileBusy = await checkStreams(harness);
    const whileBusy = await readQuestion(address);
    await changeFakeSession(harness, SESSION, { status: 'idle' });
    const linesWhenIdle = await checkStreams(harness);

    expect(linesWhileBusy).toEqual([]);
    expect(whileBusy).toMatchObject({ answer: { state: 'undeliveredWhileBusy' } });
    expect(linesWhenIdle).toEqual(['Stream 1: woken with an answer from the developer']);
  });

  it('refuses a text for an older question, a second text, an empty text, and another website', async () => {
    const { harness, address } = await startWithQuestion([writeByStream('first', 'Which one?')]);
    const body = JSON.stringify({ questionId: 'second', text: 'Folders.' });
    await addToTranscript(harness, [writeByStream('second', 'Or none?')]);

    const older = await sendAnswer(address, 'first', 'Folders.');
    const empty = await sendAnswer(address, 'second', '  ');
    const foreign = await sendToPage(address, '/api/questions/38/answer', {
      method: 'POST',
      body,
      origin: 'https://example.com',
    });
    const listed = await readQuestion(address);
    const first = await sendAnswer(address, 'second', 'Folders.');
    const second = await sendAnswer(address, 'second', 'Files.');

    expect([older, empty, foreign.status]).toEqual([409, 400, 403]);
    expect(listed).toMatchObject({ question: { id: 'second' } });
    expect([first, second]).toEqual([200, 409]);
    expect(await readQuestion(address)).toMatchObject({ answer: { text: 'Folders.' } });
  });

  it('never shows a message that the plain language check sent back', async () => {
    const { address } = await startWithQuestion([
      writeByDeveloper('Plan the ticket.'),
      writeByStream('early', 'The research is done.'),
      writeByStream('unclear', 'The run of a routine opens to its tasks. Correct?'),
      ...writeRejection('This message is not in plain language.'),
      writeByStream('clear', 'When you open a routine, you see its tasks. Correct?'),
    ]);

    const listed = await readQuestion(address);

    expect(listed).toMatchObject({
      question: { id: 'clear', earlier: ['The research is done.'] },
    });
  });

  it('shows the pictures of the listed question, and no other file', async () => {
    const { harness, address } = await startWithQuestion([]);
    const picturePath = join(harness.repositoryFolder, 'design.png');
    const textPath = join(harness.repositoryFolder, 'notes.txt');
    await writeFile(picturePath, PNG);
    await writeFile(textPath, 'Private notes');
    await addToTranscript(harness, [
      writeSentFile('old-picture', picturePath, 'An older design'),
      writeByDeveloper('Show me designs.'),
      writeSentFile('new-picture', picturePath, 'The new design'),
      writeSentFile('not-a-picture', textPath, 'Notes'),
      writeByStream('first', 'Which one?'),
    ]);

    const listed = await readQuestion(address);
    const picture = await fetch(`${address}/questions/38/pictures/new-picture`);
    const older = await fetch(`${address}/questions/38/pictures/old-picture`);
    const notPicture = await fetch(`${address}/questions/38/pictures/not-a-picture`);

    expect(listed?.question?.pictures[0]).toEqual({
      address: '/questions/38/pictures/new-picture',
      caption: 'The new design',
    });
    expect(picture.headers.get('content-type')).toBe('image/png');
    expect(Buffer.from(await picture.arrayBuffer())).toEqual(PNG);
    expect([older.status, notPicture.status]).toEqual([404, 404]);
  });

  it('finds the start of a conversation that is several megabytes long', async () => {
    const toolResult = { type: 'user', message: { content: 'x'.repeat(500_000) } };
    const { address } = await startWithQuestion([
      writeByDeveloper('Plan the ticket.'),
      writeByStream('early', 'The research is done.'),
      ...Array.from({ length: 6 }, () => toolResult),
      writeByStream('newest', 'Which one?'),
    ]);

    const listed = await readQuestion(address);

    expect(listed).toMatchObject({
      question: { id: 'newest', earlier: ['The research is done.'] },
    });
  });

  it('does not show a short answer again when a later message contains it', async () => {
    const { harness, address } = await startWithQuestion([writeByStream('first', 'A or B?')]);
    await sendAnswer(address, 'first', 'A');
    await checkStreams(harness);
    const wake = (await listClaudeCalls(harness, '--bg')).at(-1);
    await addToTranscript(harness, [
      writeByDeveloper(wake?.at(-1) ?? ''),
      writeByStream('second', 'A it is.'),
      writeByDeveloper('All test cases passed.'),
    ]);

    const whileWorkingOnResults = await readQuestion(address);

    expect(whileWorkingOnResults).toBeUndefined();
  });

  it('opens the box again when the stream stops with an error instead of a reply', async () => {
    const { harness, address } = await startWithQuestion([writeByStream('first', 'A or B?')]);
    await sendAnswer(address, 'first', 'A');
    await checkStreams(harness);
    const wake = (await listClaudeCalls(harness, '--bg')).at(-1);
    const { message } = writeByStream('error', 'API Error: Overloaded');
    const stopped = { ...(message as object), stop_reason: 'stop_sequence' };
    await waitForDeveloper(harness, [
      writeByDeveloper(wake?.at(-1) ?? ''),
      { type: 'assistant', message: stopped },
    ]);

    const listed = await readQuestion(address);

    expect(listed).toMatchObject({ question: { text: 'API Error: Overloaded' } });
  });
});
