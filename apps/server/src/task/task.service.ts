import {
  editEventWindowMilliseconds,
  mergeTaskEditedChanges,
  type NewActivityEvent,
  toTaskAddedEvent,
  toTaskDeletedEvent,
  toTaskEditedEvents,
} from '@run-my-day/core/activity-log';
import {
  type CreateTaskRequest,
  defaultStepEstimateSeconds,
  type SavedTask,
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

  async updateTask(request: UpdateTaskRequest): Promise<SavedTask> {
    const before = await this.taskRepository.getTask(request, this.userId);
    const task = await this.taskRepository.updateTask(request, this.userId);
    const occurredAt = this.readTime();
    const edits = toTaskEditedEvents(before, task, occurredAt);
    const editEventIds = await this.recordEdits(request, edits);
    const [editEventId = null] = editEventIds;
    return { task, editEventId };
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
    edits: NewActivityEvent[]
  ): Promise<string[]> {
    const [edit] = edits;
    const openEvents = await this.findOpenEditEvents(id, editEventId);
    const [openEvent] = openEvents;

    if (openEvent === undefined) {
      return this.activityLogRepository.addEvents(edits, this.userId);
    }

    if (edit?.eventType !== 'edited') {
      return [openEvent.id];
    }

    const changes = mergeTaskEditedChanges(openEvent.changes, edit.changes);

    if (Object.keys(changes).length === 0) {
      await this.activityLogRepository.deleteEvent(openEvent.id, this.userId);
      return [];
    }

    const merged = { ...openEvent, occurredAt: edit.occurredAt, changes };
    await this.activityLogRepository.replaceEditedEvent(merged, this.userId);
    return [openEvent.id];
  }

  private findOpenEditEvents(itemId: string, editEventId: string | null) {
    if (editEventId === null) {
      return Promise.resolve([]);
    }

    const time = this.readTime();
    const now = Date.parse(time);
    const since = new Date(now - editEventWindowMilliseconds).toISOString();
    return this.activityLogRepository.findOpenEditEvents(
      { id: editEventId, itemId, since },
      this.userId
    );
  }

  private readTime(): string {
    return this.clockClient.now().toISOString();
  }
}
