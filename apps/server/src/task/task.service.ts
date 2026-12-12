import {
  toStatusChangedEvents,
  toTaskAddedEvent,
  toTaskDeletedEvent,
  toTaskEditedEvents,
} from '@run-my-day/core/activity-log';
import type { DayAndTimeHistory } from '@run-my-day/core/day-and-time';
import {
  type CreateTaskRequest,
  defaultStepEstimateSeconds,
  keepStepProgress,
  markStepDone,
  type MarkStepDoneRequest,
  moveOnMissedTask,
  restartRecurringTask,
  type Task,
  type TaskIdRequest,
  toStatusAfterSteps,
  type UpdateTaskRequest,
} from '@run-my-day/core/task';

import type { ActivityLogRepositoryInterface } from '../activity-log/activity-log.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { DayAndTimeRepositoryInterface } from '../day-and-time/day-and-time.domain';
import type {
  TaskRepositoryInterface,
  TaskServiceInput,
  TaskServiceInterface,
} from './task.domain';
import { DayAndTimeSettingsMissingError, DoneByHandError, StepNotFoundError } from './task.error';

export class TaskService implements TaskServiceInterface {
  private readonly taskRepository: TaskRepositoryInterface;
  private readonly activityLogRepository: ActivityLogRepositoryInterface;
  private readonly dayAndTimeRepository: DayAndTimeRepositoryInterface;
  private readonly clockClient: ClockClientInterface;
  private readonly userId: string;

  constructor({
    signedInUser,
    taskRepository,
    activityLogRepository,
    dayAndTimeRepository,
    clockClient,
  }: TaskServiceInput) {
    this.userId = signedInUser.id;
    this.taskRepository = taskRepository;
    this.activityLogRepository = activityLogRepository;
    this.dayAndTimeRepository = dayAndTimeRepository;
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
      priority: 'none',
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

  async updateTask(request: UpdateTaskRequest): Promise<Task> {
    const { id, title, status, priority, notes, steps, due, repeat } = request;
    const before = await this.taskRepository.getTask({ id }, this.userId);

    if (status === 'done' && before.status !== 'done') {
      throw new DoneByHandError();
    }

    const savedSteps = keepStepProgress(before.steps, steps);
    const update = {
      id,
      title,
      status: toStatusAfterSteps(savedSteps, status ?? before.status),
      priority: priority ?? before.priority,
      notes: notes ?? before.notes,
      steps: savedSteps,
      due,
      repeat,
    };
    const saved = await this.taskRepository.updateTask(update, this.userId);
    const occurredAt = this.readTime();
    const events = [
      ...toTaskEditedEvents(before, saved, occurredAt),
      ...toStatusChangedEvents(before, saved, occurredAt),
    ];
    await this.activityLogRepository.addEvents(events, this.userId);

    if (before.status === 'done') {
      return saved;
    }

    return this.restartIfRecurring(saved, occurredAt);
  }

  async markStepDone(request: MarkStepDoneRequest): Promise<Task> {
    const { id, stepId, timeSpentSeconds } = request;
    const before = await this.taskRepository.getTask({ id }, this.userId);
    const hasStep = before.steps.some(step => step.id === stepId);

    if (!hasStep) {
      throw new StepNotFoundError();
    }

    const steps = markStepDone(before.steps, stepId, timeSpentSeconds);
    const status = toStatusAfterSteps(steps, before.status);
    const { title, priority, notes, due, repeat } = before;
    const update = { id, title, status, priority, notes, steps, due, repeat };
    const saved = await this.taskRepository.updateTask(update, this.userId);
    const occurredAt = this.readTime();
    const events = toStatusChangedEvents(before, saved, occurredAt);
    await this.activityLogRepository.addEvents(events, this.userId);
    return this.restartIfRecurring(saved, occurredAt);
  }

  async deleteTask(request: TaskIdRequest): Promise<void> {
    const task = await this.taskRepository.getTask(request, this.userId);
    await this.taskRepository.deleteTask(request, this.userId);
    const occurredAt = this.readTime();
    const event = toTaskDeletedEvent(task, occurredAt);
    await this.activityLogRepository.addEvents([event], this.userId);
  }

  async moveOnMissedTasks(): Promise<void> {
    const [history] = await this.findHistories();

    if (history === undefined) {
      return;
    }

    const tasks = await this.taskRepository.findTasks(this.userId);
    const occurredAt = this.readTime();

    for (const task of tasks) {
      const moved = moveOnMissedTask(task, { history, now: occurredAt });

      if (moved !== task) {
        const saved = await this.taskRepository.updateTask(moved, this.userId);
        const events = toTaskEditedEvents(task, saved, occurredAt);
        await this.activityLogRepository.addEvents(events, this.userId);
      }
    }
  }

  private async restartIfRecurring(completed: Task, occurredAt: string): Promise<Task> {
    if (completed.status !== 'done' || completed.repeat === null) {
      return completed;
    }

    const [history] = await this.findHistories();

    if (history === undefined) {
      throw new DayAndTimeSettingsMissingError();
    }

    const restarted = restartRecurringTask(completed, { history, now: occurredAt });
    const after = await this.taskRepository.updateTask(restarted, this.userId);
    const events = [
      ...toStatusChangedEvents(completed, after, occurredAt),
      ...toTaskEditedEvents(completed, after, occurredAt),
    ];
    await this.activityLogRepository.addEvents(events, this.userId);
    return after;
  }

  private async findHistories(): Promise<DayAndTimeHistory[]> {
    const [firstVersion, ...laterVersions] = await this.dayAndTimeRepository.findHistory(
      this.userId
    );
    return firstVersion === undefined ? [] : [[firstVersion, ...laterVersions]];
  }

  private readTime(): string {
    return this.clockClient.now().toISOString();
  }
}
