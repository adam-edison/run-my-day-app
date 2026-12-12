import type { ActivityEvent, NewActivityEvent } from '@run-my-day/core/activity-log';

import type { api } from '../api/api.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { DatabaseTransaction } from '../database/database.domain';

export interface ActivityLogRepositoryInterface {
  addEvents(events: NewActivityEvent[], userId: string): Promise<void>;
  findEvents(userId: string): Promise<ActivityEvent[]>;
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
