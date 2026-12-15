import type { CreateRoutineRequest, CreateRoutineResult, Routine } from '@run-my-day/core/routine';
import type { RoutineApiInterface } from '@run-my-day/core/routine-screen';

export class RoutineApiFake implements RoutineApiInterface {
  private routines: Routine[];
  private nextId = 1;

  constructor(routines: Routine[] = []) {
    this.routines = routines;
  }

  async listRoutines(): Promise<Routine[]> {
    return structuredClone(this.routines);
  }

  async createRoutine({ name }: CreateRoutineRequest): Promise<CreateRoutineResult> {
    const routine = {
      id: `routine-${this.nextId}`,
      createdAt: '2026-12-18T06:00:00.000Z',
      name,
      entries: [],
    };
    this.nextId += 1;
    this.routines = [...this.routines, routine];
    return { type: 'created', routine: structuredClone(routine) };
  }
}
