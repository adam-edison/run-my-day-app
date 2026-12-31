import {
  toStatusChangedEvents,
  toTaskEditedEvents,
  toUndoneEventIds,
} from '@run-my-day/core/activity-log';
import {
  isTaskChange,
  type Task,
  toCompletionUndo,
  type UndoCompletionRequest,
} from '@run-my-day/core/task';

import type { ActivityLogRepositoryInterface } from '../activity-log/activity-log.domain';
import type {
  AppliedChangeRepositoryInterface,
  AppliedCompletion,
} from '../applied-change/applied-change.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type {
  CompletionUndoServiceInterface,
  CompletionUndoServiceInput,
  TaskRepositoryInterface,
} from './task.domain';
import type { TaskRecurrenceServiceInterface } from './task-recurrence.domain';
import { CompletionUndoOutdatedError, TaskLockedError } from './task.error';

export class CompletionUndoService implements CompletionUndoServiceInterface {
  private readonly userId: string;
  private readonly taskRepository: TaskRepositoryInterface;
  private readonly activityLogRepository: ActivityLogRepositoryInterface;
  private readonly appliedChangeRepository: AppliedChangeRepositoryInterface;
  private readonly taskRecurrenceService: TaskRecurrenceServiceInterface;
  private readonly clockClient: ClockClientInterface;

  constructor(input: CompletionUndoServiceInput) {
    this.userId = input.signedInUser.id;
    this.taskRepository = input.taskRepository;
    this.activityLogRepository = input.activityLogRepository;
    this.appliedChangeRepository = input.appliedChangeRepository;
    this.taskRecurrenceService = input.taskRecurrenceService;
    this.clockClient = input.clockClient;
  }

  async undoCompletion({ id, completionId }: UndoCompletionRequest): Promise<Task> {
    const saved = await this.taskRepository.lockTask({ id }, this.userId);
    const before = await this.taskRecurrenceService.toCurrentTask(saved);
    const completion = await this.findCompletion(id, completionId);
    const result = toCompletionUndo(before, completion);

    if (result.type === 'refused') {
      throw result.refusal === 'taskLocked'
        ? new TaskLockedError()
        : new CompletionUndoOutdatedError();
    }

    const after = await this.taskRepository.updateTask(result.task, this.userId);
    const itemIds = [id, ...before.steps.map(step => step.id)];
    const events = await this.activityLogRepository.findItemEvents(itemIds, this.userId);
    const undoneEventIds = toUndoneEventIds(events, {
      occurredAt: completion.occurredAt,
      changedStepIds: result.changedStepIds,
      isTaskChange: isTaskChange(completion),
      isReopened: result.isReopened,
    });
    await this.removeFromLog(undoneEventIds, before, after);
    return after;
  }

  private async findCompletion(taskId: string, completionId: string): Promise<AppliedCompletion> {
    const completions = await this.appliedChangeRepository.findCompletions(
      completionId,
      this.userId
    );
    const completion = completions.find(candidate => candidate.taskId === taskId);

    if (completion === undefined) {
      throw new CompletionUndoOutdatedError();
    }

    return completion;
  }

  private async removeFromLog(eventIds: string[], before: Task, after: Task): Promise<void> {
    if (eventIds.length === 0) {
      const occurredAt = this.clockClient.now().toISOString();
      const undoEvents = [
        ...toStatusChangedEvents(before, after, occurredAt),
        ...toTaskEditedEvents(before, after, occurredAt),
      ];
      await this.activityLogRepository.addEvents(undoEvents, this.userId);
    }

    for (const eventId of eventIds) {
      await this.activityLogRepository.deleteEvent(eventId, this.userId);
    }
  }
}
