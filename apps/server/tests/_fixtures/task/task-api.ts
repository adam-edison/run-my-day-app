import { asValue } from 'awilix';
import request from 'supertest';

import { ActivityLogRepositoryFake } from '../../_fakes/activity-log/activity-log-repository.fake';
import { AnnouncementSettingsRepositoryFake } from '../../_fakes/announcement-settings/announcement-settings-repository.fake';
import { AppliedChangeRepositoryFake } from '../../_fakes/applied-change/applied-change-repository.fake';
import { SignedInAuthenticationClientFake } from '../../_fakes/authentication/authentication-client.fake';
import { BlockRepositoryFake } from '../../_fakes/block/block-repository.fake';
import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { DayAndTimeRepositoryFake } from '../../_fakes/day-and-time/day-and-time-repository.fake';
import { DefaultSoundRepositoryFake } from '../../_fakes/default-sound/default-sound-repository.fake';
import { LabelRepositoryFake } from '../../_fakes/label/label-repository.fake';
import { OwnSoundRepositoryFake } from '../../_fakes/own-sound/own-sound-repository.fake';
import { PlaylistRepositoryFake } from '../../_fakes/playlist/playlist-repository.fake';
import { RoutineRepositoryFake } from '../../_fakes/routine/routine-repository.fake';
import { RunningDeviceRepositoryFake } from '../../_fakes/running-device/running-device-repository.fake';
import { TaskRepositoryFake } from '../../_fakes/task/task-repository.fake';
import { TaskCommentRepositoryFake } from '../../_fakes/task-comment/task-comment-repository.fake';
import { TaskViewRepositoryFake } from '../../_fakes/task-view/task-view-repository.fake';
import { TrackPlayRepositoryFake } from '../../_fakes/track-play/track-play-repository.fake';
import { createTestAppContainer } from '../test-app.container';

export function openTaskApi(userId: string, currentTime = new Date('2026-12-10T10:00:00.000Z')) {
  return openTaskApiWithClock(userId, new ClockClientFake(currentTime));
}

export function openTaskApiWithClock(userId: string, clockClient: ClockClientFake) {
  const appContainer = createTaskApiContainer(userId, clockClient);
  const app = appContainer.cradle.appRouter.createApp();
  return request.agent(app);
}

export function createTaskApiContainer(userId: string, clockClient: ClockClientFake) {
  const { appContainer } = createTestAppContainer();
  appContainer.register({
    authenticationClient: asValue(new SignedInAuthenticationClientFake({ id: userId })),
    taskRepository: asValue(new TaskRepositoryFake()),
    taskCommentRepository: asValue(new TaskCommentRepositoryFake()),
    routineRepository: asValue(new RoutineRepositoryFake()),
    playlistRepository: asValue(new PlaylistRepositoryFake()),
    blockRepository: asValue(new BlockRepositoryFake()),
    trackPlayRepository: asValue(new TrackPlayRepositoryFake()),
    labelRepository: asValue(new LabelRepositoryFake()),
    ownSoundRepository: asValue(new OwnSoundRepositoryFake()),
    taskViewRepository: asValue(new TaskViewRepositoryFake()),
    activityLogRepository: asValue(new ActivityLogRepositoryFake()),
    runningDeviceRepository: asValue(new RunningDeviceRepositoryFake()),
    appliedChangeRepository: asValue(new AppliedChangeRepositoryFake()),
    dayAndTimeRepository: asValue(new DayAndTimeRepositoryFake()),
    announcementSettingsRepository: asValue(new AnnouncementSettingsRepositoryFake()),
    defaultSoundRepository: asValue(new DefaultSoundRepositoryFake()),
    clockClient: asValue(clockClient),
  });
  return appContainer;
}

export async function createTaskThroughApi(userId: string, title: string) {
  const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
  const create = await client.post('/rpc/tasks/create').send({ json: { title } });
  return { client, task: create.body.json };
}
