import { randomUUID } from 'node:crypto';

import type {
  CreateRoutineRequest,
  Routine,
  RoutineEntry,
  RoutineEntryRequest,
  RoutineIdRequest,
  UpdateRoutineRequest,
} from '@run-my-day/core/routine';
import type {
  LoadRoutineResult,
  RoutineEditorApiInterface,
  SaveRoutineResult,
} from '@run-my-day/core/routine-editor';
import type { CreateRoutineResult, RoutineApiInterface } from '@run-my-day/core/routine-screen';
import type { Task } from '@run-my-day/core/task';

export class RoutineApiFake implements RoutineApiInterface, RoutineEditorApiInterface {
  readonly listSignals: AbortSignal[] = [];
  readonly createSignals: AbortSignal[] = [];
  readonly savedRequests: UpdateRoutineRequest[] = [];
  private readonly savedRoutines: Routine[];
  private readonly tasks: Task[];

  constructor(routines: readonly Routine[] = [], tasks: readonly Task[] = []) {
    this.savedRoutines = routines.map(routine => ({ ...routine }));
    this.tasks = [...tasks];
  }

  get routines(): Routine[] {
    return this.savedRoutines.map(routine => ({ ...routine }));
  }

  async listRoutines(signal: AbortSignal): Promise<Routine[]> {
    this.listSignals.push(signal);
    return this.routines;
  }

  async createRoutine(
    { name }: CreateRoutineRequest,
    signal: AbortSignal
  ): Promise<CreateRoutineResult> {
    this.createSignals.push(signal);
    const createdAt = new Date().toISOString();
    const routine = { id: randomUUID(), createdAt, name, entries: [] };
    this.savedRoutines.push(routine);
    return { type: 'created', routine: { ...routine } };
  }

  async getRoutine({ id }: RoutineIdRequest): Promise<LoadRoutineResult> {
    const routine = this.routines.find(saved => saved.id === id);
    return routine === undefined
      ? { type: 'rejected', rejection: 'notFound' }
      : { type: 'loaded', routine };
  }

  async saveRoutine(request: UpdateRoutineRequest): Promise<SaveRoutineResult> {
    this.savedRequests.push(request);
    const routine = this.savedRoutines.find(saved => saved.id === request.id);

    if (routine === undefined) {
      return { type: 'rejected', rejection: 'notFound' };
    }

    const entries = request.entries.flatMap(entry => this.toEntries(entry));

    if (entries.length < request.entries.length) {
      return { type: 'rejected', rejection: 'entryMissing' };
    }

    routine.name = request.name;
    routine.entries = entries;
    return { type: 'saved' };
  }

  private toEntries(entry: RoutineEntryRequest): RoutineEntry[] {
    const id = entry.id ?? randomUUID();
    const { loopCount } = entry;
    const task =
      'taskId' in entry ? this.tasks.find(saved => saved.id === entry.taskId) : undefined;
    const routine =
      'routineId' in entry ? this.routines.find(saved => saved.id === entry.routineId) : undefined;

    if (task !== undefined) {
      return [{ id, loopCount, task }];
    }

    return routine === undefined ? [] : [{ id, loopCount, routine }];
  }
}
