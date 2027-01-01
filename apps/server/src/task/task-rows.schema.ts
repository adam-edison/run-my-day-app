import type { PlaylistTrack } from '@run-my-day/core/playlist';
import {
  optionalRepeatSchema,
  type StartSound,
  type Step,
  type StepGroup,
  type StepUpdate,
  type Task,
  toStartSounds,
} from '@run-my-day/core/task';

import { toStepMusic } from '../music-setting/music-setting.schema';
import type { step } from './step.schema';
import type { stepGroup } from './step-group.schema';
import type { stepColumns, stepGroupColumns, taskColumns } from './task-columns.schema';
import type { SavedStepGroup } from './task.domain';
import type { task } from './task.schema';

export function toStep(
  row: Pick<typeof step.$inferSelect, keyof typeof stepColumns>,
  track: PlaylistTrack | null
): Step {
  const {
    taskId: _taskId,
    position: _position,
    elapsedSeconds,
    finishedOuterRounds,
    musicType,
    musicPlaylistId,
    ...fields
  } = row;
  return {
    ...fields,
    ...(elapsedSeconds === null ? {} : { elapsedSeconds }),
    ...(finishedOuterRounds === 0 ? {} : { finishedOuterRounds }),
    ...toStepMusic({ musicType, musicPlaylistId }, track),
  };
}

export function toStepGroup(
  row: Pick<typeof stepGroup.$inferSelect, keyof typeof stepGroupColumns>
): StepGroup {
  const { taskId: _taskId, parentGroupId, ...fields } = row;
  return parentGroupId === null ? fields : { ...fields, parentGroupId };
}

export function toTask(
  {
    createdAt,
    dueDate,
    dueTime,
    dueTimeZone,
    isDueOptional,
    repeat,
    lastCompletedAt,
    statusBeforeDone,
    ...fields
  }: Pick<typeof task.$inferSelect, keyof typeof taskColumns>,
  parts: Pick<Task, 'groups' | 'steps' | 'tagIds'>
): Task {
  const time = dueTime?.slice(0, 5) ?? null;
  const zoneFields = dueTimeZone === null ? {} : { timeZone: dueTimeZone };
  const due =
    dueDate === null ? null : { date: dueDate, time, ...zoneFields, isOptional: isDueOptional };
  return {
    ...fields,
    createdAt: createdAt.toISOString(),
    ...parts,
    due,
    repeat: optionalRepeatSchema.parse(repeat),
    lastCompletedAt: lastCompletedAt?.toISOString() ?? null,
    statusBeforeDone: statusBeforeDone ?? undefined,
  };
}

export function toStepsByTask(
  rows: {
    task: Parameters<typeof toTask>[0];
    step: Parameters<typeof toStep>[0] | null;
    track: PlaylistTrack | null;
  }[]
) {
  const found = new Map<string, { row: Parameters<typeof toTask>[0]; steps: Step[] }>();

  for (const { task: taskRow, step: stepRow, track } of rows) {
    const entry = found.get(taskRow.id) ?? { row: taskRow, steps: [] };
    found.set(taskRow.id, entry);

    if (stepRow !== null) {
      const savedStep = toStep(stepRow, track);
      entry.steps.push(savedStep);
    }
  }

  return found;
}

export function toSavedSteps({
  rows,
  steps,
  tracks,
}: {
  rows: Parameters<typeof toStep>[0][];
  steps: StepUpdate[];
  tracks: (PlaylistTrack | null)[];
}): Step[] {
  const ordered = [...rows].sort((first, second) => first.position - second.position);
  return ordered.map(row => {
    const startSounds = toStartSounds({ ...steps[row.position], id: row.id });
    return { ...toStep(row, tracks[row.position] ?? null), startSounds };
  });
}

export function withSounds(steps: Step[], soundsByStep: Map<string, StartSound[]>): Step[] {
  return steps.map(savedStep => {
    const startSounds = soundsByStep.get(savedStep.id) ?? [];
    return { ...savedStep, startSounds };
  });
}

export function toStepsOfSavedGroups(
  steps: StepUpdate[],
  savedGroups: SavedStepGroup[]
): StepUpdate[] {
  return steps.map(step => {
    const saved = savedGroups.find(({ requestedId }) => requestedId === step.groupId);
    return saved === undefined ? step : { ...step, groupId: saved.group.id };
  });
}
