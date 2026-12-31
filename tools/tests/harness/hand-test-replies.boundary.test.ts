import { describe, expect, it } from 'vitest';

import { writeConflictMessage } from '../../harness/hand-tests/hand-test-message.domain';
import { readLastMessage } from '../_fixtures/harness/github';
import {
  markCase,
  openPage,
  publishText,
  readPageList,
  requireHandTest,
  startWithOpenPullRequest,
  submitTest,
  TWO_CASES,
} from '../_fixtures/harness/hand-tests';
import { changeFakeSession } from '../_fixtures/harness/harness';
import {
  addToTranscript,
  deliverText,
  markRead,
  readQuestion,
  startWithAnswer,
  startWithQuestion,
  waitForDeveloper,
  writeByDeveloper,
  writeByStream,
  writeCheckEnd,
  writeWorkNote,
} from '../_fixtures/harness/transcripts';

const SESSION = '#38 Scan folders';
const WORKING = { state: 'working', status: 'busy' };
const PULL_URL = 'https://github.com/o/r/pull/801';

describe('the replies of a stream on the hand test page', () => {
  it('stay below the text of the developer while a hand test waits', async () => {
    const { harness, address } = await startWithAnswer('Can I end it early?');
    await publishText(harness, TWO_CASES, { needsApp: false });

    await waitForDeveloper(harness, [writeByStream('reply', 'Not yet. I filed #1002.')]);

    const { questions, tests } = await readPageList(address);
    expect(questions).toMatchObject([
      {
        answer: { text: 'Can I end it early?', state: 'replied' },
        replies: [{ text: 'Not yet. I filed #1002.' }],
      },
    ]);
    expect(tests).toMatchObject([{ ticketNumber: 38, isWaiting: true }]);
  });

  it('start with the first and the newest note, until the stream ends its turn', async () => {
    const { harness, address } = await startWithAnswer('Should Skip be there too?');
    await changeFakeSession(harness, SESSION, WORKING);
    await addToTranscript(harness, [
      writeWorkNote('one', 'Yes, Skip belongs there.'),
      writeWorkNote('two', 'I draw it now.'),
      writeWorkNote('three', 'I save the drawing.'),
    ]);

    const whileWorking = await readQuestion(address);
    await addToTranscript(harness, [writeByStream('reply', 'Skip is there.'), writeCheckEnd()]);
    const whenReplied = await readQuestion(address);

    expect(whileWorking).toMatchObject({
      answer: { state: 'working' },
      workNotes: ['Yes, Skip belongs there.', 'I save the drawing.'],
      replies: [],
    });
    expect(whenReplied).toMatchObject({
      answer: { state: 'repliedWhileWorking' },
      workNotes: [],
      replies: [{ text: 'Skip is there.' }],
    });
  });

  it('leave the page when the developer has read them, and an open question stays', async () => {
    const { harness, address } = await startWithQuestion([
      writeByStream('reply', 'It has no date.', '2026-01-02T08:00:00.000Z'),
      writeByStream('ask', 'Which one?', '2026-01-02T08:05:00.000Z'),
      writeByStream('report', 'Every check passed.', '2026-01-02T08:10:00.000Z'),
    ]);
    const before = await readQuestion(address);

    const status = await markRead(address, '2026-01-02T08:10:00.000Z');
    const whenRead = await readQuestion(address);
    await addToTranscript(harness, [writeByStream('later', 'The conflict is solved.')]);
    const withLaterReply = await readQuestion(address);

    expect(status).toBe(200);
    expect(before).toMatchObject({ replies: [{ id: 'report' }], otherMessages: [{ id: 'reply' }] });
    expect(whenRead).toMatchObject({ question: { id: 'ask' }, replies: [] });
    expect(withLaterReply).toMatchObject({ question: { id: 'ask' }, replies: [{ id: 'later' }] });
  });

  it('take the ticket off the list when the developer has read the last one', async () => {
    const { address } = await startWithQuestion([
      writeByStream('report', 'Every check passed.', '2026-01-02T08:10:00.000Z'),
    ]);

    await markRead(address, '2026-01-02T08:10:00.000Z');

    expect(await readQuestion(address)).toBeUndefined();
  });

  it('refuse to be read until something that is not a time', async () => {
    const { address } = await startWithQuestion([writeByStream('report', 'Done.')]);

    const statuses = [await markRead(address, 'zzz'), await markRead(address, undefined)];

    expect(statuses).toEqual([400, 400]);
    expect(await readQuestion(address)).toMatchObject({ replies: [{ id: 'report' }] });
  });

  it('answer the notes of a hand test beside the pull request that waits for its merge', async () => {
    const { harness, address } = await startWithOpenPullRequest(PULL_URL);
    await publishText(harness, TWO_CASES);
    const notes = 'Why any day?';
    await markCase(address, requireHandTest(harness), { number: 1, result: 'passed', notes });
    await submitTest(address, requireHandTest(harness));
    await deliverText(harness);
    const reply = 'The task has no due date.\n\nCan you merge pull request #801?';

    await waitForDeveloper(harness, [writeByStream('reply', reply)]);

    const { pullRequests, questions } = await readPageList(await openPage(harness));
    expect(pullRequests).toMatchObject([{ number: 801 }]);
    expect(questions).toMatchObject([
      { answer: { text: '1. Scan a folder\n   Note: Why any day?' }, replies: [{ text: reply }] },
    ]);
    expect(questions[0]).not.toHaveProperty('question');
  });

  it('hold no progress of the stream, which stands apart from the question', async () => {
    const { harness, address } = await startWithAnswer('Make it work like a view.');

    await waitForDeveloper(harness, [
      writeByStream('ask', 'It does now. Is two seconds too long?', '2126-01-02T08:00:00.000Z'),
      writeByStream('wait', 'You can wait. A check runs.', '2126-01-02T08:01:00.000Z'),
      writeByDeveloper(writeConflictMessage(38)),
      writeByStream('solved', 'The conflict is solved.', '2126-01-02T08:02:00.000Z'),
    ]);

    expect(await readQuestion(address)).toMatchObject({
      question: { id: 'ask' },
      replies: [],
      otherMessages: [{ id: 'wait' }, { id: 'solved' }],
    });
  });

  it('show the first one after the text of the developer, also when it only says to wait', async () => {
    const { harness, address } = await startWithAnswer('Where is the file?');

    await waitForDeveloper(harness, [writeByStream('wait', 'You can wait. I look for it.')]);

    expect(await readQuestion(address)).toMatchObject({
      replies: [{ id: 'wait' }],
      otherMessages: [],
    });
  });

  it('hold only the newer one of two messages that say the same', async () => {
    const { harness, address } = await startWithAnswer('The sounds overlap.');
    const old = 'They wait now.\n\nIs the pause too long?';
    const again = 'They wait now.\n\nEvery check passed.\n\nIs the pause too long?';

    await waitForDeveloper(harness, [
      writeByStream('old', old, '2126-01-02T08:00:00.000Z'),
      writeByStream('new', again, '2126-01-02T08:01:00.000Z'),
    ]);

    expect(await readQuestion(address)).toMatchObject({
      question: { id: 'new' },
      replies: [],
      otherMessages: [{ id: 'old' }],
    });
  });

  it('leave out a message that only asks for the hand test, because the test has its own row', async () => {
    const { address } = await startWithQuestion([
      writeByStream('test', 'Please test #38: https://example.com/#38'),
    ]);

    expect(await readQuestion(address)).toBeUndefined();
  });
});

describe('the message that gives a stream the text of the developer', () => {
  it('tells the stream to answer each question, to place its pictures, and how to take a question back', async () => {
    const { harness } = await startWithAnswer('Which file is that?');

    const message = await readLastMessage(harness);

    expect(message).toContain('This is their answer:\n\nWhich file is that?\n\n');
    expect(message).toContain('- Answer each question of the developer first');
    expect(message).toContain('![What you see](file-name.png)');
    expect(message).toContain('"I take my question back."');
  });
});
