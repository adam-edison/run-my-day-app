import { describe, expect, it, vi } from 'vitest';
import { createActor, waitFor } from 'xstate';

import { createLabelScreenMachine } from '../../src/label-screen/label-screen';
import { gardenId, homeId, toTag } from '../_fixtures/label/labels';

describe('the list of categories and tags', () => {
  it('keeps the shown tags while it loads them again, and then shows the new one', async () => {
    const home = toTag(homeId, 'Home');
    const garden = toTag(gardenId, 'Garden');
    const task = { status: 'ready' as const, categoryId: null, tagIds: [homeId] };
    const listLabels = vi.fn().mockResolvedValueOnce([home]).mockResolvedValueOnce([home, garden]);
    const listLabelledTasks = vi.fn().mockResolvedValue([task]);
    const machine = createLabelScreenMachine({ listLabels, listLabelledTasks });
    const actor = createActor(machine).start();
    await waitFor(actor, snapshot => snapshot.value === 'ready');

    actor.send({ type: 'refreshed' });
    const during = actor.getSnapshot();
    await waitFor(actor, snapshot => snapshot.value === 'ready');

    expect(during.context.labels).toEqual([home]);
    expect(actor.getSnapshot().context).toEqual({ labels: [home, garden], labelledTasks: [task] });
    actor.stop();
  });

  it('says that the load failed, and loads after "Try again"', async () => {
    const home = toTag(homeId, 'Home');
    const listLabels = vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce([home]);
    const listLabelledTasks = vi.fn().mockResolvedValue([]);
    const machine = createLabelScreenMachine({ listLabels, listLabelledTasks });
    const actor = createActor(machine).start();
    await waitFor(actor, snapshot => snapshot.value === 'loadFailed');

    actor.send({ type: 'refreshed' });
    await waitFor(actor, snapshot => snapshot.value === 'ready');

    expect(actor.getSnapshot().context.labels).toEqual([home]);
    actor.stop();
  });
});
