import {
  type CreateRoutineRequest,
  type CreateRoutineResult,
  createRoutineRequestSchema,
  type Routine,
  type RoutineIdRequest,
  toRoutine,
  toRoutines,
  type UpdateRoutineRequest,
} from '@run-my-day/core/routine';
import type {
  DeleteRoutineResult,
  LoadRoutineResult,
  RoutineEditorApiInterface,
  SaveRoutineResult,
} from '@run-my-day/core/routine-editor';
import type { RoutineApiInterface } from '@run-my-day/core/routine-screen';
import { applyRoutineSave } from '@run-my-day/core/sync';

import type { DeviceClientInput } from '../device-data.domain';

export class DeviceRoutineClient implements RoutineApiInterface, RoutineEditorApiInterface {
  private readonly device: DeviceClientInput;

  constructor(device: DeviceClientInput) {
    this.device = device;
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
    const routine = { id, createdAt: this.device.clock.now().toISOString(), name: request.name };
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

  async deleteRoutine(
    request: RoutineIdRequest,
    signal: AbortSignal
  ): Promise<DeleteRoutineResult> {
    const { store } = await this.device.deviceLoader.whenLoaded(signal);

    if (!store.readSavedEntries().routinesById.has(request.id)) {
      return { type: 'rejected', rejection: 'notFound' };
    }

    const entry = {
      id: this.device.ids.createId(),
      change: { type: 'deleteRoutine' as const, request },
    };
    store.deleteRoutine(request.id, { entry, itemId: request.id });
    this.device.deviceLoader.queueChange();
    return { type: 'deleted' };
  }
}
