import { screen, userEvent } from '@testing-library/react-native';

import { openBlockPages, toBlock } from '../../_fixtures/block/block-pages';
import { timed } from '../../_fixtures/day-timeline/day-pages';
import { toTask } from '../../_fixtures/routine/routine-editor';
import { toTaskView } from '../../_fixtures/task-view/task-view';

describe('the blocks of the day', () => {
  it('opens the block of the Next card on Home', async () => {
    const user = userEvent.setup();
    const housework = toBlock('Housework');
    await openBlockPages('/', {
      blocks: [housework],
      events: [timed('Housework', '2026-12-28T10:00', '2026-12-28T11:30')],
    });

    await user.press(await screen.findByRole('link', { name: 'Next, Housework, 10:00' }));

    expect(screen).toHavePathname(`/blocks/${housework.id}`);
  });

  it('shows an overbooked block in the whole day, and opens it', async () => {
    const user = userEvent.setup();
    const deepWork = toBlock('Deep work', {
      entries: [{ id: '7d2bb3d7-0f1c-4b4c-9d8d-1d7f7a0c2f11', taskViewId: 'everything' }],
    });
    await openBlockPages('/day', {
      blocks: [deepWork],
      taskViews: [toTaskView('everything', 'Everything')],
      tasks: [toTask('5a0f8a52-1b0e-4a43-8a51-0d9a4c3f7e21', 'Write', [45])],
      events: [timed('Deep work', '2026-12-28T14:00', '2026-12-28T14:30')],
    });

    await user.press(await screen.findByRole('link', { name: '14:00, Deep work, over by 15 min' }));

    expect(screen).toHavePathname(`/blocks/${deepWork.id}`);
  });

  it('has no link for an event without a block', async () => {
    await openBlockPages('/day', {
      events: [timed('Dentist', '2026-12-28T14:00', '2026-12-28T14:30')],
    });

    expect(await screen.findByText('Dentist')).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: /Dentist/ })).not.toBeOnTheScreen();
  });
});
