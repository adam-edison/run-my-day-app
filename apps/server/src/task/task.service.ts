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
  groupingMessages,
  markStepDone,
  type MarkStepDoneRequest,
  type Task,
  type TaskIdRequest,
  toStatusAfterSteps,
  toStepsUpdate,
  type UpdateTaskRequest,
} from '@run-my-day/core/task';

import type { ActivityLogRepositoryInterface } from '../activity-log/activity-log.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { IdClientInterface } from '../id/id.domain';
import type {
  TaskRepositoryInterface,
  TaskServiceInput,
  TaskServiceInterface,
} from './task.domain';
import { DoneByHandError, GroupingError, StepNotFoundError } from './task.error';

export class TaskService implements TaskServiceInterface {
  private readonly taskRepository: TaskRepositoryInterface;
  private readonly activityLogRepository: ActivityLogRepositoryInterface;
  private readonly clockClient: ClockClientInterface;
  private readonly idClient: IdClientInterface;
  private readonly userId: string;

  constructor({
    signedInUser,
    taskRepository,
    activityLogRepository,
    clockClient,
    idClient,
  }: TaskServiceInput) {
    this.userId = signedInUser.id;
    this.taskRepository = taskRepository;
    this.activityLogRepository = activityLogRepository;
    this.clockClient = clockClient;
    this.idClient = idClient;
  }

  async createTask({ title }: CreateTaskRequest): Promise<Task> {
    const steps = [
      {
        title,
        estimateSeconds: defaultStepEstimateSeconds,
        loopCount: defaultStepLoopCount,
        status: 'ready' as const,
        timeSpentSeconds: null,
        groupId: null,
      },
    ];
    const task = await this.taskRepository.createTask({
      title,
      status: 'ready',
      priority: 'none',
      steps,
      groups: [],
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

  async updateTask({
    id,
    title,
    status,
    priority,
    steps,
    groups,
  }: UpdateTaskRequest): Promise<Task> {
    const before = await this.taskRepository.getTask({ id }, this.userId);

    if (status === 'done' && before.status !== 'done') {
      throw new DoneByHandError();
    }

    const stepsUpdate = toStepsUpdate(before, { steps, groups }, () => this.idClient.newId());

    if (stepsUpdate.type === 'refused') {
      throw new GroupingError(groupingMessages[stepsUpdate.issue]);
    }

    const update = {
      id,
      title,
      status: toStatusAfterSteps(stepsUpdate.steps, status ?? before.status),
      priority: priority ?? before.priority,
      steps: stepsUpdate.steps,
      groups: stepsUpdate.groups,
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
    const update = {
      id,
      title: before.title,
      status,
      priority: before.priority,
      steps,
      groups: before.groups,
    };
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
