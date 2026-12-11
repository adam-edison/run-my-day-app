import { toCommentDeletedEvent, toCommentEditedEvents } from '@run-my-day/core/activity-log';
import type {
  AddTaskCommentRequest,
  TaskComment,
  TaskCommentIdRequest,
  TaskCommentsRequest,
  UpdateTaskCommentRequest,
} from '@run-my-day/core/task-comment';

import type { ActivityLogRepositoryInterface } from '../activity-log/activity-log.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { TaskRepositoryInterface } from '../task/task.domain';
import type {
  TaskCommentRepositoryInterface,
  TaskCommentServiceInput,
  TaskCommentServiceInterface,
} from './task-comment.domain';

export class TaskCommentService implements TaskCommentServiceInterface {
  private readonly taskRepository: TaskRepositoryInterface;
  private readonly taskCommentRepository: TaskCommentRepositoryInterface;
  private readonly activityLogRepository: ActivityLogRepositoryInterface;
  private readonly clockClient: ClockClientInterface;
  private readonly userId: string;

  constructor({
    signedInUser,
    taskRepository,
    taskCommentRepository,
    activityLogRepository,
    clockClient,
  }: TaskCommentServiceInput) {
    this.userId = signedInUser.id;
    this.taskRepository = taskRepository;
    this.taskCommentRepository = taskCommentRepository;
    this.activityLogRepository = activityLogRepository;
    this.clockClient = clockClient;
  }

  async findComments(request: TaskCommentsRequest): Promise<TaskComment[]> {
    await this.taskRepository.getTask({ id: request.taskId }, this.userId);
    return this.taskCommentRepository.findComments(request, this.userId);
  }

  async addComment({ taskId, text }: AddTaskCommentRequest): Promise<TaskComment> {
    await this.taskRepository.getTask({ id: taskId }, this.userId);
    return this.taskCommentRepository.addComment({ taskId, text, userId: this.userId });
  }

  async editComment(request: UpdateTaskCommentRequest): Promise<TaskComment> {
    const before = await this.taskCommentRepository.getComment(request, this.userId);
    const after = await this.taskCommentRepository.updateComment(request, this.userId);
    const occurredAt = this.readTime();
    const events = toCommentEditedEvents(before, after, occurredAt);
    await this.activityLogRepository.addEvents(events, this.userId);
    return after;
  }

  async deleteComment(request: TaskCommentIdRequest): Promise<void> {
    const comment = await this.taskCommentRepository.deleteComment(request, this.userId);
    const occurredAt = this.readTime();
    const event = toCommentDeletedEvent(comment, occurredAt);
    await this.activityLogRepository.addEvents([event], this.userId);
  }

  private readTime(): string {
    return this.clockClient.now().toISOString();
  }
}
