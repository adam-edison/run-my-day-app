import {
  toTaskAddedEvent,
  toTaskDeletedEvent,
  toTaskEditedEvents,
} from '@run-my-day/core/activity-log';
import {
  type CreateTaskRequest,
  defaultStepEstimateSeconds,
  type Task,
  type TaskIdRequest,
  type UpdateTaskRequest,
} from '@run-my-day/core/task';

import type { ActivityLogRepositoryInterface } from '../activity-log/activity-log.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type {
  TaskRepositoryInterface,
  TaskServiceInput,
  TaskServiceInterface,
} from './task.domain';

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
    const steps = [{ title, estimateSeconds: defaultStepEstimateSeconds }];
    const task = await this.taskRepository.createTask({ title, steps, userId: this.userId });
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
    const before = await this.taskRepository.getTask(request, this.userId);
    const after = await this.taskRepository.updateTask(request, this.userId);
    const occurredAt = this.readTime();
    const events = toTaskEditedEvents(before, after, occurredAt);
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
