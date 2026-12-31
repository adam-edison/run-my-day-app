import type { DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import type { TaskEditorRejection } from '../task-editor/task-editor-api.domain';
import type { TaskPlacement } from './background-task.domain';
import type { CalendarOutlook } from './run-block.domain';
import type { SaveNoteReason } from './run-save.domain';
import type { RunContent } from './run-source.domain';

export type RunCommand =
  | { type: 'pageHidden' }
  | { type: 'retried' }
  | { type: 'doneConfirmed'; pressedAt?: number }
  | { type: 'stepSkipped'; pressedAt?: number }
  | { type: 'taskSkipped'; pressedAt?: number }
  | { type: 'paused'; lengthSeconds?: number }
  | { type: 'resumed' }
  | { type: 'extended'; addedSeconds: number }
  | { type: 'stopConfirmed' }
  | { type: 'noteClosed' }
  | { type: 'stepRefused'; stepId: string; rejection: TaskEditorRejection };

export type RoutineRunEvent =
  | RunCommand
  | ({ type: 'tasksPlaced' } & TaskPlacement)
  | ({ type: 'calendarFollowed' } & CalendarOutlook)
  | { type: 'blockEnded'; endedAt: number }
  | { type: 'loaded'; content: RunContent; dayAndTimeHistory: DayAndTimeVersion[] }
  | { type: 'loadRefused' }
  | { type: 'loadFailed' }
  | { type: 'saved' }
  | { type: 'saveRefused'; reason: SaveNoteReason };
