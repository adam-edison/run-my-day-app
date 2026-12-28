import {
  type Label,
  type LabelledTask,
  type LabelReplacement,
  type LabelsAfterChange,
  withReplacedFilterLabels,
  withReplacedLabels,
} from '@run-my-day/core/label';
import type { TaskViewFilter } from '@run-my-day/core/task-view';
import { asc, eq, sql } from 'drizzle-orm';

import type { DeviceDatabase, DeviceTransaction, TaskValuesMoment } from './device-data.domain';
import { deviceLabel, deviceTask, deviceTaskView } from './device-data.schema';
import { readTaskRows, readTaskViewRows, toTaskFields } from './device-store-rows.helpers';
import { writeTaskValues } from './device-task-values.helpers';

export function readLabels(database: DeviceDatabase | DeviceTransaction): Label[] {
  const byPosition = asc(deviceLabel.position);
  const rows = database.select().from(deviceLabel).orderBy(byPosition).all();
  return rows.map(row => row.label);
}

export function writeLabels(transaction: DeviceTransaction, labels: Label[]): void {
  transaction.delete(deviceLabel).run();
  labels.forEach((label, position) =>
    transaction.insert(deviceLabel).values({ id: label.id, position, label }).run()
  );
}

export function readLabelledTasks(database: DeviceDatabase): LabelledTask[] {
  const fields = {
    status: sql<LabelledTask['status']>`json_extract(${deviceTask.task}, '$.status')`,
    categoryId: sql<string | null>`json_extract(${deviceTask.task}, '$.categoryId')`,
    tagIds: sql<string | null>`json_extract(${deviceTask.task}, '$.tagIds')`,
  };
  const rows = database.select(fields).from(deviceTask).all();
  return rows.map(row => ({ ...row, tagIds: JSON.parse(row.tagIds ?? '[]') }));
}

export function saveLabelRows(
  transaction: DeviceTransaction,
  { labels, replacements }: LabelsAfterChange,
  moment: TaskValuesMoment
): void {
  writeLabels(transaction, labels);

  if (replacements.length > 0) {
    replaceTaskLabels(transaction, replacements, moment);
    replaceFilterLabels(transaction, replacements);
  }
}

function replaceTaskLabels(
  transaction: DeviceTransaction,
  replacements: LabelReplacement[],
  moment: TaskValuesMoment
): void {
  for (const row of readTaskRows(transaction)) {
    const task = withReplacedLabels(row.task, replacements);

    if (task !== row.task) {
      const matchesTask = eq(deviceTask.id, row.id);
      transaction.update(deviceTask).set({ task }).where(matchesTask).run();
      const fields = toTaskFields(task);
      writeTaskValues(transaction, fields, moment);
    }
  }
}

function replaceFilterLabels(
  transaction: DeviceTransaction,
  replacements: LabelReplacement[]
): void {
  for (const row of readTaskViewRows(transaction)) {
    const filter = withReplacedFilterLabels(row.taskView.filter, replacements) as TaskViewFilter;
    const taskView = { ...row.taskView, filter };
    const matchesTaskView = eq(deviceTaskView.id, row.id);
    transaction.update(deviceTaskView).set({ taskView }).where(matchesTaskView).run();
  }
}
