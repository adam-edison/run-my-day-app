import { describe, expect, it } from 'vitest';

import { toBlocksWithView, toBlockUpdate, withoutTaskView } from '../../src/block/block';
import { toTestBlock } from '../_fixtures/block/test-block';

describe('changes of a block', () => {
  it('keeps a routine and the same view twice in the order they were added', () => {
    const housework = toTestBlock('Housework');
    const routine = { id: crypto.randomUUID(), routineId: crypto.randomUUID() };
    const taskViewId = crypto.randomUUID();
    const first = { id: crypto.randomUUID(), taskViewId };
    const second = { id: crypto.randomUUID(), taskViewId };
    const entryChanges = { added: [routine, first, second], deletedIds: [] };

    const result = toBlockUpdate({ id: housework.id, entryChanges }, [housework]);

    expect(result).toMatchObject({ update: { entries: [routine, first, second] } });
  });

  it('moves a view above the routine', () => {
    const routine = { id: crypto.randomUUID(), routineId: crypto.randomUUID() };
    const home = { id: crypto.randomUUID(), taskViewId: crypto.randomUUID() };
    const housework = toTestBlock('Housework', { entries: [routine, home] });
    const entryChanges = {
      added: [],
      deletedIds: [],
      order: { ids: [home.id, routine.id], isReordered: true },
    };

    const result = toBlockUpdate({ id: housework.id, entryChanges }, [housework]);

    expect(result).toMatchObject({ update: { entries: [home, routine] } });
  });

  it('saves a new buffer, and keeps the other fields', () => {
    const morning = toTestBlock('Morning', { isRepeating: true, announcesEnd: false });

    const result = toBlockUpdate({ id: morning.id, bufferMinutes: 10 }, [morning]);

    expect(result).toEqual({
      type: 'update',
      update: {
        id: morning.id,
        name: 'Morning',
        bufferMinutes: 10,
        isRepeating: true,
        entries: [],
        announcesStart: true,
        announcesOverbooked: true,
        announcesWarning: true,
        announcesEnd: false,
        warningSeconds: 300,
      },
    });
  });

  it('saves a new warning length, and keeps the switches', () => {
    const morning = toTestBlock('Morning', { announcesStart: false });

    const result = toBlockUpdate({ id: morning.id, warningSeconds: 90 }, [morning]);

    expect(result).toMatchObject({ update: { announcesStart: false, warningSeconds: 90 } });
  });

  it('refuses to change an archived block', () => {
    const morning = toTestBlock('Morning', { isArchived: true });

    const result = toBlockUpdate({ id: morning.id, bufferMinutes: 10 }, [morning]);

    expect(result).toEqual({ type: 'refused', refusal: { rejection: 'blockLocked' } });
  });

  it('names the blocks that use the view "Tidy", and takes it out of a list', () => {
    const tidyId = crypto.randomUUID();
    const tidy = { id: crypto.randomUUID(), taskViewId: tidyId };
    const reading = { id: crypto.randomUUID(), taskViewId: crypto.randomUUID() };
    const morning = toTestBlock('Morning', { entries: [tidy, reading] });
    const housework = toTestBlock('Housework', { entries: [tidy] });
    const evening = toTestBlock('Evening', { entries: [reading] });

    const using = toBlocksWithView([morning, housework, evening], tidyId);
    const without = withoutTaskView(morning, tidyId);

    expect(using.map(block => block.name)).toEqual(['Housework', 'Morning']);
    expect(without.entries).toEqual([reading]);
  });
});
