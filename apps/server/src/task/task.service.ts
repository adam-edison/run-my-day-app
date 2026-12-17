import {
  type EditEventAction,
  type NewActivityEvent,
  toEditEventAction,
  toOpenEditEvents,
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
  toStatusAfterSteps,
  type UpdateTaskRequest,
} from '@run-my-day/core/task';

import type {
  ActivityLogRepositoryInterface,
  StepEditLogServiceInterface,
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
  private readonly taskRecurrenceService: TaskRecurrenceServiceInterface;
  private readonly taskCommentRepository: TaskCommentRepositoryInterface;
  private readonly clockClient: ClockClientInterface;
  private readonly userId: string;

  constructor({
    signedInUser,
    taskRepository,
    activityLogRepository,
    stepEditLogService,
    taskRecurrenceService,
    taskCommentRepository,
    clockClient,
  }: TaskServiceInput) {
    this.userId = signedInUser.id;
    this.taskRepository = taskRepository;
    this.activityLogRepository = activityLogRepository;
    this.stepEditLogService = stepEditLogService;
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
    const { id, title, status, priority, steps, due, repeat } = request;
    const before = await this.taskRepository.lockTask({ id }, this.userId);
    const savedPriority = priority ?? before.priority;
    const savedRepeat = due === null ? null : keepCompletions(before.repeat, repeat);
    const stepEdits = keepLoopCounts(before.steps, steps);
    const edit = { title, priority: savedPriority, steps: stepEdits, due, repeat: savedRepeat };

    refuseEdit(before, edit);

    const requestedStatus = status ?? before.status;
    const savedSteps = keepStepProgress(before, stepEdits, requestedStatus);
    const savedStatus = toStatusAfterSteps(savedSteps, requestedStatus);
    const update = {
      id,
      title,
      status: savedStatus,
      priority: savedPriority,
      steps: savedSteps,
      due,
      repeat: savedRepeat,
    };
    const task = await this.taskRepository.updateTask(update, this.userId);
    const occurredAt = this.readTime();
    const edits = toTaskEditedEvents(before, task, occurredAt);
    const editEventIds = await this.recordEdits(request, edits, occurredAt);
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

  private async recordEdits(
    { id, editEventId }: UpdateTaskRequest,
    edits: NewActivityEvent[],
    now: string
  ): Promise<string[]> {
    const latestEvents =
      editEventId === null
        ? []
        : await this.activityLogRepository.findLatestEvents(id, this.userId);
    const openEvents = toOpenEditEvents({ latestEvents, editEventId, now });
    const action = toEditEventAction(openEvents, edits);
    return this.applyEditAction(action, editEventId);
  }

  private async applyEditAction(
    action: EditEventAction,
    editEventId: string | null
  ): Promise<string[]> {
    if (action.type === 'add') {
      return this.addEditEvent(action.event, editEventId);
    }

    if (action.type === 'replace') {
      await this.activityLogRepository.replaceEvent(action.event, this.userId);
      return [action.event.id];
    }

    if (action.type === 'delete') {
      await this.activityLogRepository.deleteEvent(action.id, this.userId);
      return [];
    }

    return action.type === 'keep' ? [action.id] : [];
  }

  private async addEditEvent(
    event: NewActivityEvent,
    editEventId: string | null
  ): Promise<string[]> {
    const added =
      editEventId === null
        ? []
        : await this.activityLogRepository.addEventWithId(event, editEventId, this.userId);

    if (added.length > 0) {
      return added;
    }

    return this.activityLogRepository.addEvents([event], this.userId);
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
