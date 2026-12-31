import type { Task } from '@run-my-day/core/task';
import { type StepItem, toStepItems } from '@run-my-day/core/task-editor';

export function toStepOutline(task: Task | undefined): string[] {
  const { groups = [], steps = [] } = task ?? {};
  const items = toStepItems({
    groups: groups.map(({ id, ...group }) => ({ key: id, ...group })),
    steps: steps.map(({ id, ...step }) => ({ key: id, ...step })),
  });
  return items.map(toItemText);
}

function toItemText(item: StepItem): string {
  if (item.type === 'step') {
    return item.step.title;
  }

  const { name, loopCount } = item.group;
  const inside = item.items.map(inner =>
    inner.type === 'group' ? `(${toItemText(inner)})` : toItemText(inner)
  );
  return `${name} x ${loopCount}: ${inside.join(', ')}`;
}
