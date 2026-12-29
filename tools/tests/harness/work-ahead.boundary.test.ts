import { describe, expect, it } from 'vitest';

import { pickTicketForFreeStream } from '../../harness/harness';
import { startHarness } from '../../harness/start-harness';
import { checkStreams } from '../../harness/stream-check';
import { listStreams } from '../../harness/stream-status';
import { makeIssue } from '../_fixtures/github/answers';
import {
  answerGitHub,
  createHarness,
  failGitHub,
  listFakeSessions,
} from '../_fixtures/harness/harness';
import { listGitHubCalls, listProgramCalls } from '../_fixtures/harness/program-calls';
import { makeProjectItem } from '../_fixtures/harness/project-items';

const CURRENT_TICKET = makeProjectItem({
  number: 38,
  title: 'Scan folders',
  status: 'Todo',
  milestone: '3. Alpha 0',
  labels: ['area: music'],
});
const NEXT_TICKET = makeProjectItem({
  number: 64,
  title: 'Shorten output',
  status: 'Todo',
  milestone: '4. Harness Extraction',
  labels: ['area: harness'],
});
const MILESTONES = [
  { number: 3, title: '3. Alpha 0' },
  { number: 4, title: '4. Harness Extraction' },
];
const MILESTONE_CHANGE = 'PATCH issues/64';
const STATUS_CHANGE = 'PATCH users/project-owner/projectsV2/4/items/9064';
const NOT_MOVED =
  'GitHub did not confirm the move of #64 to the milestone "3. Alpha 0", ' +
  'so no stream took it. ' +
  'GitHub failed: Bad Gateway. ' +
  'The change may still have worked, so look before you send it again';

describe('working ahead in the next milestone', () => {
  describe('when the current milestone has no more tickets to start', () => {
    it('moves a ticket of the next milestone into it, and then starts the ticket', async () => {
      const harness = await createHarness([CURRENT_TICKET, NEXT_TICKET], {
        macMini: 0,
        macBookPro: 2,
      });
      answerGitHub(harness, { milestones: MILESTONES });

      const result = await startHarness(harness);

      const calls = await listProgramCalls(harness);
      const steps = calls.filter(
        call =>
          call.includes(MILESTONE_CHANGE) ||
          call.includes(STATUS_CHANGE) ||
          (call.startsWith('claude --bg') && call.includes('#64'))
      );
      expect(result).toContain('Stream 1 on the MacBook Pro: started #38 Scan folders');
      expect(result).toContain('Stream 2 on the MacBook Pro: started #64 Shorten output');
      expect(steps).toEqual([
        `github ${MILESTONE_CHANGE} {"milestone":3}`,
        `github ${STATUS_CHANGE} {"fields":[{"id":7,"value":"in-progress-option"}]}`,
        expect.stringContaining('claude --bg'),
      ]);
    });
  });

  describe('when two picks at the same time both work ahead', () => {
    it('gives each pick its own stream and ticket', async () => {
      const started = { status: 'In Progress', labels: ['area: harness'] };
      const current = { ...started, milestone: '3. Alpha 0', openBlockers: 1 };
      const next = { ...started, milestone: '4. Harness Extraction' };
      const harness = await createHarness([
        makeProjectItem({ ...current, number: 38, title: 'Scan folders' }),
        makeProjectItem({ ...next, number: 64, title: 'Shorten output' }),
        makeProjectItem({ ...next, number: 65, title: 'Move the harness' }),
      ]);
      answerGitHub(harness, { milestones: MILESTONES });

      const picks = await Promise.all([
        pickTicketForFreeStream(harness),
        pickTicketForFreeStream(harness),
      ]);

      expect(picks.sort()).toEqual([
        'Stream 1 takes #64 Shorten output',
        'Stream 2 takes #65 Move the harness',
      ]);
    });
  });

  describe('when a closed milestone still has a ticket that cannot start', () => {
    it('takes a ticket of the first open milestone, and moves nothing', async () => {
      const waiting = { status: 'Todo', labels: ['area: music'], openBlockers: 1 };
      const closed = { milestone: '2. Harness', milestoneState: 'closed' };
      const harness = await createHarness([
        makeProjectItem({ ...waiting, ...closed, number: 37, title: 'Save progress' }),
        CURRENT_TICKET,
      ]);

      const pick = await pickTicketForFreeStream(harness);

      const calls = await listGitHubCalls(harness);
      expect(pick).toBe('Stream 1 takes #38 Scan folders');
      expect(calls.filter(call => call.includes('PATCH issues/'))).toEqual([]);
    });
  });

  describe('when GitHub refuses to move the ticket', () => {
    it('holds and starts nothing, and the next pick can take the ticket', async () => {
      const harness = await createHarness([CURRENT_TICKET, NEXT_TICKET]);
      answerGitHub(harness, { milestones: MILESTONES });
      await pickTicketForFreeStream(harness);
      failGitHub(harness, MILESTONE_CHANGE);

      const failedPick = pickTicketForFreeStream(harness);

      await expect(failedPick).rejects.toThrow(NOT_MOVED);
      const status = await listStreams(harness);
      const calls = await listGitHubCalls(harness);
      expect(status).toContain('Stream 2 on the MacBook Pro: free');
      expect(calls.filter(call => call.includes(STATUS_CHANGE))).toEqual([]);

      answerGitHub(harness, { [MILESTONE_CHANGE]: makeIssue(64) });
      expect(await pickTicketForFreeStream(harness)).toBe('Stream 2 takes #64 Shorten output');
    });

    it('still starts the ticket of the current milestone, and gives the reason', async () => {
      const harness = await createHarness([CURRENT_TICKET, NEXT_TICKET]);
      answerGitHub(harness, { milestones: MILESTONES });
      failGitHub(harness, MILESTONE_CHANGE);

      const result = await startHarness(harness);

      const calls = await listGitHubCalls(harness);
      const sessions = await listFakeSessions(harness);
      expect(result).toContain(`Nothing more picked. ${NOT_MOVED}`);
      expect(sessions.map(({ name }) => name)).toEqual(['#38 Scan folders']);
      expect(calls).toContain(
        'github PATCH users/project-owner/projectsV2/4/items/9038 ' +
          '{"fields":[{"id":7,"value":"in-progress-option"}]}'
      );
    });

    it('gives the reason in the lines of the minute check', async () => {
      const harness = await createHarness([CURRENT_TICKET, NEXT_TICKET]);
      answerGitHub(harness, { milestones: MILESTONES });
      failGitHub(harness, MILESTONE_CHANGE);
      await startHarness(harness);

      const lines = await checkStreams(harness);

      expect(lines).toEqual([NOT_MOVED]);
    });
  });
});
