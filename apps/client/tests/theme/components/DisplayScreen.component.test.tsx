import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { SessionFake } from '../../_fakes/authentication/session.fake';
import { ThemeChoiceFake } from '../../_fakes/theme/theme-choice.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { openSettings } from '../../_fixtures/day-and-time/settings-routes';
import { withColorScheme } from '../../_fixtures/theme/color-scheme';

describe('display page', () => {
  it('shows System as the chosen theme on a new device', async () => {
    await openSettings(createAppClientsFake(), '/settings/display');

    const system = await screen.findByRole('button', { name: 'System' });

    expect(system).toHaveProp('aria-pressed', true);
    expect(screen.getByRole('button', { name: 'Light' })).toHaveProp('aria-pressed', false);
    expect(screen.getByRole('button', { name: 'Dark' })).toHaveProp('aria-pressed', false);
  });

  it('turns the colors dark and keeps Dark on the device when Dark is pressed', async () => {
    await withColorScheme('light', async () => {
      const themeChoice = new ThemeChoiceFake();
      await openSettings(createAppClientsFake({ themeChoice }), '/settings/display');
      const user = userEvent.setup();

      await user.press(await screen.findByRole('button', { name: 'Dark' }));

      expect(screen.getByRole('heading', { name: 'Display' })).toHaveStyle({ color: '#D8D8D6' });
      expect(screen.getByRole('button', { name: 'Dark' })).toHaveProp('aria-pressed', true);
      expect(themeChoice.read()).toBe('dark');
    });
  });

  it('opens with the dark colors when the device keeps Dark', async () => {
    await withColorScheme('light', async () => {
      const themeChoice = new ThemeChoiceFake('dark');

      await openSettings(createAppClientsFake({ themeChoice }), '/settings/display');

      const heading = await screen.findByRole('heading', { name: 'Display' });
      expect(heading).toHaveStyle({ color: '#D8D8D6' });
    });
  });

  it('keeps the light colors on a dark device when Light is pressed', async () => {
    await withColorScheme('dark', async () => {
      await openSettings(createAppClientsFake(), '/settings/display');
      const user = userEvent.setup();

      await user.press(await screen.findByRole('button', { name: 'Light' }));

      expect(screen.getByRole('heading', { name: 'Display' })).toHaveStyle({ color: '#2A2116' });
    });
  });

  it('follows a dark device with System', async () => {
    await withColorScheme('dark', async () => {
      await openSettings(createAppClientsFake(), '/settings/display');
      const heading = await screen.findByRole('heading', { name: 'Display' });
      expect(heading).toHaveStyle({ color: '#D8D8D6' });
    });
  });

  it('follows the device with System when its theme changes while the page is open', async () => {
    await withColorScheme('dark', async changeColorScheme => {
      await openSettings(createAppClientsFake(), '/settings/display');
      const heading = await screen.findByRole('heading', { name: 'Display' });
      expect(heading).toHaveStyle({ color: '#D8D8D6' });

      await changeColorScheme('light');

      expect(screen.getByRole('heading', { name: 'Display' })).toHaveStyle({ color: '#2A2116' });
    });
  });

  it('keeps Dark on the sign-in page after a sign-out and for the next account', async () => {
    await withColorScheme('light', async () => {
      const session = new SessionFake('signed-in');
      const clients = createAppClientsFake({ session, themeChoice: new ThemeChoiceFake('dark') });
      await openSignedInScreens(clients, '/settings/display');
      await screen.findByRole('heading', { name: 'Display' });

      await act(async () => session.publish('signed-out'));
      const signInHeading = await screen.findByRole('heading', { name: 'Sign in' });
      expect(signInHeading).toHaveStyle({ color: '#D8D8D6' });

      await act(async () => session.publish('signed-in', 'grace'));
      const user = userEvent.setup();
      await user.press(await screen.findByRole('button', { name: 'Account' }));
      await user.press(screen.getByRole('menuitem', { name: 'Settings' }));
      await user.press(await screen.findByRole('link', { name: /^Display/ }));
      const displayHeading = await screen.findByRole('heading', { name: 'Display' });
      expect(displayHeading).toHaveStyle({ color: '#D8D8D6' });
      expect(screen.getByRole('button', { name: 'Dark' })).toHaveProp('aria-pressed', true);
    });
  });
});
