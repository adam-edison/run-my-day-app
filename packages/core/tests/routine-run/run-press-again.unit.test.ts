import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { readCurrentStep, startKitchen } from '../_fixtures/routine-run/kitchen-run';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-14T14:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('two fast presses during a run', () => {
  it('starts Counters at 09:06:00.0, ignores a press at 09:06:00.2, and starts Floor at 09:06:01.0', async () => {
    const actor = await startKitchen();
    const pressedAt = Date.parse('2026-12-14T14:06:00.000Z');

    actor.send({ type: 'doneConfirmed', pressedAt });
    const afterFirst = readCurrentStep(actor);
    actor.send({ type: 'doneConfirmed', pressedAt: pressedAt + 200 });
    const afterSecond = readCurrentStep(actor);
    actor.send({ type: 'doneConfirmed', pressedAt: pressedAt + 1000 });

    expect([afterFirst, afterSecond, readCurrentStep(actor)]).toEqual([
      'Counters',
      'Counters',
      'Floor',
    ]);
    actor.stop();
  });

  it('counts a second press 300 ms after the first one, and not one after 299 ms', async () => {
    const actor = await startKitchen();

    actor.send({ type: 'doneConfirmed', pressedAt: 5000 });
    actor.send({ type: 'doneConfirmed', pressedAt: 5299 });
    const afterEarlyPress = readCurrentStep(actor);
    actor.send({ type: 'doneConfirmed', pressedAt: 5300 });

    expect([afterEarlyPress, readCurrentStep(actor)]).toEqual(['Counters', 'Floor']);
    actor.stop();
  });

  it('measures from the last press that counted, so the third of three presses counts after 400 ms', async () => {
    const actor = await startKitchen();

    actor.send({ type: 'doneConfirmed', pressedAt: 5000 });
    actor.send({ type: 'doneConfirmed', pressedAt: 5200 });
    actor.send({ type: 'doneConfirmed', pressedAt: 5400 });

    expect(readCurrentStep(actor)).toBe('Floor');
    actor.stop();
  });

  it('counts a press with an earlier time than the last one, so a clock change blocks nothing', async () => {
    const actor = await startKitchen();

    actor.send({ type: 'doneConfirmed', pressedAt: 5000 });
    actor.send({ type: 'doneConfirmed', pressedAt: 1000 });

    expect(readCurrentStep(actor)).toBe('Floor');
    actor.stop();
  });

  it('counts two presses that the app handles in the same moment, when you made them 600 ms apart', async () => {
    const actor = await startKitchen();
    await vi.advanceTimersByTimeAsync(1000);

    actor.send({ type: 'doneConfirmed', pressedAt: 5000 });
    actor.send({ type: 'doneConfirmed', pressedAt: 5600 });

    expect(readCurrentStep(actor)).toBe('Floor');
    actor.stop();
  });

  it('ignores Skip and Skip the whole task right after Done', async () => {
    const actor = await startKitchen();

    actor.send({ type: 'doneConfirmed', pressedAt: 5000 });
    actor.send({ type: 'stepSkipped', pressedAt: 5200 });
    actor.send({ type: 'taskSkipped', pressedAt: 5250 });

    const { steps, currentIndex, skippedIndexes } = toRoutineRunState(actor.getSnapshot());
    expect(steps[currentIndex]?.taskTitle).toBe('Counters');
    expect(skippedIndexes).toEqual([]);
    actor.stop();
  });

  it('skips one step when you press Skip twice, 200 ms apart', async () => {
    const actor = await startKitchen();

    actor.send({ type: 'stepSkipped', pressedAt: 5000 });
    actor.send({ type: 'stepSkipped', pressedAt: 5200 });

    const { skippedIndexes } = toRoutineRunState(actor.getSnapshot());
    expect(readCurrentStep(actor)).toBe('Counters');
    expect(skippedIndexes).toEqual([0]);
    actor.stop();
  });

  it('pauses the next step when you press Pause right after Done', async () => {
    const actor = await startKitchen();

    actor.send({ type: 'doneConfirmed', pressedAt: 5000 });
    actor.send({ type: 'paused' });

    expect(readCurrentStep(actor)).toBe('Counters');
    expect(toRoutineRunState(actor.getSnapshot()).phase).toBe('paused');
    actor.stop();
  });
});
