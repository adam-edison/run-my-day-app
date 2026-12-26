import { describe, expect, it, vi } from 'vitest';
import { waitFor } from 'xstate';

import type { TaskViewApiInterface } from '../../src/task-view-picker/task-view-picker';
import { startTaskViewPicker } from '../_fixtures/task-view/started-task-view-picker';

describe('task view refresh', () => {
  it('loads the views again when a refresh comes during a load', async () => {
    const listTaskViews = vi
      .fn<TaskViewApiInterface['listTaskViews']>()
      .mockResolvedValueOnce([])
      .mockReturnValueOnce(new Promise(() => {}))
      .mockResolvedValueOnce([]);
    const actor = await startTaskViewPicker({ listTaskViews });

    actor.send({ type: 'refreshed' });
    actor.send({ type: 'refreshed' });
    await waitFor(actor, snapshot => snapshot.matches('ready'));

    expect(listTaskViews).toHaveBeenCalledTimes(3);
    actor.stop();
  });
});
