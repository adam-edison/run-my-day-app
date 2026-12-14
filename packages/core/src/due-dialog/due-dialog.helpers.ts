import { type DueDraft, dueDraftSchema } from '../task/task.domain';
import type { DueDialogContext } from './due-dialog.domain';

export function toDialogDue({ due, field, draft }: DueDialogContext): DueDraft {
  return { ...due, [field]: draft };
}

export function readDraftIssues(context: DueDialogContext) {
  const dialogDue = toDialogDue(context);
  const issues = dueDraftSchema.safeParse(dialogDue).error?.issues ?? [];
  return issues.filter(({ path }) => path[0] === context.field);
}
