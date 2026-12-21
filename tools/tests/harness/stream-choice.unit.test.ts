import { describe, expect, it } from 'vitest';

import { describeStreams, parseStreamNumber, pickNextTicket } from '../../harness/harness.domain';

describe('choosing a stream', () => {
  describe('when all four streams hold a ticket', () => {
    it('picks nothing and says so', () => {
      const buildOrder = [
        {
          number: 100,
          title: 'Pause a run',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: run'],
        },
      ];
      const heldTickets = [
        { stream: 1, ticketNumber: 101, ticketTitle: 'Scan music' },
        { stream: 2, ticketNumber: 102, ticketTitle: 'Show details' },
        { stream: 3, ticketNumber: 103, ticketTitle: 'Import tasks' },
        { stream: 4, ticketNumber: 104, ticketTitle: 'Sign in' },
      ];

      const pick = pickNextTicket(buildOrder, heldTickets);

      expect(pick).toEqual({ kind: 'none', reason: 'All 4 streams hold a ticket.' });
    });
  });

  describe('when the build order has no open ticket', () => {
    it('picks nothing and says so', () => {
      const pick = pickNextTicket([], []);

      expect(pick).toEqual({ kind: 'none', reason: 'The build order has no open ticket.' });
    });
  });

  describe('when a lower stream is free again', () => {
    it('gives the pick to the free stream with the lowest number', () => {
      const buildOrder = [
        {
          number: 110,
          title: 'Pause a run',
          status: 'Todo',
          milestone: '3. Alpha 0',
          labels: ['area: run'],
        },
      ];
      const heldTickets = [
        { stream: 1, ticketNumber: 111, ticketTitle: 'Scan music' },
        { stream: 3, ticketNumber: 112, ticketTitle: 'Show details' },
      ];

      const pick = pickNextTicket(buildOrder, heldTickets);

      expect(pick).toEqual({ kind: 'picked', stream: 2, ticket: buildOrder[0] });
    });
  });
});

describe('reading a stream number', () => {
  it('accepts the stream number 4', () => {
    expect(parseStreamNumber('4')).toBe(4);
  });

  it('refuses a number outside 1 to 4', () => {
    expect(parseStreamNumber('5')).toBeUndefined();
  });

  it('refuses a missing number', () => {
    expect(parseStreamNumber(undefined)).toBeUndefined();
  });
});

describe('describing the streams', () => {
  it('lists each stream with its ticket, or as free', () => {
    const heldTickets = [{ stream: 2, ticketNumber: 38, ticketTitle: 'Scan music folders' }];

    const lines = describeStreams(heldTickets);

    expect(lines).toEqual([
      'Stream 1: free',
      'Stream 2: #38 Scan music folders',
      'Stream 3: free',
      'Stream 4: free',
    ]);
  });
});
