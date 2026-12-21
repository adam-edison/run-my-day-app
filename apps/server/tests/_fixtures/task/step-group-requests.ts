import { openTaskApi } from './task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

export async function createTabata() {
  const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
  const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Tabata' } });
  return { client, id: create.body.json.id, firstStepId: create.body.json.steps[0].id };
}

export function toTabataSteps(firstStepId: string, groupIds: (string | null)[]) {
  return [
    { id: firstStepId, title: 'Work', estimateSeconds: 20, groupId: groupIds[0] },
    { title: 'Rest', estimateSeconds: 10, groupId: groupIds[1] },
    { title: 'Set break', estimateSeconds: 60, groupId: groupIds[2] },
  ];
}

export function toTabataUpdate(id: string, groups: unknown[], steps: unknown[]) {
  return { json: { id, title: 'Tabata', due: null, repeat: null, groups, steps } };
}
