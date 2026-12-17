import { describe, expect, it } from 'vitest';

import { toStepEditAction } from '../../src/activity-log/step-events.helpers';

describe('step events in one editing session', () => {
  it('turns a rename after an add into one added event with the last title', () => {
    const openAdded = {
      id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
      occurredAt: '2026-12-12T11:00:00.000Z',
      itemType: 'step' as const,
      itemId: '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7',
      eventType: 'added' as const,
      changes: {
        title: { old: null, new: 'Floor' },
        estimateSeconds: { old: null, new: 300 },
        loopCount: { old: null, new: 1 },
      },
    };
    const rename = {
      stepId: '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7',
      before: { type: 'present' as const, title: 'Floor', estimateSeconds: 300, loopCount: 1 },
      after: { type: 'present' as const, title: 'Mop floor', estimateSeconds: 300, loopCount: 1 },
    };

    expect(toStepEditAction([openAdded], rename, '2026-12-12T11:01:00.000Z')).toEqual({
      type: 'replace',
      event: {
        ...openAdded,
        occurredAt: '2026-12-12T11:01:00.000Z',
        changes: {
          title: { old: null, new: 'Mop floor' },
          estimateSeconds: { old: null, new: 300 },
          loopCount: { old: null, new: 1 },
        },
      },
    });
  });

  it('removes the added event when the step is deleted in the same session', () => {
    const openAdded = {
      id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
      occurredAt: '2026-12-12T11:00:00.000Z',
      itemType: 'step' as const,
      itemId: '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7',
      eventType: 'added' as const,
      changes: {
        title: { old: null, new: 'Floor' },
        estimateSeconds: { old: null, new: 300 },
        loopCount: { old: null, new: 1 },
      },
    };
    const deletion = {
      stepId: '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7',
      before: { type: 'present' as const, title: 'Floor', estimateSeconds: 300, loopCount: 1 },
      after: { type: 'missing' as const },
    };

    expect(toStepEditAction([openAdded], deletion, '2026-12-12T11:01:00.000Z')).toEqual({
      type: 'delete',
      id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
    });
  });

  it('removes the edit event when a later rename brings back the first title', () => {
    const openEdited = {
      id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
      occurredAt: '2026-12-12T11:00:00.000Z',
      itemType: 'step' as const,
      itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      eventType: 'edited' as const,
      changes: { title: { old: 'Dishes', new: 'Wash dishes' } },
    };
    const renameBack = {
      stepId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      before: {
        type: 'present' as const,
        title: 'Wash dishes',
        estimateSeconds: 600,
        loopCount: 1,
      },
      after: { type: 'present' as const, title: 'Dishes', estimateSeconds: 600, loopCount: 1 },
    };

    expect(toStepEditAction([openEdited], renameBack, '2026-12-12T11:01:00.000Z')).toEqual({
      type: 'delete',
      id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
    });
  });

  it('turns a delete after a rename into one deleted event with the title before the session', () => {
    const openEdited = {
      id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
      occurredAt: '2026-12-12T11:00:00.000Z',
      itemType: 'step' as const,
      itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      eventType: 'edited' as const,
      changes: { title: { old: 'Dishes', new: 'Wash dishes' } },
    };
    const deletion = {
      stepId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      before: {
        type: 'present' as const,
        title: 'Wash dishes',
        estimateSeconds: 600,
        loopCount: 1,
      },
      after: { type: 'missing' as const },
    };

    expect(toStepEditAction([openEdited], deletion, '2026-12-12T11:01:00.000Z')).toEqual({
      type: 'replace',
      event: {
        ...openEdited,
        occurredAt: '2026-12-12T11:01:00.000Z',
        eventType: 'deleted',
        changes: {
          title: { old: 'Dishes', new: null },
          estimateSeconds: { old: 600, new: null },
          loopCount: { old: 1, new: null },
        },
      },
    });
  });

  it('records a new loop count of "Plank" as an edit event with the old and new count', () => {
    const moreLoops = {
      stepId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      before: { type: 'present' as const, title: 'Plank', estimateSeconds: 60, loopCount: 1 },
      after: { type: 'present' as const, title: 'Plank', estimateSeconds: 60, loopCount: 3 },
    };

    expect(toStepEditAction([], moreLoops, '2026-12-12T11:01:00.000Z')).toEqual({
      type: 'add',
      event: {
        occurredAt: '2026-12-12T11:01:00.000Z',
        itemType: 'step',
        itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        eventType: 'edited',
        changes: { loopCount: { old: 1, new: 3 } },
      },
    });
  });

  it('keeps the loop count from before the session when "Plank" changes loops twice', () => {
    const openEdited = {
      id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
      occurredAt: '2026-12-12T11:00:00.000Z',
      itemType: 'step' as const,
      itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      eventType: 'edited' as const,
      changes: { loopCount: { old: 1, new: 3 } },
    };
    const moreLoops = {
      stepId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      before: { type: 'present' as const, title: 'Plank', estimateSeconds: 60, loopCount: 3 },
      after: { type: 'present' as const, title: 'Plank', estimateSeconds: 60, loopCount: 5 },
    };

    expect(toStepEditAction([openEdited], moreLoops, '2026-12-12T11:01:00.000Z')).toEqual({
      type: 'replace',
      event: {
        ...openEdited,
        occurredAt: '2026-12-12T11:01:00.000Z',
        changes: { loopCount: { old: 1, new: 5 } },
      },
    });
  });
});
