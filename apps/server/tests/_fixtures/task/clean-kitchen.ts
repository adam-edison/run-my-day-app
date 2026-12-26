import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { openTaskApiWithClock } from './task-api';

export async function openCleanKitchen(floorId: string) {
  const clock = new ClockClientFake(new Date('2026-12-12T15:00:00.000Z'));
  const client = openTaskApiWithClock('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', clock).set(
    'X-CSRF-Token',
    'orpc'
  );
  const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Dishes' } });
  const { id } = create.body.json;
  const dishesId = create.body.json.steps[0].id;
  await client.post('/rpc/tasks/update').send({
    json: {
      id,
      stepChanges: {
        groups: { added: [], changed: [], deletedIds: [] },
        steps: {
          added: [{ id: floorId, title: 'Floor', estimateSeconds: 300 }],
          changed: [],
          deletedIds: [],
        },
        order: { ids: [dishesId, floorId], isReordered: false },
      },
    },
  });
  return { client, clock, id, dishesId };
}
