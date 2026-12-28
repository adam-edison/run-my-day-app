import type { LabelColor, LabelKind } from '@run-my-day/core/label';
import type { LabelProblem } from '@run-my-day/core/label-screen';
import { toCountText } from '@run-my-day/core/task';

export const LABEL_COLOR_NAMES: Record<LabelColor, string> = {
  berryRed: 'Berry red',
  red: 'Red',
  orange: 'Orange',
  yellow: 'Yellow',
  oliveGreen: 'Olive green',
  limeGreen: 'Lime green',
  green: 'Green',
  mintGreen: 'Mint green',
  teal: 'Teal',
  skyBlue: 'Sky blue',
  lightBlue: 'Light blue',
  blue: 'Blue',
  grape: 'Grape',
  violet: 'Violet',
  lavender: 'Lavender',
  magenta: 'Magenta',
  salmon: 'Salmon',
  charcoal: 'Charcoal',
  grey: 'Grey',
  taupe: 'Taupe',
};

export const LABEL_KIND_TEXTS = {
  category: { one: 'category', many: 'categories', title: 'Categories', field: 'Category' },
  tag: { one: 'tag', many: 'tags', title: 'Tags', field: 'Tags' },
} as const;

export const LABELS_LOAD_FAILED = 'Could not load your categories and tags.';

export function toLabelProblemText(problem: LabelProblem, kind: LabelKind): string {
  const { one } = LABEL_KIND_TEXTS[kind];
  const taken = kind === 'tag' ? 'exists in the same place' : 'already exists';
  const texts: Record<LabelProblem, string> = {
    invalidName: 'Enter a name.',
    nameTaken: `A ${one} with this name ${taken}.`,
    tooDeep: 'Tags nest up to three levels deep.',
    insideItself: 'A tag cannot go inside itself.',
    notFound: `This ${one} was deleted on another device.`,
    unconfirmed: 'This change was not saved. Try again.',
  };
  return texts[problem];
}

export function toDeleteDetail(name: string, taskCount: number): string {
  return taskCount === 0
    ? `"${name}" is on no tasks.`
    : `"${name}" will be removed from ${toCountText(taskCount, 'task')}.`;
}
