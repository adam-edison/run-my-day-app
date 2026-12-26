import { screen, userEvent } from '@testing-library/react-native';

import { getDayRows, openDayPage, timed } from '../../_fixtures/day-timeline/day-pages';
import { withPhoneScreen } from '../../_fixtures/phone-screen';
import { openTimedRun, toRunTask } from '../../_fixtures/routine-run/timed-run';
import { toRoutine } from '../../_fixtures/routine/routine-editor';

describe('the whole day', () => {
  it('opens from Home with the rows of today, and goes back to Home', async () => {
    await withPhoneScreen(async () => {
      const user = userEvent.setup();
      await openDayPage('/', '2026-12-23T08:48', [
        timed('Morning', '2026-12-23T06:30', '2026-12-23T08:40'),
        timed('Housework', '2026-12-23T10:00', '2026-12-23T11:30'),
      ]);

      await user.press(await screen.findByRole('link', { name: 'See the whole day' }));

      expect(screen).toHavePathname('/day');
      await screen.findByLabelText('Today, Dec 23');
      const rows = getDayRows('Today, Dec 23');
      expect(rows).toHaveLength(3);
      expect(rows[0]).toHaveTextContent('6:30Morningdone');
      expect(rows[1]).toHaveTextContent('8:40Free time1 h 20 min');
      expect(rows[2]).toHaveTextContent('10:00Housework1 h 30 min');
      expect(rows[1]).toHaveStyle({ backgroundColor: '#FBEEDB' });
      expect(rows[2]).not.toHaveStyle({ backgroundColor: '#FBEEDB' });
      expect(screen.getByRole('tab', { name: 'Home' })).toBeSelected();

      await user.press(screen.getByRole('button', { name: 'Back' }));

      expect(screen).toHavePathname('/');
    });
  });

  it('moves between the days that are read, and stops at the first and the last one', async () => {
    const user = userEvent.setup();
    await openDayPage('/day', '2026-12-23T12:00', [
      timed('Morning', '2026-12-22T07:00', '2026-12-22T08:00'),
    ]);
    expect(await screen.findByText('Nothing is planned today.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Previous day' }));

    expect(screen.getByRole('heading', { name: 'Yesterday, Dec 22' })).toBeOnTheScreen();
    expect(getDayRows('Yesterday, Dec 22')[0]).toHaveTextContent('7:00Morningdone');

    await user.press(screen.getByRole('button', { name: 'Previous day' }));

    expect(screen.getByRole('heading', { name: 'Monday, Dec 21' })).toBeOnTheScreen();
    expect(screen.getByText('Nothing is planned on this day.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Previous day' })).toBeDisabled();

    for (let day = 0; day < 4; day += 1) {
      await user.press(screen.getByRole('button', { name: 'Next day' }));
    }

    expect(screen.getByRole('heading', { name: 'Friday, Dec 25' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Next day' })).toBeDisabled();
  });

  it('keeps the run bar during a run', async () => {
    const user = userEvent.setup();
    const makeBed = toRunTask('Make bed');
    await openTimedRun([toRoutine('morning', 'Morning routine', [makeBed])], [makeBed]);
    await user.press(screen.getByRole('button', { name: 'Minimize routine' }));
    await user.press(screen.getByRole('tab', { name: 'Home' }));

    await user.press(await screen.findByRole('link', { name: 'See the whole day' }));

    expect(await screen.findByText('Nothing is planned today.')).toBeOnTheScreen();
    expect(
      screen.getByRole('link', { name: /^Open the run of Morning routine/ })
    ).toBeOnTheScreen();
  });
});
