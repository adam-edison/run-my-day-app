import type {
  ActivityEvent,
  NewActivityEvent,
  TaskEditedEvent,
} from '@run-my-day/core/activity-log';

import type { api } from '../api/api.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { DatabaseTransaction } from '../database/database.domain';

export interface ActivityLogRepositoryInterface {
  addEvents(events: NewActivityEvent[], userId: string): Promise<string[]>;
  addEventWithId(event: NewActivityEvent, id: string, userId: string): Promise<string[]>;
  findEvents(userId: string): Promise<ActivityEvent[]>;
  findLatestEvents(itemId: string, userId: string): Promise<ActivityEvent[]>;
  findItemEvents(itemIds: string[], userId: string): Promise<ActivityEvent[]>;
  replaceEditedEvent(event: TaskEditedEvent, userId: string): Promise<void>;
  deleteEvent(id: string, userId: string): Promise<void>;
}

export interface ActivityLogServiceInterface {
  findEvents(): Promise<ActivityEvent[]>;
}

export interface ActivityLogRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface ActivityLogServiceInput {
  signedInUser: SignedInUser;
  activityLogRepository: ActivityLogRepositoryInterface;
}

export interface ActivityLogControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}
