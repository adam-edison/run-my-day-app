import { screen, userEvent } from '@testing-library/react-native';

import { toBlock } from '../../_fixtures/block/block-pages';
import { timed } from '../../_fixtures/day-timeline/day-pages';
import { openSchedule } from '../../_fixtures/plan-view/schedule-page';
import { toTask } from '../../_fixtures/routine/routine-editor';
import { toTaskView } from '../../_fixtures/task-view/task-view';

const entries = [{ id: 'every-task', taskViewId: 'everything' }];

describe('the "over by" time of a block after another block with the same tasks', () => {
  it.each([
    ['/schedule', '9:00, Late, over by 10 min'],
    ['/blocks', 'Late, today 9:00, over by 10 min'],
    ['/day', '9:00, Late, over by 10 min'],
  ])('is 10 min on %s, and on the page of the block', async (address, name) => {
    const user = userEvent.setup();
    await openSchedule(
      {
        blocks: [toBlock('Early', { entries }), toBlock('Late', { entries })],
        taskViews: [toTaskView('everything', 'Everything')],
        tasks: [toTask('vacuum', 'Vacuum', [15]), toTask('dust', 'Dust', [25])],
        events: [
          timed('Early', '2026-12-28T07:00', '2026-12-28T07:15'),
          timed('Late', '2026-12-28T09:00', '2026-12-28T09:15'),
        ],
      },
      address
    );

    await user.press(await screen.findByRole('link', { name }));

    expect(await screen.findByText('Events named "Late"')).toBeOnTheScreen();
    expect(screen.getByText('over by 10 min')).toBeOnTheScreen();
  });
});
