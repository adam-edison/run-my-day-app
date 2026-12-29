import { describe, expect, it } from 'vitest';

import { toRunPlace } from '../../src/routine-run/routine-run';
import { toRunPlan } from '../../src/routine-run/run-plan.helpers';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';
import { newYorkHistory } from '../_fixtures/routine-run/routine-run';
import { toTabata } from '../_fixtures/routine-run/tabata';

const now = '2026-12-16T12:00:00.000Z';

describe('the round and the loop under the name of the current step', () => {
  it('shows the round, the loop, both with the round first, or nothing', () => {
    const tabata = toTabata(8, { work: 2, rest: 2 });
    const looped = tabata.steps.map(step => ({ ...step, loopCount: 3 }));
    const once = toTabata(1, { work: 0, rest: 0 });
    const tasks = [tabata, { ...tabata, steps: looped }, once];

    const places = tasks.map(task => {
      const steps = toRunPlan(
        { type: 'routine', routine: toRoutine('Morning routine', [task]) },
        newYorkHistory,
        now
      ).steps;
      const shown = [...steps.slice(0, 1), ...steps.slice(-1)];
      return shown.map(toRunPlace);
    });

    expect(places).toEqual([
      [
        { groupName: 'Round', positionText: '3 of 8' },
        { groupName: '', positionText: '' },
      ],
      [
        { groupName: 'Round', positionText: '3 of 8, Loop 1 of 3' },
        { groupName: '', positionText: 'Loop 3 of 3' },
      ],
      [
        { groupName: '', positionText: '' },
        { groupName: '', positionText: '' },
      ],
    ]);
  });
});
