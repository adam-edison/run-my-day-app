import { randomUUID } from 'node:crypto';

import type {
  RoutineIdRequest,
  SavedRoutine,
  UpdateRoutineRequest,
} from '@run-my-day/core/routine';

import type {
  ArchiveChange,
  NewRoutine,
  RoutineRepositoryInterface,
} from '../../../src/routine/routine.domain';
import { RoutineNotFoundError } from '../../../src/routine/routine.error';

export class RoutineRepositoryFake implements RoutineRepositoryInterface {
  private readonly routinesByUser = new Map<string, SavedRoutine[]>();

  async createRoutine({ name, operationId, userId }: NewRoutine): Promise<SavedRoutine> {
    const createdAt = new Date().toISOString();
    const id = operationId ?? randomUUID();
    const routine = { id, createdAt, name, isArchived: false, entries: [] };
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

  async setArchived(
    { id }: RoutineIdRequest,
    isArchived: boolean,
    userId: string
  ): Promise<ArchiveChange> {
    const routine = this.requireRoutine(id, userId);
    const isChanged = routine.isArchived !== isArchived;
    routine.isArchived = isArchived;
    return { isChanged };
  }

  private requireRoutine(id: string, userId: string): SavedRoutine {
    const routine = this.routinesByUser.get(userId)?.find(routine => routine.id === id);

    if (routine === undefined) {
      throw new RoutineNotFoundError();
    }

    return routine;
  }
}
