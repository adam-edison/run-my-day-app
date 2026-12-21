import { screen, userEvent } from '@testing-library/react-native';

import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { getOnlyHostElement } from '../../_fixtures/host-element';
import { withPhoneScreen } from '../../_fixtures/phone-screen';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('bottom bar while the page scrolls', () => {
  it('hides the bottom bar while the page scrolls down and shows it on a scroll up', async () => {
    await withPhoneScreen(async () => {
      await openTasks(createAppClientsFake());
      await screen.findByText('No tasks yet.');
      const page = getOnlyHostElement(node => node.type === 'RCTScrollView');

      await userEvent.scrollTo(page, {
        y: 120,
        contentSize: { width: 393, height: 2000 },
        layoutMeasurement: { width: 393, height: 659 },
      });

      expect(screen.queryByLabelText('Areas')).toBeNull();

      await userEvent.scrollTo(page, {
        y: 116,
        contentSize: { width: 393, height: 2000 },
        layoutMeasurement: { width: 393, height: 659 },
      });

      expect(screen.queryByLabelText('Areas')).toBeNull();

      await userEvent.scrollTo(page, {
        y: 60,
        contentSize: { width: 393, height: 2000 },
        layoutMeasurement: { width: 393, height: 659 },
      });

      expect(screen.getByLabelText('Areas')).toBeOnTheScreen();
    });
  });

  it('shows the bottom bar when the page reaches its end', async () => {
    await withPhoneScreen(async () => {
      await openTasks(createAppClientsFake());
      await screen.findByText('No tasks yet.');
      const page = getOnlyHostElement(node => node.type === 'RCTScrollView');

      await userEvent.scrollTo(page, {
        y: 120,
        contentSize: { width: 393, height: 2000 },
        layoutMeasurement: { width: 393, height: 659 },
      });

      expect(screen.queryByLabelText('Areas')).toBeNull();

      await userEvent.scrollTo(page, {
        y: 1341,
        contentSize: { width: 393, height: 2000 },
        layoutMeasurement: { width: 393, height: 659 },
      });

      expect(screen.getByLabelText('Areas')).toBeOnTheScreen();
    });
  });

  it('shows the bottom bar again at the top of the page', async () => {
    await withPhoneScreen(async () => {
      await openTasks(createAppClientsFake());
      await screen.findByText('No tasks yet.');
      const page = getOnlyHostElement(node => node.type === 'RCTScrollView');

      await userEvent.scrollTo(page, {
        y: 120,
        contentSize: { width: 393, height: 2000 },
        layoutMeasurement: { width: 393, height: 659 },
      });
      await userEvent.scrollTo(page, {
        y: 0,
        contentSize: { width: 393, height: 2000 },
        layoutMeasurement: { width: 393, height: 659 },
      });

      expect(screen.getByLabelText('Areas')).toBeOnTheScreen();
    });
  });
});
