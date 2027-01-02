import type { IncomingHttpHeaders } from 'node:http';

import { implement, type Router } from '@orpc/server';
import { CLIENT_ID_HEADER, contract, RPC_PATH } from '@run-my-day/core/contract';
import type { AwilixContainer } from 'awilix';

import type { ActivityLogServiceInterface } from '../activity-log/activity-log.domain';
import type { AnnouncementSettingsServiceInterface } from '../announcement-settings/announcement-settings.domain';
import type { AppliedChangeServiceInterface } from '../applied-change/applied-change.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { BlockServiceInterface } from '../block/block.domain';
import type {
  CalendarEventsReadServiceInterface,
  CalendarServiceInterface,
  CalendarSettingsServiceInterface,
} from '../calendar/calendar.domain';
import type { DatabaseClientInterface, DatabaseTransaction } from '../database/database.domain';
import type { DayAndTimeServiceInterface } from '../day-and-time/day-and-time.domain';
import type { DefaultSoundServiceInterface } from '../default-sound/default-sound.domain';
import type { HealthReaderInterface } from '../health/health.domain';
import type { LabelServiceInterface } from '../label/label.domain';
import type { OwnSoundServiceInterface } from '../own-sound/own-sound.domain';
import type { PlaylistServiceInterface } from '../playlist/playlist.domain';
import type { RoutineServiceInterface } from '../routine/routine.domain';
import type { RunningDeviceServiceInterface } from '../running-device/running-device.domain';
import type { SignUpRulesReaderInterface } from '../sign-up-rules/sign-up-rules.domain';
import type {
  CompletionUndoServiceInterface,
  TaskProgressServiceInterface,
  TaskServiceInterface,
} from '../task/task.domain';
import type { TaskRecurrenceServiceInterface } from '../task/task-recurrence.domain';
import type { TaskCommentServiceInterface } from '../task-comment/task-comment.domain';
import type { TaskImageServiceInterface } from '../task-image/task-image.domain';
import type { TaskViewServiceInterface } from '../task-view/task-view.domain';
import type { TrackPlayServiceInterface } from '../track-play/track-play.domain';

interface ApiServices {
  appliedChangeService: AppliedChangeServiceInterface;
  signedInUser: SignedInUser;
  databaseClient: DatabaseClientInterface;
  databaseTransaction: DatabaseTransaction;
  healthService: HealthReaderInterface;
  signUpRulesService: SignUpRulesReaderInterface;
  taskService: TaskServiceInterface;
  taskProgressService: TaskProgressServiceInterface;
  completionUndoService: CompletionUndoServiceInterface;
  taskRecurrenceService: TaskRecurrenceServiceInterface;
  taskCommentService: TaskCommentServiceInterface;
  taskImageService: TaskImageServiceInterface;
  routineService: RoutineServiceInterface;
  taskViewService: TaskViewServiceInterface;
  playlistService: PlaylistServiceInterface;
  blockService: BlockServiceInterface;
  trackPlayService: TrackPlayServiceInterface;
  labelService: LabelServiceInterface;
  ownSoundService: OwnSoundServiceInterface;
  activityLogService: ActivityLogServiceInterface;
  runningDeviceService: RunningDeviceServiceInterface;
  dayAndTimeService: DayAndTimeServiceInterface;
  announcementSettingsService: AnnouncementSettingsServiceInterface;
  defaultSoundService: DefaultSoundServiceInterface;
  calendarService: CalendarServiceInterface;
  calendarSettingsService: CalendarSettingsServiceInterface;
  calendarEventsReadService: CalendarEventsReadServiceInterface;
}

export interface ApiContext {
  scope: AwilixContainer<ApiServices>;
  headers: IncomingHttpHeaders;
}

export interface ApiRouterInput {
  healthController: { route: Router<typeof contract.health, ApiContext> };
  signUpRulesController: { route: Router<typeof contract.signUpRules, ApiContext> };
  taskController: { routes: Router<typeof contract.tasks, ApiContext> };
  taskCommentController: { routes: Router<typeof contract.taskComments, ApiContext> };
  taskImageController: { routes: Router<typeof contract.taskImages, ApiContext> };
  routineController: { routes: Router<typeof contract.routines, ApiContext> };
  taskViewController: { routes: Router<typeof contract.taskViews, ApiContext> };
  labelController: { routes: Router<typeof contract.labels, ApiContext> };
  ownSoundController: { routes: Router<typeof contract.ownSounds, ApiContext> };
  playlistController: { routes: Router<typeof contract.playlists, ApiContext> };
  blockController: { routes: Router<typeof contract.blocks, ApiContext> };
  trackPlayController: { routes: Router<typeof contract.trackPlays, ApiContext> };
  activityLogController: { routes: Router<typeof contract.activityLog, ApiContext> };
  runningDeviceController: { routes: Router<typeof contract.runningDevice, ApiContext> };
  dayAndTimeController: { routes: Router<typeof contract.dayAndTime, ApiContext> };
  announcementSettingsController: {
    routes: Router<typeof contract.announcementSettings, ApiContext>;
  };
  defaultSoundController: { routes: Router<typeof contract.defaultSound, ApiContext> };
  deviceSyncController: { routes: Router<typeof contract.deviceSync, ApiContext> };
  calendarController: { routes: Router<typeof contract.calendar, ApiContext> };
}

export const api = implement(contract).$context<ApiContext>();

export const REST_PATH = '/api';

export const API_PATHS = [RPC_PATH, REST_PATH];

export function readClientId(headers: IncomingHttpHeaders): string {
  const clientId = headers[CLIENT_ID_HEADER.toLowerCase()];
  return String(clientId ?? '');
}

export async function resolveApiResult<T>(
  result: Promise<T>,
  toApiError: (error: unknown) => unknown
): Promise<T> {
  try {
    return await result;
  } catch (error) {
    throw toApiError(error);
  }
}

export interface EmptyChange {
  changeId: string | undefined;
  apply: () => Promise<void>;
  toApiError: (error: unknown) => unknown;
}

export async function applyEmptyChangeOnce(
  appliedChangeService: AppliedChangeServiceInterface,
  { changeId, apply, toApiError }: EmptyChange
): Promise<Record<string, never>> {
  const result = appliedChangeService.applyOnce({
    changeId,
    apply,
    readApplied: () => Promise.resolve(),
  });
  await resolveApiResult(result, toApiError);
  return {};
}
