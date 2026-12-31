import { toRoutineArchiveEvent } from '@run-my-day/core/activity-log';
import {
  type CreateRoutineRequest,
  findRoutinesTooLongWithTask,
  type EstimatedTask,
  type Routine,
  toContainerTooLongMessage,
  type RoutineEntryRequest,
  type RoutineIdRequest,
  type RoutineUpdateRefusal,
  type SavedEntries,
  type SavedRoutine,
  toRoutine,
  toRoutines,
  toRoutineUpdate,
  type UpdateRoutineRequest,
} from '@run-my-day/core/routine';

import type { ActivityLogRepositoryInterface } from '../activity-log/activity-log.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { MusicSettingServiceInterface } from '../music-setting/music-setting.domain';
import type { TaskRepositoryInterface } from '../task/task.domain';
import type { TaskRecurrenceServiceInterface } from '../task/task-recurrence.domain';
import type {
  RoutineRepositoryInterface,
  RoutineServiceInput,
  RoutineServiceInterface,
  StoredRoutine,
} from './routine.domain';
import {
  RoutineArchivedError,
  RoutineContainsItselfError,
  RoutineEntryMissingError,
  RoutineNotFoundError,
  RoutineTooDeepError,
  RoutinesWithTaskTooLongError,
  RoutineTooLongError,
} from './routine.error';

export class RoutineService implements RoutineServiceInterface {
  private readonly routineRepository: RoutineRepositoryInterface;
  private readonly taskRepository: TaskRepositoryInterface;
  private readonly taskRecurrenceService: TaskRecurrenceServiceInterface;
  private readonly activityLogRepository: ActivityLogRepositoryInterface;
  private readonly musicSettingService: MusicSettingServiceInterface;
  private readonly clockClient: ClockClientInterface;
  private readonly userId: string;

  constructor(input: RoutineServiceInput) {
    this.userId = input.signedInUser.id;
    this.routineRepository = input.routineRepository;
    this.taskRepository = input.taskRepository;
    this.taskRecurrenceService = input.taskRecurrenceService;
    this.activityLogRepository = input.activityLogRepository;
    this.musicSettingService = input.musicSettingService;
    this.clockClient = input.clockClient;
  }

  async createRoutine(request: CreateRoutineRequest): Promise<Routine> {
    const created = await this.routineRepository.createRoutine({ ...request, userId: this.userId });
    const [routine] = await this.withLastRuns([created]);
    return { ...created, lastRunAt: routine?.lastRunAt ?? null, entries: [] };
  }

  async findRoutines(): Promise<Routine[]> {
    const saved = await this.findSavedRoutines([]);
    return toRoutines(saved);
  }

  async getRoutine({ id }: RoutineIdRequest): Promise<Routine> {
    const saved = await this.findSavedRoutines([]);
    const routine = saved.routinesById.get(id);

    if (routine === undefined) {
      throw new RoutineNotFoundError();
    }

    return toRoutine(routine, saved);
  }

  async updateRoutine(request: UpdateRoutineRequest): Promise<Routine> {
    await this.routineRepository.lockRoutines(this.userId);
    const requested = request.entries ?? request.entryChanges?.added ?? [];
    const saved = await this.findSavedRoutines(requested);
    const result = toRoutineUpdate(request, saved);

    if (result.type === 'refused') {
      throw toRefusalError(result.refusal);
    }

    await this.musicSettingService.refuseUnknownPlaylists([result.update]);
    const updated = await this.routineRepository.updateRoutine(result.update, this.userId);
    const lastRunAt = saved.routinesById.get(updated.id)?.lastRunAt ?? null;
    return toRoutine({ ...updated, lastRunAt }, saved);
  }

  async setArchived(request: RoutineIdRequest, isArchived: boolean): Promise<Routine> {
    const { isChanged } = await this.routineRepository.setArchived(
      request,
      isArchived,
      this.userId
    );

    if (isChanged) {
      const occurredAt = this.clockClient.now().toISOString();
      const event = toRoutineArchiveEvent(request.id, isArchived, occurredAt);
      await this.activityLogRepository.addEvents([event], this.userId);
    }

    return this.getRoutine(request);
  }

  async refuseTooLongRoutinesWithTask(task: EstimatedTask): Promise<void> {
    await this.routineRepository.lockRoutines(this.userId);
    const stored = await this.routineRepository.findRoutines(this.userId);
    const unread = stored.map(routine => ({ ...routine, lastRunAt: null }));
    const saved = await this.toSavedEntries(unread, []);
    const routines = toRoutines(saved);
    const routineNames = findRoutinesTooLongWithTask(routines, task);

    if (routineNames.length > 0) {
      const message = toContainerTooLongMessage(routineNames);
      throw new RoutinesWithTaskTooLongError(message, routineNames);
    }
  }

  private async withLastRuns(routines: StoredRoutine[]): Promise<SavedRoutine[]> {
    const runStarts = await this.activityLogRepository.findLatestRunStarts(this.userId);
    const startPairs = runStarts.map(({ routineId, startedAt }) => [routineId, startedAt] as const);
    const startsByRoutine = new Map(startPairs);
    return routines.map(routine => ({
      ...routine,
      lastRunAt: startsByRoutine.get(routine.id) ?? null,
    }));
  }

  private async findSavedRoutines(requested: RoutineEntryRequest[]): Promise<SavedEntries> {
    const stored = await this.routineRepository.findRoutines(this.userId);
    const routines = await this.withLastRuns(stored);
    return this.toSavedEntries(routines, requested);
  }

  private async toSavedEntries(
    routines: SavedRoutine[],
    requested: RoutineEntryRequest[]
  ): Promise<SavedEntries> {
    const entries = [...routines.flatMap(routine => routine.entries), ...requested];
    const taskIds = entries.flatMap(entry => ('taskId' in entry ? [entry.taskId] : []));
    const uniqueTaskIds = [...new Set(taskIds)];
    const savedTasks = await this.taskRepository.findTasksByIds(uniqueTaskIds, this.userId);
    const tasks = await this.taskRecurrenceService.toCurrentTasks(savedTasks);
    const taskPairs = tasks.map(task => [task.id, task] as const);
    const routinePairs = routines.map(routine => [routine.id, routine] as const);
    return { tasksById: new Map(taskPairs), routinesById: new Map(routinePairs) };
  }
}

function toRefusalError(refusal: RoutineUpdateRefusal): Error {
  if (refusal.rejection === 'routineLocked') {
    return new RoutineArchivedError();
  }

  if (refusal.message === null) {
    return refusal.rejection === 'notFound'
      ? new RoutineNotFoundError()
      : new RoutineEntryMissingError();
  }

  if (refusal.rejection === 'containsItself') {
    return new RoutineContainsItselfError(refusal.message);
  }

  return refusal.rejection === 'tooDeep'
    ? new RoutineTooDeepError(refusal.message)
    : new RoutineTooLongError(refusal.message);
}
