import { openTaskApi } from './task-api';

export async function openTaskWithComments(userId: string) {
  const client = openTaskApi(userId, new Date('2026-12-10T10:00:00.000Z')).set(
    'X-CSRF-Token',
    'orpc'
  );
  const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Fix sink' } });
  return { client, taskId: create.body.json.id };
}

export function isCommentEvent(event: { itemType: string }): boolean {
  return event.itemType === 'comment';
}
