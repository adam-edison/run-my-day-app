import type {
  CreateRoutineRequest,
  CreateRoutineResult,
  Routine,
  RoutineIdRequest,
  UpdateRoutineRequest,
} from '@run-my-day/core/routine';
import type {
  LoadRoutineResult,
  RoutineEditorApiInterface,
  SaveRoutineResult,
} from '@run-my-day/core/routine-editor';
import type { RoutineApiInterface } from '@run-my-day/core/routine-screen';
import type { TaskApiInterface } from '@run-my-day/core/task-screen';

import { TaskApiFake } from '../task/task-api.fake';

const notFound = { type: 'rejected', rejection: 'notFound' } as const;

const taskMissing = { type: 'rejected', rejection: 'taskMissing' } as const;

export class RoutineApiFake implements RoutineApiInterface, RoutineEditorApiInterface {
  readonly savedRequests: UpdateRoutineRequest[] = [];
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
    const entryTasks = request.entries.map(({ taskId }) =>
      tasks.find(candidate => candidate.id === taskId)
    );

    if (entryTasks.includes(undefined)) {
      return taskMissing;
    }

    const entries = entryTasks.flatMap((task, index) =>
      task === undefined ? [] : [{ id: `${request.id}-entry-${index}`, task }]
    );
    const routine = { ...stored, name: request.name, entries };
    this.routines = this.routines.map(candidate =>
      candidate.id === routine.id ? routine : candidate
    );
    return { type: 'saved', routine: structuredClone(routine) };
  }
}
