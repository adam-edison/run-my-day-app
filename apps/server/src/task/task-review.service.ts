import { toStatusChangedEvents } from '@run-my-day/core/activity-log';
import { isOpenTask, type ReviewTaskRequest, reviewInboxTask } from '@run-my-day/core/inbox-review';
import type { Task } from '@run-my-day/core/task';

import type { ActivityLogRepositoryInterface } from '../activity-log/activity-log.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type {
  TaskRepositoryInterface,
  TaskReviewRepositoryInterface,
  TaskReviewServiceInput,
  TaskReviewServiceInterface,
} from './task.domain';
import {
  DuplicateTargetClosedError,
  DuplicateTargetNotFoundError,
  TaskNotFoundError,
} from './task.error';

export class TaskReviewService implements TaskReviewServiceInterface {
  private readonly taskRepository: TaskRepositoryInterface;
  private readonly taskReviewRepository: TaskReviewRepositoryInterface;
  private readonly activityLogRepository: ActivityLogRepositoryInterface;
  private readonly clockClient: ClockClientInterface;
  private readonly userId: string;

  constructor(input: TaskReviewServiceInput) {
    this.userId = input.signedInUser.id;
    this.taskRepository = input.taskRepository;
    this.taskReviewRepository = input.taskReviewRepository;
    this.activityLogRepository = input.activityLogRepository;
    this.clockClient = input.clockClient;
  }

  async reviewTask({ id, review }: ReviewTaskRequest): Promise<Task> {
    const before = await this.lockReviewedTasks({ id, review });
    const outcome = reviewInboxTask(before, review);

    if (outcome.type === 'notInInbox') {
      return before;
    }

    await this.taskReviewRepository.saveReview({ id, ...outcome.change }, this.userId);
    const after = await this.taskRepository.getTask({ id }, this.userId);
    const occurredAt = this.clockClient.now().toISOString();
    const events = toStatusChangedEvents(before, after, occurredAt);
    await this.activityLogRepository.addEvents(events, this.userId);
    return after;
  }

  private async lockReviewedTasks({ id, review }: ReviewTaskRequest): Promise<Task> {
    if (review.action !== 'markDuplicate') {
      return this.taskRepository.lockTask({ id }, this.userId);
    }

    if (id < review.duplicateOfTaskId) {
      const reviewed = await this.taskRepository.lockTask({ id }, this.userId);
      await this.lockDuplicateTarget(review.duplicateOfTaskId);
      return reviewed;
    }

    await this.lockDuplicateTarget(review.duplicateOfTaskId);
    return this.taskRepository.lockTask({ id }, this.userId);
  }

  private async lockDuplicateTarget(id: string): Promise<void> {
    const target = await this.lockExistingTask(id);

    if (!isOpenTask(target)) {
      throw new DuplicateTargetClosedError();
    }
  }

  private async lockExistingTask(id: string): Promise<Task> {
    try {
      return await this.taskRepository.lockTask({ id }, this.userId);
    } catch (error) {
      throw error instanceof TaskNotFoundError ? new DuplicateTargetNotFoundError() : error;
    }
  }
}
