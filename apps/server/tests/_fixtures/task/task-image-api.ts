import { asValue } from 'awilix';
import request from 'supertest';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { ImageStorageClientFake } from '../../_fakes/image-storage/image-storage-client.fake';
import { TaskImageRepositoryFake } from '../../_fakes/task-image/task-image-repository.fake';
import { createTaskApiContainer } from './task-api';

export const JPEG_BYTES = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);

export async function openTaskWithImages(userId: string) {
  const appContainer = createTaskApiContainer(userId, new ClockClientFake(new Date()));
  const imageStorageClient = new ImageStorageClientFake();
  const taskImageRepository = new TaskImageRepositoryFake();
  appContainer.register({
    imageStorageClient: asValue(imageStorageClient),
    taskImageRepository: asValue(taskImageRepository),
  });
  const app = appContainer.cradle.appRouter.createApp();
  const client = request.agent(app).set('X-CSRF-Token', 'orpc');
  const create = await client
    .post('/rpc/tasks/create')
    .send({ json: { title: 'Fix the bike light' } });
  const [step] = create.body.json.steps;
  return {
    client,
    taskId: create.body.json.id,
    stepId: step.id,
    imageStorageClient,
    taskImageRepository,
  };
}
