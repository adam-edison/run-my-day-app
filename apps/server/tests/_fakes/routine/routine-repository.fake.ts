import { randomUUID } from 'node:crypto';

import type { RoutineIdRequest, UpdateRoutineRequest } from '@run-my-day/core/routine';

import type {
  NewRoutine,
  RoutineRepositoryInterface,
  SavedRoutine,
} from '../../../src/routine/routine.domain';
import { RoutineNotFoundError } from '../../../src/routine/routine.error';

interface OwnedRoutine extends SavedRoutine {
  userId: string;
}

export class RoutineRepositoryFake implements RoutineRepositoryInterface {
  private routines: OwnedRoutine[] = [];

  async createRoutine({ name, userId }: NewRoutine): Promise<SavedRoutine> {
    const createdAt = new Date().toISOString();
    const routine = { id: randomUUID(), createdAt, name, entries: [], userId };
    this.routines = [...this.routines, routine];
    return toSavedRoutine(routine);
  }

  async findRoutines(userId: string): Promise<SavedRoutine[]> {
    const owned = this.routines.filter(routine => routine.userId === userId);
    return owned.map(toSavedRoutine);
  }

  async getRoutine({ id }: RoutineIdRequest, userId: string): Promise<SavedRoutine> {
    const routine = this.requireRoutine(id, userId);
    return toSavedRoutine(routine);
  }

  async updateRoutine(
    { id, name, entries }: UpdateRoutineRequest,
    userId: string
  ): Promise<SavedRoutine> {
    const routine = this.requireRoutine(id, userId);
    routine.name = name;
    routine.entries = entries.map(entry => ({
      id: entry.id ?? randomUUID(),
      taskId: entry.taskId,
    }));
    return toSavedRoutine(routine);
  }

  private requireRoutine(id: string, userId: string): OwnedRoutine {
    const routine = this.routines.find(saved => saved.id === id && saved.userId === userId);

    if (routine === undefined) {
      throw new RoutineNotFoundError();
    }

    return routine;
  }
}

function toSavedRoutine({ id, createdAt, name, entries }: OwnedRoutine): SavedRoutine {
  return { id, createdAt, name, entries: entries.map(entry => ({ ...entry })) };
}
