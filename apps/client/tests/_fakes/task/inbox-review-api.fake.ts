import {
  type InboxReviewApiInterface,
  type ReviewTaskRequest,
  type ReviewTaskResult,
  reviewInboxTask,
} from '@run-my-day/core/inbox-review';
import type { Task } from '@run-my-day/core/task';
import type { TaskEditorApiInterface } from '@run-my-day/core/task-editor';

export class InboxReviewApiFake implements InboxReviewApiInterface {
  readonly requests: ReviewTaskRequest[] = [];
  private readonly taskApi: TaskEditorApiInterface;

  constructor(taskApi: TaskEditorApiInterface) {
    this.taskApi = taskApi;
  }

  async reviewTask(request: ReviewTaskRequest, signal: AbortSignal): Promise<ReviewTaskResult> {
    this.requests.push(request);
    const loaded = await this.taskApi.getTask({ id: request.id }, signal);

    if (loaded.type !== 'loaded') {
      return { type: 'rejected', rejection: 'notFound' };
    }

    if (!(await this.isTargetFound(request, signal))) {
      return { type: 'rejected', rejection: 'duplicateTargetGone' };
    }

    const outcome = reviewInboxTask(loaded.task, request.review);

    if (outcome.type === 'notInInbox') {
      return { type: 'reviewed', task: loaded.task };
    }

    return { type: 'reviewed', task: toReviewedTask(loaded.task, outcome.change) };
  }

  private async isTargetFound({ review }: ReviewTaskRequest, signal: AbortSignal) {
    if (review.action !== 'markDuplicate') {
      return true;
    }

    const target = await this.taskApi.getTask({ id: review.duplicateOfTaskId }, signal);
    return target.type === 'loaded';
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
