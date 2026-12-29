import {
  type CreateRoutineRequest,
  type CreateRoutineResult,
  createRoutineRequestSchema,
  type Routine,
  type RoutineChangeRequest,
  type RoutineIdRequest,
  type RoutineView,
  toRoutine,
  toRoutines,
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
import { applyRoutineArchive, applyRoutineSave } from '@run-my-day/core/sync';

import { startCreation } from '../device-creation.helpers';
import type { DeviceClientInput } from '../device-data.domain';

export class DeviceRoutineClient
  implements RoutineApiInterface, RoutineEditorApiInterface, RunViewApiInterface
{
  private readonly device: DeviceClientInput;

  constructor(device: DeviceClientInput) {
    this.device = device;
  }

  async listRoutines(signal: AbortSignal): Promise<Routine[]> {
    const { store } = await this.device.deviceLoader.whenLoaded(signal);
    const saved = store.readSavedEntries();
    return toRoutines(saved);
  }

  async listRoutineViews(signal: AbortSignal): Promise<RoutineView[]> {
    const { store } = await this.device.deviceLoader.whenLoaded(signal);
    const views = store.readTaskViews();
    return store.readViewTasks(views);
  }

  async listViewTasks(views: RunView[], signal: AbortSignal): Promise<ViewTasks[]> {
    const { store } = await this.device.deviceLoader.whenLoaded(signal);
    return store.readViewTasks(views);
  }

  async createRoutine(input: CreateRoutineRequest): Promise<CreateRoutineResult> {
    const parsed = createRoutineRequestSchema.safeParse(input);

    if (!parsed.success) {
      return { type: 'rejected', rejection: 'invalidName' };
    }

    const { store, request, item } = await startCreation(this.device, parsed.data);
    const routine = { ...item, lastRunAt: null };
    const entry = { id: item.id, change: { type: 'createRoutine' as const, request } };
    store.saveRoutine(routine, { entry, itemId: item.id });
    this.device.deviceLoader.queueChange();
    return { type: 'created', routine };
  }

  async getRoutine({ id }: RoutineIdRequest, signal: AbortSignal): Promise<LoadRoutineResult> {
    const { store } = await this.device.deviceLoader.whenLoaded(signal);
    const saved = store.readSavedEntries();
    const routine = saved.routinesById.get(id);

    if (routine === undefined) {
      return { type: 'rejected', rejection: 'notFound' };
    }

    return { type: 'loaded', routine: toRoutine(routine, saved) };
  }

  async saveRoutine(
    request: UpdateRoutineRequest,
    signal: AbortSignal
  ): Promise<SaveRoutineResult> {
    const { store } = await this.device.deviceLoader.whenLoaded(signal);
    const saved = store.readSavedEntries();
    const result = applyRoutineSave(request, saved, () => this.device.ids.createId());

    if (result.type === 'rejected') {
      return result;
    }

    const entry = {
      id: this.device.ids.createId(),
      change: { type: 'updateRoutine' as const, request },
    };
    store.saveRoutine(result.routine, { entry, itemId: request.id });
    this.device.deviceLoader.queueChange();
    saved.routinesById.set(request.id, result.routine);
    return { type: 'saved', routine: toRoutine(result.routine, saved) };
  }

  archiveRoutine(
    request: RoutineChangeRequest,
    signal: AbortSignal
  ): Promise<ArchiveRoutineResult> {
    return this.setArchived(request, true, signal);
  }

  restoreRoutine(
    request: RoutineChangeRequest,
    signal: AbortSignal
  ): Promise<ArchiveRoutineResult> {
    return this.setArchived(request, false, signal);
  }

  private async setArchived(
    { id }: RoutineIdRequest,
    isArchived: boolean,
    signal: AbortSignal
  ): Promise<ArchiveRoutineResult> {
    const { store } = await this.device.deviceLoader.whenLoaded(signal);
    const saved = store.readSavedEntries();
    const before = saved.routinesById.get(id);

    if (before === undefined) {
      return { type: 'rejected', rejection: 'notFound' };
    }

    const routine = applyRoutineArchive(before, isArchived);
    const type = isArchived ? ('archiveRoutine' as const) : ('restoreRoutine' as const);
    const entry = { id: this.device.ids.createId(), change: { type, request: { id } } };
    store.saveRoutine(routine, { entry, itemId: id });
    this.device.deviceLoader.queueChange();
    saved.routinesById.set(id, routine);
    return { type: 'saved', routine: toRoutine(routine, saved) };
  }
}
