import { describe, expect, it } from 'vitest';

import {
  markCase,
  openPage,
  publishText,
  requireHandTest,
  sendToPage,
  startWithTicketBranch,
  submitTest,
  TWO_CASES,
} from '../_fixtures/harness/hand-tests';

const PNG = Buffer.from('89504e470d0a1a0a00', 'hex');
const REVISED = TWO_CASES.replace('Empty the folder.', 'Empty that folder.');

describe('a hand test page that is open while its steps change', () => {
  it('gives the notes and the screenshot of the changed case to the new steps', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES);
    const address = await openPage(harness);
    const olderTest = requireHandTest(harness);
    await publishText(harness, REVISED);

    await markCase(address, olderTest, { number: 2, result: 'failed', notes: 'A song stays' });
    const picturesPath = `/api/tests/38/cases/${olderTest.cases[1]?.key}/screenshots`;
    const picture = { method: 'POST', body: PNG };
    const { answer } = await sendToPage(address, picturesPath, picture);

    expect(requireHandTest(harness).cases[1]).toMatchObject({
      testCase: { title: 'Empty a folder' },
      entry: { result: null, notes: 'A song stays', screenshots: [answer.fileName] },
    });
  });

  it('turns the notes that it sends into the last notes of the new steps', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES);
    const address = await openPage(harness);
    const olderTest = requireHandTest(harness);
    await publishText(harness, REVISED);
    await markCase(address, olderTest, { number: 2, result: 'failed', notes: 'A song stays' });

    const status = await submitTest(address, olderTest);

    expect(status).toBe(200);
    expect(requireHandTest(harness).cases[1]).toMatchObject({
      entry: { result: null, notes: '' },
      lastNotes: { notes: 'A song stays' },
    });
  });
});

describe('results from the hand test page', () => {
  it('keep the notes from the phone when the computer sends only a result', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES);
    const address = await openPage(harness);
    const path = `/api/tests/38/cases/${requireHandTest(harness).cases[0]?.key}`;

    await sendToPage(address, path, { method: 'PUT', body: '{"notes":"From the phone"}' });
    await sendToPage(address, path, { method: 'PUT', body: '{"result":"passed"}' });

    expect(requireHandTest(harness).cases[0]?.entry).toMatchObject({
      result: 'passed',
      notes: 'From the phone',
    });
  });

  it('stay apart for two test cases with the same title and steps', async () => {
    const { harness } = await startWithTicketBranch();
    const twin =
      '\n### 3. Empty a folder\nSteps:\n1. Empty the folder.\n' + 'Expected:\n- No song shows.';
    await publishText(harness, `${TWO_CASES}${twin}`);
    const address = await openPage(harness);

    await markCase(address, requireHandTest(harness), { number: 3, result: 'failed' });

    expect(requireHandTest(harness).cases.map(({ entry }) => entry.result)).toEqual([
      null,
      null,
      'failed',
    ]);
  });
});
