import type { Repeat, Task, UpdateTaskRequest } from '@run-my-day/core/task';

import { act } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openDeviceDatabase } from '../device-data/device-database';
import { toTabataTask } from '../task/tabata-task';
import { openSignedInRun, toMorningRoutine } from './signed-in-run';

export const everyDay: Repeat = {
  type: 'dueDates',
  ifMissed: 'oweAll',
  rule: { frequency: 'daily', interval: 1, skipWeekends: false },
  ends: { type: 'never' },
};

export function toLoopedTabata(roundCount: number, changes: Partial<Task> = {}): Task {
  const task = toTabataTask(true);
  const groups = task.groups.map(group => ({ ...group, loopCount: roundCount }));
  return { ...task, id: '1f0e9d8c-7b6a-4958-8473-625140392817', groups, ...changes };
}

export async function openServerRun(tasks: Task[]) {
  const server = new DeviceServerFake({ tasks, routines: [toMorningRoutine(tasks)] });
  const database = await openDeviceDatabase();
  await openSignedInRun(database, server);
  return { server, database };
}

export async function changeOnOtherDevice(
  server: DeviceServerFake,
  title: string,
  toChanges: (task: Task) => Partial<UpdateTaskRequest>
): Promise<void> {
  const tasks = server.taskApi.tasks.filter(task => task.title === title);

  for (const task of tasks) {
    const { status: _status, ...saved } = task;
    await server.taskApi.saveTask({ ...saved, ...toChanges(task), editEventId: null });
  }
}

export async function noticeChangeOnOtherDevice(server: DeviceServerFake): Promise<void> {
  await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
}

export function readServerTask(server: DeviceServerFake, title: string): Task | undefined {
  return server.taskApi.tasks.find(task => task.title === title);
}

export function readFinishedRounds(server: DeviceServerFake, title: string) {
  return readServerTask(server, title)?.steps.map(step => step.finishedRounds);
}

export function readStepRuns(server: DeviceServerFake) {
  const steps = server.taskApi.tasks.flatMap(task => task.steps);
  const routineEnds = server.runLogApi.ends.filter(end => 'routineId' in end);
  return routineEnds.map(({ outcome, stepRuns }) => ({
    outcome,
    steps: stepRuns.map(stepRun => {
      const step = steps.find(({ id }) => id === stepRun.stepId);
      return `${step?.title} ${stepRun.outcome}`;
    }),
  }));
}
