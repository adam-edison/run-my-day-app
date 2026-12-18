import { toRoutineArchiveEvent } from '@run-my-day/core/activity-log';
import {
  type CreateRoutineRequest,
  type EstimatedRoutine,
  type EstimatedTask,
  findRoutinesTooLongWithTask,
  findSaveProblems,
  type Routine,
  toContainerTooLongMessage,
  type RoutineEntryRequest,
  type RoutineIdRequest,
  type RoutineSaveProblem,
  type UpdateRoutineRequest,
} from '@run-my-day/core/routine';

import type { ActivityLogRepositoryInterface } from '../activity-log/activity-log.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { TaskRepositoryInterface } from '../task/task.domain';
import type {
  RoutineRepositoryInterface,
  RoutineServiceInput,
  RoutineServiceInterface,
  SavedEntries,
  SavedRoutine,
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
  private readonly activityLogRepository: ActivityLogRepositoryInterface;
  private readonly clockClient: ClockClientInterface;
  private readonly userId: string;

  constructor(input: RoutineServiceInput) {
    this.userId = input.signedInUser.id;
    this.routineRepository = input.routineRepository;
    this.taskRepository = input.taskRepository;
    this.activityLogRepository = input.activityLogRepository;
    this.clockClient = input.clockClient;
  }

  async createRoutine({ name }: CreateRoutineRequest): Promise<Routine> {
    const saved = await this.routineRepository.createRoutine({ name, userId: this.userId });
    return { ...saved, entries: [] };
  }

  async findRoutines(): Promise<Routine[]> {
    const saved = await this.findSavedEntries([]);
    return toRoutines(saved);
  }

  async getRoutine({ id }: RoutineIdRequest): Promise<Routine> {
    const saved = await this.findSavedEntries([]);
    const routine = requireRoutine(id, saved);
    return toRoutine(routine, saved);
  }

  async updateRoutine(request: UpdateRoutineRequest): Promise<Routine> {
    await this.routineRepository.lockRoutines(this.userId);
    const saved = await this.findSavedEntries(request.entries);
    const routine = requireRoutine(request.id, saved);

    if (routine.isArchived) {
      throw new RoutineArchivedError();
    }

    if (!request.entries.every(entry => hasSavedEntry(entry, saved))) {
      throw new RoutineEntryMissingError();
    }

    const entries = request.entries.map(entry => toEntryContent(entry, saved));
    refuseBrokenLimits({ id: request.id, name: request.name, entries }, saved);
    const updated = await this.routineRepository.updateRoutine(request, this.userId);
    return toRoutine(updated, saved);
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

  async pauseRun({ id }: RoutineIdRequest): Promise<void> {
    const occurredAt = this.clockClient.now().toISOString();
    await this.activityLogRepository.addEvents(
      [{ occurredAt, itemType: 'routine', itemId: id, eventType: 'runPaused', changes: {} }],
      this.userId
    );
  }

  async resumeRun({ id }: RoutineIdRequest): Promise<void> {
    const occurredAt = this.clockClient.now().toISOString();
    await this.activityLogRepository.addEvents(
      [{ occurredAt, itemType: 'routine', itemId: id, eventType: 'runResumed', changes: {} }],
      this.userId
    );
  }

  async refuseTooLongRoutinesWithTask(task: EstimatedTask): Promise<void> {
    await this.routineRepository.lockRoutines(this.userId);
    const routines = await this.findRoutines();
    const routineNames = findRoutinesTooLongWithTask(routines, task);

    if (routineNames.length > 0) {
      const message = toContainerTooLongMessage(routineNames);
      throw new RoutinesWithTaskTooLongError(message, routineNames);
    }
  }

  private async findSavedEntries(requested: RoutineEntryRequest[]): Promise<SavedEntries> {
    const routines = await this.routineRepository.findRoutines(this.userId);
    const entries = [...routines.flatMap(routine => routine.entries), ...requested];
    const taskIds = entries.flatMap(entry => ('taskId' in entry ? [entry.taskId] : []));
    const uniqueTaskIds = [...new Set(taskIds)];
    const tasks = await this.taskRepository.findTasksByIds(uniqueTaskIds, this.userId);
    const taskPairs = tasks.map(task => [task.id, task] as const);
    const routinePairs = routines.map(routine => [routine.id, routine] as const);
    return { tasksById: new Map(taskPairs), routinesById: new Map(routinePairs) };
  }
}

function refuseBrokenLimits(draft: EstimatedRoutine, saved: SavedEntries): void {
  const routines = toRoutines(saved);
  const [problem] = findSaveProblems(draft, routines);

  if (problem !== undefined) {
    throw toSaveProblemError(problem);
  }
}

function toSaveProblemError({ rejection, message }: RoutineSaveProblem): Error {
  if (rejection === 'containsItself') {
    return new RoutineContainsItselfError(message);
  }

  return rejection === 'tooDeep'
    ? new RoutineTooDeepError(message)
    : new RoutineTooLongError(message);
}

function requireRoutine(id: string, { routinesById }: SavedEntries): SavedRoutine {
  const routine = routinesById.get(id);

  if (routine === undefined) {
    throw new RoutineNotFoundError();
  }

  return routine;
}

function hasSavedEntry(entry: RoutineEntryRequest, { tasksById, routinesById }: SavedEntries) {
  return 'taskId' in entry ? tasksById.has(entry.taskId) : routinesById.has(entry.routineId);
}

function toRoutines(saved: SavedEntries): Routine[] {
  const routines = [...saved.routinesById.values()];
  return routines.map(routine => toRoutine(routine, saved));
}

function toRoutine(routine: SavedRoutine, saved: SavedEntries): Routine {
  const entries = routine.entries.map(entry => ({ id: entry.id, ...toEntryContent(entry, saved) }));
  return { ...routine, entries };
}

function toEntryContent(entry: RoutineEntryRequest, saved: SavedEntries) {
  if ('taskId' in entry) {
    const task = saved.tasksById.get(entry.taskId);

    if (task === undefined) {
      throw new Error('A routine entry names a task that the signed-in user does not have');
    }

    return { task };
  }

  const routine = saved.routinesById.get(entry.routineId);

  if (routine === undefined) {
    throw new Error('A routine entry names a routine that the signed-in user does not have');
  }

  return { routine: toRoutine(routine, saved) };
}
