import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { UnsupportedBuildMessage } from '../../../src/app-update/components/UnsupportedBuildMessage.component';
import { AppUpdateFake } from '../../_fakes/app-update/app-update.fake';
import { createAppClientsWrapper } from '../../_fixtures/app-clients-provider';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { readUnsupportedBuildMessageColors } from '../../_fixtures/app-update/unsupported-build-message-colors';
import { withColorScheme } from '../../_fixtures/theme/color-scheme';
import { withWebPlatform } from '../../_fixtures/web-platform';

describe('unsupported build message', () => {
  describe('on the web', () => {
    it('shows the text with a Reload button', async () => {
      await withWebPlatform(async () => {
        const clients = createAppClientsFake();

        await render(<UnsupportedBuildMessage />, { wrapper: createAppClientsWrapper(clients) });

        expect(screen.getByTestId('unsupported-build-message')).toHaveTextContent(
          'Run My Day needs an update' +
            'This version of Run My Day no longer works with the server. ' +
            'Reload to get the new version.' +
            'Reload'
        );
      });
    });

    it('reloads into a supported build when the user presses Reload', async () => {
      await withWebPlatform(async () => {
        const appUpdate = new AppUpdateFake();
        const clients = createAppClientsFake({ appUpdate });
        await render(<UnsupportedBuildMessage />, { wrapper: createAppClientsWrapper(clients) });

        await fireEvent.press(screen.getByRole('button', { name: 'Reload' }));

        expect(appUpdate.reloads).toEqual(['supported build']);
      });
    });

    it('keeps the message after a failed Reload', async () => {
      await withWebPlatform(async () => {
        const reloadFailure = new Error('The new service worker did not install');
        const appUpdate = new AppUpdateFake({ reloadFailure });
        const clients = createAppClientsFake({ appUpdate });
        await render(<UnsupportedBuildMessage />, { wrapper: createAppClientsWrapper(clients) });

        await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Reload' })));

        const messageTitle = screen.getByRole('heading', { name: 'Run My Day needs an update' });
        expect(messageTitle).toBeOnTheScreen();
      });
    });
  });

  describe('on Android', () => {
    it('shows the update text without a button', async () => {
      const clients = createAppClientsFake();

      await render(<UnsupportedBuildMessage />, { wrapper: createAppClientsWrapper(clients) });

      expect(screen.getByTestId('unsupported-build-message')).toHaveTextContent(
        'Run My Day needs an update' +
          'This version of Run My Day no longer works with the server. ' +
          'Install the new version of the app.'
      );
      expect(screen.queryAllByRole('button')).toEqual([]);
    });

    describe('in system dark mode', () => {
      it('shows the dark colors', async () => {
        await withColorScheme('dark', async () => {
          const clients = createAppClientsFake();

          await render(<UnsupportedBuildMessage />, { wrapper: createAppClientsWrapper(clients) });

          expect(readUnsupportedBuildMessageColors()).toEqual({
            background: '#22211E',
            title: '#EEEDE8',
            text: '#EEEDE8',
          });
        });
      });
    });

    describe('in system light mode', () => {
      it('shows the light colors', async () => {
        await withColorScheme('light', async () => {
          const clients = createAppClientsFake();

          await render(<UnsupportedBuildMessage />, { wrapper: createAppClientsWrapper(clients) });

          expect(readUnsupportedBuildMessageColors()).toEqual({
            background: '#FBF7EF',
            title: '#2A2116',
            text: '#2A2116',
          });
        });
      });
    });
  });
});
