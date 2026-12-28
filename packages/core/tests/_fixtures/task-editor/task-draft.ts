import type {
  StepDraft,
  StepGroupDraft,
  StepItem,
} from '../../../src/task-editor/step-draft.domain';
import type { TaskDraft } from '../../../src/task-editor/task-editor.domain';

export function toTaskDraft(steps: StepDraft[], groups: StepGroupDraft[] = []): TaskDraft {
  return {
    title: 'Tabata',
    status: 'ready',
    priority: 'none',
    categoryId: null,
    tagIds: [],
    notes: '',
    groups,
    steps,
    due: { date: '', time: '', isOptional: false },
    repeat: null,
  };
}

export function toPlainItems(steps: StepDraft[]): StepItem[] {
  return steps.map(step => ({ type: 'step', step }));
}

export function toKeyMaker(prefix: string): () => string {
  let count = 0;
  return () => `${prefix}-${count++}`;
}

export function toOutline({ groups, steps }: Pick<TaskDraft, 'groups' | 'steps'>): string[] {
  const names = new Map(groups.map(group => [group.key, group.name] as const));
  const stepLines = steps.map(step => {
    const group = step.groupId === null ? '' : `${names.get(step.groupId) ?? ''}: `;
    return `${group}${step.title}`;
  });
  const used = new Set(steps.map(step => step.groupId));
  const empty = groups.filter(group => !used.has(group.key));
  return empty.reduceRight(
    (lines, group) => [
      ...lines.slice(0, group.position),
      `${group.name}: empty`,
      ...lines.slice(group.position),
    ],
    stepLines
  );
}
