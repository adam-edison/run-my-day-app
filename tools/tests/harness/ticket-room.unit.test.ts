import { describe, expect, it } from 'vitest';

import { pickNextTicket } from '../../harness/harness.domain';

describe('picking a ticket when two streams hold tickets in the same area', () => {
  it('takes a ticket of a later milestone in another area', () => {
    const run = { status: 'Todo', milestone: '3. Alpha 0', labels: ['area: run'] };
    const buildOrder = [
      { ...run, number: 41, title: 'Play music' },
      { ...run, number: 43, title: 'Pause the music' },
      { ...run, number: 44, title: 'Shuffle the music' },
      {
        number: 60,
        title: 'Add trophies',
        status: 'Todo',
        milestone: '4. Alpha 1',
        labels: ['area: progress'],
      },
    ];
    const heldTickets = [
      { stream: 1, ticketNumber: 41, ticketTitle: 'Play music' },
      { stream: 2, ticketNumber: 43, ticketTitle: 'Pause the music' },
    ];

    const pick = pickNextTicket(buildOrder, heldTickets, [1, 2, 3, 4]);

    expect(pick).toEqual({ kind: 'picked', stream: 3, ticket: buildOrder[3] });
  });

  it('picks nothing when no other area has a ticket, and names the ticket that waits', () => {
    const run = { status: 'Todo', milestone: '3. Alpha 0', labels: ['area: run'] };
    const buildOrder = [
      { ...run, number: 41, title: 'Play music' },
      { ...run, number: 43, title: 'Pause the music' },
      { ...run, number: 44, title: 'Shuffle the music' },
    ];
    const heldTickets = [
      { stream: 1, ticketNumber: 41, ticketTitle: 'Play music' },
      { stream: 2, ticketNumber: 43, ticketTitle: 'Pause the music' },
    ];

    const pick = pickNextTicket(buildOrder, heldTickets, [1, 2, 3, 4]);

    expect(pick.kind).toBe('none');
    expect(pick).toHaveProperty(
      'reason',
      'No open ticket can start. Held by a stream: #41, #43. Waiting for another ticket: #44.'
    );
  });

  it('counts a held ticket without an area label in every area', () => {
    const ticket = { status: 'Todo', milestone: '3. Alpha 0' };
    const buildOrder = [
      { ...ticket, number: 41, title: 'Play music', labels: ['area: run'] },
      { ...ticket, number: 45, title: 'Tidy up', labels: [] },
      { ...ticket, number: 46, title: 'Pause a run', labels: ['area: run'] },
      { ...ticket, number: 47, title: 'Sort a view', labels: ['area: tasks list'] },
    ];
    const heldTickets = [
      { stream: 1, ticketNumber: 41, ticketTitle: 'Play music' },
      { stream: 2, ticketNumber: 45, ticketTitle: 'Tidy up' },
    ];

    const pick = pickNextTicket(buildOrder, heldTickets, [1, 2, 3, 4]);

    expect(pick).toEqual({ kind: 'picked', stream: 3, ticket: buildOrder[3] });
  });

  it('takes the ticket that two started tickets in its area wait for', () => {
    const run = { milestone: '3. Alpha 0', labels: ['area: run'] };
    const buildOrder = [
      { ...run, number: 41, title: 'Play music', status: 'In Progress', openBlockers: 1 },
      { ...run, number: 43, title: 'Pause the music', status: 'In Progress', openBlockers: 1 },
      { ...run, number: 44, title: 'Find the music', status: 'Todo' },
    ];

    const pick = pickNextTicket(buildOrder, [], [1, 2]);

    expect(pick).toEqual({ kind: 'picked', stream: 1, ticket: buildOrder[2] });
  });
});
