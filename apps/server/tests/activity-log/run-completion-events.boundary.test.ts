import { describe, expect, it } from 'vitest';

import { sendRpc, toEventRuns } from '../_fixtures/activity-log/run-changes';
import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('the changes that a run causes, with PostgreSQL', () => {
  it('holds the run in each status change and in the due date change, and holds no run after a tick by hand', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.178');
    const runId = '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a';
    await sendRpc(client, 'dayAndTime/save', {
      dayStartsAt: '04:00',
      timeZoneMode: 'fixed',
      timeZone: 'America/New_York',
      firstDayOfWeek: 'monday',
    });
    const create = await sendRpc(client, 'tasks/create', { title: 'Water plants' });
    const { id, steps } = create.body.json;
    const stepId = steps[0].id;
    await sendRpc(client, 'tasks/update', {
      id,
      title: 'Water plants',
      groups: [],
      steps: [{ id: stepId, title: 'Water plants', estimateSeconds: 300, groupId: null }],
      due: { date: '2026-06-01', time: null, isOptional: false },
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
    });
    const before = await client.get('/api/activity-log');

    const run = {
      runId,
      completionCount: 0,
      roundCount: 1,
      loopCount: 1,
      isLastOfStep: true,
      isLastOfTask: true,
    };
    await sendRpc(client, 'tasks/markStepDone', { id, stepId, timeSpentSeconds: 240, run });
    const afterRun = await client.get('/api/activity-log');
    await sendRpc(client, 'tasks/markStepDone', { id, stepId, timeSpentSeconds: 240 });
    const afterTick = await client.get('/api/activity-log');

    expect(toEventRuns(afterRun.body.slice(before.body.length))).toEqual([
      ['step', 'statusChanged', runId],
      ['step', 'statusChanged', runId],
      ['task', 'edited', runId],
      ['task', 'statusChanged', runId],
      ['task', 'statusChanged', runId],
    ]);
    expect(toEventRuns(afterTick.body.slice(afterRun.body.length))).toEqual([
      ['step', 'statusChanged', undefined],
      ['step', 'statusChanged', undefined],
      ['task', 'edited', undefined],
      ['task', 'statusChanged', undefined],
      ['task', 'statusChanged', undefined],
    ]);
  });
});
