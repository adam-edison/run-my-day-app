import { act, screen, type userEvent, waitFor, within } from '@testing-library/react-native';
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

const SHORTEST_PRESS_PAUSE_MILLISECONDS = 300;

let lastStepEndAt = Number.NEGATIVE_INFINITY;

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

export async function openPauseWindow(user: User) {
  await user.press(screen.getByRole('button', { name: 'More' }));
  await user.press(await screen.findByRole('menuitem', { name: 'Pause for a set time' }));
  return within(await screen.findByLabelText('Pause for'));
}

export async function pauseFor(user: User, digits: string): Promise<void> {
  const pauseWindow = await openPauseWindow(user);

  for (const digit of digits) {
    await user.press(pauseWindow.getByRole('button', { name: digit }));
  }

  await user.press(pauseWindow.getByRole('button', { name: 'Pause' }));
}

export function getTimeLeft() {
  return screen.getByRole('timer', { name: 'Time left' });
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

export async function finishSteps(user: User, count: number): Promise<void> {
  for (let finished = 0; finished < count; finished += 1) {
    await endStep(user, 'Done');
  }
}

export async function skipStep(user: User): Promise<void> {
  await endStep(user, 'Skip');
}

export function getRunRows() {
  const list = screen.getByLabelText('Steps in this run');
  return list.queryAll(element => element.props.role === 'listitem');
}

export function readRow(row: ReturnType<typeof getRunRows>[number]): string {
  const texts = within(row).getAllByText(/\S/);
  return texts.map(text => String(text.props.children)).join('');
}

function sendAppState(state: AppStateStatus): void {
  const { calls } = jest.mocked(AppState.addEventListener).mock;
  const listeners = calls.filter(([type]) => type === 'change').map(([, listener]) => listener);
  listeners.forEach(listener => listener(state));
}

async function endStep(user: User, name: 'Done' | 'Skip'): Promise<void> {
  await waitForNextPress();
  const button = await screen.findByRole('button', { name });
  lastStepEndAt = Date.now();
  await user.press(button);
}

async function waitForNextPress(): Promise<void> {
  const startedAt = Date.now();
  const passed = startedAt - lastStepEndAt;

  if (passed >= 0 && passed < SHORTEST_PRESS_PAUSE_MILLISECONDS) {
    await waitFor(() =>
      expect(Date.now() - startedAt).toBeGreaterThanOrEqual(SHORTEST_PRESS_PAUSE_MILLISECONDS)
    );
  }
}
