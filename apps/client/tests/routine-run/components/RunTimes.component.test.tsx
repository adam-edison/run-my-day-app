import { screen, userEvent } from '@testing-library/react-native';

import {
  getCurrentStep,
  openAppAgain,
  openTimedRun,
  passSeconds,
  toRunTask,
} from '../../_fixtures/routine-run/timed-run';
import { toRoutine } from '../../_fixtures/routine/routine-editor';

afterEach(() => {
  jest.useRealTimers();
});

describe('a run while time passes', () => {
  it('moves the end time later in overtime and during a pause, and ends the pause on Done', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-21T12:00:00.000Z') });
    const user = userEvent.setup();
    const pack = toRunTask('Pack gym bag', [
      { title: 'Pack gym bag', estimateSeconds: 60, waitForDone: true },
    ]);
    const shoes = toRunTask('Put on shoes');
    await openTimedRun([toRoutine('gym', 'Gym routine', [pack, shoes])], [pack, shoes]);

    expect(screen.getByText('ends 07:06')).toBeOnTheScreen();

    await passSeconds(120);

    expect(screen.getByRole('timer', { name: /overtime$/ })).toHaveTextContent('+1:00');
    expect(screen.getByText('ends 07:07')).toBeOnTheScreen();

    await passSeconds(60);

    expect(screen.getByText('ends 07:08')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Pause' }));
    await passSeconds(60);

    expect(getCurrentStep().getByText('Paused')).toBeOnTheScreen();
    expect(screen.getByRole('timer', { name: /overtime$/ })).toHaveTextContent('+2:00');
    expect(screen.getByText('ends 07:09')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(getCurrentStep().getByRole('heading', { name: 'Put on shoes' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();
    expect(getCurrentStep().queryByText('Paused')).not.toBeOnTheScreen();
  });

  it('starts a partly done task at its next step, and keeps the step and its time left when the app opens again', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-21T12:00:00.000Z') });
    const user = userEvent.setup();
    const kitchen = toRunTask('Clean kitchen', [
      { title: 'Dishes', estimateSeconds: 600, status: 'done', timeSpentSeconds: 60 },
      { title: 'Counters', estimateSeconds: 300 },
      { title: 'Floor', estimateSeconds: 600 },
    ]);
    const { clients, taskApi } = await openTimedRun(
      [toRoutine('evening', 'Evening routine', [kitchen])],
      [kitchen]
    );
    expect(getCurrentStep().getByRole('heading', { name: 'Counters' })).toBeOnTheScreen();
    await passSeconds(20);
    await user.press(screen.getByRole('button', { name: 'Done' }));
    await passSeconds(60);

    expect(taskApi.tasks[0]?.steps.map(step => step.timeSpentSeconds)).toEqual([60, 20, null]);

    await openAppAgain(clients, '/routines/evening/run');

    expect(await screen.findByRole('heading', { name: 'Floor' })).toBeOnTheScreen();
    expect(screen.getByRole('timer', { name: 'Time left' })).toHaveTextContent('9:00');

    await user.press(screen.getByRole('button', { name: 'All steps' }));

    expect(await screen.findByRole('heading', { name: 'Step 2 of 2' })).toBeOnTheScreen();
  });

  it('keeps the run and its step titles when the routine is archived and a step is renamed elsewhere', async () => {
    const user = userEvent.setup();
    const makeBed = toRunTask('Make bed');
    const shower = toRunTask('Shower');
    const { clients, taskApi, routineApi } = await openTimedRun(
      [toRoutine('morning', 'Morning routine', [makeBed, shower])],
      [makeBed, shower]
    );
    await routineApi.archiveRoutine({ id: 'morning' });
    await taskApi.saveTask({
      id: 'Shower',
      title: 'Rinse off',
      steps: [{ id: 'Shower-0', title: 'Rinse off', estimateSeconds: 300 }],
      groups: [],
      due: null,
      repeat: null,
      editEventId: null,
    });

    await openAppAgain(clients, '/routines/morning/run');

    expect(await screen.findByRole('heading', { name: 'Make bed' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(getCurrentStep().getByRole('heading', { name: 'Shower' })).toBeOnTheScreen();
  });

  it('opens the run that is going when another routine with the same name is started', async () => {
    const user = userEvent.setup();
    const shower = toRunTask('Shower');
    const read = toRunTask('Read');
    const { clients } = await openTimedRun(
      [
        toRoutine('morning', 'Morning routine', [shower]),
        { ...toRoutine('new', 'Morning routine', [read]), createdAt: '2026-12-11T10:00:00.000Z' },
      ],
      [shower, read]
    );
    await openAppAgain(clients, '/routines');
    const starts = await screen.findAllByRole('button', { name: 'Start Morning routine' });

    await user.press(starts[1]!);

    expect(await screen.findByRole('heading', { name: 'Shower' })).toBeOnTheScreen();
    expect(screen.queryByText('Read')).not.toBeOnTheScreen();
  });
});
