import type { Label, LabelledTask } from './label.domain';
import { toFamilyIds } from './label-tree.helpers';

export function toLabelTaskCounts(labels: Label[], tasks: LabelledTask[]): Record<string, number> {
  const shownTasks = tasks.filter(task => task.status !== 'archived');
  const counts = labels.map(({ id }): [string, number] => {
    const familyIds = toFamilyIds(labels, id);
    const matching = shownTasks.filter(task =>
      familyIds.some(memberId => hasLabel(task, memberId))
    );
    return [id, matching.length];
  });
  return Object.fromEntries(counts);
}

export function toLabelledTaskCount(tasks: LabelledTask[], id: string): number {
  return tasks.filter(task => hasLabel(task, id)).length;
}

function hasLabel({ categoryId, tagIds }: LabelledTask, id: string): boolean {
  return categoryId === id || tagIds.includes(id);
}
