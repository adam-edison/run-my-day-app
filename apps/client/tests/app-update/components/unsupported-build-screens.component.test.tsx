import {
  CONTRACT_VERSION,
  toLowestSupportedContractVersion,
} from '@run-my-day/core/contract-version';
import { act } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { SessionFake } from '../../_fakes/authentication/session.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { createVersionedResponse } from '../../_fixtures/app-update/versioned-response';
import { openProtectedApp } from '../../_fixtures/authentication/app-routes';

describe('unsupported build guard', () => {
  describe('with a lowest supported version above the build in a response to a signed-in user', () => {
    it('offers only the update message', async () => {
      const contractVersionCheck = new ContractVersionCheckClient();
      const session = new SessionFake('signed-in');
      const clients = createAppClientsFake({ session, contractVersionCheck });
      await openProtectedApp(clients);

      await act(async () =>
        contractVersionCheck.checkResponse(createVersionedResponse('9999.0.0'))
      );

      const messageTitle = await screen.findByRole('heading', {
        name: 'Run My Day needs an update',
      });
      expect(messageTitle).toBeOnTheScreen();
      expect(screen.queryByText('Home screen')).toBeNull();
    });
  });

  describe('with a lowest supported version above the build in a response to a signed-out user', () => {
    it('replaces the sign-in screen with the update message', async () => {
      const contractVersionCheck = new ContractVersionCheckClient();
      const session = new SessionFake('signed-out');
      const clients = createAppClientsFake({ session, contractVersionCheck });
      await openProtectedApp(clients);

      await act(async () =>
        contractVersionCheck.checkResponse(createVersionedResponse('9999.0.0'))
      );

      const messageTitle = await screen.findByRole('heading', {
        name: 'Run My Day needs an update',
      });
      expect(messageTitle).toBeOnTheScreen();
      expect(screen.queryByText('Sign-in screen')).toBeNull();
    });
  });

  describe('with a lowest supported version at the build major version', () => {
    it('keeps the home screen', async () => {
      const contractVersionCheck = new ContractVersionCheckClient();
      const session = new SessionFake('signed-in');
      const clients = createAppClientsFake({ session, contractVersionCheck });
      const lowestSupportedVersion = toLowestSupportedContractVersion(CONTRACT_VERSION);
      await openProtectedApp(clients);

      await act(async () =>
        contractVersionCheck.checkResponse(createVersionedResponse(lowestSupportedVersion))
      );

      expect(screen.getByText('Home screen')).toBeOnTheScreen();
      expect(screen.queryByRole('heading', { name: 'Run My Day needs an update' })).toBeNull();
    });
  });

  describe('at the update screen address of a supported build', () => {
    it('shows the home screen', async () => {
      const session = new SessionFake('signed-in');
      const clients = createAppClientsFake({ session });

      await openProtectedApp(clients, '/unsupported-build');

      expect(screen.getByText('Home screen')).toBeOnTheScreen();
    });
  });
});
