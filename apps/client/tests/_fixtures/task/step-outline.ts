import type { Task } from '@run-my-day/core/task';

export function toStepOutline(task: Task | undefined): string[] {
  const { groups = [], steps = [] } = task ?? {};
  const positions = [...steps.keys(), steps.length];
  return positions.flatMap(position => {
    const here = groups.filter(group => group.position === position);
    const groupLines = here.map(({ id, name, loopCount }) => {
      const inside = steps.filter(step => step.groupId === id);
      return `${name} x ${loopCount}: ${inside.map(step => step.title).join(', ')}`;
    });
    const plain = steps.slice(position, position + 1).filter(step => step.groupId === null);
    return [...groupLines, ...plain.map(step => step.title)];
  });
}
