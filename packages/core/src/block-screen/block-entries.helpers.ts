import type { ViewLimit } from '../block/block.domain';
import type { BlockEditorState, BlockEntryDraft } from '../block-editor/block-editor.domain';
import { firstBlockProgress } from '../block-run/block-progress.helpers';
import { toBlockPlan, toRoutineTaskIds } from '../block-run/block-plan.helpers';
import { toWorkSeconds } from '../block-run/block-room.helpers';
import { listStepsAhead } from '../block-run/block-steps.helpers';
import { toBlockMoment } from '../block-run/view-entry.helpers';
import { toDayAndTimeHistory } from '../day-and-time/user-date.helpers';
import { toRoutineEstimateSeconds } from '../routine/routine-estimate.helpers';
import { toTaskViewTasks } from '../task-view/task-view-tasks.helpers';
import type { OrderedTaskViewQuery } from '../task-view/task-view.domain';
import { formatEstimate, toCountText } from '../task/task-estimate.helpers';
import type { TaskStatus } from '../task/task.domain';
import type {
  BlockChoices,
  BlockEntryRow,
  BlockScreenMoment,
  PlannedBlock,
  RoutineDraft,
  ViewDraft,
} from './block-screen.domain';

const allTasksName = 'All tasks';

const missingName = 'Not found';

const closedStatuses: TaskStatus[] = ['done', 'canceled', 'archived'];

const limitNouns = { tasks: 'task', steps: 'step' };

export function toBlockChoices(input: BlockScreenMoment): BlockChoices {
  const active = input.routines.filter(({ isArchived }) => !isArchived);
  const routines = active.map(({ id, name, entries }) => ({
    name,
    text: toRoutineText(entries),
    content: { routineId: id },
  }));
  const allTasks = { id: null, name: allTasksName, filter: toEmptyFilter(), sorts: [] };
  const views = [allTasks, ...input.taskViews].map(({ id, name, ...query }) => ({
    name,
    text: toOpenTasksText(query, input),
    content: { taskViewId: id, limit: null },
  }));
  return { routines, views };
}

export function toBlockEntryRow(entry: BlockEntryDraft, input: BlockScreenMoment): BlockEntryRow {
  return 'routineId' in entry ? toRoutineRow(entry, input) : toViewRow(entry, input);
}

export function toPlannedBlock(name: string, state: BlockEditorState): PlannedBlock {
  const { isArchived, bufferMinutes, isRepeating } = state;
  const entries = state.entries.map(({ key, ...content }) => ({ id: key, ...content }));
  return { name, isArchived, bufferMinutes, isRepeating, entries };
}

function toLimitText({ unit, count }: ViewLimit): string {
  return unit === 'minutes'
    ? `at most ${count} min`
    : `at most ${toCountText(count, limitNouns[unit])}`;
}

function toRoutineRow({ key, routineId }: RoutineDraft, input: BlockScreenMoment): BlockEntryRow {
  const routine = input.routines.find(({ id }) => id === routineId);

  if (routine === undefined) {
    return { key, kind: 'routine', name: missingName, text: '' };
  }

  const { name, isArchived, entries } = routine;
  return { key, kind: 'routine', name, text: isArchived ? 'archived' : toRoutineText(entries) };
}

function toViewRow(entry: ViewDraft, input: BlockScreenMoment): BlockEntryRow {
  const { key, taskViewId, limit } = entry;
  const views = [{ id: null, name: allTasksName }, ...input.taskViews];
  const name = views.find(({ id }) => id === taskViewId)?.name ?? missingName;
  const text = limit === null ? toViewWorkText(entry, input) : toLimitText(limit);
  return { key, kind: 'view', name, text };
}

function toRoutineText(entries: Parameters<typeof toRoutineEstimateSeconds>[0]): string {
  const seconds = toRoutineEstimateSeconds(entries);
  return formatEstimate(seconds);
}

function toOpenTasksText(query: OrderedTaskViewQuery, input: BlockScreenMoment): string {
  const { tasks, routines, labels, dayAndTimeHistory, deviceTimeZone, now } = input;
  const history = toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone);
  const routineTaskIds = toRoutineTaskIds(routines);
  const viewTasks = toTaskViewTasks(query, tasks, { history, now, routineTaskIds, labels });
  const open = viewTasks.filter(({ status }) => !closedStatuses.includes(status));
  return toCountText(open.length, 'task');
}

function toViewWorkText({ key, ...content }: ViewDraft, input: BlockScreenMoment): string {
  const { routines, taskViews, tasks, labels, dayAndTimeHistory, deviceTimeZone, now } = input;
  const block = { isRepeating: false, entries: [{ id: key, ...content }] };
  const plan = toBlockPlan(block, { routines, taskViews });
  const history = toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone);
  const lists = { tasks, routineTaskIds: toRoutineTaskIds(routines), labels, history, now };
  const moment = toBlockMoment(plan, lists);
  const steps = listStepsAhead({ plan, progress: firstBlockProgress }, moment);
  const seconds = toWorkSeconds(steps);
  return formatEstimate(seconds);
}

function toEmptyFilter(): OrderedTaskViewQuery['filter'] {
  return { type: 'group', match: 'all', conditions: [] };
}
