import { type CommentState, toCommentEditAction } from '@run-my-day/core/activity-log';
import type {
  AddTaskCommentRequest,
  EditTaskCommentRequest,
  TaskComment,
  TaskCommentIdRequest,
  TaskCommentsRequest,
} from '@run-my-day/core/task-comment';

import type { ItemEditLogServiceInterface } from '../activity-log/activity-log.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { OpenTaskLockServiceInterface } from '../task/open-task-lock.domain';
import type { TaskRepositoryInterface } from '../task/task.domain';
import type {
  CommentChangeRecord,
  TaskCommentRepositoryInterface,
  TaskCommentServiceInput,
  TaskCommentServiceInterface,
} from './task-comment.domain';

const missingComment: CommentState = { type: 'missing' };

export class TaskCommentService implements TaskCommentServiceInterface {
  private readonly taskRepository: TaskRepositoryInterface;
  private readonly openTaskLockService: OpenTaskLockServiceInterface;
  private readonly taskCommentRepository: TaskCommentRepositoryInterface;
  private readonly itemEditLogService: ItemEditLogServiceInterface;
  private readonly clockClient: ClockClientInterface;
  private readonly userId: string;

  constructor({
    signedInUser,
    taskRepository,
    openTaskLockService,
    taskCommentRepository,
    itemEditLogService,
    clockClient,
  }: TaskCommentServiceInput) {
    this.userId = signedInUser.id;
    this.taskRepository = taskRepository;
    this.openTaskLockService = openTaskLockService;
    this.taskCommentRepository = taskCommentRepository;
    this.itemEditLogService = itemEditLogService;
    this.clockClient = clockClient;
  }

  async findComments(request: TaskCommentsRequest): Promise<TaskComment[]> {
    await this.taskRepository.getTask({ id: request.taskId }, this.userId);
    return this.taskCommentRepository.findComments(request, this.userId);
  }

  async addComment({ editEventId, ...fields }: AddTaskCommentRequest): Promise<TaskComment> {
    const { taskId } = fields;
    await this.openTaskLockService.lockOpenTask(taskId);
    const { comment, isNew } = await this.taskCommentRepository.addComment({
      ...fields,
      userId: this.userId,
    });

    if (isNew) {
      const after = toCommentState(comment);
      await this.recordChange({ taskId, comment, editEventId, before: missingComment, after });
    }

    return comment;
  }

  async editComment(request: EditTaskCommentRequest): Promise<TaskComment> {
    const { taskId, editEventId } = request;
    await this.openTaskLockService.lockOpenTask(taskId);
    const before = await this.taskCommentRepository.findComment(request, this.userId);
    const comment = await this.taskCommentRepository.editComment(request, this.userId);
    const change = { before: toCommentState(before), after: toCommentState(comment) };
    await this.recordChange({ taskId, comment, editEventId, ...change });
    return comment;
  }

  async deleteComment(request: TaskCommentIdRequest): Promise<void> {
    const { taskId, editEventId } = request;
    await this.openTaskLockService.lockOpenTask(taskId);
    const comment = await this.taskCommentRepository.deleteComment(request, this.userId);
    const before = toCommentState(comment);
    await this.recordChange({ taskId, comment, editEventId, before, after: missingComment });
  }

  private async recordChange({
    taskId,
    comment,
    editEventId,
    before,
    after,
  }: CommentChangeRecord): Promise<void> {
    const occurredAt = this.clockClient.now().toISOString();
    const change = { commentId: comment.id, taskId, before, after };
    await this.itemEditLogService.recordItemEdit({
      itemId: comment.id,
      editEventId,
      occurredAt,
      toAction: openEvents => toCommentEditAction(openEvents, change, occurredAt),
    });
  }
}

function toCommentState({ text }: TaskComment): CommentState {
  return { type: 'present', text };
}
