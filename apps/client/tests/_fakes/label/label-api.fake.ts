import {
  addLabel,
  createLabelRequestSchema,
  type DeleteLabelRequest,
  type DeleteLabelResult,
  deleteLabel,
  type Label,
  type LabelApiInterface,
  type LabelChangeResult,
  type LabelledTask,
  moveLabel,
  type MoveLabelRequest,
  type NewLabel,
  type SaveLabelResult,
  updateLabel,
  type UpdateLabelRequest,
} from '@run-my-day/core/label';

export class LabelApiFake implements LabelApiInterface {
  private saved: Label[];
  private createdCount = 0;
  private readonly labelledTasks: LabelledTask[];

  constructor(labels: readonly Label[] = [], labelledTasks: LabelledTask[] = []) {
    this.saved = structuredClone([...labels]);
    this.labelledTasks = labelledTasks;
  }

  async listLabels(): Promise<Label[]> {
    return structuredClone(this.saved);
  }

  async listLabelledTasks(): Promise<LabelledTask[]> {
    return this.labelledTasks;
  }

  async createLabel(input: NewLabel): Promise<SaveLabelResult> {
    this.createdCount += 1;
    const id = `d1b2c3d4-0000-4000-8000-${String(this.createdCount).padStart(12, '0')}`;
    const parsed = createLabelRequestSchema.safeParse({ ...input, operationId: id });

    if (!parsed.success) {
      return { type: 'rejected', rejection: 'invalidName' };
    }

    const { operationId: _operationId, ...fields } = parsed.data;
    const label = { ...fields, id, createdAt: '2026-12-18T06:00:00.000Z' };
    return this.saveResult(id, addLabel(this.saved, label, 'refuse'));
  }

  async updateLabel(request: UpdateLabelRequest): Promise<SaveLabelResult> {
    return this.saveResult(request.id, updateLabel(this.saved, request, 'refuse'));
  }

  async moveLabel(request: MoveLabelRequest): Promise<SaveLabelResult> {
    return this.saveResult(request.id, moveLabel(this.saved, request, 'refuse'));
  }

  async deleteLabel(request: DeleteLabelRequest): Promise<DeleteLabelResult> {
    const result = deleteLabel(this.saved, request);

    if (result.type === 'refused') {
      return { type: 'rejected', rejection: result.refusal };
    }

    this.saved = result.labels;
    return { type: 'deleted' };
  }

  private saveResult(id: string, result: LabelChangeResult): SaveLabelResult {
    if (result.type === 'refused') {
      return { type: 'rejected', rejection: result.refusal };
    }

    this.saved = result.labels;
    const label = result.labels.find(saved => saved.id === id);
    return label === undefined
      ? { type: 'rejected', rejection: 'notFound' }
      : { type: 'saved', label };
  }
}
