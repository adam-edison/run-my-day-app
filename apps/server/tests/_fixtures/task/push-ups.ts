import { openTaskApi } from './task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

export async function createPushUps() {
  const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
  const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Workout' } });
  const { id, steps } = create.body.json;
  const stepId: string = steps[0].id;
  const pushUps = {
    id: stepId,
    title: '10 push-ups',
    estimateSeconds: 120,
    loopCount: 3,
    groupId: null,
  };
  const task = { id, due: null, repeat: null, title: 'Workout', groups: [] };
  await client.post('/rpc/tasks/update').send({ json: { ...task, steps: [pushUps] } });
  return { client, task, pushUps, id, stepId };
}
