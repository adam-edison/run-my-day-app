import {
  type EditEventAction,
  type NewActivityEvent,
  type TaskCompletion,
  toEditEventAction,
  toLastCompletion,
  toOpenEditEvents,
  toStatusChangedEvents,
  toTaskAddedEvent,
  toTaskDeletedEvent,
  toTaskEditedEvents,
} from '@run-my-day/core/activity-log';
import {
  completeAllSteps,
  type CreateTaskRequest,
  defaultStepEstimateSeconds,
  keepStepProgress,
  markStepDone,
  type MarkStepDoneRequest,
  reopenSteps,
  type SavedTask,
  type Step,
  type StepIdRequest,
  type Task,
  type TaskIdRequest,
  type TaskStatus,
  toStatusAfterReopen,
  toStatusAfterSteps,
  type UpdateTaskRequest,
} from '@run-my-day/core/task';

import type { ActivityLogRepositoryInterface } from '../activity-log/activity-log.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type {
  TaskRepositoryInterface,
  TaskServiceInput,
  TaskServiceInterface,
} from './task.domain';
import { StepNotFoundError } from './task.error';

export class TaskService implements TaskServiceInterface {
  private readonly taskRepository: TaskRepositoryInterface;
  private readonly activityLogRepository: ActivityLogRepositoryInterface;
  private readonly clockClient: ClockClientInterface;
  private readonly userId: string;

  constructor({
    signedInUser,
    taskRepository,
    activityLogRepository,
    clockClient,
  }: TaskServiceInput) {
    this.userId = signedInUser.id;
    this.taskRepository = taskRepository;
    this.activityLogRepository = activityLogRepository;
    this.clockClient = clockClient;
  }

  async createTask({ title }: CreateTaskRequest): Promise<Task> {
    const steps = [
      {
        title,
        estimateSeconds: defaultStepEstimateSeconds,
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
    ];
    const task = await this.taskRepository.createTask({
      title,
      status: 'ready',
      steps,
      userId: this.userId,
    });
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
    const { id, title, status, steps, due } = request;
    const before = await this.taskRepository.lockTask({ id }, this.userId);

    const isReopened = before.status === 'done' && status !== undefined;
    const completion = isReopened ? await this.readLastCompletion(before) : null;
    const keptSteps = keepStepProgress(before.steps, steps);
    const savedSteps = reopenSteps(keptSteps, completion?.stepIds ?? []);
    const update = {
      id,
      title,
      status: toStatusAfterSteps(savedSteps, status ?? before.status),
      steps: savedSteps,
      due,
    };
    const task = await this.taskRepository.updateTask(update, this.userId);
    const occurredAt = this.readTime();
    const edits = toTaskEditedEvents(before, task, occurredAt);
    const editEventIds = await this.recordEdits(request, edits, occurredAt);
    const statusEvents = toStatusChangedEvents(before, task, occurredAt);
    await this.activityLogRepository.addEvents(statusEvents, this.userId);
    const [editEventId = null] = editEventIds;
    return { task, editEventId };
  }

  async markStepDone({ id, stepId, timeSpentSeconds }: MarkStepDoneRequest): Promise<Task> {
    const before = await this.lockTaskWithStep(id, stepId);

    const steps = markStepDone(before.steps, stepId, timeSpentSeconds);
    const status = toStatusAfterSteps(steps, before.status);
    return this.saveProgress(before, steps, status);
  }

  async completeTask({ id }: TaskIdRequest): Promise<Task> {
    const before = await this.taskRepository.lockTask({ id }, this.userId);
    const steps = completeAllSteps(before.steps);
    const status = toStatusAfterSteps(steps, before.status);
    return this.saveProgress(before, steps, status);
  }

  async reopenStep({ id, stepId }: StepIdRequest): Promise<Task> {
    const before = await this.lockTaskWithStep(id, stepId);

    const steps = reopenSteps(before.steps, [stepId]);
    const completion = await this.readLastCompletion(before);
    const status = toStatusAfterReopen(steps, before.status, completion.statusBeforeDone);
    return this.saveProgress(before, steps, status);
  }

  async deleteTask(request: TaskIdRequest): Promise<void> {
    const task = await this.taskRepository.getTask(request, this.userId);
    await this.taskRepository.deleteTask(request, this.userId);
    const occurredAt = this.readTime();
    const event = toTaskDeletedEvent(task, occurredAt);
    await this.activityLogRepository.addEvents([event], this.userId);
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
      await this.activityLogRepository.replaceEditedEvent(action.event, this.userId);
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

  private async lockTaskWithStep(id: string, stepId: string): Promise<Task> {
    const task = await this.taskRepository.lockTask({ id }, this.userId);
    const hasStep = task.steps.some(step => step.id === stepId);

    if (!hasStep) {
      throw new StepNotFoundError();
    }

    return task;
  }

  private async readLastCompletion(task: Task): Promise<TaskCompletion> {
    const itemIds = [task.id, ...task.steps.map(step => step.id)];
    const events = await this.activityLogRepository.findItemEvents(itemIds, this.userId);
    return toLastCompletion(events, task.id);
  }

  private async saveProgress(before: Task, steps: Step[], status: TaskStatus): Promise<Task> {
    const { id, title, due } = before;
    const after = await this.taskRepository.updateTask(
      { id, title, status, steps, due },
      this.userId
    );
    const occurredAt = this.readTime();
    const events = toStatusChangedEvents(before, after, occurredAt);
    await this.activityLogRepository.addEvents(events, this.userId);
    return after;
  }

  private readTime(): string {
    return this.clockClient.now().toISOString();
  }
}
