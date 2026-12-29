import { describe, expect, it } from 'vitest';

import { findCurrentMilestone, pickNextTicket } from '../../harness/harness.domain';

describe('picking a ticket of a later milestone', () => {
  describe('when the last ticket of the current milestone shares an area with a held one', () => {
    it('takes it before a ticket of a later milestone that shares none', () => {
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

      expect(pick).toEqual({ kind: 'picked', stream: 2, ticket: buildOrder[1] });
    });
  });

  describe('when no ticket of the current milestone can start', () => {
    it('takes the ticket of the next milestone that shares the fewest area labels', () => {
      const buildOrder = [
        {
          number: 13,
          title: 'Group steps',
          status: 'In Progress',
          milestone: '3. Alpha 0',
          labels: ['area: task editor'],
        },
        {
          number: 14,
          title: 'Undo steps',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: task editor'],
          openBlockers: 1,
        },
        {
          number: 15,
          title: 'Color steps',
          status: 'Todo',
          milestone: '4. Alpha 1',
          labels: ['area: task editor'],
        },
        {
          number: 16,
          title: 'Add trophies',
          status: 'Todo',
          milestone: '4. Alpha 1',
          labels: ['area: progress'],
        },
      ];
      const heldTickets = [{ stream: 1, ticketNumber: 13, ticketTitle: 'Group steps' }];

      const pick = pickNextTicket(buildOrder, heldTickets, [1, 2, 3, 4]);

      expect(pick).toEqual({ kind: 'picked', stream: 2, ticket: buildOrder[3] });
    });
  });

  describe('when no ticket of the next milestone can start either', () => {
    it('takes a ticket of the milestone after it', () => {
      const buildOrder = [
        {
          number: 17,
          title: 'Group steps',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: task editor'],
          openBlockers: 1,
        },
        {
          number: 18,
          title: 'Add trophies',
          status: 'Todo',
          milestone: '4. Alpha 1',
          labels: ['area: progress'],
          openBlockers: 1,
        },
        {
          number: 19,
          title: 'Add tablets',
          status: 'Todo',
          milestone: '5. Alpha 2',
          labels: ['area: layout'],
        },
      ];

      const pick = pickNextTicket(buildOrder, [], [1, 2, 3, 4]);

      expect(pick).toEqual({ kind: 'picked', stream: 1, ticket: buildOrder[2] });
    });
  });
});

describe('finding the current milestone', () => {
  it('is the first milestone by title that has an open ticket', () => {
    const buildOrder = [
      { number: 92, title: 'Loose end', status: 'Todo', milestone: null, labels: [] },
      { number: 93, title: 'Add trophies', status: 'Todo', milestone: '4. Alpha 1', labels: [] },
      { number: 94, title: 'Group steps', status: 'Done', milestone: '3. Alpha 0', labels: [] },
    ];

    expect(findCurrentMilestone(buildOrder)).toBe('3. Alpha 0');
  });

  it('is not a closed milestone, even when that milestone still has an open ticket', () => {
    const [closed, open] = [{ isMilestoneOpen: false }, { isMilestoneOpen: true }];
    const ticket = { title: 'Group steps', status: 'Todo', labels: [] };
    const buildOrder = [
      { ...ticket, ...closed, number: 96, milestone: '3. Alpha 0' },
      { ...ticket, ...open, number: 97, milestone: '4. Alpha 1' },
    ];

    expect(findCurrentMilestone(buildOrder)).toBe('4. Alpha 1');
  });

  it('is no milestone when no open ticket has one', () => {
    const buildOrder = [
      { number: 95, title: 'Loose end', status: 'Todo', milestone: null, labels: [] },
    ];

    expect(findCurrentMilestone(buildOrder)).toBeNull();
  });
});
