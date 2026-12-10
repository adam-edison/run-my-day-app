import { asValue } from 'awilix';
import request from 'supertest';

import { SignedInAuthenticationClientFake } from '../../_fakes/authentication/authentication-client.fake';
import { TaskRepositoryFake } from '../../_fakes/task/task-repository.fake';
import { createTestAppContainer } from '../test-app.container';

export function openTaskApi(userId: string) {
  const { appContainer } = createTestAppContainer();
  appContainer.register({
    authenticationClient: asValue(new SignedInAuthenticationClientFake({ id: userId })),
    taskRepository: asValue(new TaskRepositoryFake()),
  });
  const app = appContainer.cradle.appRouter.createApp();
  return request.agent(app).set('X-CSRF-Token', 'orpc');
}
