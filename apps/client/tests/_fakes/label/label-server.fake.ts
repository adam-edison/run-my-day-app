import {
  addLabel,
  type CreateLabelRequest,
  type DeleteLabelRequest,
  deleteLabel,
  type Label,
  type LabelChangeResult,
  moveLabel,
  type MoveLabelRequest,
  updateLabel,
  type UpdateLabelRequest,
} from '@run-my-day/core/label';

import type { LabelServerInterface, LabelServerResult } from '../../../src/label/label.domain';

export class LabelServerFake implements LabelServerInterface {
  private saved: Label[];

  constructor(labels: readonly Label[] = []) {
    this.saved = structuredClone([...labels]);
  }

  get labels(): Label[] {
    return structuredClone(this.saved);
  }

  async listLabels(): Promise<Label[]> {
    return this.labels;
  }

  async createLabel({ operationId, ...fields }: CreateLabelRequest): Promise<LabelServerResult> {
    const label = { ...fields, id: operationId, createdAt: '2026-12-18T06:00:00.000Z' };
    return this.saveResult(addLabel(this.saved, label, 'join'));
  }

  async updateLabel(request: UpdateLabelRequest): Promise<LabelServerResult> {
    return this.saveResult(updateLabel(this.saved, request, 'join'));
  }

  async moveLabel(request: MoveLabelRequest): Promise<LabelServerResult> {
    return this.saveResult(moveLabel(this.saved, request, 'join'));
  }

  async deleteLabel(request: DeleteLabelRequest): Promise<LabelServerResult> {
    return this.saveResult(deleteLabel(this.saved, request));
  }

  private saveResult(result: LabelChangeResult): LabelServerResult {
    if (result.type === 'refused') {
      const rejection = result.refusal === 'notFound' ? 'notFound' : 'moveRefused';
      return { type: 'rejected', rejection };
    }

    this.saved = result.labels;
    return { type: 'saved' };
  }
}
