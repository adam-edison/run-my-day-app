import type {
  CreateRoutineRequest,
  CreateRoutineResult,
  Routine,
} from '../../../src/routine/routine.domain';
import type { RoutineApiInterface } from '../../../src/routine-screen/routine-screen.domain';

export class HeldRoutineApi implements RoutineApiInterface {
  listCount = 0;
  private releaseSave: (() => void) | null = null;

  async listRoutines(): Promise<Routine[]> {
    this.listCount += 1;
    return [];
  }

  createRoutine({ name }: CreateRoutineRequest): Promise<CreateRoutineResult> {
    const createdAt = '2026-12-18T06:00:00.000Z';
    const routine = {
      id: crypto.randomUUID(),
      createdAt,
      name,
      isArchived: false,
      lastRunAt: null,
    };
    const created = { type: 'created' as const, routine: { ...routine, entries: [] } };
    return new Promise(resolve => {
      this.releaseSave = () => resolve(created);
    });
  }

  finishSave(): void {
    this.releaseSave?.();
  }
}
