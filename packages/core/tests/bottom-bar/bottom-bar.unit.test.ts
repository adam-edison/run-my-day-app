import { describe, expect, it } from 'vitest';
import { createActor } from 'xstate';

import { createBottomBarMachine } from '../../src/bottom-bar/bottom-bar';

describe('bottom bar machine', () => {
  it('hides the bar on a scroll down and shows it on a scroll up', () => {
    const actor = createActor(createBottomBarMachine()).start();

    actor.send({ type: 'pageScrolled', offset: 120, visibleHeight: 581 });

    expect(actor.getSnapshot().value).toBe('hidden');

    actor.send({ type: 'pageScrolled', offset: 60, visibleHeight: 581 });

    expect(actor.getSnapshot().value).toBe('shown');
  });

  it('ignores a scroll shorter than 8 points in either direction', () => {
    const actor = createActor(createBottomBarMachine()).start();

    actor.send({ type: 'pageScrolled', offset: 7, visibleHeight: 581 });

    expect(actor.getSnapshot().value).toBe('shown');

    actor.send({ type: 'pageScrolled', offset: 120, visibleHeight: 581 });
    actor.send({ type: 'pageScrolled', offset: 113, visibleHeight: 581 });

    expect(actor.getSnapshot().value).toBe('hidden');
  });

  it('shows the bar at the top of the page', () => {
    const actor = createActor(createBottomBarMachine()).start();

    actor.send({ type: 'pageScrolled', offset: 120, visibleHeight: 581 });
    actor.send({ type: 'pageScrolled', offset: 0, visibleHeight: 581 });

    expect(actor.getSnapshot().value).toBe('shown');
  });

  it('measures each scroll from the last offset that changed the bar or kept it', () => {
    const actor = createActor(createBottomBarMachine()).start();

    actor.send({ type: 'pageScrolled', offset: 120, visibleHeight: 581 });
    actor.send({ type: 'pageScrolled', offset: 400, visibleHeight: 581 });
    actor.send({ type: 'pageScrolled', offset: 395, visibleHeight: 581 });

    expect(actor.getSnapshot().value).toBe('hidden');

    actor.send({ type: 'pageScrolled', offset: 390, visibleHeight: 581 });

    expect(actor.getSnapshot().value).toBe('shown');
  });

  it('shows the bar and starts measuring from the top when a new page opens', () => {
    const actor = createActor(createBottomBarMachine()).start();

    actor.send({ type: 'pageScrolled', offset: 400, visibleHeight: 581 });
    actor.send({ type: 'pageOpened' });

    expect(actor.getSnapshot()).toMatchObject({
      value: 'shown',
      context: { lastOffset: 0, lastVisibleHeight: null },
    });

    actor.send({ type: 'pageScrolled', offset: 8, visibleHeight: 581 });

    expect(actor.getSnapshot().value).toBe('hidden');
  });

  it('keeps the bar hidden when the page offset moves only because the visible height grew, then shows it on a scroll up', () => {
    const actor = createActor(createBottomBarMachine()).start();

    actor.send({ type: 'pageScrolled', offset: 226, visibleHeight: 581 });
    actor.send({ type: 'pageScrolled', offset: 148, visibleHeight: 659 });

    expect(actor.getSnapshot()).toMatchObject({
      value: 'hidden',
      context: { lastOffset: 148, lastVisibleHeight: 659 },
    });

    actor.send({ type: 'pageScrolled', offset: 140, visibleHeight: 659 });

    expect(actor.getSnapshot().value).toBe('shown');
  });

  it('counts a scroll that moves the bottom edge of the page after a change in the visible height', () => {
    const actor = createActor(createBottomBarMachine()).start();

    actor.send({ type: 'pageScrolled', offset: 400, visibleHeight: 581 });
    actor.send({ type: 'pageScrolled', offset: 200, visibleHeight: 659 });

    expect(actor.getSnapshot().value).toBe('shown');
  });
});
