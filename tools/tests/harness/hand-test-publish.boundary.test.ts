import { describe, expect, it } from 'vitest';

import { publishHandTest } from '../../harness/hand-tests/publish-hand-test';
import { freeStreamByNumber } from '../../harness/harness';
import { withProgressStore } from '../../harness/progress-store';
import {
  findHandTest,
  markCase,
  openPage,
  publishText,
  requireHandTest,
  startWithTicketBranch,
  submitTest,
  TWO_CASES,
} from '../_fixtures/harness/hand-tests';
import { answerGitHub } from '../_fixtures/harness/harness';

const OPTIONS = { needsApp: true, casesToRepeat: [] };

describe('putting a hand test on the page', () => {
  it('gives the address of the test', async () => {
    const { harness } = await startWithTicketBranch();

    const result = await publishText(harness, TWO_CASES);

    expect(result).toBe(
      'The hand test of #38 waits for the developer at https://mini.example.ts.net:4142/#38'
    );
    expect(requireHandTest(harness).isWaiting).toBe(true);
  });

  it('shows the setup of a test that was saved as a paragraph as steps', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES);
    const saved = JSON.stringify({
      title: 'Scan folders',
      preconditions: 'Use a small window. Sign in as test@example.com.\n- Add a folder.',
      cases: [{ title: 'Scan', steps: [{ text: 'Scan it.' }], expected: ['Its songs show.'] }],
    });
    withProgressStore(harness.databasePath, database =>
      database.prepare('UPDATE hand_test_revisions SET content = ?').run(saved)
    );

    const { setup } = requireHandTest(harness);

    expect(setup).toEqual([
      { text: 'Use a small window.' },
      { text: 'Sign in as test@example.com.' },
      { text: 'Add a folder.' },
    ]);
  });

  it('refuses a ticket with no hand test', async () => {
    const { harness, folder } = await startWithTicketBranch();
    const body = '# Working comment\n\n## Answers\n\n- One.\n\n<!-- run-my-day-harness -->';
    const comment = { user: { login: 'developer' }, body, created_at: '2026-01-02T00:00:00Z' };
    answerGitHub(harness, { 'issues/38/comments': [comment] });

    const publishing = publishHandTest(harness, folder, OPTIONS);

    await expect(publishing).rejects.toThrow(
      'The working comment of #38 has no section "Hand test"'
    );
  });

  it('names what is wrong with the test, and keeps it off the page', async () => {
    const { harness } = await startWithTicketBranch();
    const text = TWO_CASES.replace('- Its songs show.\n', '');

    const publishing = publishText(harness, text);

    await expect(publishing).rejects.toThrow(
      'The hand test of #38 is not on the page yet. Correct it first:\n' +
        'Case 1 has no expected results.'
    );
    expect(findHandTest(harness)).toBeUndefined();
  });

  it('refuses a ticket that no stream holds', async () => {
    const { harness } = await startWithTicketBranch();
    await freeStreamByNumber(harness, '1');

    const publishing = publishText(harness, TWO_CASES);

    await expect(publishing).rejects.toThrow('No stream holds #38');
  });

  it('keeps notes that were not sent yet when it asks for a case again', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES);
    const address = await openPage(harness);
    const handTest = requireHandTest(harness);
    await markCase(address, handTest, { number: 2, result: 'failed' });
    await submitTest(address, handTest);
    await markCase(address, handTest, { number: 2, result: 'failed', notes: 'One more thing' });

    await publishText(harness, TWO_CASES, { casesToRepeat: [2] });

    expect(requireHandTest(harness).cases[1]?.entry).toMatchObject({
      result: null,
      notes: 'One more thing',
      isSent: false,
    });
  });

  it('keeps sent notes as the last notes until newer notes are sent', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES);
    const address = await openPage(harness);
    const handTest = requireHandTest(harness);
    await markCase(address, handTest, { number: 1, result: 'passed', notes: 'Looks good' });
    await markCase(address, handTest, { number: 2, result: 'failed', notes: 'A song stays' });
    await submitTest(address, handTest);

    await publishText(harness, TWO_CASES.replace('Empty the folder.', 'Empty it.'));
    const once = requireHandTest(harness);
    await publishText(harness, TWO_CASES.replace('Empty the folder.', 'Empty that folder.'));
    const twice = requireHandTest(harness);
    await markCase(address, twice, { number: 2, result: 'failed', notes: 'It still stays' });
    await submitTest(address, twice);
    await publishText(harness, TWO_CASES.replace('Empty the folder.', 'Empty that folder.'), {
      casesToRepeat: [2],
    });
    const repeated = requireHandTest(harness);

    expect(once.cases[0]).toMatchObject({ entry: { notes: 'Looks good' }, lastNotes: undefined });
    expect(once.cases[1]).toMatchObject({
      entry: { result: null, notes: '' },
      lastNotes: { notes: 'A song stays' },
    });
    expect(twice.cases[1]?.lastNotes?.notes).toBe('A song stays');
    expect(repeated.cases[1]).toMatchObject({
      entry: { result: null, notes: '' },
      lastNotes: { notes: 'It still stays' },
    });
  });

  it('asks for a case again after a fix, even when its steps did not change', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES);
    const address = await openPage(harness);
    const handTest = requireHandTest(harness);
    await markCase(address, handTest, { number: 1, result: 'passed' });
    await markCase(address, handTest, { number: 2, result: 'failed' });
    await submitTest(address, handTest);

    const unchangedResult = await publishText(harness, TWO_CASES);
    const isWaitingUnchanged = requireHandTest(harness).isWaiting;
    await publishText(harness, TWO_CASES, { casesToRepeat: [2] });

    const { isWaiting, cases } = requireHandTest(harness);
    expect(unchangedResult).toContain('does not wait for the developer');
    expect(unchangedResult).toContain('--again');
    expect(isWaitingUnchanged).toBe(false);
    expect(isWaiting).toBe(true);
    expect(cases.map(({ entry, label }) => [entry.result, label])).toEqual([
      ['passed', undefined],
      [null, 'Test again'],
    ]);
  });
});
