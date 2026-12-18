import { describe, expect, it } from 'vitest';
import { createActor } from 'xstate';

import { createBottomBarMachine } from '../../src/bottom-bar/bottom-bar';

describe('bottom bar machine', () => {
  it('hides the bar on a scroll down and shows it on a scroll up', () => {
    const actor = createActor(createBottomBarMachine()).start();

    actor.send({ type: 'pageScrolled', offset: 120, distanceToEnd: 1000 });

    expect(actor.getSnapshot().value).toBe('hidden');

    actor.send({ type: 'pageScrolled', offset: 60, distanceToEnd: 1000 });

    expect(actor.getSnapshot().value).toBe('shown');
  });

  it('ignores a scroll shorter than 8 points in either direction', () => {
    const actor = createActor(createBottomBarMachine()).start();

    actor.send({ type: 'pageScrolled', offset: 7, distanceToEnd: 1000 });

    expect(actor.getSnapshot().value).toBe('shown');

    actor.send({ type: 'pageScrolled', offset: 120, distanceToEnd: 1000 });
    actor.send({ type: 'pageScrolled', offset: 113, distanceToEnd: 1000 });

    expect(actor.getSnapshot().value).toBe('hidden');
  });

  it('shows the bar at the top of the page', () => {
    const actor = createActor(createBottomBarMachine()).start();

    actor.send({ type: 'pageScrolled', offset: 120, distanceToEnd: 1000 });
    actor.send({ type: 'pageScrolled', offset: 0, distanceToEnd: 1000 });

    expect(actor.getSnapshot().value).toBe('shown');
  });

  it('shows the bar at the end of the page and keeps it there on a further scroll down', () => {
    const actor = createActor(createBottomBarMachine()).start();

    actor.send({ type: 'pageScrolled', offset: 120, distanceToEnd: 400 });

    expect(actor.getSnapshot().value).toBe('hidden');

    actor.send({ type: 'pageScrolled', offset: 515, distanceToEnd: 5 });

    expect(actor.getSnapshot().value).toBe('shown');

    actor.send({ type: 'pageScrolled', offset: 520, distanceToEnd: 0 });

    expect(actor.getSnapshot().value).toBe('shown');
  });

  it('hides the bar again on a scroll up and down that leaves the end of the page', () => {
    const actor = createActor(createBottomBarMachine()).start();

    actor.send({ type: 'pageScrolled', offset: 520, distanceToEnd: 0 });
    actor.send({ type: 'pageScrolled', offset: 300, distanceToEnd: 220 });
    actor.send({ type: 'pageScrolled', offset: 400, distanceToEnd: 120 });

    expect(actor.getSnapshot().value).toBe('hidden');
  });

  it('measures each scroll from the last offset that changed the bar or kept it', () => {
    const actor = createActor(createBottomBarMachine()).start();

    actor.send({ type: 'pageScrolled', offset: 120, distanceToEnd: 1000 });
    actor.send({ type: 'pageScrolled', offset: 400, distanceToEnd: 1000 });
    actor.send({ type: 'pageScrolled', offset: 395, distanceToEnd: 1000 });

    expect(actor.getSnapshot().value).toBe('hidden');

    actor.send({ type: 'pageScrolled', offset: 390, distanceToEnd: 1000 });

    expect(actor.getSnapshot().value).toBe('shown');
  });

  it('shows the bar and starts measuring from the top when a new page opens', () => {
    const actor = createActor(createBottomBarMachine()).start();

    actor.send({ type: 'pageScrolled', offset: 400, distanceToEnd: 1000 });
    actor.send({ type: 'pageOpened' });

    expect(actor.getSnapshot()).toMatchObject({ value: 'shown', context: { lastOffset: 0 } });

    actor.send({ type: 'pageScrolled', offset: 8, distanceToEnd: 1000 });

    expect(actor.getSnapshot().value).toBe('hidden');
  });
});
