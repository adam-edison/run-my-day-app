import { describe, expect, it } from 'vitest';

import { pickNextTicket } from '../../harness/harness.domain';

describe('skipping tickets that cannot start', () => {
  describe('when the milestone has In Progress and Todo tickets', () => {
    it('takes the first In Progress ticket before any Todo ticket', () => {
      const buildOrder = [
        {
          number: 20,
          title: 'Show details',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: tasks list'],
        },
        {
          number: 21,
          title: 'Scan music',
          status: 'In Progress',
          milestone: '3. Alpha 0',
          labels: ['area: music'],
        },
      ];

      const pick = pickNextTicket(buildOrder, [], [1, 2, 3, 4]);

      expect(pick).toEqual({ kind: 'picked', stream: 1, ticket: buildOrder[1] });
    });
  });

  describe('when the milestone has only Todo tickets', () => {
    it('takes the first Todo ticket in build order', () => {
      const buildOrder = [
        {
          number: 30,
          title: 'Pause a run',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: run'],
        },
        {
          number: 31,
          title: 'Skip a step',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: history'],
        },
      ];

      const pick = pickNextTicket(buildOrder, [], [1, 2, 3, 4]);

      expect(pick).toEqual({ kind: 'picked', stream: 1, ticket: buildOrder[0] });
    });
  });

  describe('when the first ticket is held by a stream', () => {
    it('skips it', () => {
      const buildOrder = [
        {
          number: 40,
          title: 'Scan music',
          status: 'In Progress',
          milestone: '3. Alpha 0',
          labels: ['area: music'],
        },
        {
          number: 41,
          title: 'Show details',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: tasks list'],
        },
      ];
      const heldTickets = [{ stream: 1, ticketNumber: 40, ticketTitle: 'Scan music' }];

      const pick = pickNextTicket(buildOrder, heldTickets, [1, 2, 3, 4]);

      expect(pick).toEqual({ kind: 'picked', stream: 2, ticket: buildOrder[1] });
    });
  });

  describe('when a ticket is marked Done but is still open', () => {
    it('skips it', () => {
      const buildOrder = [
        {
          number: 70,
          title: 'Scan music',
          status: 'Done',
          milestone: '3. Alpha 0',
          labels: ['area: music'],
        },
        {
          number: 71,
          title: 'Pause a run',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: run'],
        },
      ];

      const pick = pickNextTicket(buildOrder, [], [1, 2, 3, 4]);

      expect(pick).toEqual({ kind: 'picked', stream: 1, ticket: buildOrder[1] });
    });
  });

  describe('when a ticket waits for another open ticket', () => {
    it('skips it, even when it is In Progress', () => {
      const buildOrder = [
        {
          number: 75,
          title: 'Scan music',
          status: 'In Progress',
          milestone: '3. Alpha 0',
          labels: ['area: music'],
          openBlockers: 1,
        },
        {
          number: 76,
          title: 'Play music',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: music'],
        },
      ];

      const pick = pickNextTicket(buildOrder, [], [1, 2, 3, 4]);

      expect(pick).toEqual({ kind: 'picked', stream: 1, ticket: buildOrder[1] });
    });
  });

  describe('when no open ticket can start', () => {
    it('picks nothing, and names the tickets of every milestone with the reason', () => {
      const buildOrder = [
        {
          number: 77,
          title: 'Scan music',
          status: 'In Progress',
          milestone: '3. Alpha 0',
          labels: ['area: music'],
        },
        {
          number: 78,
          title: 'Play music',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: music'],
          openBlockers: 1,
        },
        {
          number: 79,
          title: 'Add trophies',
          status: 'Todo',
          milestone: '4. Alpha 1',
          labels: ['area: progress'],
          openBlockers: 2,
        },
      ];
      const heldTickets = [{ stream: 1, ticketNumber: 77, ticketTitle: 'Scan music' }];

      const pick = pickNextTicket(buildOrder, heldTickets, [1, 2, 3, 4]);

      expect(pick).toEqual({
        kind: 'none',
        reason:
          'No open ticket can start. ' +
          'Held by a stream: #77. Waiting for another ticket: #78, #79.',
      });
    });
  });

  describe('when the only open ticket is marked Done', () => {
    it('picks nothing and names the ticket', () => {
      const buildOrder = [
        { number: 81, title: 'Tidy up', status: 'Done', milestone: '1. Cleanup', labels: [] },
      ];

      const pick = pickNextTicket(buildOrder, [], [1, 2, 3, 4]);

      expect(pick).toEqual({
        kind: 'none',
        reason: 'No open ticket can start. Not In Progress or Todo: #81.',
      });
    });
  });
});
