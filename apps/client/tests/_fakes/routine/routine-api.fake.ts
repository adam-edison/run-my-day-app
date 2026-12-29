import { randomUUID } from 'node:crypto';

import {
  type CreateRoutineRequest,
  type CreateRoutineResult,
  type Routine,
  type RoutineIdRequest,
  type RoutineView,
  toRoutine,
  toRoutineUpdate,
  type UpdateRoutineRequest,
} from '@run-my-day/core/routine';
import type {
  ArchiveRoutineResult,
  LoadRoutineResult,
  RoutineEditorApiInterface,
  SaveRoutineResult,
} from '@run-my-day/core/routine-editor';
import type { RunView, RunViewApiInterface, ViewTasks } from '@run-my-day/core/routine-run';
import type { RoutineApiInterface } from '@run-my-day/core/routine-screen';
import type { TaskApiInterface } from '@run-my-day/core/task-screen';

import { toStoredEntries } from '../../_fixtures/routine/saved-entries';
import { TaskApiFake } from '../task/task-api.fake';

const notFound = { type: 'rejected', rejection: 'notFound' } as const;

export class RoutineApiFake
  implements RoutineApiInterface, RoutineEditorApiInterface, RunViewApiInterface
{
  readonly savedRequests: UpdateRoutineRequest[] = [];
  readonly archiveRequests: { id: string; isArchived: boolean }[] = [];
  private routines: Routine[];
  private readonly taskApi: TaskApiInterface;
  private readonly views: RoutineView[];
  private nextId = 1;

  constructor(
    routines: Routine[] = [],
    taskApi: TaskApiInterface = new TaskApiFake(),
    views: RoutineView[] = []
  ) {
    this.routines = routines;
    this.taskApi = taskApi;
    this.views = views;
  }

  get savedRoutines(): Routine[] {
    return structuredClone(this.routines);
  }

  async listRoutines(): Promise<Routine[]> {
    return this.savedRoutines;
  }

  async listRoutineViews(): Promise<RoutineView[]> {
    return structuredClone(this.views);
  }

  async listViewTasks(views: RunView[]): Promise<ViewTasks[]> {
    return views.map(view => {
      const saved = this.views.find(candidate => candidate.id === view.id);
      return { ...view, tasks: saved?.tasks ?? [] };
    });
  }

  async createRoutine({ name }: CreateRoutineRequest): Promise<CreateRoutineResult> {
    const routine = {
      id: `routine-${this.nextId}`,
      createdAt: '2026-12-18T06:00:00.000Z',
      name,
      isArchived: false,
      lastRunAt: null,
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
    const saved = toStoredEntries(tasks, this.routines, this.views);
    const result = toRoutineUpdate(request, saved);

    if (result.type === 'refused') {
      return { type: 'rejected', rejection: result.refusal.rejection };
    }

    const { name, entries } = result.update;
    const savedEntries = entries.map(entry => ({ ...entry, id: entry.id ?? randomUUID() }));
    const routine = toRoutine({ ...stored, name, entries: savedEntries }, saved);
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
