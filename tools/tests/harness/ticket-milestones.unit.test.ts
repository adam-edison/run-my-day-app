import { describe, expect, it } from 'vitest';

import { pickNextTicket } from '../../harness/harness.domain';

describe('picking the next ticket by milestone', () => {
  describe('when a later milestone has a ticket earlier in the build order', () => {
    it('takes the ticket from the first milestone by title', () => {
      const buildOrder = [
        {
          number: 5,
          title: 'Add metrics',
          status: 'Todo',
          milestone: '4. Alpha 1',
          labels: ['area: progress'],
        },
        {
          number: 6,
          title: 'Scan music',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: music'],
        },
      ];

      const pick = pickNextTicket(buildOrder, [], [1, 2, 3, 4]);

      expect(pick).toEqual({ kind: 'picked', stream: 1, ticket: buildOrder[1] });
    });
  });

  describe('when milestones are compared', () => {
    it('orders them alphabetically by title', () => {
      const buildOrder = [
        {
          number: 7,
          title: 'Pick tickets',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: tasks list'],
        },
        {
          number: 8,
          title: 'Save progress',
          status: 'Todo',
          milestone: '2. Harness',
          labels: ['area: harness'],
        },
      ];

      const pick = pickNextTicket(buildOrder, [], [1, 2, 3, 4]);

      expect(pick).toEqual({ kind: 'picked', stream: 1, ticket: buildOrder[1] });
    });
  });

  describe('when the current milestone has an open ticket that does not fit', () => {
    it('picks nothing, even when a later milestone has a ticket that fits', () => {
      const buildOrder = [
        {
          number: 10,
          title: 'Group steps',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: task editor'],
        },
        {
          number: 11,
          title: 'Undo steps',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: task editor'],
        },
        {
          number: 12,
          title: 'Add trophies',
          status: 'Todo',
          milestone: '4. Alpha 1',
          labels: ['area: progress'],
        },
      ];
      const heldTickets = [{ stream: 1, ticketNumber: 10, ticketTitle: 'Group steps' }];

      const pick = pickNextTicket(buildOrder, heldTickets, [1, 2, 3, 4]);

      expect(pick).toEqual({
        kind: 'none',
        reason:
          'Nothing in "3. Alpha 0" fits. ' +
          'The next milestone starts only when every ticket in "3. Alpha 0" is closed. ' +
          'Held by a stream: #10. Sharing an area label with unfinished work: #11.',
      });
    });
  });

  describe('when every ticket of the earlier milestone is closed', () => {
    it('takes a ticket from the next milestone', () => {
      const buildOrder = [
        {
          number: 12,
          title: 'Add trophies',
          status: 'Todo',
          milestone: '4. Alpha 1',
          labels: ['area: progress'],
        },
      ];

      const pick = pickNextTicket(buildOrder, [], [1, 2, 3, 4]);

      expect(pick).toEqual({ kind: 'picked', stream: 1, ticket: buildOrder[0] });
    });
  });

  describe('when a later milestone has an In Progress ticket', () => {
    it('still takes the Todo ticket of the current milestone first', () => {
      const buildOrder = [
        {
          number: 22,
          title: 'Use the keyboard',
          status: 'In Progress',
          milestone: '4. Alpha 1',
          labels: ['area: layout'],
        },
        {
          number: 23,
          title: 'Show details',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: tasks list'],
        },
      ];

      const pick = pickNextTicket(buildOrder, [], [1, 2, 3, 4]);

      expect(pick).toEqual({ kind: 'picked', stream: 1, ticket: buildOrder[1] });
    });
  });

  describe('when some tickets have no milestone', () => {
    it('places them after every milestone', () => {
      const buildOrder = [
        {
          number: 90,
          title: 'Loose end',
          status: 'Todo',
          milestone: null,
          labels: ['area: layout'],
        },
        {
          number: 91,
          title: 'Beta work',
          status: 'Todo',
          milestone: '6. Beta 1',
          labels: ['area: sign-in'],
        },
      ];

      const pick = pickNextTicket(buildOrder, [], [1, 2, 3, 4]);

      expect(pick).toEqual({ kind: 'picked', stream: 1, ticket: buildOrder[1] });
    });
  });

  describe('when nothing without a milestone fits', () => {
    it('says so, with no next milestone to wait for', () => {
      const buildOrder = [
        { number: 92, title: 'Loose end', status: 'Todo', milestone: null, labels: [] },
      ];

      const pick = pickNextTicket(buildOrder, [], [1, 2, 3, 4]);

      expect(pick).toEqual({
        kind: 'none',
        reason: 'Nothing without a milestone fits. With no area label: #92.',
      });
    });
  });
});
