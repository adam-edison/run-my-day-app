import { randomUUID } from 'node:crypto';

import type {
  RoutineIdRequest,
  SavedRoutine,
  UpdateRoutineRequest,
} from '@run-my-day/core/routine';

import type { NewRoutine, RoutineRepositoryInterface } from '../../../src/routine/routine.domain';
import { RoutineNotFoundError } from '../../../src/routine/routine.error';

export class RoutineRepositoryFake implements RoutineRepositoryInterface {
  private readonly routinesByUser = new Map<string, SavedRoutine[]>();

  async createRoutine({ name, operationId, userId }: NewRoutine): Promise<SavedRoutine> {
    const routine = {
      id: operationId ?? randomUUID(),
      createdAt: new Date().toISOString(),
      name,
      entries: [],
    };
    const routines = this.routinesByUser.get(userId) ?? [];
    this.routinesByUser.set(userId, [...routines, routine]);
    return structuredClone(routine);
  }

  async findRoutines(userId: string): Promise<SavedRoutine[]> {
    return structuredClone(this.routinesByUser.get(userId) ?? []);
  }

  async lockRoutines(): Promise<void> {}

  async updateRoutine(
    { id, name, entries }: UpdateRoutineRequest,
    userId: string
  ): Promise<SavedRoutine> {
    const routine = this.requireRoutine(id, userId);
    routine.name = name;
    routine.entries = entries.map(entry => ({ id: randomUUID(), ...entry }));
    return structuredClone(routine);
  }

  async deleteRoutine({ id }: RoutineIdRequest, userId: string): Promise<void> {
    this.requireRoutine(id, userId);
    const routines = this.routinesByUser.get(userId) ?? [];
    const kept = routines.filter(routine => routine.id !== id);
    kept.forEach(routine => {
      routine.entries = routine.entries.filter(
        entry => !('routineId' in entry && entry.routineId === id)
      );
    });
    this.routinesByUser.set(userId, kept);
  }

  private requireRoutine(id: string, userId: string): SavedRoutine {
    const routine = this.routinesByUser.get(userId)?.find(routine => routine.id === id);

    if (routine === undefined) {
      throw new RoutineNotFoundError();
    }

    return routine;
  }
}
