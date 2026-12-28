import { describe, expect, it } from 'vitest';

import { toBlocksWithView, toBlockUpdate, withoutTaskView } from '../../src/block/block';
import { toTestBlock } from '../_fixtures/block/test-block';

describe('changes of a block', () => {
  it('keeps a routine and the same view twice in the order they were added', () => {
    const housework = toTestBlock('Housework');
    const routine = { id: crypto.randomUUID(), routineId: crypto.randomUUID() };
    const taskViewId = crypto.randomUUID();
    const first = { id: crypto.randomUUID(), taskViewId, limit: null };
    const second = { id: crypto.randomUUID(), taskViewId, limit: null };
    const entryChanges = { added: [routine, first, second], changed: [], deletedIds: [] };

    const result = toBlockUpdate({ id: housework.id, entryChanges }, [housework]);

    expect(result).toMatchObject({ update: { entries: [routine, first, second] } });
  });

  it('gives a view a limit of 30 minutes, and moves it above the routine', () => {
    const routine = { id: crypto.randomUUID(), routineId: crypto.randomUUID() };
    const home = { id: crypto.randomUUID(), taskViewId: crypto.randomUUID(), limit: null };
    const housework = toTestBlock('Housework', { entries: [routine, home] });
    const limit = { unit: 'minutes' as const, count: 30 };
    const entryChanges = {
      added: [],
      changed: [{ id: home.id, limit }],
      deletedIds: [],
      order: { ids: [home.id, routine.id], isReordered: true },
    };

    const result = toBlockUpdate({ id: housework.id, entryChanges }, [housework]);

    expect(result).toMatchObject({ update: { entries: [{ ...home, limit }, routine] } });
  });

  it('gives a routine no limit', () => {
    const routine = { id: crypto.randomUUID(), routineId: crypto.randomUUID() };
    const morning = toTestBlock('Morning', { entries: [routine] });
    const changed = [{ id: routine.id, limit: { unit: 'tasks' as const, count: 1 } }];
    const entryChanges = { added: [], changed, deletedIds: [] };

    const result = toBlockUpdate({ id: morning.id, entryChanges }, [morning]);

    expect(result.type === 'update' && result.update.entries).toEqual([routine]);
  });

  it('saves a new buffer, and keeps the other fields', () => {
    const morning = toTestBlock('Morning', { isRepeating: true });

    const result = toBlockUpdate({ id: morning.id, bufferMinutes: 10 }, [morning]);

    expect(result).toEqual({
      type: 'update',
      update: {
        id: morning.id,
        name: 'Morning',
        bufferMinutes: 10,
        isRepeating: true,
        entries: [],
      },
    });
  });

  it('refuses to change an archived block', () => {
    const morning = toTestBlock('Morning', { isArchived: true });

    const result = toBlockUpdate({ id: morning.id, bufferMinutes: 10 }, [morning]);

    expect(result).toEqual({ type: 'refused', refusal: { rejection: 'blockLocked' } });
  });

  it('names the blocks that use the view "Tidy", and takes it out of a list', () => {
    const tidyId = crypto.randomUUID();
    const tidy = { id: crypto.randomUUID(), taskViewId: tidyId, limit: null };
    const allTasks = { id: crypto.randomUUID(), taskViewId: null, limit: null };
    const morning = toTestBlock('Morning', { entries: [tidy, allTasks] });
    const housework = toTestBlock('Housework', { entries: [tidy] });
    const evening = toTestBlock('Evening', { entries: [allTasks] });

    const using = toBlocksWithView([morning, housework, evening], tidyId);
    const without = withoutTaskView(morning, tidyId);

    expect(using.map(block => block.name)).toEqual(['Housework', 'Morning']);
    expect(without.entries).toEqual([allTasks]);
  });
});
