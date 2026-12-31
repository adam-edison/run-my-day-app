import { describe, expect, it } from 'vitest';

import { tellStream } from '../../harness/hand-tests/hand-test-changes';
import { writeConflictMessage } from '../../harness/hand-tests/hand-test-message.domain';
import { checkStreams } from '../../harness/stream-check';
import {
  markCase,
  publishText,
  requireHandTest,
  submitTest,
  TWO_CASES,
} from '../_fixtures/harness/hand-tests';
import { changeFakeSession, listClaudeCalls } from '../_fixtures/harness/harness';
import {
  addToTranscript,
  readQuestion,
  startWithQuestion,
  writeByDeveloper,
  writeByStream,
  writeCheckEnd,
  writeRejection,
} from '../_fixtures/harness/transcripts';

const SESSION = '#38 Scan folders';
const WORKING = { state: 'working', status: 'busy' };
const TOOL_RESULT = { type: 'user', message: { content: 'A finished task.' } };

describe('a question that the developer has not answered', () => {
  it('stays on the page while its stream works again, and so does a report', async () => {
    const asking = await startWithQuestion([writeByStream('ask', 'Which one?'), writeCheckEnd()]);
    const reporting = await startWithQuestion([writeByStream('tell', 'Done.'), writeCheckEnd()]);

    await addToTranscript(asking.harness, [TOOL_RESULT]);
    await changeFakeSession(asking.harness, SESSION, WORKING);
    await addToTranscript(reporting.harness, [TOOL_RESULT]);
    await changeFakeSession(reporting.harness, SESSION, WORKING);

    expect(await readQuestion(asking.address)).toMatchObject({ question: { id: 'ask' } });
    expect(await readQuestion(reporting.address)).toMatchObject({ replies: [{ id: 'tell' }] });
  });

  it('stays below a later report', async () => {
    const { address } = await startWithQuestion([
      writeByStream('ask', 'Which one?'),
      writeByStream('tell', 'Every check passed.'),
    ]);

    const listed = await readQuestion(address);

    expect(listed).toMatchObject({
      question: { id: 'ask' },
      replies: [{ id: 'tell', text: 'Every check passed.' }],
    });
  });

  it('stays while the harness tells the stream about a conflict, and after that', async () => {
    const { harness, address } = await startWithQuestion([
      writeByStream('ask', 'Which one?'),
      writeCheckEnd(),
    ]);
    tellStream(harness, 38, writeConflictMessage(38));

    const beforeDelivery = await readQuestion(address);
    await checkStreams(harness);
    const wake = (await listClaudeCalls(harness, '--bg')).at(-1);
    await addToTranscript(harness, [writeByDeveloper(wake?.at(-1) ?? '')]);
    const whileSolving = await readQuestion(address);
    await addToTranscript(harness, [writeByStream('tell', 'The conflict is solved.')]);
    const whenSolved = await readQuestion(address);

    expect(wake?.at(-1)).toContain('The newest main conflicts with the branch of #38');
    expect(beforeDelivery).toMatchObject({ question: { id: 'ask' } });
    expect(whileSolving).toMatchObject({ question: { id: 'ask' } });
    expect(whenSolved).toMatchObject({ question: { id: 'ask' } });
  });

  it('leaves the page when the stream takes it back, and what the stream wrote stays', async () => {
    const { harness, address } = await startWithQuestion([
      writeByStream('ask', 'Can you merge pull request #965?'),
      writeCheckEnd(),
    ]);
    const beforehand = await readQuestion(address);

    await addToTranscript(harness, [
      writeByStream('back', 'I take my question back. The checks run again.'),
    ]);
    const whenTakenBack = await readQuestion(address);
    await addToTranscript(harness, [writeByStream('again', 'Can you merge it now?')]);
    const whenAskedAgain = await readQuestion(address);

    expect(beforehand).toMatchObject({ question: { id: 'ask' } });
    expect(whenTakenBack).toMatchObject({ replies: [{ id: 'ask' }, { id: 'back' }] });
    expect(whenTakenBack).not.toHaveProperty('question');
    expect(whenAskedAgain).toMatchObject({ question: { id: 'again' } });
  });

  it('leaves the page when the developer writes in the chat of the stream', async () => {
    const { harness, address } = await startWithQuestion([
      writeByStream('ask', 'Which one?'),
      writeCheckEnd(),
    ]);

    await addToTranscript(harness, [writeByDeveloper('Folders.')]);
    await changeFakeSession(harness, SESSION, WORKING);

    expect(await readQuestion(address)).toBeUndefined();
  });

  it('leaves the page when the developer sends the results of the hand test', async () => {
    const { harness, address } = await startWithQuestion([
      writeByStream('ask', 'Is one of these assumptions wrong?'),
    ]);
    await publishText(harness, TWO_CASES, { needsApp: false });
    const beforeResults = await readQuestion(address);

    await markCase(address, requireHandTest(harness), { number: 1, result: 'passed' });
    await submitTest(address, requireHandTest(harness));

    expect(beforeResults).toMatchObject({ question: { id: 'ask' } });
    expect(await readQuestion(address)).toBeUndefined();
  });

  it('comes on the page only after the plain language check has read it', async () => {
    const { harness, address } = await startWithQuestion([]);
    await changeFakeSession(harness, SESSION, WORKING);

    await addToTranscript(harness, [writeByStream('unclear', 'The run opens to it?')]);
    const whileChecking = await readQuestion(address);
    await addToTranscript(harness, writeRejection('This message is not in plain language.'));
    const whenSentBack = await readQuestion(address);
    await addToTranscript(harness, [writeByStream('clear', 'Which one?'), writeCheckEnd()]);
    const whenAccepted = await readQuestion(address);

    expect(whileChecking).toBeUndefined();
    expect(whenSentBack).toBeUndefined();
    expect(whenAccepted).toMatchObject({ question: { id: 'clear' }, replies: [] });
  });
});
