import { describe, expect, it } from 'vitest';

import { withProgressStore } from '../../harness/progress-store';
import { startBuild } from '../../harness/start-build';
import { checkStreams } from '../../harness/stream-check';
import { listStreams } from '../../harness/stream-status';
import { makeIssue } from '../_fixtures/github/answers';
import { makeGitHubPull, readLastMessage } from '../_fixtures/harness/github';
import { answerGitHub, changeFakeSession } from '../_fixtures/harness/harness';
import { startIdleTickets } from '../_fixtures/harness/started-harness';

const PULL_URL = 'https://github.com/o/r/pull/801';
const IDLE = { state: 'done', startedAt: 0 };

describe('starting to build a ticket', { timeout: 15_000 }, () => {
  it('starts at once when the ticket that is built is in another area', async () => {
    const harness = await startIdleTickets({ 38: ['area: run'], 41: ['area: music'] });
    await startBuild(harness, '41');

    const text = await startBuild(harness, '#38');

    expect(text).toBe('#38 can be built now.');
  });

  it('starts at once when the other ticket in the same area is only planned', async () => {
    const harness = await startIdleTickets({ 38: ['area: run'], 41: ['area: run'] });

    const text = await startBuild(harness, '41');

    expect(text).toBe('#41 can be built now.');
  });

  it('waits for the ticket that is built in the same area, and says so in the status', async () => {
    const harness = await startIdleTickets({ 38: ['area: run'], 41: ['area: run', 'area: music'] });
    await startBuild(harness, '38');

    const text = await startBuild(harness, '41');

    expect(text).toBe(
      'Do not build #41 yet. These open tickets change the same area: #38.\n' +
        'The harness wakes this chat when you can build. Until then, change no code.'
    );
    expect(await listStreams(harness)).toContain(
      '#41 Ticket 41. Its plan is ready, and it waits for #38 in the same area'
    );
  });

  it('can continue to build a ticket after another ticket started to wait for it', async () => {
    const harness = await startIdleTickets({ 38: ['area: run'], 41: ['area: run'] });
    await startBuild(harness, '38');
    await startBuild(harness, '41');

    const text = await startBuild(harness, '38');

    expect(text).toBe('#38 can be built now.');
  });

  it('wakes the waiting stream once, after the ticket before it is finished', async () => {
    const harness = await startIdleTickets({ 38: ['area: run'], 41: ['area: run'] });
    await startBuild(harness, '38');
    await startBuild(harness, '41');
    const linesBefore = await checkStreams(harness);
    answerGitHub(harness, { 'issues/38': makeIssue(38, { state: 'closed' }) });
    await checkStreams(harness);

    const lines = await checkStreams(harness);
    const message = await readLastMessage(harness);
    await changeFakeSession(harness, '#41 Ticket 41', IDLE);
    const linesAfter = await checkStreams(harness);

    expect(linesBefore).toEqual([]);
    expect(lines).toEqual(['Stream 2: woken with a harness message']);
    expect(message).toContain('#41 can be built now.');
    expect(linesAfter).toEqual([]);
    expect(await listStreams(harness)).toContain('#41 Ticket 41. It waits for you');
  });

  it('waits for a ticket in the same area that asked first and waits too', async () => {
    const harness = await startIdleTickets({
      38: ['area: run'],
      41: ['area: run', 'area: music'],
      43: ['area: music'],
    });
    await startBuild(harness, '38');
    await startBuild(harness, '41');

    const text = await startBuild(harness, '43');

    expect(text).toContain('These open tickets change the same area: #41.');
  });

  it('waits for a ticket without an area label, because it can change any area', async () => {
    const harness = await startIdleTickets({ 38: ['bug'], 41: ['area: run'] });
    await startBuild(harness, '38');

    const text = await startBuild(harness, '41');

    expect(text).toContain('These open tickets change the same area: #38.');
  });

  it('waits for a ticket with an open pull request, even when that ticket never asked', async () => {
    const harness = await startIdleTickets({ 38: ['area: run'], 41: ['area: run'] });
    answerGitHub(harness, { pulls: [makeGitHubPull(PULL_URL)] });
    await checkStreams(harness);

    const text = await startBuild(harness, '41');

    expect(text).toContain('These open tickets change the same area: #38.');
  });

  it('waits for a ticket that a stream took before the harness saved who builds', async () => {
    const harness = await startIdleTickets({ 38: ['area: run'], 41: ['area: run'] });
    withProgressStore(harness.databasePath, database => database.exec('DELETE FROM ticket_builds'));

    const text = await startBuild(harness, '41');
    const olderText = await startBuild(harness, '38');

    expect(text).toContain('These open tickets change the same area: #38.');
    expect(olderText).toBe('#38 can be built now.');
  });

  it('starts at once for a ticket that no stream holds', async () => {
    const harness = await startIdleTickets({ 38: ['area: run'] });
    await startBuild(harness, '38');

    const text = await startBuild(harness, '99');

    expect(text).toBe('#99 can be built now.');
  });
});
