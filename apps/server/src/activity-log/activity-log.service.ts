import type { ActivityEvent } from '@run-my-day/core/activity-log';

import type {
  ActivityLogRepositoryInterface,
  ActivityLogServiceInput,
  ActivityLogServiceInterface,
} from './activity-log.domain';

export class ActivityLogService implements ActivityLogServiceInterface {
  private readonly activityLogRepository: ActivityLogRepositoryInterface;
  private readonly userId: string;

  constructor({ signedInUser, activityLogRepository }: ActivityLogServiceInput) {
    this.userId = signedInUser.id;
    this.activityLogRepository = activityLogRepository;
  }

  findEvents(): Promise<ActivityEvent[]> {
    return this.activityLogRepository.findEvents(this.userId);
  }
}
