import {
  type CreateRoutineRequest,
  type CreateRoutineResult,
  findSaveProblems,
  type Routine,
  type RoutineIdRequest,
  type UpdateRoutineRequest,
} from '@run-my-day/core/routine';
import type {
  ArchiveRoutineResult,
  LoadRoutineResult,
  RoutineEditorApiInterface,
  SaveRoutineResult,
} from '@run-my-day/core/routine-editor';
import type { RoutineApiInterface } from '@run-my-day/core/routine-screen';
import type { TaskApiInterface } from '@run-my-day/core/task-screen';

import { TaskApiFake } from '../task/task-api.fake';

const notFound = { type: 'rejected', rejection: 'notFound' } as const;

const entryMissing = { type: 'rejected', rejection: 'entryMissing' } as const;

export class RoutineApiFake implements RoutineApiInterface, RoutineEditorApiInterface {
  readonly savedRequests: UpdateRoutineRequest[] = [];
  readonly archiveRequests: { id: string; isArchived: boolean }[] = [];
  private routines: Routine[];
  private readonly taskApi: TaskApiInterface;
  private nextId = 1;

  constructor(routines: Routine[] = [], taskApi: TaskApiInterface = new TaskApiFake()) {
    this.routines = routines;
    this.taskApi = taskApi;
  }

  async listRoutines(): Promise<Routine[]> {
    return structuredClone(this.routines);
  }

  async createRoutine({ name }: CreateRoutineRequest): Promise<CreateRoutineResult> {
    const routine = {
      id: `routine-${this.nextId}`,
      createdAt: '2026-12-18T06:00:00.000Z',
      name,
      isArchived: false,
      entries: [],
    };
    this.nextId += 1;
    this.routines = [...this.routines, routine];
    return { type: 'created', routine: structuredClone(routine) };
  }

  async getRoutine({ id }: RoutineIdRequest): Promise<LoadRoutineResult> {
    const routine = this.routines.find(candidate => candidate.id === id);
    return routine === undefined ? notFound : { type: 'loaded', routine: structuredClone(routine) };
  }

  async saveRoutine(
    request: UpdateRoutineRequest,
    signal: AbortSignal
  ): Promise<SaveRoutineResult> {
    this.savedRequests.push(request);
    const stored = this.routines.find(candidate => candidate.id === request.id);

    if (stored === undefined) {
      return notFound;
    }

    const tasks = await this.taskApi.listTasks(signal);
    const contents = request.entries.map(entry => {
      if ('taskId' in entry) {
        const task = tasks.find(candidate => candidate.id === entry.taskId);
        return task === undefined ? null : { task };
      }

      const routine = this.routines.find(candidate => candidate.id === entry.routineId);
      return routine === undefined ? null : { routine };
    });

    if (contents.includes(null)) {
      return entryMissing;
    }

    const entries = contents.flatMap((content, index) =>
      content === null ? [] : [{ id: `${request.id}-entry-${index}`, ...content }]
    );
    const routine = { ...stored, name: request.name, entries };

    const [problem] = findSaveProblems(routine, this.routines);

    if (problem !== undefined) {
      return { type: 'rejected', rejection: problem.rejection };
    }

    this.routines = this.routines.map(candidate =>
      candidate.id === routine.id ? routine : candidate
    );
    return { type: 'saved', routine: structuredClone(routine) };
  }

  archiveRoutine(request: RoutineIdRequest): Promise<ArchiveRoutineResult> {
    return this.setArchived(request, true);
  }

  restoreRoutine(request: RoutineIdRequest): Promise<ArchiveRoutineResult> {
    return this.setArchived(request, false);
  }

  async pauseRun(): Promise<void> {}

  async resumeRun(): Promise<void> {}

  protected async setArchived(
    { id }: RoutineIdRequest,
    isArchived: boolean
  ): Promise<ArchiveRoutineResult> {
    this.archiveRequests.push({ id, isArchived });
    const stored = this.routines.find(candidate => candidate.id === id);

    if (stored === undefined) {
      return notFound;
    }

    const routine = { ...stored, isArchived };
    this.routines = this.routines.map(candidate => (candidate.id === id ? routine : candidate));
    return { type: 'saved', routine: structuredClone(routine) };
  }
}
