import { act, screen, type userEvent, within } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';
import type { Routine } from '@run-my-day/core/routine';
import type { RunLogApiInterface } from '@run-my-day/core/routine-run';
import type { Step, Task } from '@run-my-day/core/task';

import type { AppClients } from '../../../src/app.domain';
import { ClockClient } from '../../../src/clock/api/clock.client';
import { CurrentTasksRoutineApiFake } from '../../_fakes/routine/current-tasks-routine-api.fake';
import { RunLogApiFake } from '../../_fakes/routine-run/run-log-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../app-clients.fake';
import { toTask } from '../routine/routine-editor';
import { openTasks } from '../task/task-routes';

type User = ReturnType<typeof userEvent.setup>;

type StepSettings = Pick<Step, 'title' | 'estimateSeconds'> & Partial<Step>;

export function toRunTask(
  title: string,
  steps: StepSettings[] = [{ title, estimateSeconds: 300 }]
): Task {
  const task = toTask(title, title, [5]);
  const [readyStep] = task.steps;
  return {
    ...task,
    steps: steps.map((step, index) => ({ ...readyStep!, id: `${title}-${index}`, ...step })),
  };
}

export async function openTimedRun(
  routines: [Routine, ...Routine[]],
  tasks: Task[],
  runLogApi: RunLogApiInterface = new RunLogApiFake()
) {
  const taskApi = new TaskApiFake(tasks);
  const routineApi = new CurrentTasksRoutineApiFake(routines, taskApi);
  const clients = createAppClientsFake({
    clock: new ClockClient(),
    taskApi,
    routineApi,
    runLogApi,
  });
  await openTasks(clients, `/routines/${routines[0].id}/run`);
  await screen.findByLabelText('Current step');
  return { clients, taskApi, routineApi };
}

export async function openAppAgain(clients: AppClients, address: string): Promise<void> {
  await act(async () => sendAppState('background'));
  await screen.unmount();
  await openTasks(clients, address);
}

export async function passSeconds(seconds: number): Promise<void> {
  await act(() => jest.advanceTimersByTimeAsync(seconds * 1000));
}

export async function stopPausedRun(user: User, routineName: string): Promise<void> {
  await user.press(screen.getByRole('button', { name: 'Stop' }));
  const question = within(screen.getByLabelText(`Stop ${routineName}?`));
  await user.press(question.getByRole('button', { name: 'Stop' }));
  await screen.findByText(`${routineName} stopped`);
}

export async function startAgain(user: User, routineName: string): Promise<void> {
  await user.press(screen.getByRole('button', { name: 'Back to routines' }));
  await user.press(await screen.findByRole('button', { name: `Start ${routineName}` }));
  await screen.findByLabelText('Current step');
}

export function getCurrentStep() {
  return within(screen.getByLabelText('Current step'));
}

export async function openRunRows(user: User, nextStep: string) {
  await user.press(screen.getByRole('button', { name: nextStep }));
  await screen.findByLabelText('Steps in this run');
}

export function getRunRows() {
  const list = screen.getByLabelText('Steps in this run');
  return list.queryAll(element => element.props.role === 'listitem');
}

function sendAppState(state: AppStateStatus): void {
  const { calls } = jest.mocked(AppState.addEventListener).mock;
  const listeners = calls.filter(([type]) => type === 'change').map(([, listener]) => listener);
  listeners.forEach(listener => listener(state));
}
