import {
  type CreateRoutineRequest,
  type CreateRoutineResult,
  createRoutineRequestSchema,
  type Routine,
  type RoutineChangeRequest,
  type RoutineIdRequest,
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
import type { RoutineApiInterface } from '@run-my-day/core/routine-screen';
import { applyRoutineArchive, applyRoutineSave } from '@run-my-day/core/sync';

import type { DeviceClientInput } from '../device-data.domain';

type RunApi = Pick<RoutineEditorApiInterface, 'pauseRun' | 'resumeRun'>;

export class DeviceRoutineClient implements RoutineApiInterface, RoutineEditorApiInterface {
  private readonly device: DeviceClientInput;
  private readonly runApi: RunApi;

  constructor(device: DeviceClientInput, runApi: RunApi) {
    this.device = device;
    this.runApi = runApi;
  }

  async listRoutines(signal: AbortSignal): Promise<Routine[]> {
    const { store } = await this.device.deviceLoader.whenLoaded(signal);
    const saved = store.readSavedEntries();
    return toRoutines(saved);
  }

  async createRoutine(input: CreateRoutineRequest): Promise<CreateRoutineResult> {
    const parsed = createRoutineRequestSchema.safeParse(input);

    if (!parsed.success) {
      return { type: 'rejected', rejection: 'invalidName' };
    }

    const { store } = await this.device.deviceLoader.whenOpen();
    const id = parsed.data.operationId ?? this.device.ids.createId();
    const request = { ...parsed.data, operationId: id };
    const createdAt = this.device.clock.now().toISOString();
    const routine = { id, createdAt, name: request.name, isArchived: false };
    const entry = { id, change: { type: 'createRoutine' as const, request } };
    store.saveRoutine({ ...routine, entries: [] }, { entry, itemId: id });
    this.device.deviceLoader.queueChange();
    return { type: 'created', routine: { ...routine, entries: [] } };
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

  pauseRun(request: RoutineIdRequest, signal: AbortSignal): Promise<void> {
    return this.runApi.pauseRun(request, signal);
  }

  resumeRun(request: RoutineIdRequest, signal: AbortSignal): Promise<void> {
    return this.runApi.resumeRun(request, signal);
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
