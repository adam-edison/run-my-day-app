import { describe, expect, it } from 'vitest';

import { toGroupedStep } from '../_fixtures/task-editor/grouped-step';
import { toStepSegments } from '../../src/task-editor/task-editor';

describe('step segments', () => {
  it('splits Warm up, the group Round with Work and Rest, and Cool down into three segments', () => {
    const steps = [
      toGroupedStep('Warm up', null),
      toGroupedStep('Work', 'round'),
      toGroupedStep('Rest', 'round'),
      toGroupedStep('Cool down', null),
    ];

    const segments = toStepSegments(steps);

    expect(
      segments.map(({ groupKey, start, steps: part }) => [groupKey, start, part.length])
    ).toEqual([
      [null, 0, 1],
      ['round', 1, 2],
      [null, 3, 1],
    ]);
  });

  it('gives no segments for no steps', () => {
    expect(toStepSegments([])).toEqual([]);
  });
});
