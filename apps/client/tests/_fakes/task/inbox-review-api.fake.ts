import {
  type InboxReviewApiInterface,
  type InboxReviewRejection,
  isOpenTask,
  type ReviewTaskRequest,
  type ReviewTaskResult,
  reviewInboxTask,
} from '@run-my-day/core/inbox-review';
import type { Task } from '@run-my-day/core/task';

import type { TaskApiFake } from './task-api.fake';

export class InboxReviewApiFake implements InboxReviewApiInterface {
  readonly requests: ReviewTaskRequest[] = [];
  private readonly taskApi: TaskApiFake;

  constructor(taskApi: TaskApiFake) {
    this.taskApi = taskApi;
  }

  async reviewTask(request: ReviewTaskRequest, signal: AbortSignal): Promise<ReviewTaskResult> {
    this.requests.push(request);
    const loaded = await this.taskApi.getTask({ id: request.id }, signal);

    if (loaded.type !== 'loaded') {
      return { type: 'rejected', rejection: 'notFound' };
    }

    const targetRejection = await this.readTargetRejection(request, signal);

    if (targetRejection !== 'none') {
      return { type: 'rejected', rejection: targetRejection };
    }

    const outcome = reviewInboxTask(loaded.task, request.review);

    if (outcome.type === 'notInInbox') {
      return { type: 'reviewed', task: loaded.task };
    }

    const reviewed = toReviewedTask(loaded.task, outcome.change);
    this.taskApi.storeTask(reviewed);
    return { type: 'reviewed', task: reviewed };
  }

  private async readTargetRejection(
    { review }: ReviewTaskRequest,
    signal: AbortSignal
  ): Promise<InboxReviewRejection | 'none'> {
    if (review.action !== 'markDuplicate') {
      return 'none';
    }

    const target = await this.taskApi.getTask({ id: review.duplicateOfTaskId }, signal);

    if (target.type !== 'loaded') {
      return 'duplicateTargetGone';
    }

    return isOpenTask(target.task) ? 'none' : 'duplicateTargetClosed';
  }
}

function toReviewedTask(
  task: Task,
  { status, snoozedUntil }: { status: Task['status']; snoozedUntil: string | null }
): Task {
  const reviewed = { ...task, status };
  delete reviewed.snoozedUntil;
  return snoozedUntil === null ? reviewed : { ...reviewed, snoozedUntil };
}
