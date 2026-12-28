import type { Label, LabelKind, LabelReplacement } from '@run-my-day/core/label';
import { and, eq, inArray, sql } from 'drizzle-orm';
import type { PgColumn } from 'drizzle-orm/pg-core';

import type { DatabaseTransaction } from '../database/database.domain';
import { taskTag } from '../task/task-tag.schema';
import { task } from '../task/task.schema';
import type { LabelRepositoryInput, LabelRepositoryInterface, LabelsChange } from './label.domain';
import { category, joinedLabel, tag } from './label.schema';

const kinds: LabelKind[] = ['category', 'tag'];

export class LabelRepository implements LabelRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: LabelRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async lockLabels(userId: string): Promise<Label[]> {
    await this.transaction.execute(
      sql`select pg_advisory_xact_lock(hashtext('label'), hashtext(${userId}))`
    );
    return this.findLabels(userId);
  }

  async findLabels(userId: string): Promise<Label[]> {
    const ownsCategory = eq(category.userId, userId);
    const categories = await this.transaction
      .select()
      .from(category)
      .where(ownsCategory)
      .orderBy(category.position, category.createdAt);
    const ownsTag = eq(tag.userId, userId);
    const tags = await this.transaction
      .select()
      .from(tag)
      .where(ownsTag)
      .orderBy(tag.position, tag.createdAt);
    return [
      ...categories.map(row => toLabel('category', { ...row, parentId: null })),
      ...tags.map(row => toLabel('tag', row)),
    ];
  }

  async findJoinedLabels(ids: string[], userId: string): Promise<LabelReplacement[]> {
    if (ids.length === 0) {
      return [];
    }

    const isAsked = inArray(joinedLabel.id, ids);
    const ownedByUser = eq(joinedLabel.userId, userId);
    const isOwnedAndAsked = and(isAsked, ownedByUser);
    const columns = { id: joinedLabel.id, newId: joinedLabel.newId };
    return this.transaction.select(columns).from(joinedLabel).where(isOwnedAndAsked);
  }

  async saveLabels({ before, labels, replacements }: LabelsChange, userId: string): Promise<void> {
    for (const kind of kinds) {
      const savedLabels = toPlacedLabels(before, kind);
      const changed = toPlacedLabels(labels, kind).filter(
        placed => !savedLabels.some(saved => JSON.stringify(saved) === JSON.stringify(placed))
      );

      for (const { label, position } of changed) {
        await this.saveLabel(label, position, userId);
      }
    }

    const replacedIds = replacements.map(({ id }) => id);
    await this.takeOutOfParents(replacedIds, userId);

    for (const replacement of replacements) {
      await this.replaceLabel(replacement, userId);
    }
  }

  private async saveLabel(
    { id, kind, createdAt, name, color, parentId }: Label,
    position: number,
    userId: string
  ): Promise<void> {
    const fields = { name, color, position };
    const values = { ...fields, id, createdAt: new Date(createdAt), userId };

    if (kind === 'category') {
      const update = { target: category.id, set: fields, setWhere: eq(category.userId, userId) };
      await this.transaction.insert(category).values(values).onConflictDoUpdate(update);
      return;
    }

    const set = { ...fields, parentId };
    const update = { target: tag.id, set, setWhere: eq(tag.userId, userId) };
    await this.transaction
      .insert(tag)
      .values({ ...values, parentId })
      .onConflictDoUpdate(update);
  }

  private async takeOutOfParents(ids: string[], userId: string): Promise<void> {
    if (ids.length === 0) {
      return;
    }

    const isListed = inArray(tag.id, ids);
    const ownedByUser = eq(tag.userId, userId);
    const isOwnedAndListed = and(isListed, ownedByUser);
    await this.transaction.update(tag).set({ parentId: null }).where(isOwnedAndListed);
  }

  private async replaceLabel({ id, newId }: LabelReplacement, userId: string): Promise<void> {
    const pointsToOld = ownedRow(joinedLabel, joinedLabel.newId, { id, userId });

    if (newId === null) {
      await this.transaction.delete(joinedLabel).where(pointsToOld);
    } else {
      await this.moveTasks(id, newId, userId);
      await this.transaction.update(joinedLabel).set({ newId }).where(pointsToOld);
      await this.transaction
        .insert(joinedLabel)
        .values({ id, newId, userId })
        .onConflictDoNothing();
    }

    const isCategory = ownedRow(category, category.id, { id, userId });
    await this.transaction.delete(category).where(isCategory);
    const isTag = ownedRow(tag, tag.id, { id, userId });
    await this.transaction.delete(tag).where(isTag);
  }

  private async moveTasks(id: string, newId: string, userId: string): Promise<void> {
    const hasCategory = ownedRow(task, task.categoryId, { id, userId });
    await this.transaction.update(task).set({ categoryId: newId }).where(hasCategory);
    const hasTag = ownedRow(taskTag, taskTag.tagId, { id, userId });
    const taskIds = await this.transaction
      .select({ taskId: taskTag.taskId })
      .from(taskTag)
      .where(hasTag);

    if (taskIds.length > 0) {
      const rows = taskIds.map(({ taskId }) => ({ taskId, tagId: newId, userId }));
      await this.transaction.insert(taskTag).values(rows).onConflictDoNothing();
    }
  }
}

function ownedRow(
  { userId: ownerColumn }: { userId: PgColumn },
  column: PgColumn,
  { id, userId }: { id: string; userId: string }
) {
  const matchesId = eq(column, id);
  const ownedByUser = eq(ownerColumn, userId);
  return and(matchesId, ownedByUser);
}

function toPlacedLabels(labels: Label[], kind: LabelKind) {
  const ofKind = labels.filter(label => label.kind === kind);
  return ofKind.map((label, position) => ({ label, position }));
}

function toLabel(
  kind: LabelKind,
  { id, createdAt, name, color, parentId }: typeof tag.$inferSelect
): Label {
  return { id, kind, createdAt: createdAt.toISOString(), name, color, parentId };
}
