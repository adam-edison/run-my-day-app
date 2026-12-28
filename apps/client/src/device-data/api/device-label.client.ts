import {
  addLabel,
  createLabelRequestSchema,
  type DeleteLabelRequest,
  type DeleteLabelResult,
  deleteLabel,
  type Label,
  type LabelApiInterface,
  type LabelledTask,
  type LabelChangeResult,
  moveLabel,
  type MoveLabelRequest,
  type NewLabel,
  type SaveLabelResult,
  updateLabel,
  type UpdateLabelRequest,
  updateLabelRequestSchema,
} from '@run-my-day/core/label';

import type { LabelChangeInput } from '../../label/label.domain';
import type { DeviceClientInput, DeviceStoreInterface } from '../device-data.domain';

export class DeviceLabelClient implements LabelApiInterface {
  private readonly device: DeviceClientInput;

  constructor(device: DeviceClientInput) {
    this.device = device;
  }

  async listLabels(signal: AbortSignal): Promise<Label[]> {
    const store = await this.openStore(signal);
    return store.readLabels();
  }

  async listLabelledTasks(signal: AbortSignal): Promise<LabelledTask[]> {
    const store = await this.openStore(signal);
    return store.readLabelledTasks();
  }

  async createLabel(input: NewLabel, signal: AbortSignal): Promise<SaveLabelResult> {
    const operationId = this.device.ids.createId();
    const parsed = createLabelRequestSchema.safeParse({ ...input, operationId });

    if (!parsed.success) {
      return { type: 'rejected', rejection: 'invalidName' };
    }

    const { operationId: id, ...fields } = parsed.data;
    const label = { ...fields, id, createdAt: this.device.clock.now().toISOString() };
    const change = { type: 'createLabel' as const, request: parsed.data };
    return this.saveLabel({
      itemId: id,
      change,
      signal,
      apply: labels => addLabel(labels, label, 'refuse'),
    });
  }

  async updateLabel(input: UpdateLabelRequest, signal: AbortSignal): Promise<SaveLabelResult> {
    const parsed = updateLabelRequestSchema.safeParse(input);

    if (!parsed.success) {
      return { type: 'rejected', rejection: 'invalidName' };
    }

    const request = parsed.data;
    const change = { type: 'updateLabel' as const, request };
    return this.saveLabel({
      itemId: request.id,
      change,
      signal,
      apply: labels => updateLabel(labels, request, 'refuse'),
    });
  }

  moveLabel(request: MoveLabelRequest, signal: AbortSignal): Promise<SaveLabelResult> {
    const change = { type: 'moveLabel' as const, request };
    return this.saveLabel({
      itemId: request.id,
      change,
      signal,
      apply: labels => moveLabel(labels, request, 'refuse'),
    });
  }

  async deleteLabel(request: DeleteLabelRequest, signal: AbortSignal): Promise<DeleteLabelResult> {
    const change = { type: 'deleteLabel' as const, request };
    const result = await this.changeLabels({
      itemId: request.id,
      change,
      signal,
      apply: labels => deleteLabel(labels, request),
    });
    return result.type === 'refused'
      ? { type: 'rejected', rejection: result.refusal }
      : { type: 'deleted' };
  }

  private async saveLabel(input: LabelChangeInput): Promise<SaveLabelResult> {
    const result = await this.changeLabels(input);

    if (result.type === 'refused') {
      return { type: 'rejected', rejection: result.refusal };
    }

    const label = result.labels.find(saved => saved.id === input.itemId);
    return label === undefined
      ? { type: 'rejected', rejection: 'notFound' }
      : { type: 'saved', label };
  }

  private async changeLabels({
    itemId,
    change,
    signal,
    apply,
  }: LabelChangeInput): Promise<LabelChangeResult> {
    const store = await this.openStore(signal);
    const labels = store.readLabels();
    const result = apply(labels);

    if (result.type === 'changed') {
      const id = change.type === 'createLabel' ? itemId : this.device.ids.createId();
      store.saveLabels(result, { entry: { id, change }, itemId });
      this.device.deviceLoader.queueChange();
    }

    return result;
  }

  private async openStore(signal: AbortSignal): Promise<DeviceStoreInterface> {
    const { store } = await this.device.deviceLoader.whenCopied(signal);

    if (!store.hasLoadedLabels()) {
      await this.device.deviceLoader.whenLoaded(signal);
    }

    if (!store.hasLoadedLabels()) {
      throw new Error('This device has no copy of the categories and tags yet');
    }

    return store;
  }
}
