import { randomUUID } from 'node:crypto';

import type { RoutineIdRequest, RoutineUpdate } from '@run-my-day/core/routine';

import type {
  ArchiveChange,
  NewRoutine,
  RoutineRepositoryInterface,
  StoredRoutine,
} from '../../../src/routine/routine.domain';
import { RoutineNotFoundError } from '../../../src/routine/routine.error';

export class RoutineRepositoryFake implements RoutineRepositoryInterface {
  private readonly routinesByUser = new Map<string, StoredRoutine[]>();

  async createRoutine({ name, operationId, userId }: NewRoutine): Promise<StoredRoutine> {
    const createdAt = new Date().toISOString();
    const id = operationId ?? randomUUID();
    const routine = { id, createdAt, name, isArchived: false, entries: [] };
    const routines = this.routinesByUser.get(userId) ?? [];
    this.routinesByUser.set(userId, [...routines, routine]);
    return structuredClone(routine);
  }

  async findRoutines(userId: string): Promise<StoredRoutine[]> {
    return structuredClone(this.routinesByUser.get(userId) ?? []);
  }

  async lockRoutines(): Promise<void> {}

  async updateRoutine(
    { id, entries, ...fields }: RoutineUpdate,
    userId: string
  ): Promise<StoredRoutine> {
    const routine = this.requireRoutine(id, userId);
    Object.assign(routine, fields);
    routine.entries = entries.map(entry => ({ ...entry, id: entry.id ?? randomUUID() }));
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

  private requireRoutine(id: string, userId: string): StoredRoutine {
    const routine = this.routinesByUser.get(userId)?.find(routine => routine.id === id);

    if (routine === undefined) {
      throw new RoutineNotFoundError();
    }

    return routine;
  }
}
