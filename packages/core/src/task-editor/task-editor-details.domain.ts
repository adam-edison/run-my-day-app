import type { DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import type { Due } from '../task/task.domain';
import type { TaskDraft } from './task-editor.domain';

export interface TaskEditorDetailsInput {
  task: Pick<TaskDraft, 'due' | 'status' | 'repeat' | 'extraCompletions'> & {
    completedDue: Due | null;
    lastCompletedAt: string | null;
    postponeCount: number;
  };
  moment: { dayAndTimeHistory: DayAndTimeVersion[]; deviceTimeZone: string; now: string };
}

export interface TaskEditorDetails {
  dueText: string;
  timeZoneText: string;
  isOverdue: boolean;
  repeatText: string;
  repeatEndText: string;
  missedText: string;
  lastDoneText: string;
  postponedText: string;
}
