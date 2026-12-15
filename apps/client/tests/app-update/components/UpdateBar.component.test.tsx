import { fireEvent, render, screen } from '@testing-library/react-native';

import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { UpdateBar } from '../../../src/app-update/components/UpdateBar.component';
import { AppUpdateFake } from '../../_fakes/app-update/app-update.fake';
import { createAppClientsWrapper } from '../../_fixtures/app-clients-provider';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { createVersionedResponse } from '../../_fixtures/app-update/versioned-response';

describe('update bar', () => {
  describe('when a new version is waiting', () => {
    it('offers an update', async () => {
      const appUpdate = new AppUpdateFake({ hasWaitingUpdate: true });
      const clients = createAppClientsFake({ appUpdate });

      await render(<UpdateBar />, { wrapper: createAppClientsWrapper(clients) });

      const status = screen.getByTestId('update-bar');
      expect(status).toHaveProp('role', 'status');
      expect(status).toHaveTextContent(
        'A new version of Run My Day is ready. Click Here to Update'
      );
      expect(screen.getAllByRole('button')).toHaveLength(1);
    });

    it('reloads into the new build when the user presses the update button', async () => {
      const appUpdate = new AppUpdateFake({ hasWaitingUpdate: true });
      const clients = createAppClientsFake({ appUpdate });
      await render(<UpdateBar />, { wrapper: createAppClientsWrapper(clients) });

      await fireEvent.press(screen.getByRole('button', { name: 'Click Here to Update' }));

      expect(appUpdate.reloads).toEqual(['new build']);
    });
  });

  describe('when no new version is waiting', () => {
    it('shows nothing', async () => {
      const clients = createAppClientsFake({ appUpdate: new AppUpdateFake() });

      await render(<UpdateBar />, { wrapper: createAppClientsWrapper(clients) });

      expect(screen.queryByTestId('update-bar')).toBeNull();
    });
  });

  describe('when a new version is waiting for an unsupported build', () => {
    it('shows nothing', async () => {
      const contractVersionCheck = new ContractVersionCheckClient();
      contractVersionCheck.checkResponse(createVersionedResponse('9999.0.0'));
      const appUpdate = new AppUpdateFake({ hasWaitingUpdate: true });
      const clients = createAppClientsFake({ appUpdate, contractVersionCheck });

      await render(<UpdateBar />, { wrapper: createAppClientsWrapper(clients) });

      expect(screen.queryByTestId('update-bar')).toBeNull();
    });
  });
});
