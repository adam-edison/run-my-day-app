import { render, screen, userEvent } from '@testing-library/react-native';

import { startAppUpdateChecks, updateApp } from '../../src/app-update/app-update';
import { UpdateBar } from '../../src/app-update/UpdateBar';

jest.mock('../../src/app-update/app-update', () => ({
  startAppUpdateChecks: jest.fn(),
  updateApp: jest.fn(),
}));

const startChecks = jest.mocked(startAppUpdateChecks);

describe('without a new version', () => {
  it('shows no update bar', async () => {
    startChecks.mockImplementation(() => {});
    await render(<UpdateBar />);
    const updateBar = screen.queryByText('A new version is ready');
    expect(updateBar).not.toBeOnTheScreen();
  });
});

describe('when a new version is ready', () => {
  it('updates the app on a button press', async () => {
    startChecks.mockImplementation(onUpdateReady => onUpdateReady());
    await render(<UpdateBar />);
    const updateButton = screen.getByRole('button', { name: 'Update' });
    const user = userEvent.setup();
    await user.press(updateButton);
    expect(updateApp).toHaveBeenCalledTimes(1);
  });
});
