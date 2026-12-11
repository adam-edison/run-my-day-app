import { asValue } from 'awilix';
import request from 'supertest';

import { ActivityLogRepositoryFake } from '../../_fakes/activity-log/activity-log-repository.fake';
import { SignedInAuthenticationClientFake } from '../../_fakes/authentication/authentication-client.fake';
import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { RoutineRepositoryFake } from '../../_fakes/routine/routine-repository.fake';
import { TaskRepositoryFake } from '../../_fakes/task/task-repository.fake';
import { TaskCommentRepositoryFake } from '../../_fakes/task-comment/task-comment-repository.fake';
import { createTestAppContainer } from '../test-app.container';

export function openTaskApi(userId: string, currentTime = new Date('2026-12-10T10:00:00.000Z')) {
  const { appContainer } = createTestAppContainer();
  appContainer.register({
    authenticationClient: asValue(new SignedInAuthenticationClientFake({ id: userId })),
    taskRepository: asValue(new TaskRepositoryFake()),
    taskCommentRepository: asValue(new TaskCommentRepositoryFake()),
    routineRepository: asValue(new RoutineRepositoryFake()),
    activityLogRepository: asValue(new ActivityLogRepositoryFake()),
    clockClient: asValue(new ClockClientFake(currentTime)),
  });
  const app = appContainer.cradle.appRouter.createApp();
  return request.agent(app);
}
