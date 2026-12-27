import { screen, userEvent } from '@testing-library/react-native';
import { testRouter } from 'expo-router/testing-library';

import { getCurrentStep, openTimedRun, toRunTask } from '../../_fixtures/routine-run/timed-run';
import { toRoutine } from '../../_fixtures/routine/routine-editor';

describe('the run bar', () => {
  it('opens the minimized run, and hides while the run shows', async () => {
    const user = userEvent.setup();
    const makeBed = toRunTask('Make bed');
    await openTimedRun([toRoutine('morning', 'Morning routine', [makeBed])], [makeBed]);
    expect(screen.queryByRole('link', { name: /^Open the run of / })).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Minimize routine' }));

    expect(screen).toHavePathname('/routines');

    await user.press(
      await screen.findByRole('link', { name: /^Open the run of Morning routine, Make bed, / })
    );

    expect(screen).toHavePathname('/routines/morning/run');
    expect(getCurrentStep().getByRole('heading', { name: 'Make bed' })).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: /^Open the run of / })).not.toBeOnTheScreen();
  });

  it('shows again after going back from the opened run', async () => {
    const user = userEvent.setup();
    const makeBed = toRunTask('Make bed');
    await openTimedRun([toRoutine('morning', 'Morning routine', [makeBed])], [makeBed]);
    await user.press(screen.getByRole('button', { name: 'Minimize routine' }));
    await user.press(await screen.findByRole('link', { name: /^Open the run of / }));

    await testRouter.back('/routines');

    expect(screen.getByRole('link', { name: /^Open the run of / })).toHaveTextContent(/Make bed/);

    await testRouter.push('/routines/morning/run');

    expect(getCurrentStep().getByRole('heading', { name: 'Make bed' })).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: /^Open the run of / })).not.toBeOnTheScreen();
  });

  it('names a paused run, which goes on with its time left when Resume is pressed in the list', async () => {
    const user = userEvent.setup();
    const shower = toRunTask('Shower');
    const { taskApi } = await openTimedRun(
      [toRoutine('morning', 'Morning routine', [shower])],
      [shower]
    );
    await user.press(screen.getByRole('button', { name: 'Pause' }));

    await user.press(screen.getByRole('button', { name: 'Minimize routine' }));

    expect(
      await screen.findByRole('link', { name: 'Open the run of Morning routine, Shower, paused' })
    ).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.steps[0]?.status).toBe('ready');

    await user.press(screen.getByRole('button', { name: 'Resume Morning routine' }));

    expect(await screen.findByRole('timer', { name: 'Time left' })).toHaveTextContent('5:00');
    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();
  });
});
