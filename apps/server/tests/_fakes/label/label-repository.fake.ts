import type { Label, LabelReplacement } from '@run-my-day/core/label';

import type { LabelRepositoryInterface, LabelsChange } from '../../../src/label/label.domain';

export class LabelRepositoryFake implements LabelRepositoryInterface {
  private readonly labelsByUser = new Map<string, Label[]>();
  private readonly joinedByUser = new Map<string, LabelReplacement[]>();

  async lockLabels(userId: string): Promise<Label[]> {
    return this.findLabels(userId);
  }

  async findLabels(userId: string): Promise<Label[]> {
    return structuredClone(this.labelsByUser.get(userId) ?? []);
  }

  async findJoinedLabels(ids: string[], userId: string): Promise<LabelReplacement[]> {
    const joined = this.joinedByUser.get(userId) ?? [];
    return joined.filter(({ id }) => ids.includes(id));
  }

  async saveLabels({ labels, replacements }: LabelsChange, userId: string): Promise<void> {
    this.labelsByUser.set(userId, structuredClone(labels));
    const joined = replacements.filter(({ newId }) => newId !== null);
    this.joinedByUser.set(userId, [...(this.joinedByUser.get(userId) ?? []), ...joined]);
  }
}
