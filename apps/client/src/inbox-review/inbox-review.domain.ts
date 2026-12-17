import type { DayAndTimeVersion } from '@run-my-day/core/day-and-time';
import type { DueCalendarSettings } from '@run-my-day/core/due-dialog';
import type { InboxReview, SnoozeChoice } from '@run-my-day/core/inbox-review';
import type { Task } from '@run-my-day/core/task';
import type { TaskListItem } from '@run-my-day/core/task-screen';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export const inboxName = 'Inbox';

export interface InboxReviewApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export type InboxListView = 'loading' | 'loadFailed' | 'empty' | 'tasks';

export interface InboxListProps {
  view: InboxListView;
  tasks: TaskListItem[];
  allTasks: TaskListItem[];
  reviewingId: string | null;
  problem: string | null;
  isRefreshShown: boolean;
  snoozeChoices: SnoozeChoice[];
  calendarSettings: DueCalendarSettings;
  onReview: (id: string, review: InboxReview) => void;
  onSnoozeAt: (id: string, date: string, time: string | null) => void;
  onRetry: () => void;
}

export interface InboxRowProps {
  task: TaskListItem;
  isReviewing: boolean;
  onAccept: () => void;
  onDecline: () => void;
  onMarkDuplicate: () => void;
  onSnooze: () => void;
}

export interface SnoozeDialogProps {
  isOpen: boolean;
  choices: SnoozeChoice[];
  calendarSettings: DueCalendarSettings;
  onChoose: (choice: SnoozeChoice) => void;
  onPickDate: (date: string, time: string | null) => void;
  onClose: () => void;
}

export interface SnoozeDatePageProps {
  calendarSettings: DueCalendarSettings;
  onPickDate: (date: string, time: string | null) => void;
  onClose: () => void;
}

export interface DuplicateDialogProps {
  isOpen: boolean;
  reviewedId: string;
  tasks: TaskListItem[];
  onChoose: (id: string) => void;
  onClose: () => void;
}

export interface InboxReviewInput {
  allItems: TaskListItem[];
  dayAndTimeHistory: DayAndTimeVersion[];
  onReviewed: (task: Task) => void;
  onGone: (id: string) => void;
  onChanged: () => void;
}

export interface InboxChoiceProps {
  inboxCount: number;
  isInboxChosen: boolean;
  onChooseInbox: () => void;
}
