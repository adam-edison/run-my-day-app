import { describe, expect, it } from 'vitest';

import { checkStreams } from '../../harness/stream-check';
import {
  markCase,
  openPage,
  publishText,
  readListedTest,
  readProgress,
  requireHandTest,
  startWithTicketBranch,
  submitTest,
  TWO_CASES,
} from '../_fixtures/harness/hand-tests';
import {
  changeFakeSession,
  disconnectFromPhone,
  findFakeSession,
  removeFakeSession,
} from '../_fixtures/harness/harness';

const SESSION = '#38 Scan folders';

describe('what the list says about a hand test', () => {
  it('follows submitted results from a busy stream to its answer', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES);
    const address = await openPage(harness);
    const beforeSubmission = await readProgress(address);
    await markCase(address, requireHandTest(harness), { number: 1, result: 'failed' });
    await submitTest(address, requireHandTest(harness));

    const afterSubmission = await readProgress(address);
    await changeFakeSession(harness, SESSION, { state: 'working' });
    const whileBusy = await readProgress(address);
    await changeFakeSession(harness, SESSION, { state: 'done' });
    await checkStreams(harness);
    await changeFakeSession(harness, SESSION, { state: 'working' });
    const whileWorking = await readProgress(address);
    await changeFakeSession(harness, SESSION, { state: 'done' });
    const afterAnswer = await readProgress(address);

    expect(beforeSubmission).toBeUndefined();
    expect(afterSubmission).toBe('undelivered');
    expect(whileBusy).toBe('undeliveredWhileBusy');
    expect(whileWorking).toBe('working');
    expect(afterAnswer).toBe('answered');
  });

  it('gives the address of the chat before and after the submission, while the session is connected', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES);
    const address = await openPage(harness);
    await markCase(address, requireHandTest(harness), { number: 1, result: 'passed' });
    const beforeSubmission = await readListedTest(address);
    await submitTest(address, requireHandTest(harness));
    const { id } = await findFakeSession(harness, SESSION);

    const afterSubmission = await readListedTest(address);
    await disconnectFromPhone(harness, SESSION);
    const whileDisconnected = await readListedTest(address);

    expect(beforeSubmission.chatAddress).toBe(`https://claude.ai/code/session_${id}`);
    expect(afterSubmission.chatAddress).toBe(`https://claude.ai/code/session_${id}`);
    expect(whileDisconnected.chatAddress).toBeUndefined();
  });

  it('says nothing about the stream when its session is gone or cannot be read', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES);
    const address = await openPage(harness);
    await markCase(address, requireHandTest(harness), { number: 1, result: 'passed' });
    await submitTest(address, requireHandTest(harness));
    await checkStreams(harness);
    const unreadable = { ...harness, claude: { ...harness.claude, path: 'false' } };

    const withoutList = await readProgress(await openPage(unreadable));
    await removeFakeSession(harness, SESSION);
    const withoutSession = await readProgress(address);

    expect(withoutList).toBeUndefined();
    expect(withoutSession).toBeUndefined();
  });
});
