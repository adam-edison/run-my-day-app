import { act, screen, userEvent } from '@testing-library/react-native';

import { CalendarApiFake } from '../../_fakes/calendar/calendar-api.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { toBlock } from '../../_fixtures/block/block-pages';
import { timed } from '../../_fixtures/day-timeline/day-pages';
import {
  morningId,
  morningPlan,
  openMorningPlan,
  toMorning,
} from '../../_fixtures/one-block-plan/one-block-plan';
import { createSchedule } from '../../_fixtures/plan-view/schedule-page';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the plan of one block while things change', () => {
  it('shows the new time of an event after the calendar is read again', async () => {
    const { calendarApi, deviceData } = await openMorningPlan();
    expect(await screen.findByLabelText('Wed 30')).toHaveTextContent(/^Wed 307:00/);

    calendarApi.events = [timed('Morning', '2026-12-30T08:30', '2026-12-30T09:30')];
    await act(async () => deviceData.notify('calendarRead'));

    expect(screen.getByLabelText('Wed 30')).toHaveTextContent(/^Wed 308:30/);
    expect(screen.getByLabelText('Today 28')).toHaveTextContent('Today 28Not on this day');
  });

  it('shows the new name of the block, and the block on no day after it was archived elsewhere', async () => {
    const { blockApi, deviceData } = await openMorningPlan();
    await screen.findByText('Blocks › Morning');

    const renamed = toBlock('Sunrise', { id: morningId, isArchived: true });
    jest.spyOn(blockApi, 'listBlocks').mockResolvedValue([renamed]);
    await act(async () => deviceData.notify('copyReplaced'));

    expect(screen.getByText('Blocks › Sunrise')).toBeOnTheScreen();
    expect(screen.getByLabelText('Wed 30')).toHaveTextContent('Wed 30Not on this day');
  });

  it('shows the new day as today when the day starts while the page is open', async () => {
    const { clock } = await openMorningPlan({ now: '2026-12-29T03:59' });
    expect(await screen.findByLabelText('Today 28')).toHaveTextContent('Today 28Ended');

    clock.moment = '2026-12-29T04:00:00.000Z';
    await act(() => jest.advanceTimersByTimeAsync(60_000));

    expect(screen.getByLabelText('Today 29')).toHaveTextContent('Today 29Not on this day');
    expect(screen.queryByLabelText('Mon 28')).toBeNull();
  });

  it('says that there are no calendar events before the calendar was ever read', async () => {
    const { clients } = createSchedule(toMorning());

    await openSignedInScreens({ ...clients, calendarApi: new CalendarApiFake() }, morningPlan);

    expect(await screen.findByText('No calendar events yet')).toBeOnTheScreen();
  });

  it('says that a block that does not exist could not be found', async () => {
    await openMorningPlan({ blocks: [] });

    expect(await screen.findByText('This block could not be found.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });

  it('shows a load failure, and the plan after Try again', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const { clients, blockApi } = createSchedule(toMorning());
    const failure = jest.spyOn(blockApi, 'listBlocks').mockRejectedValue(new Error('No answer'));
    await openSignedInScreens(clients, morningPlan);
    expect(await screen.findByText('The plan could not be loaded.')).toBeOnTheScreen();

    failure.mockRestore();
    await user.press(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Blocks › Morning')).toBeOnTheScreen();
  });
});
