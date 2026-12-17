import {
  toCommentDeletedEvents,
  toStatusChangedEvents,
  toTaskAddedEvent,
  toTaskDeletedEvent,
  toTaskEditedEvents,
} from '@run-my-day/core/activity-log';
import {
  type CreateTaskRequest,
  defaultStepEstimateSeconds,
  defaultStepLoopCount,
  isDoneStepChanged,
  isEndCountBelowCompletions,
  keepCompletions,
  isLockedTaskEdited,
  keepLoopCounts,
  keepStepProgress,
  type SavedTask,
  type Task,
  type TaskEdit,
  type TaskIdRequest,
  toLastCompletedAt,
  toStatusAfterSteps,
  type UpdateTaskRequest,
} from '@run-my-day/core/task';

import type {
  ActivityLogRepositoryInterface,
  StepEditLogServiceInterface,
  TaskEditLogServiceInterface,
} from '../activity-log/activity-log.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { TaskCommentRepositoryInterface } from '../task-comment/task-comment.domain';
import type {
  TaskRecurrenceServiceInterface,
  TaskRepositoryInterface,
  TaskServiceInput,
  TaskServiceInterface,
} from './task.domain';
import { DoneStepChangedError, EndCountBelowCompletionsError, TaskLockedError } from './task.error';

export class TaskService implements TaskServiceInterface {
  private readonly taskRepository: TaskRepositoryInterface;
  private readonly activityLogRepository: ActivityLogRepositoryInterface;
  private readonly stepEditLogService: StepEditLogServiceInterface;
  private readonly taskEditLogService: TaskEditLogServiceInterface;
  private readonly taskRecurrenceService: TaskRecurrenceServiceInterface;
  private readonly taskCommentRepository: TaskCommentRepositoryInterface;
  private readonly clockClient: ClockClientInterface;
  private readonly userId: string;

  constructor({
    signedInUser,
    taskRepository,
    activityLogRepository,
    stepEditLogService,
    taskEditLogService,
    taskRecurrenceService,
    taskCommentRepository,
    clockClient,
  }: TaskServiceInput) {
    this.userId = signedInUser.id;
    this.taskRepository = taskRepository;
    this.activityLogRepository = activityLogRepository;
    this.stepEditLogService = stepEditLogService;
    this.taskEditLogService = taskEditLogService;
    this.taskRecurrenceService = taskRecurrenceService;
    this.taskCommentRepository = taskCommentRepository;
    this.clockClient = clockClient;
  }

  async createTask(request: CreateTaskRequest): Promise<Task> {
    const steps = [
      {
        title: request.title,
        estimateSeconds: defaultStepEstimateSeconds,
        loopCount: defaultStepLoopCount,
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
    ];
    const { task, isNew } = await this.taskRepository.createTask({
      ...request,
      steps,
      userId: this.userId,
    });

    if (!isNew) {
      return task;
    }

    const occurredAt = this.readTime();
    const event = toTaskAddedEvent(task, occurredAt);
    await this.activityLogRepository.addEvents([event], this.userId);
    return task;
  }

  findTasks(): Promise<Task[]> {
    return this.taskRepository.findTasks(this.userId);
  }

  getTask(request: TaskIdRequest): Promise<Task> {
    return this.taskRepository.getTask(request, this.userId);
  }

  async updateTask(request: UpdateTaskRequest): Promise<SavedTask> {
    const { id, title, status, priority, notes, steps, due, repeat } = request;
    const before = await this.taskRepository.lockTask({ id }, this.userId);
    const keptFields = { priority: priority ?? before.priority, notes: notes ?? before.notes };
    const previousRepeat = await this.taskRecurrenceService.findRepeatBeforeRemoval(
      before,
      request
    );
    const savedRepeat = due === null ? null : keepCompletions(previousRepeat, repeat);
    const stepEdits = keepLoopCounts(before.steps, steps);
    const edit = { title, ...keptFields, steps: stepEdits, due, repeat: savedRepeat };

    refuseEdit(before, edit);

    const requestedStatus = status ?? before.status;
    const savedSteps = keepStepProgress(before, stepEdits, requestedStatus);
    const savedStatus = toStatusAfterSteps(savedSteps, requestedStatus);
    const occurredAt = this.readTime();
    const update = {
      id,
      title,
      status: savedStatus,
      ...keptFields,
      steps: savedSteps,
      due,
      repeat: savedRepeat,
      lastCompletedAt: toLastCompletedAt(before, savedStatus, occurredAt),
    };
    const task = await this.taskRepository.updateTask(update, this.userId);
    const edits = toTaskEditedEvents(before, task, occurredAt);
    const editRecord = { taskId: id, editEventId: request.editEventId, edits, occurredAt };
    const editEventIds = await this.taskEditLogService.recordTaskEdits(editRecord);
    const [taskEditEventId = null] = editEventIds;
    const visitId = request.editEventId ?? taskEditEventId;
    const stepEdit = { before, after: task, editEventId: visitId, occurredAt };
    await this.stepEditLogService.recordStepEdits(stepEdit);
    const statusEvents = toStatusChangedEvents(before, task, occurredAt);
    await this.activityLogRepository.addEvents(statusEvents, this.userId);
    const [editEventId = null] = editEventIds;
    const wasOpen = before.status !== 'done';
    const restarted = wasOpen
      ? await this.taskRecurrenceService.restartIfRecurring(task, occurredAt)
      : task;
    return { task: restarted, editEventId };
  }

  async deleteTask(request: TaskIdRequest): Promise<void> {
    const task = await this.taskRepository.lockTask(request, this.userId);
    const commentsRequest = { taskId: task.id };
    const comments = await this.taskCommentRepository.findComments(commentsRequest, this.userId);
    await this.taskRepository.deleteTask(request, this.userId);
    const occurredAt = this.readTime();
    const commentEvents = toCommentDeletedEvents(comments, task.id, occurredAt);
    const event = toTaskDeletedEvent(task, occurredAt);
    await this.activityLogRepository.addEvents([...commentEvents, event], this.userId);
  }

  private readTime(): string {
    return this.clockClient.now().toISOString();
  }
}

function refuseEdit(before: Task, edit: TaskEdit): void {
  if (isLockedTaskEdited(before, edit)) {
    throw new TaskLockedError();
  }

  if (isDoneStepChanged(before.steps, edit.steps)) {
    throw new DoneStepChangedError();
  }

  if (isEndCountBelowCompletions(edit.repeat)) {
    throw new EndCountBelowCompletionsError();
  }
}
