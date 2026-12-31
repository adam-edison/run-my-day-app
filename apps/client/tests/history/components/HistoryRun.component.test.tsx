import { userEvent } from '@testing-library/react-native';
import { screen, testRouter, within } from 'expo-router/testing-library';

import { ClockClient } from '../../../src/clock/api/clock.client';
import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { RunHistoryFake } from '../../_fakes/history/run-history.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { readHistoryRows, toTabataHistory } from '../../_fixtures/history/run-history';
import { createRoutineClients, toRoutine } from '../../_fixtures/routine/routine-editor';
import { toRunTask } from '../../_fixtures/routine-run/timed-run';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('a run on the History page', () => {
  it('opens to its closed task, then to its rounds and steps, and closes again', async () => {
    const historyApi = await toTabataHistory();
    const work = { id: 'work', title: 'Work', estimateSeconds: 5 };
    const tabata = { ...toRunTask('Tabata', [work]), id: 'tabata' };
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    const taskApi = new TaskApiFake([tabata]);
    await openTasks(createAppClientsFake({ historyApi, taskApi, clock }), '/history');
    const user = userEvent.setup();
    const run = await screen.findByRole('button', { name: /Morning routine/ });
    const closed = readHistoryRows();

    await user.press(run);
    const opened = readHistoryRows();
    await user.press(screen.getByRole('button', { name: 'Tabata, 10 s' }));
    const allOpen = readHistoryRows();
    await user.press(screen.getByRole('button', { name: 'Round 1 of 2, 5 s' }));
    const oneRoundClosed = readHistoryRows();
    const round = screen.getByRole('button', { name: 'Round 1 of 2, 5 s' });

    expect(closed).toEqual(['09:00, Morning routine, Complete, 10 s, Routine']);
    expect(opened).toEqual([...closed, 'Tabata, 10 s']);
    expect(allOpen).toEqual([
      ...opened,
      'Round 1 of 2, 5 s',
      'Work, 5 s',
      'Round 2 of 2, 5 s',
      'Work, 5 s',
    ]);
    expect(oneRoundClosed).toEqual([
      ...opened,
      'Round 1 of 2, 5 s',
      'Round 2 of 2, 5 s',
      'Work, 5 s',
    ]);
    expect(round).toBeCollapsed();

    await user.press(screen.getByRole('button', { name: /Morning routine/ }));

    expect(readHistoryRows()).toEqual(closed);
  });

  it('opens the details of a step, with its total pause and its total added time', async () => {
    const historyApi = await toTabataHistory();
    const work = { id: 'work', title: 'Work', estimateSeconds: 5 };
    const tabata = { ...toRunTask('Tabata', [work]), id: 'tabata' };
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    const taskApi = new TaskApiFake([tabata]);
    await openTasks(createAppClientsFake({ historyApi, taskApi, clock }), '/history');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: /Morning routine/ }));
    await user.press(screen.getByRole('button', { name: 'Tabata, 10 s' }));

    await user.press(screen.getAllByRole('button', { name: 'Work, 5 s' })[1]!);

    const details = within(screen.getByLabelText('Work'));
    expect(within(details.getByLabelText('Task')).getByText('Tabata')).toBeOnTheScreen();
    expect(within(details.getByLabelText('Paused')).getByText('25 s')).toBeOnTheScreen();
    expect(within(details.getByLabelText('Time added')).getByText('1 min')).toBeOnTheScreen();
    expect(within(details.getByLabelText('Result')).getByText('Done')).toBeOnTheScreen();
  });

  it('says In progress during a run, and shows the steps that you completed so far', async () => {
    const history = new RunHistoryFake();
    const makeBed = toRunTask('Make bed');
    const shower = toRunTask('Shower');
    const routine = toRoutine('morning', 'Morning routine', [makeBed, shower]);
    const { clients } = createRoutineClients([routine], [makeBed, shower], {
      historyApi: history,
      runLogApi: history,
      clock: new ClockClient(),
    });
    const user = userEvent.setup();
    await openTasks(clients, '/routines/morning/run');
    await user.press(await screen.findByRole('button', { name: 'Done' }));

    await testRouter.push('/history');
    await user.press(
      await screen.findByRole('button', { name: /Morning routine, In progress, Routine$/ })
    );

    expect(screen.getByRole('button', { name: /^Make bed, / })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Shower, / })).not.toBeOnTheScreen();
  });
});
