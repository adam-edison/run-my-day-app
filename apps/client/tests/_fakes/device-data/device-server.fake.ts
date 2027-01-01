import type { Block } from '@run-my-day/core/block';
import type { Label } from '@run-my-day/core/label';
import type { OwnSound } from '@run-my-day/core/own-sound';
import type { Playlist } from '@run-my-day/core/playlist';
import type { Routine } from '@run-my-day/core/routine';
import type { Task } from '@run-my-day/core/task';
import type { TaskView } from '@run-my-day/core/task-view';

import type { DeviceServerApis } from '../../../src/device-data/device-server.domain';
import { AnnouncementSettingsServerFake } from '../announcement/announcement-settings-server.fake';
import { DefaultSoundServerFake } from '../announcement/default-sound-server.fake';
import { SessionFake } from '../authentication/session.fake';
import { BlockApiFake } from '../block/block-api.fake';
import { ConnectionEventsFake } from '../connection/connection-events.fake';
import { ChangeStreamFake } from './change-stream.fake';
import { DeviceCopyApiFake } from './device-copy-api.fake';
import { DayAndTimeApiFake } from '../day-and-time/day-and-time-api.fake';
import { IdClientFake } from '../id/id-client.fake';
import { LabelServerFake } from '../label/label-server.fake';
import { TrackPlayServerFake } from '../music-library/track-play-server.fake';
import { OwnSoundServerFake } from '../own-sound/own-sound-server.fake';
import { PlaylistApiFake } from '../playlist/playlist-api.fake';
import { CurrentTasksRoutineApiFake } from '../routine/current-tasks-routine-api.fake';
import { RunLogServerFake } from '../routine-run/run-log-server.fake';
import { RunningDeviceServerFake } from '../routine-run/running-device-server.fake';
import { RunTaskApiFake } from '../task/run-task-api.fake';
import type { TaskApiFake } from '../task/task-api.fake';
import { TaskViewServerFake } from '../task-view/task-view-server.fake';

interface DeviceServerContents {
  tasks?: Task[];
  taskViews?: TaskView[];
  routines?: Routine[];
  playlists?: Playlist[];
  blocks?: Block[];
  labels?: Label[];
  ownSounds?: OwnSound[];
}

type ServerMethod = {
  [Api in keyof DeviceServerApis]: keyof DeviceServerApis[Api];
}[keyof DeviceServerApis];

const answerMilliseconds = 100;

export class DeviceServerFake {
  readonly session = new SessionFake('signed-in');
  readonly connectionEvents = new ConnectionEventsFake();
  readonly ids = new IdClientFake();
  readonly changeStream = new ChangeStreamFake();
  readonly taskApi: TaskApiFake;
  readonly routineApi: CurrentTasksRoutineApiFake;
  readonly taskViewApi: TaskViewServerFake;
  readonly playlistApi: PlaylistApiFake;
  readonly blockApi: BlockApiFake;
  readonly trackPlayApi = new TrackPlayServerFake();
  readonly announcementSettingsApi = new AnnouncementSettingsServerFake();
  readonly defaultSoundApi = new DefaultSoundServerFake();
  readonly labelApi: LabelServerFake;
  readonly ownSoundApi: OwnSoundServerFake;
  readonly runLogApi = new RunLogServerFake();
  readonly runningDeviceApi = new RunningDeviceServerFake(this.runLogApi);
  readonly apis: DeviceServerApis;
  private readonly failing = new Set<string>();
  private readonly losing = new Set<string>();
  private readonly refusals = new Map<string, string>();
  private isSessionExpired = false;

  constructor({
    tasks = [],
    taskViews = [],
    routines = [],
    playlists = [],
    blocks = [],
    labels = [],
    ownSounds = [],
  }: DeviceServerContents = {}) {
    this.taskApi = new RunTaskApiFake(tasks);
    this.routineApi = new CurrentTasksRoutineApiFake(
      routines,
      this.taskApi,
      taskViews.map(view => ({ ...view, tasks: [] }))
    );
    this.taskViewApi = new TaskViewServerFake(taskViews);
    this.playlistApi = new PlaylistApiFake(playlists);
    this.blockApi = new BlockApiFake(blocks);
    this.labelApi = new LabelServerFake(labels);
    this.ownSoundApi = new OwnSoundServerFake(ownSounds);
    const listApis = {
      taskApi: this.toAnswering(this.taskApi),
      taskViewApi: this.toAnswering(this.taskViewApi),
      routineApi: this.toAnswering(this.routineApi),
      playlistApi: this.toAnswering(this.playlistApi),
      blockApi: this.toAnswering(this.blockApi),
      trackPlayApi: this.toAnswering(this.trackPlayApi),
      announcementSettingsApi: this.toAnswering(this.announcementSettingsApi),
      defaultSoundApi: this.toAnswering(this.defaultSoundApi),
      labelApi: this.toAnswering(this.labelApi),
      ownSoundApi: this.toAnswering(this.ownSoundApi),
      dayAndTimeApi: this.toAnswering(new DayAndTimeApiFake()),
    };
    const deviceCopyApi = new DeviceCopyApiFake(listApis, this.runningDeviceApi, this.runLogApi);
    const runApis = {
      runLogApi: this.toAnswering(this.runLogApi),
      runningDeviceApi: this.toAnswering(this.runningDeviceApi),
    };
    this.apis = { ...listApis, ...runApis, deviceCopyApi };
  }

  fail(method: ServerMethod): void {
    this.failing.add(method);
  }

  loseNextAnswer(method: ServerMethod): void {
    this.losing.add(method);
  }

  refuse(method: ServerMethod, rejection: string): void {
    this.refusals.set(method, rejection);
  }

  accept(method: ServerMethod): void {
    this.failing.delete(method);
    this.refusals.delete(method);
  }

  expireSession(): void {
    this.isSessionExpired = true;
  }

  signIn(): void {
    this.isSessionExpired = false;
    this.session.publish('signed-in');
  }

  private toAnswering<Api extends object>(api: Api): Api {
    return new Proxy(api, {
      get: (target, name) => {
        const method = Reflect.get(target, name) as (...input: unknown[]) => Promise<unknown>;
        return (...input: unknown[]) =>
          this.answer(String(name), () => method.apply(target, input));
      },
    });
  }

  private async answer(method: string, send: () => Promise<unknown>): Promise<unknown> {
    await new Promise(resolve => setTimeout(resolve, answerMilliseconds));

    if (!this.connectionEvents.isOnline() || this.failing.has(method)) {
      throw new Error('The server did not answer');
    }

    if (this.isSessionExpired) {
      this.session.publish('signed-out');
      return toExpiredAnswer(method);
    }

    const rejection = this.refusals.get(method);
    const result = rejection === undefined ? await send() : { type: 'rejected', rejection };

    if (this.losing.delete(method)) {
      throw new Error('The answer of the server was lost');
    }

    return result;
  }
}

function toExpiredAnswer(method: string): unknown {
  if (method.startsWith('list')) {
    throw new Error('The session expired');
  }

  return { type: 'rejected', rejection: 'unauthorized' };
}
