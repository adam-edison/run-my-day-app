import type {
  CreateRoutineRequest,
  Routine,
  RoutineEntryRequest,
  RoutineIdRequest,
  UpdateRoutineRequest,
} from '@run-my-day/core/routine';
import type { Task } from '@run-my-day/core/task';

import type { TaskRepositoryInterface } from '../task/task.domain';
import type {
  RoutineRepositoryInterface,
  RoutineServiceInput,
  RoutineServiceInterface,
  SavedRoutine,
  SavedRoutineEntry,
} from './routine.domain';
import { RoutineTaskMissingError } from './routine.error';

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
    const saved = await this.routineRepository.findRoutines(this.userId);
    const entries = saved.flatMap(routine => routine.entries);
    const tasksById = await this.findTasks(entries);
    return saved.map(routine => toRoutine(routine, tasksById));
  }

  async getRoutine(request: RoutineIdRequest): Promise<Routine> {
    const saved = await this.routineRepository.getRoutine(request, this.userId);
    const tasksById = await this.findTasks(saved.entries);
    return toRoutine(saved, tasksById);
  }

  async updateRoutine(request: UpdateRoutineRequest): Promise<Routine> {
    const tasksById = await this.findTasks(request.entries);
    const hasEveryTask = request.entries.every(entry => tasksById.has(entry.taskId));

    if (!hasEveryTask) {
      throw new RoutineTaskMissingError();
    }

    const before = await this.routineRepository.getRoutine(request, this.userId);
    const entries = keepSavedEntryIds(before.entries, request.entries);
    const update = { ...request, entries };
    const saved = await this.routineRepository.updateRoutine(update, this.userId);
    return toRoutine(saved, tasksById);
  }

  private async findTasks(
    entries: Pick<SavedRoutineEntry, 'taskId'>[]
  ): Promise<Map<string, Task>> {
    const taskIds = entries.map(entry => entry.taskId);
    const uniqueTaskIds = [...new Set(taskIds)];
    const tasks = await this.taskRepository.findTasksByIds(uniqueTaskIds, this.userId);
    const taskEntries = tasks.map(task => [task.id, task] as const);
    return new Map(taskEntries);
  }
}

function toRoutine(routine: SavedRoutine, tasksById: Map<string, Task>): Routine {
  const entries = routine.entries.map(entry => {
    const task = tasksById.get(entry.taskId);

    if (task === undefined) {
      throw new Error('A routine entry names a task that the signed-in user does not have');
    }

    return { id: entry.id, task };
  });
  return { ...routine, entries };
}

function keepSavedEntryIds(
  savedEntries: SavedRoutineEntry[],
  entries: RoutineEntryRequest[]
): RoutineEntryRequest[] {
  const savedIds = savedEntries.map(entry => entry.id);
  const unusedIds = new Set(savedIds);

  return entries.map(({ id, taskId }) => {
    if (id === undefined || !unusedIds.has(id)) {
      return { taskId };
    }

    unusedIds.delete(id);
    return { id, taskId };
  });
}
