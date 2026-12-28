import { describe, expect, it } from 'vitest';

import { pickNextTicket } from '../../harness/harness.domain';

describe('the areas of tickets that wait for another ticket', () => {
  describe('when a ticket shares an area label with a started ticket that waits for another', () => {
    it('takes a ticket that does not share it', () => {
      const buildOrder = [
        {
          number: 55,
          title: 'Redesign the Library',
          status: 'In Progress',
          milestone: '3. Alpha 0',
          labels: ['area: music'],
          openBlockers: 1,
        },
        {
          number: 56,
          title: 'Filter by length',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: music'],
        },
        {
          number: 57,
          title: 'Pause a run',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: run'],
        },
      ];

      const pick = pickNextTicket(buildOrder, [], [1, 2, 3, 4]);

      expect(pick).toEqual({ kind: 'picked', stream: 1, ticket: buildOrder[2] });
    });
  });

  describe('when a ticket shares an area label with a waiting ticket that has not started', () => {
    it('does not count that area', () => {
      const buildOrder = [
        {
          number: 58,
          title: 'Add playlists',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: music'],
          openBlockers: 1,
        },
        {
          number: 59,
          title: 'Filter by length',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: music'],
        },
        {
          number: 60,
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
});
