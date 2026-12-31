import { screen, userEvent } from '@testing-library/react-native';
import { testRouter } from 'expo-router/testing-library';

import {
  getBackgroundLine,
  getWaitingSheet,
  openWashRun,
} from '../../_fixtures/routine-run/background-run';
import { passSeconds } from '../../_fixtures/routine-run/timed-run';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-16T20:00:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the steps in the background on the page of the whole day', () => {
  it('lists Wash under "Also today", and opens the Waiting sheet to add time', async () => {
    const user = userEvent.setup();
    await openWashRun(150);
    await testRouter.push('/day');
    await screen.findByRole('heading', { name: 'Also today' });

    await user.press(screen.getByRole('button', { name: 'Wash, 2 min left' }));
    await user.press(getWaitingSheet().getByRole('button', { name: 'Add 1 min to Wash' }));

    expect(getWaitingSheet().getByText('3 min left')).toBeOnTheScreen();
  });

  it('takes Wash off the page when you mark it done in the Waiting sheet', async () => {
    const user = userEvent.setup();
    await openWashRun(150);
    await testRouter.push('/day');
    await user.press(await screen.findByRole('button', { name: 'Wash, 2 min left' }));

    await user.press(getWaitingSheet().getByRole('button', { name: 'Mark Wash done' }));

    expect(screen.queryByRole('heading', { name: 'Also today' })).not.toBeOnTheScreen();
  });

  it('takes Wash off the page when you skip it in the Waiting sheet', async () => {
    const user = userEvent.setup();
    await openWashRun(150);
    await testRouter.push('/day');
    await user.press(await screen.findByRole('button', { name: 'Wash, 2 min left' }));

    await user.press(getWaitingSheet().getByRole('button', { name: 'Skip Wash' }));

    expect(screen.queryByRole('heading', { name: 'Also today' })).not.toBeOnTheScreen();
  });

  it('shows Wash on today only', async () => {
    const user = userEvent.setup();
    await openWashRun(150);
    await testRouter.push('/day');
    await screen.findByRole('button', { name: 'Wash, 2 min left' });

    await user.press(screen.getByRole('button', { name: 'Next day' }));

    expect(screen.queryByRole('heading', { name: 'Also today' })).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Previous day' }));

    expect(await screen.findByRole('button', { name: 'Wash, 2 min left' })).toBeOnTheScreen();
  });

  it('takes Wash off the page when its time is up', async () => {
    await openWashRun(150);
    expect(getBackgroundLine()).toBeOnTheScreen();
    await testRouter.push('/day');
    await screen.findByRole('button', { name: 'Wash, 2 min left' });

    await passSeconds(121);

    expect(screen.queryByRole('heading', { name: 'Also today' })).not.toBeOnTheScreen();
  });
});
