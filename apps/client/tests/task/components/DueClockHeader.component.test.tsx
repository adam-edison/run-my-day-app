import { screen, userEvent, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('the hour and the minute above the clock dial', () => {
  it('shows "--" for both before a time, switches between the hour and minute faces, and shows 17 again when reopened', async () => {
    const user = userEvent.setup();
    const task = {
      ...toOneStepTask('a', 'Call the bank', 'ready'),
      due: { date: '2099-01-15', time: null, isOptional: false },
    };
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');
    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    const dateDialog = within(screen.getByLabelText('Choose the due date'));
    await user.press(dateDialog.getByRole('button', { name: 'Open the clock' }));
    const clock = within(screen.getByLabelText('Choose the due time'));

    expect(clock.getByRole('button', { name: 'Choose the hour' })).toHaveTextContent('--');
    expect(clock.getByRole('button', { name: 'Choose the minute' })).toHaveTextContent('--');
    expect(clock.getByRole('button', { name: 'Choose the minute' })).toBeDisabled();

    await user.press(clock.getByRole('radio', { name: '17' }));

    const minutes = within(clock.getByLabelText('Minute')).getAllByRole('radio');
    expect(minutes).toHaveLength(12);
    expect(minutes[0]).toHaveAccessibleName('00');
    expect(minutes[11]).toHaveAccessibleName('55');

    await user.press(clock.getByRole('radio', { name: '15' }));

    expect(clock.getByRole('radio', { name: '15' })).toBeChecked();

    await user.press(clock.getByRole('button', { name: 'Choose the hour, now 17' }));

    expect(clock.getByLabelText('Hour')).toBeOnTheScreen();
    expect(clock.queryByLabelText('Minute')).not.toBeOnTheScreen();

    await user.press(clock.getByRole('button', { name: 'Choose the minute, now 15' }));

    expect(clock.getByLabelText('Minute')).toBeOnTheScreen();
    expect(clock.queryByLabelText('Hour')).not.toBeOnTheScreen();

    await user.press(clock.getByRole('button', { name: 'Set time' }));

    expect(dateDialog.getByLabelText('Time')).toHaveDisplayValue('17:15');

    await user.press(dateDialog.getByRole('button', { name: 'Open the clock' }));
    const openedAgain = within(screen.getByLabelText('Choose the due time'));

    expect(openedAgain.getByRole('radio', { name: '17' })).toBeChecked();

    await user.press(openedAgain.getByRole('radio', { name: '09' }));
    await user.press(openedAgain.getByRole('button', { name: 'Close' }));

    expect(screen.queryByLabelText('Choose the due time')).not.toBeOnTheScreen();
    expect(dateDialog.getByLabelText('Time')).toHaveDisplayValue('17:15');
  });
});
