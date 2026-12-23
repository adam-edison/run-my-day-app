import { describe, expect, it } from 'vitest';

import { pickNextTicket } from '../../harness/harness.domain';

describe('skipping tickets that do not fit', () => {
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

  describe('when a ticket shares an area label with a held ticket', () => {
    it('skips it', () => {
      const buildOrder = [
        {
          number: 50,
          title: 'Scan music',
          status: 'In Progress',
          milestone: '3. Alpha 0',
          labels: ['area: music', 'area: settings'],
        },
        {
          number: 51,
          title: 'Choose a clock',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: settings'],
        },
        {
          number: 52,
          title: 'Pause a run',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: run'],
        },
      ];
      const heldTickets = [{ stream: 1, ticketNumber: 50, ticketTitle: 'Scan music' }];

      const pick = pickNextTicket(buildOrder, heldTickets, [1, 2, 3, 4]);

      expect(pick).toEqual({ kind: 'picked', stream: 2, ticket: buildOrder[2] });
    });
  });

  describe('when a ticket shares only a label that is not an area label', () => {
    it('takes it', () => {
      const buildOrder = [
        {
          number: 60,
          title: 'Scan music',
          status: 'In Progress',
          milestone: '3. Alpha 0',
          labels: ['area: music', 'bug'],
        },
        {
          number: 61,
          title: 'Pause a run',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: run', 'bug'],
        },
      ];
      const heldTickets = [{ stream: 1, ticketNumber: 60, ticketTitle: 'Scan music' }];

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

  describe('when a ticket has no area label', () => {
    it('skips it and says so', () => {
      const buildOrder = [
        { number: 80, title: 'Tidy up', status: 'Todo', milestone: '1. Cleanup', labels: ['bug'] },
      ];

      const pick = pickNextTicket(buildOrder, [], [1, 2, 3, 4]);

      expect(pick).toEqual({
        kind: 'none',
        reason:
          'Nothing in "1. Cleanup" fits. ' +
          'The next milestone starts only when every ticket in "1. Cleanup" is closed. ' +
          'With no area label: #80.',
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
        reason:
          'Nothing in "1. Cleanup" fits. ' +
          'The next milestone starts only when every ticket in "1. Cleanup" is closed. ' +
          'Not In Progress or Todo: #81.',
      });
    });
  });
});
