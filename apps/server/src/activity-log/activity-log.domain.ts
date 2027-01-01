import type {
  ActivityEvent,
  EditEventAction,
  NewActivityEvent,
} from '@run-my-day/core/activity-log';
import type { OwnSound } from '@run-my-day/core/own-sound';
import type { LastTaskRun } from '@run-my-day/core/skipped-task';
import type { RoutineRunStart } from '@run-my-day/core/routine';
import type { LoggedRunEnd, LoggedRunStart } from '@run-my-day/core/routine-run';
import type { Task } from '@run-my-day/core/task';

import type { api } from '../api/api.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { DatabaseTransaction } from '../database/database.domain';
import type { MusicSettingServiceInterface } from '../music-setting/music-setting.domain';

export const runEventTypes: ActivityEvent['eventType'][] = [
  'runStarted',
  'runEnded',
  'run',
  'paused',
  'resumed',
  'extended',
];

export interface ActivityLogRepositoryInterface {
  addEvents(events: NewActivityEvent[], userId: string): Promise<string[]>;
  addEventWithId(event: NewActivityEvent, id: string, userId: string): Promise<string[]>;
  findEvents(userId: string): Promise<ActivityEvent[]>;
  findSavedEventIds(ids: string[], userId: string): Promise<string[]>;
  findLatestChanges(itemId: string, userId: string): Promise<ActivityEvent[]>;
  findItemEvents(itemIds: string[], userId: string): Promise<ActivityEvent[]>;
  findLatestRunStarts(userId: string): Promise<RoutineRunStart[]>;
  findLastStepRuns(userId: string): Promise<ActivityEvent[]>;
  replaceEvent(event: ActivityEvent, userId: string): Promise<void>;
  deleteEvent(id: string, userId: string): Promise<void>;
}

export interface DerivedIdClientInterface {
  toDerivedId(namespaceId: string, name: string): string;
}

export interface StepEditRecord {
  before: Task;
  after: Task;
  ownSounds: OwnSound[];
  editEventId: string | null;
  occurredAt: string;
}

export interface StepEditLogServiceInterface {
  recordStepEdits(record: StepEditRecord): Promise<void>;
}

export interface StepEditLogServiceInput {
  musicSettingService: MusicSettingServiceInterface;
  itemEditLogService: ItemEditLogServiceInterface;
}

export interface GroupEditRecord {
  before: Task;
  after: Task;
  editEventId: string | null;
  occurredAt: string;
}

export interface GroupEditLogServiceInterface {
  recordGroupEdits(record: GroupEditRecord): Promise<void>;
}

export interface GroupEditLogServiceInput {
  itemEditLogService: ItemEditLogServiceInterface;
}

export interface TaskEditRecord {
  taskId: string;
  editEventId: string | null;
  edits: NewActivityEvent[];
  occurredAt: string;
}

export interface TaskEditLogServiceInterface {
  recordTaskEdits(record: TaskEditRecord): Promise<string[]>;
}

export interface TaskEditLogServiceInput {
  signedInUser: SignedInUser;
  activityLogRepository: ActivityLogRepositoryInterface;
}

export interface ItemEdit {
  itemId: string;
  editEventId: string | null;
  occurredAt: string;
  toAction: (openEvents: ActivityEvent[]) => EditEventAction;
}

export interface ItemEditLogServiceInterface {
  recordItemEdit(edit: ItemEdit): Promise<void>;
}

export interface ItemEditLogServiceInput {
  signedInUser: SignedInUser;
  activityLogRepository: ActivityLogRepositoryInterface;
  derivedIdClient: DerivedIdClientInterface;
}

export interface ActivityLogServiceInterface {
  findEvents(): Promise<ActivityEvent[]>;
  recordRunStart(record: LoggedRunStart): Promise<void>;
  recordRunEnd(record: LoggedRunEnd): Promise<void>;
  findLastTaskRuns(): Promise<LastTaskRun[]>;
  findEndedRunIds(runIds: string[]): Promise<string[]>;
}

export interface ActivityLogRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface ActivityLogServiceInput {
  signedInUser: SignedInUser;
  activityLogRepository: ActivityLogRepositoryInterface;
  derivedIdClient: DerivedIdClientInterface;
}

export interface ActivityLogControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}
