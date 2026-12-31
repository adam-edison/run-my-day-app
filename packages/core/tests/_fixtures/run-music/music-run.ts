import { vi } from 'vitest';

import type { Routine } from '../../../src/routine/routine';
import type { RoutineRunApis, RunListActor } from '../../../src/routine-run/routine-run';
import { toRunMusic } from '../../../src/run-music/run-music';
import type { Task } from '../../../src/task/task';
import { toBlockApis } from '../block-run/block-apis';
import { toRoutine } from '../routine-editor/ready-routine-editor';
import { type StepLine, toStepTask } from '../routine-run/background-run';
import { openRunActor, toRunLogApi, toRunStore } from '../routine-run/routine-run';

type MusicStepLine = [title: string, minutes: number, music?: string, kind?: 'background'];

export function toMusicTask(title: string, lines: MusicStepLine[]): Task {
  const stepLines = lines.map(([stepTitle, minutes, , kind]): StepLine =>
    kind === undefined ? [stepTitle, minutes] : [stepTitle, minutes, kind]
  );
  const task = toStepTask(title, stepLines);
  const steps = task.steps.map((step, index) => ({ ...step, music: toMusic(lines[index]?.[2]) }));
  return { ...task, steps };
}

export function toMusicRoutine(name: string, music: string, contents: (Task | Routine)[]): Routine {
  return { ...toRoutine(name, contents), id: name, music: toMusic(music) };
}

export async function openMusicRun(routines: Routine[]): Promise<RunListActor> {
  vi.setSystemTime(Date.parse('2026-12-16T09:00:00.000Z'));
  const getRoutine = vi.fn<RoutineRunApis['routineApi']['getRoutine']>(async ({ id }) => {
    const routine = routines.find(candidate => candidate.id === id);
    return routine === undefined
      ? { type: 'rejected', rejection: 'notFound' }
      : { type: 'loaded', routine };
  });
  const markStepDone = vi
    .fn<RoutineRunApis['taskApi']['markStepDone']>()
    .mockResolvedValue({ type: 'rejected', rejection: 'notFound' });
  const actor = openRunActor({
    routineApi: { getRoutine },
    taskApi: { getTask: vi.fn(), markStepDone, interruptStep: vi.fn(), setStepReady: vi.fn() },
    blockApis: toBlockApis(),
    dayAndTimeApi: { listDayAndTimeHistory: vi.fn().mockResolvedValue([]) },
    runLogApi: toRunLogApi(),
    runStore: toRunStore(),
    ids: { createId: () => crypto.randomUUID() },
  });
  await vi.advanceTimersByTimeAsync(0);
  return actor;
}

export function readRunMusic(actor: RunListActor) {
  const snapshot = actor.getSnapshot();
  return toRunMusic(snapshot, false);
}

export function readMusicNames(actor: RunListActor): string[] {
  return readRunMusic(actor).layers.map(({ music }) => {
    if (music.type === 'silence') {
      return 'No music';
    }

    return music.type === 'playlist' ? music.playlistId : (music.track.title ?? '');
  });
}

function toMusic(name = 'What is already playing') {
  if (name === 'No music') {
    return { type: 'silence' as const };
  }

  return name === 'What is already playing'
    ? { type: 'alreadyPlaying' as const }
    : { type: 'playlist' as const, playlistId: name };
}
