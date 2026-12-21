import { expect } from 'vitest';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { toStepRequests } from './step-requests';
import { openTaskApiWithClock } from './task-api';

export async function completeAntibioticsOnce(repeat: object) {
  const clock = new ClockClientFake(new Date('2026-12-16T15:00:00.000Z'));
  const client = openTaskApiWithClock('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', clock).set(
    'X-CSRF-Token',
    'orpc'
  );
  await client.post('/rpc/dayAndTime/save').send({
    json: {
      dayStartsAt: '04:00',
      timeZoneMode: 'fixed',
      timeZone: 'America/New_York',
      firstDayOfWeek: 'monday',
    },
  });
  const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Antibiotics' } });
  const { id, steps } = create.body.json;
  const edit = { id, title: 'Antibiotics', steps: toStepRequests(steps) };
  await client.post('/rpc/tasks/update').send({
    json: { ...edit, due: { date: '2026-12-16', time: null, isOptional: false }, repeat },
  });
  const completion = await client.post('/rpc/tasks/complete').send({ json: { id } });
  expect(completion.body.json.repeat.ends.completedCount).toBe(1);
  return { client, edit };
}
