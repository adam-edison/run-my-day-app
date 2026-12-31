import { screen, userEvent, within } from '@testing-library/react-native';

import { SessionFake } from '../../_fakes/authentication/session.fake';
import { BlockApiFake } from '../../_fakes/block/block-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { openBlockPages, readBlockRows, toBlock } from '../../_fixtures/block/block-pages';
import { timed } from '../../_fixtures/day-timeline/day-pages';
import { toTask } from '../../_fixtures/routine/routine-editor';
import { toTaskView } from '../../_fixtures/task-view/task-view';

describe('blocks page', () => {
  it('stands between Routines and Tasks in the Plan tabs, and offers to add the first block', async () => {
    await openBlockPages('/blocks');

    expect(await screen.findByText('No blocks yet.')).toBeOnTheScreen();
    const tabs = within(screen.getByLabelText('Plan pages')).getAllByRole('tab');
    expect(tabs).toHaveLength(3);
    expect(tabs[0]).toHaveAccessibleName('Routines');
    expect(tabs[1]).toHaveAccessibleName('Blocks');
    expect(tabs[2]).toHaveAccessibleName('Tasks');
    expect(tabs[1]).toBeSelected();
    expect(screen.getByRole('button', { name: 'Add a block' })).toBeOnTheScreen();
  });

  it('lists the blocks by name with their next event, and with the time that does not fit', async () => {
    const everyTask = { id: 'every-task', taskViewId: 'everything' };
    const focus = toBlock('Focus', { entries: [everyTask] });
    const blocks = [toBlock('Morning'), focus, toBlock('Evening')];
    const events = [
      timed('morning', '2026-12-28T07:00', '2026-12-28T08:00'),
      timed('Focus', '2026-12-28T09:00', '2026-12-28T09:30'),
    ];

    await openBlockPages('/blocks', {
      blocks,
      events,
      tasks: [toTask('write', 'Write', [45])],
      taskViews: [toTaskView('everything', 'Everything')],
    });

    await screen.findByLabelText('3 blocks');
    expect(readBlockRows()).toEqual([
      'Evening',
      'Focus, today 9:00, over by 15 min',
      'Morning, today 7:00',
    ]);
    expect(screen.getByText('over by 15 min')).toBeOnTheScreen();
  });

  it('finds blocks by a part of their name, and says when none match', async () => {
    await openBlockPages('/blocks', { blocks: [toBlock('Morning'), toBlock('Evening')] });
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Search blocks' }));
    await user.type(screen.getByLabelText('Search blocks'), 'MOR');
    expect(readBlockRows()).toEqual(['Morning']);

    await user.type(screen.getByLabelText('Search blocks'), 'x');
    expect(screen.getByText('No blocks match.')).toBeOnTheScreen();
  });

  it('refuses the name of another block in the add window, and then adds and opens "Evening"', async () => {
    await openBlockPages('/blocks', { blocks: [toBlock('Morning')] });
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add' }));
    await user.press(screen.getByRole('tab', { name: 'Block' }));
    await user.type(screen.getByLabelText('Block name'), ' morning ', { submitEditing: true });
    expect(await screen.findByText('You already have a block named Morning.')).toBeOnTheScreen();

    await user.clear(screen.getByLabelText('Block name'));
    await user.type(screen.getByLabelText('Block name'), 'Evening');
    await user.press(screen.getByRole('button', { name: 'Add and open' }));

    expect(await screen.findByText('Events named "Evening"')).toBeOnTheScreen();
    expect(screen.getByText('Nothing in this block yet.')).toBeOnTheScreen();
    expect(screen.getByText('No calendar events yet')).toBeOnTheScreen();
  });

  it('adds two blocks in a row with Enter, and keeps the add window open with an empty field', async () => {
    await openBlockPages('/blocks', { blocks: [toBlock('Morning')] });
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Add' }));
    await user.press(screen.getByRole('tab', { name: 'Block' }));

    await user.type(screen.getByLabelText('Block name'), 'Evening', { submitEditing: true });
    expect(await screen.findByText('Added "Evening".')).toBeOnTheScreen();
    await user.type(screen.getByLabelText('Block name'), 'Lunch', { submitEditing: true });

    expect(await screen.findByText('Added "Lunch".')).toBeOnTheScreen();
    expect(screen.getByLabelText('Block name')).toHaveDisplayValue('');
    await user.press(screen.getByRole('button', { name: 'Close' }));
    expect(readBlockRows()).toEqual(['Evening', 'Lunch', 'Morning']);
  });

  it('shows a load failure, and the blocks after Try again', async () => {
    const user = userEvent.setup();
    const blockApi = new BlockApiFake([toBlock('Morning')]);
    const failure = jest.spyOn(blockApi, 'listBlocks').mockRejectedValue(new Error('No answer'));
    const session = new SessionFake('signed-in');
    await openSignedInScreens(createAppClientsFake({ blockApi, session }), '/blocks');

    expect(await screen.findByText('Your blocks could not be loaded.')).toBeOnTheScreen();
    failure.mockRestore();
    await user.press(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('link', { name: /^Morning/ })).toBeOnTheScreen();
  });
});
