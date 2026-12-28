import { toLabelEvents } from '@run-my-day/core/activity-log';
import {
  addLabel,
  type CreateLabelRequest,
  type DeleteLabelRequest,
  deleteLabel,
  type Label,
  type LabelReplacement,
  moveLabel,
  type TaskLabels,
  toReplacedIds,
  type MoveLabelRequest,
  updateLabel,
  type UpdateLabelRequest,
  withReplacedFilterLabels,
  withReplacedLabels,
} from '@run-my-day/core/label';

import type { ActivityLogRepositoryInterface } from '../activity-log/activity-log.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { TaskViewRepositoryInterface } from '../task-view/task-view.domain';
import type {
  LabelChangeToSave,
  LabelRepositoryInterface,
  LabelServiceInput,
  LabelServiceInterface,
  TaskLabelChanges,
} from './label.domain';
import { LabelMoveRefusedError, LabelNotFoundError } from './label.error';

export class LabelService implements LabelServiceInterface {
  private readonly labelRepository: LabelRepositoryInterface;
  private readonly taskViewRepository: TaskViewRepositoryInterface;
  private readonly activityLogRepository: ActivityLogRepositoryInterface;
  private readonly clockClient: ClockClientInterface;
  private readonly userId: string;

  constructor({
    signedInUser,
    labelRepository,
    taskViewRepository,
    activityLogRepository,
    clockClient,
  }: LabelServiceInput) {
    this.userId = signedInUser.id;
    this.labelRepository = labelRepository;
    this.taskViewRepository = taskViewRepository;
    this.activityLogRepository = activityLogRepository;
    this.clockClient = clockClient;
  }

  findLabels(): Promise<Label[]> {
    return this.labelRepository.findLabels(this.userId);
  }

  async createLabel({ operationId: id, ...fields }: CreateLabelRequest): Promise<void> {
    const before = await this.labelRepository.lockLabels(this.userId);
    const label = { ...fields, id, createdAt: this.readTime() };
    const result = addLabel(before, label, 'join');
    await this.saveChange({ id, before, result });
  }

  async updateLabel(request: UpdateLabelRequest): Promise<void> {
    const before = await this.labelRepository.lockLabels(this.userId);
    const id = await this.findCurrentId(request.id);
    const result = updateLabel(before, { ...request, id }, 'join');
    await this.saveChange({ id, before, result });
  }

  async moveLabel(request: MoveLabelRequest): Promise<void> {
    const before = await this.labelRepository.lockLabels(this.userId);
    const { afterId, parentId } = request;
    const id = await this.findCurrentId(request.id);
    const place = {
      parentId: parentId === null ? null : await this.findCurrentId(parentId),
      afterId: afterId === null ? null : await this.findCurrentId(afterId),
    };
    const result = moveLabel(before, { id, ...place }, 'join');
    await this.saveChange({ id, before, result });
  }

  async deleteLabel(request: DeleteLabelRequest): Promise<void> {
    const before = await this.labelRepository.lockLabels(this.userId);
    const { id } = request;
    const isJoined = (await this.findCurrentId(id)) !== id;

    if (isJoined) {
      return;
    }

    const result = deleteLabel(before, { id });
    await this.saveChange({ id, before, result });
  }

  async findReplacements(ids: string[]): Promise<LabelReplacement[]> {
    if (ids.length === 0) {
      return [];
    }

    const labels = await this.findLabels();
    const missingIds = ids.filter(id => !labels.some(label => label.id === id));
    const joined = await this.labelRepository.findJoinedLabels(missingIds, this.userId);
    return missingIds.map(id => joined.find(label => label.id === id) ?? { id, newId: null });
  }

  async toKnownLabels<Labels extends TaskLabels>(labels: Labels): Promise<Labels> {
    const { categoryId, tagIds } = labels;
    const ids = categoryId === null ? tagIds : [categoryId, ...tagIds];
    const replacements = await this.findReplacements(ids);
    return withReplacedLabels(labels, replacements);
  }

  async toKnownLabelChanges<Changes extends TaskLabelChanges>(changes: Changes): Promise<Changes> {
    const { categoryId, tagChanges = { addedIds: [], removedIds: [] } } = changes;
    const { addedIds, removedIds } = tagChanges;
    const categoryIds = categoryId ? [categoryId] : [];
    const replacements = await this.findReplacements([...categoryIds, ...addedIds, ...removedIds]);
    const [knownCategoryId = null] = toReplacedIds(categoryIds, replacements);
    const knownTagChanges = {
      addedIds: toReplacedIds(addedIds, replacements),
      removedIds: toReplacedIds(removedIds, replacements),
    };
    return {
      ...changes,
      ...(categoryId ? { categoryId: knownCategoryId } : {}),
      ...(changes.tagChanges === undefined ? {} : { tagChanges: knownTagChanges }),
    };
  }

  private async saveChange({ id, before, result }: LabelChangeToSave): Promise<void> {
    if (result.type === 'refused') {
      throw result.refusal === 'notFound' ? new LabelNotFoundError() : new LabelMoveRefusedError();
    }

    const { labels, replacements } = result;
    await this.labelRepository.saveLabels({ before, labels, replacements }, this.userId);
    await this.replaceInTaskViews(replacements);
    const savedBefore = before.find(label => label.id === id);
    const savedAfter = labels.find(label => label.id === id);
    const occurredAt = this.readTime();
    const events = toLabelEvents(savedBefore, savedAfter, occurredAt);
    await this.activityLogRepository.addEvents(events, this.userId);
  }

  private async replaceInTaskViews(replacements: LabelReplacement[]): Promise<void> {
    if (replacements.length === 0) {
      return;
    }

    const taskViews = await this.taskViewRepository.findTaskViews(this.userId);

    for (const { id, filter, sorts } of taskViews) {
      const replaced = withReplacedFilterLabels(filter, replacements);

      if (JSON.stringify(replaced) !== JSON.stringify(filter)) {
        await this.taskViewRepository.updateTaskView({ id, filter: replaced, sorts }, this.userId);
      }
    }
  }

  private async findCurrentId(id: string): Promise<string> {
    const [joined] = await this.labelRepository.findJoinedLabels([id], this.userId);
    return joined?.newId ?? id;
  }

  private readTime(): string {
    return this.clockClient.now().toISOString();
  }
}
