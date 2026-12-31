import { screen, userEvent } from '@testing-library/react-native';

import { timed } from '../../_fixtures/day-timeline/day-pages';
import { noticeCalendarChange, openMorning } from '../../_fixtures/routine-run/block-run';
import { passSeconds } from '../../_fixtures/routine-run/timed-run';
import { toTask } from '../../_fixtures/routine/routine-editor';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-28T11:59:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the "over by" time of a block that runs now', () => {
  it('is the same on the page of the whole day and on the page of the block, in the middle of a minute', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const event = timed('Morning', '2026-12-28T12:00', '2026-12-28T12:30');
    const tasks = [
      toTask('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', 'Open the window', [20 / 60]),
      toTask('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c12', 'Paint', [40]),
    ];
    const day = await openMorning('/day', tasks, event);
    await passSeconds(388);

    await noticeCalendarChange(day, [event]);

    await user.press(screen.getByRole('link', { name: /Morning, over by 11 min/ }));
    expect(await screen.findByText('Events named "Morning"')).toBeOnTheScreen();
    expect(screen.getByText('over by 11 min')).toBeOnTheScreen();
  });
});
