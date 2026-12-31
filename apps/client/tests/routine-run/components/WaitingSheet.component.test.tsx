import { screen, userEvent } from '@testing-library/react-native';

import {
  getBackgroundLine,
  getWaitingSheet,
  openWashRun,
} from '../../_fixtures/routine-run/background-run';
import {
  getCurrentStep,
  getTimeLeft,
  openTimedRun,
  passSeconds,
  toRunTask,
} from '../../_fixtures/routine-run/timed-run';
import { toRoutine } from '../../_fixtures/routine/routine-editor';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-16T20:00:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the Waiting sheet', () => {
  it('adds 5 minutes to Wash from the menu', async () => {
    const user = userEvent.setup();
    await openWashRun(150);
    await user.press(getBackgroundLine());

    await user.press(getWaitingSheet().getByRole('button', { name: 'Add more time to Wash' }));
    await user.press(await screen.findByRole('menuitem', { name: '5 min' }));

    expect(getWaitingSheet().getByText('7 min left')).toBeOnTheScreen();
  });

  it('closes when you mark its only step done, and plays Load dryer after Vacuum', async () => {
    const user = userEvent.setup();
    await openWashRun(100);
    await user.press(getBackgroundLine());

    await user.press(getWaitingSheet().getByRole('button', { name: 'Mark Wash done' }));

    expect(screen.queryByLabelText('Waiting')).not.toBeOnTheScreen();
    expect(getCurrentStep().getByRole('heading', { name: 'Vacuum' })).toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent('1:40');
    await passSeconds(100);
    expect(getCurrentStep().getByRole('heading', { name: 'Load dryer' })).toBeOnTheScreen();
  });

  it('closes when you skip its only step, and plays Load dryer after Vacuum', async () => {
    const user = userEvent.setup();
    await openWashRun(100);
    await user.press(getBackgroundLine());

    await user.press(getWaitingSheet().getByRole('button', { name: 'Skip Wash' }));

    expect(screen.queryByLabelText('Waiting')).not.toBeOnTheScreen();
    await passSeconds(100);
    expect(getCurrentStep().getByRole('heading', { name: 'Load dryer' })).toBeOnTheScreen();
  });

  it('closes when the time of its only step runs out', async () => {
    const user = userEvent.setup();
    await openWashRun(150);
    await user.press(getBackgroundLine());

    await passSeconds(121);

    expect(screen.queryByLabelText('Waiting')).not.toBeOnTheScreen();
  });

  it('lists two steps with the same name in the order in which they end, and adds time to one and ends it', async () => {
    const user = userEvent.setup();
    const towels = toRunTask('Towels', [
      { title: 'Wash', estimateSeconds: 600, runsInBackground: true },
    ]);
    const sheets = toRunTask('Sheets', [
      { title: 'Wash', estimateSeconds: 300, runsInBackground: true },
    ]);
    const vacuum = toRunTask('Vacuum', [{ title: 'Vacuum', estimateSeconds: 150 }]);
    const housework = toRoutine('housework', 'Housework', [towels, sheets, vacuum]);
    await openTimedRun([housework], [towels, sheets, vacuum]);
    expect(getBackgroundLine()).toHaveTextContent('BackgroundWash5:00');
    await user.press(getBackgroundLine());
    const atFirst = getWaitingSheet().getAllByText(/ left$/);
    expect(atFirst.map(text => text.props.children)).toEqual(['5 min left', '10 min left']);

    const [first] = getWaitingSheet().getAllByRole('button', { name: 'Add 1 min to Wash' });
    await user.press(first!);

    const times = getWaitingSheet().getAllByText(/ left$/);
    expect(times.map(text => text.props.children)).toEqual(['6 min left', '10 min left']);

    const [firstDone] = getWaitingSheet().getAllByRole('button', { name: 'Mark Wash done' });
    await user.press(firstDone!);

    const left = getWaitingSheet().getAllByText(/ left$/);
    expect(left.map(text => text.props.children)).toEqual(['10 min left']);
  });

  it('stays open while one step is left, also when the run waits for that step', async () => {
    const user = userEvent.setup();
    const laundry = toRunTask('Laundry', [
      { title: 'Wash', estimateSeconds: 300, runsInBackground: true },
    ]);
    const dishes = toRunTask('Dishes', [
      { title: 'Rinse', estimateSeconds: 600, runsInBackground: true },
    ]);
    const vacuum = toRunTask('Vacuum', [{ title: 'Vacuum', estimateSeconds: 10 }]);
    const housework = toRoutine('housework', 'Housework', [laundry, dishes, vacuum]);
    await openTimedRun([housework], [laundry, dishes, vacuum]);
    await passSeconds(11);
    await user.press(getBackgroundLine());

    await user.press(screen.getByRole('button', { name: 'Mark Rinse done' }));

    expect(screen.getByRole('button', { name: 'Mark Wash done' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Mark Wash done' }));
    expect(screen.queryByLabelText('Waiting')).not.toBeOnTheScreen();
  });
});
