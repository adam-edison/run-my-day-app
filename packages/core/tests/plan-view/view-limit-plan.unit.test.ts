import { describe, expect, it } from 'vitest';

import { firstBlockProgress } from '../../src/block-run/block-progress.helpers';
import { toBlockMoment } from '../../src/block-run/view-entry.helpers';
import { toPlannedRows, toPlannedWork } from '../../src/plan-view/planned-work.helpers';
import { toLists, toPlan, toTitledView } from '../_fixtures/block-run/block-play';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';

describe('the work planned for a view with a limit', () => {
  it('has 1 of the 2 tasks when the limit is 1 task', () => {
    const plan = toPlan([toTitledView('email', ['Reply'], { unit: 'tasks', count: 1 })]);
    const tasks = [toTask('Reply to boss', 600), toTask('Reply to Teo', 600)];
    const lists = toLists(tasks, '2026-12-16T14:00:00.000Z');
    const moment = toBlockMoment(plan, lists);

    const { steps } = toPlannedWork({ plan, progress: firstBlockProgress }, moment, 3600);

    const rows = toPlannedRows(steps);
    expect(rows.map(({ title }) => title)).toEqual(['Reply to boss']);
  });
});
