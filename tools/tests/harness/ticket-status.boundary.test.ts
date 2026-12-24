import { describe, expect, it } from 'vitest';

import { pickTicketForFreeStream } from '../../harness/harness';
import { startHarness } from '../../harness/start-harness';
import { stopHarness } from '../../harness/stop-harness';
import { checkStreams } from '../../harness/stream-check';
import { failStatusChanges } from '../_fixtures/harness/fake-gh';
import { makeMergedGitHubPull, startIdleStreams } from '../_fixtures/harness/github';
import {
  answerGitHub,
  changeBuildOrder,
  createHarness,
  findFakeSession,
  printJson,
  printTickets,
} from '../_fixtures/harness/harness';
import { listGhCalls, listProgramCalls } from '../_fixtures/harness/program-calls';
import { makeProjectItem } from '../_fixtures/harness/project-items';

const CHANGE_OF_TICKET_38 =
  'gh api users/project-owner/projectsV2/4/items/9038 --method PATCH ' +
  '-F fields[][id]=7 -f fields[][value]=in-progress-option';

describe('setting a handed out ticket to In Progress', () => {
  describe('when the start command hands out a Todo ticket', () => {
    it('sets the ticket once, before its session starts', async () => {
      const harness = await createHarness(printTickets({ 38: 'Scan folders' }));

      await startHarness(harness);

      const calls = await listProgramCalls(harness);
      const changes = calls.filter(call => call.includes('PATCH'));
      const launchIndex = calls.findIndex(call => call.startsWith('claude --bg'));
      expect(changes).toEqual([CHANGE_OF_TICKET_38]);
      expect(launchIndex).toBeGreaterThan(calls.indexOf(CHANGE_OF_TICKET_38));
    });
  });

  describe('when the ticket is already In Progress', () => {
    it('asks GitHub for no change', async () => {
      const item = makeProjectItem({
        number: 38,
        title: 'Scan folders',
        status: 'In Progress',
        milestone: '3. Alpha 0',
        labels: ['area: music'],
      });
      const harness = await createHarness(printJson([[item]]));

      const result = await startHarness(harness);

      const ghCalls = await listGhCalls(harness);
      expect(result).toContain('Stream 1 on the MacBook Pro: started #38 Scan folders');
      expect(ghCalls.filter(call => call.includes('PATCH'))).toEqual([]);
    });
  });

  describe('when a start resumes a ticket that a stream already holds', () => {
    it('asks GitHub for no second change', async () => {
      const harness = await createHarness(printTickets({ 38: 'Scan folders' }));
      await startHarness(harness);
      await stopHarness(harness);

      const result = await startHarness(harness);

      const ghCalls = await listGhCalls(harness);
      expect(result).toContain('Stream 1 on the MacBook Pro: resumed #38 Scan folders');
      expect(ghCalls.filter(call => call.includes('PATCH'))).toEqual([CHANGE_OF_TICKET_38]);
    });
  });

  describe('when the pick command hands out a ticket', () => {
    it('sets that ticket', async () => {
      const harness = await createHarness(printTickets({ 38: 'Scan folders', 267: 'Show tasks' }));

      const pick = await pickTicketForFreeStream(harness);

      const ghCalls = await listGhCalls(harness);
      expect(pick).toBe('Stream 1 takes #38 Scan folders');
      expect(ghCalls.filter(call => call.includes('PATCH'))).toEqual([CHANGE_OF_TICKET_38]);
    });
  });

  describe('when a merge frees a stream', () => {
    it('sets the next ticket of that stream', async () => {
      const harness = await startIdleStreams({ 38: 'Scan folders' });
      const pull = makeMergedGitHubPull('https://github.com/o/r/pull/801');
      await answerGitHub(harness, { pulls: [pull] });
      await changeBuildOrder(harness, { 399: 'Keep a run' });

      await checkStreams(harness);

      const ghCalls = await listGhCalls(harness);
      expect(ghCalls.filter(call => call.includes('PATCH'))).toEqual([
        CHANGE_OF_TICKET_38,
        'gh api users/project-owner/projectsV2/4/items/9399 --method PATCH ' +
          '-F fields[][id]=7 -f fields[][value]=in-progress-option',
      ]);
    });
  });

  describe('when GitHub refuses the change', () => {
    it('still starts the session, and the start command gives the reason', async () => {
      const harness = await createHarness(printTickets({ 38: 'Scan folders' }));
      await failStatusChanges(harness);

      const result = await startHarness(harness);

      const session = await findFakeSession(harness, '#38 Scan folders');
      expect(session.state).toBe('working');
      expect(result).toContain(
        "#38 was not set to In Progress. The stream's session sets it later. " +
          'gh failed: HTTP 502: Bad Gateway'
      );
    });

    it('gives the reason after a pick too', async () => {
      const harness = await createHarness(printTickets({ 38: 'Scan folders' }));
      await failStatusChanges(harness);

      const pick = await pickTicketForFreeStream(harness);

      expect(pick).toBe(
        'Stream 1 takes #38 Scan folders\n' +
          "#38 was not set to In Progress. The stream's session sets it later. " +
          'gh failed: HTTP 502: Bad Gateway'
      );
    });

    it('gives the reason in the lines of the minute check, and starts the session', async () => {
      const harness = await createHarness(printTickets({}));
      await startHarness(harness);
      await changeBuildOrder(harness, { 399: 'Keep a run' });
      await failStatusChanges(harness);

      const lines = await checkStreams(harness);

      expect(lines).toEqual([
        "#399 was not set to In Progress. The stream's session sets it later. " +
          'gh failed: HTTP 502: Bad Gateway',
        'Stream 1 on the MacBook Pro: started #399 Keep a run',
      ]);
    });
  });
});
