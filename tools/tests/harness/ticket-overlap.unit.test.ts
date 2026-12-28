import { describe, expect, it } from 'vitest';

import { pickNextTicket } from '../../harness/harness.domain';

describe('choosing the ticket with the least overlap', () => {
  describe('when a later ticket shares fewer area labels with a held ticket', () => {
    it('takes the ticket that shares the fewest', () => {
      const buildOrder = [
        {
          number: 50,
          title: 'Scan music',
          status: 'In Progress',
          milestone: '3. Alpha 0',
          labels: ['area: music', 'area: settings', 'area: sync'],
        },
        {
          number: 51,
          title: 'Play music',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: music', 'area: settings'],
        },
        {
          number: 52,
          title: 'Save a run',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: run', 'area: history', 'area: sync'],
        },
      ];
      const heldTickets = [{ stream: 1, ticketNumber: 50, ticketTitle: 'Scan music' }];

      const pick = pickNextTicket(buildOrder, heldTickets, [1, 2, 3, 4]);

      expect(pick).toEqual({ kind: 'picked', stream: 2, ticket: buildOrder[2] });
    });
  });

  describe('when every ticket shares the same number of area labels', () => {
    it('takes the first one in build order', () => {
      const buildOrder = [
        {
          number: 53,
          title: 'Scan music',
          status: 'In Progress',
          milestone: '3. Alpha 0',
          labels: ['area: music', 'area: settings'],
        },
        {
          number: 54,
          title: 'Play music',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: music'],
        },
        {
          number: 55,
          title: 'Choose a clock',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: settings'],
        },
      ];
      const heldTickets = [{ stream: 1, ticketNumber: 53, ticketTitle: 'Scan music' }];

      const pick = pickNextTicket(buildOrder, heldTickets, [1, 2, 3, 4]);

      expect(pick).toEqual({ kind: 'picked', stream: 2, ticket: buildOrder[1] });
    });
  });

  describe('when an In Progress ticket shares more area labels than a Todo ticket', () => {
    it('still takes the In Progress ticket first', () => {
      const buildOrder = [
        {
          number: 56,
          title: 'Scan music',
          status: 'In Progress',
          milestone: '3. Alpha 0',
          labels: ['area: music'],
        },
        {
          number: 57,
          title: 'Play music',
          status: 'In Progress',
          milestone: '3. Alpha 0',
          labels: ['area: music'],
        },
        {
          number: 58,
          title: 'Pause a run',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: run'],
        },
      ];
      const heldTickets = [{ stream: 1, ticketNumber: 56, ticketTitle: 'Scan music' }];

      const pick = pickNextTicket(buildOrder, heldTickets, [1, 2, 3, 4]);

      expect(pick).toEqual({ kind: 'picked', stream: 2, ticket: buildOrder[1] });
    });
  });

  describe('when several In Progress tickets can start', () => {
    it('takes the one that shares the fewest area labels', () => {
      const started = { status: 'In Progress', milestone: '3. Alpha 0' };
      const buildOrder = [
        { ...started, number: 63, title: 'Scan music', labels: ['area: music'] },
        { ...started, number: 64, title: 'Play music', labels: ['area: music'] },
        { ...started, number: 65, title: 'Pause a run', labels: ['area: run'] },
      ];
      const heldTickets = [{ stream: 1, ticketNumber: 63, ticketTitle: 'Scan music' }];

      const pick = pickNextTicket(buildOrder, heldTickets, [1, 2, 3, 4]);

      expect(pick).toEqual({ kind: 'picked', stream: 2, ticket: buildOrder[2] });
    });
  });

  describe('when a ticket shares only a label that is not an area label', () => {
    it('does not count that label', () => {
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
        {
          number: 62,
          title: 'Show details',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: tasks list'],
        },
      ];
      const heldTickets = [{ stream: 1, ticketNumber: 60, ticketTitle: 'Scan music' }];

      const pick = pickNextTicket(buildOrder, heldTickets, [1, 2, 3, 4]);

      expect(pick).toEqual({ kind: 'picked', stream: 2, ticket: buildOrder[1] });
    });
  });

  describe('when a ticket has no area label', () => {
    it('takes a ticket that shares only some of the unfinished areas first', () => {
      const buildOrder = [
        {
          number: 70,
          title: 'Scan music',
          status: 'In Progress',
          milestone: '3. Alpha 0',
          labels: ['area: music', 'area: settings'],
        },
        { number: 71, title: 'Tidy up', status: 'Todo', milestone: '3. Alpha 0', labels: ['bug'] },
        {
          number: 72,
          title: 'Play music',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: music'],
        },
      ];
      const heldTickets = [{ stream: 1, ticketNumber: 70, ticketTitle: 'Scan music' }];

      const pick = pickNextTicket(buildOrder, heldTickets, [1, 2, 3, 4]);

      expect(pick).toEqual({ kind: 'picked', stream: 2, ticket: buildOrder[2] });
    });

    it('takes it before a later ticket that shares every unfinished area', () => {
      const ticket = { status: 'Todo', milestone: '3. Alpha 0' };
      const buildOrder = [
        { ...ticket, number: 74, title: 'Scan music', labels: ['area: music'] },
        { ...ticket, number: 75, title: 'Tidy up', labels: [] },
        { ...ticket, number: 76, title: 'Play music', labels: ['area: music'] },
      ];
      const heldTickets = [{ stream: 1, ticketNumber: 74, ticketTitle: 'Scan music' }];

      const pick = pickNextTicket(buildOrder, heldTickets, [1, 2, 3, 4]);

      expect(pick).toEqual({ kind: 'picked', stream: 2, ticket: buildOrder[1] });
    });

    it('takes it when no other ticket can start', () => {
      const buildOrder = [
        { number: 73, title: 'Tidy up', status: 'Todo', milestone: '1. Cleanup', labels: ['bug'] },
      ];

      const pick = pickNextTicket(buildOrder, [], [1, 2, 3, 4]);

      expect(pick).toEqual({ kind: 'picked', stream: 1, ticket: buildOrder[0] });
    });
  });
});
