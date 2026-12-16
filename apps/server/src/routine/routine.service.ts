import {
  type CreateRoutineRequest,
  type EstimatedRoutine,
  findRoutineCycle,
  findTooDeepRoutines,
  findTooLongContainers,
  isRoutineTooLong,
  type Routine,
  type RoutineEntryRequest,
  type RoutineIdRequest,
  toContainerTooLongMessage,
  toRoutineCycleMessage,
  toTooDeepMessage,
  type UpdateRoutineRequest,
} from '@run-my-day/core/routine';

import type { TaskRepositoryInterface } from '../task/task.domain';
import type {
  RoutineRepositoryInterface,
  RoutineServiceInput,
  RoutineServiceInterface,
  SavedEntries,
  SavedRoutine,
} from './routine.domain';
import {
  RoutineContainsItselfError,
  RoutineEntryMissingError,
  RoutineNotFoundError,
  RoutineTooDeepError,
  RoutineTooLongError,
} from './routine.error';

export class RoutineService implements RoutineServiceInterface {
  private readonly routineRepository: RoutineRepositoryInterface;
  private readonly taskRepository: TaskRepositoryInterface;
  private readonly userId: string;

  constructor({ signedInUser, routineRepository, taskRepository }: RoutineServiceInput) {
    this.userId = signedInUser.id;
    this.routineRepository = routineRepository;
    this.taskRepository = taskRepository;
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
    requireRoutine(request.id, saved);

    if (!request.entries.every(entry => hasSavedEntry(entry, saved))) {
      throw new RoutineEntryMissingError();
    }

    const entries = request.entries.map(entry => toEntryContent(entry, saved));
    refuseBrokenLimits({ id: request.id, name: request.name, entries }, saved);
    const updated = await this.routineRepository.updateRoutine(request, this.userId);
    return toRoutine(updated, saved);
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
  const cycle = findRoutineCycle(draft);

  if (cycle.length > 0) {
    const message = toRoutineCycleMessage(cycle);
    throw new RoutineContainsItselfError(message);
  }

  const routines = toRoutines(saved);
  const tooDeep = findTooDeepRoutines(draft, routines);

  if (tooDeep.length > 0) {
    const message = toTooDeepMessage(tooDeep);
    throw new RoutineTooDeepError(message);
  }

  if (isRoutineTooLong(draft.entries)) {
    throw new RoutineTooLongError();
  }

  const containers = findTooLongContainers(draft, routines);

  if (containers.length > 0) {
    const message = toContainerTooLongMessage(containers);
    throw new RoutineTooLongError(message);
  }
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
