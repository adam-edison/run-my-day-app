import { describe, expect, it } from 'vitest';

import { toStepEditAction } from '../../src/activity-log/step-events.helpers';

describe('loop count step events in one editing session', () => {
  it('records a new loop count of "Plank" as an edit event with the old and new count', () => {
    const moreLoops = {
      stepId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      before: {
        type: 'present' as const,
        title: 'Plank',
        estimateSeconds: 60,
        loopCount: 1,
        waitForDone: false,
        announcesStart: true,
      },
      after: {
        type: 'present' as const,
        title: 'Plank',
        estimateSeconds: 60,
        loopCount: 3,
        waitForDone: false,
        announcesStart: true,
      },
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
      before: {
        type: 'present' as const,
        title: 'Plank',
        estimateSeconds: 60,
        loopCount: 3,
        waitForDone: false,
        announcesStart: true,
      },
      after: {
        type: 'present' as const,
        title: 'Plank',
        estimateSeconds: 60,
        loopCount: 5,
        waitForDone: false,
        announcesStart: true,
      },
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
