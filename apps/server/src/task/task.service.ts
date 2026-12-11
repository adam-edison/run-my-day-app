import {
  toStatusChangedEvents,
  toTaskAddedEvent,
  toTaskDeletedEvent,
  toTaskEditedEvents,
} from '@run-my-day/core/activity-log';
import {
  type CreateTaskRequest,
  defaultStepEstimateSeconds,
  defaultStepLoopCount,
  keepStepProgress,
  markStepDone,
  type MarkStepDoneRequest,
  type Task,
  type TaskIdRequest,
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
import { DoneByHandError, StepNotFoundError } from './task.error';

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
        loopCount: defaultStepLoopCount,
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

  async updateTask({ id, title, status, priority, steps }: UpdateTaskRequest): Promise<Task> {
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
      steps: savedSteps,
    };
    const after = await this.taskRepository.updateTask(update, this.userId);
    const occurredAt = this.readTime();
    const events = [
      ...toTaskEditedEvents(before, after, occurredAt),
      ...toStatusChangedEvents(before, after, occurredAt),
    ];
    await this.activityLogRepository.addEvents(events, this.userId);
    return after;
  }

  async markStepDone({ id, stepId, timeSpentSeconds }: MarkStepDoneRequest): Promise<Task> {
    const before = await this.taskRepository.getTask({ id }, this.userId);
    const hasStep = before.steps.some(step => step.id === stepId);

    if (!hasStep) {
      throw new StepNotFoundError();
    }

    const steps = markStepDone(before.steps, stepId, timeSpentSeconds);
    const status = toStatusAfterSteps(steps, before.status);
    const update = { id, title: before.title, status, priority: before.priority, steps };
    const after = await this.taskRepository.updateTask(update, this.userId);
    const occurredAt = this.readTime();
    const events = toStatusChangedEvents(before, after, occurredAt);
    await this.activityLogRepository.addEvents(events, this.userId);
    return after;
  }

  async deleteTask(request: TaskIdRequest): Promise<void> {
    const task = await this.taskRepository.getTask(request, this.userId);
    await this.taskRepository.deleteTask(request, this.userId);
    const occurredAt = this.readTime();
    const event = toTaskDeletedEvent(task, occurredAt);
    await this.activityLogRepository.addEvents([event], this.userId);
  }

  private readTime(): string {
    return this.clockClient.now().toISOString();
  }
}
