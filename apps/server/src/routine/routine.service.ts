import {
  type CreateRoutineRequest,
  isRoutineTooLong,
  type Routine,
  type RoutineEntryRequest,
  type RoutineIdRequest,
  type UpdateRoutineRequest,
} from '@run-my-day/core/routine';
import type { Task } from '@run-my-day/core/task';

import type { TaskRepositoryInterface } from '../task/task.domain';
import type {
  RoutineRepositoryInterface,
  RoutineServiceInput,
  RoutineServiceInterface,
  SavedRoutine,
} from './routine.domain';
import { RoutineTaskMissingError, RoutineTooLongError } from './routine.error';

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
    await this.routineRepository.lockRoutine(request, this.userId);
    const tasksById = await this.findTasks(request.entries);
    const entries = request.entries.flatMap(({ taskId }) => {
      const task = tasksById.get(taskId);
      return task === undefined ? [] : [{ task }];
    });

    if (entries.length < request.entries.length) {
      throw new RoutineTaskMissingError();
    }

    if (isRoutineTooLong(entries)) {
      throw new RoutineTooLongError();
    }

    const saved = await this.routineRepository.updateRoutine(request, this.userId);
    return toRoutine(saved, tasksById);
  }

  private async findTasks(entries: RoutineEntryRequest[]): Promise<Map<string, Task>> {
    const taskIds = entries.map(entry => entry.taskId);
    const uniqueTaskIds = [...new Set(taskIds)];
    const tasks = await this.taskRepository.findTasksByIds(uniqueTaskIds, this.userId);
    const tasksWithIds = tasks.map(task => [task.id, task] as const);
    return new Map(tasksWithIds);
  }
}

function toRoutine(routine: SavedRoutine, tasksById: Map<string, Task>): Routine {
  const entries = routine.entries.map(({ id, taskId }) => {
    const task = tasksById.get(taskId);

    if (task === undefined) {
      throw new Error('A routine entry names a task that the signed-in user does not have');
    }

    return { id, task };
  });
  return { ...routine, entries };
}
