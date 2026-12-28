import { describe, expect, it } from 'vitest';

import { isReadyToTest, type AppState } from '../../harness/hand-tests/hand-test.domain';
import { changeApp, tellProblem } from '../../harness/hand-tests/hand-test-changes';
import { HarnessError } from '../../harness/harness.error';
import { checkStreams } from '../../harness/stream-check';
import {
  publishText,
  readPageList,
  requireHandTest,
  TWO_CASES,
} from '../_fixtures/harness/hand-tests';
import { makeIssue } from '../_fixtures/github/answers';
import { answerGitHub, listClaudeCalls } from '../_fixtures/harness/harness';
import {
  addToTranscript,
  startWithQuestion,
  waitForDeveloper,
  writeByDeveloper,
  writeByStream,
} from '../_fixtures/harness/transcripts';

describe('the hand tests that the developer can do right now', () => {
  it('include a test with an app only while its app is ready, and a test without an app always', async () => {
    const { harness } = await startWithQuestion([]);
    const states: AppState[] = ['starting', 'updating', 'failed', 'fixing', 'ready'];
    await publishText(harness, TWO_CASES);

    const withApp = states.filter(state => {
      changeApp(harness, 38, { state });
      return isReadyToTest(requireHandTest(harness));
    });
    await publishText(harness, TWO_CASES, { needsApp: false });
    const withoutApp = states.filter(state => {
      changeApp(harness, 38, { state });
      return isReadyToTest(requireHandTest(harness));
    });

    expect(withApp).toEqual(['ready']);
    expect(withoutApp).toEqual(states);
  });

  it('keeps a hand test that is ready in its own row, next to a question of its stream', async () => {
    const { harness, address } = await startWithQuestion([
      writeByStream('report', 'The hand test is ready.'),
    ]);
    await publishText(harness, TWO_CASES, { needsApp: false });

    const withReport = await readPageList(address);
    await addToTranscript(harness, [writeByStream('question', 'Is the title right?')]);
    const withQuestion = await readPageList(address);

    expect(withReport).toMatchObject({ questions: [], tests: [{ ticketNumber: 38 }] });
    expect(withQuestion).toMatchObject({
      questions: [{ question: { id: 'question' } }],
      tests: [{ ticketNumber: 38 }],
    });
  });

  it('lists a hand test in repair with the questions only once its stream asks about the problem', async () => {
    const { harness, address } = await startWithQuestion([
      writeByStream('first', 'Is the hand test clear?'),
    ]);
    await publishText(harness, TWO_CASES);
    changeApp(harness, 38, { state: 'fixing' });
    tellProblem(harness, 38, new HarnessError('The checks did not pass.'));

    const whileUndelivered = await readPageList(address);
    await checkStreams(harness);
    const whileWorking = await readPageList(address);
    const wake = (await listClaudeCalls(harness, '--bg')).at(-1);
    await waitForDeveloper(harness, [
      writeByDeveloper(wake?.at(-1) ?? ''),
      writeByStream('second', 'Should I remove the check?'),
    ]);
    const whenAsked = await readPageList(address);

    const inRepair = { questions: [], tests: [{ ticketNumber: 38, app: { state: 'fixing' } }] };
    expect(whileUndelivered).toMatchObject(inRepair);
    expect(whileWorking).toMatchObject(inRepair);
    expect(whenAsked).toMatchObject({
      questions: [{ question: { id: 'second' }, test: { ticketNumber: 38 } }],
      tests: [],
    });
  });

  it('stop at the end of the ticket, while a last question of its stream stays on the page', async () => {
    const { harness, address } = await startWithQuestion([
      writeByStream('report', 'The ticket is finished.'),
    ]);
    await publishText(harness, TWO_CASES);
    answerGitHub(harness, { 'issues/38': makeIssue(38, { state: 'closed' }) });
    await checkStreams(harness);
    await waitForDeveloper(harness, []);

    const withReport = await readPageList(address);
    await addToTranscript(harness, [writeByStream('question', 'Should I keep the notes?')]);
    const withQuestion = await readPageList(address);

    expect(withReport).toMatchObject({ questions: [], tests: [] });
    expect(withQuestion).toMatchObject({
      questions: [{ question: { id: 'question' } }],
      tests: [],
    });
  });
});
