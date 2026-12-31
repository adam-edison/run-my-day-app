import { screen, userEvent, waitFor } from '@testing-library/react-native';

import { openBlockPages, pressKey, toBlock } from '../../_fixtures/block/block-pages';

describe('announcements page of a block', () => {
  it('opens from the row "Announces", and shows four switches that are on', async () => {
    const morning = toBlock('Morning');
    const user = userEvent.setup();
    await openBlockPages(`/blocks/${morning.id}`, { blocks: [morning] });

    await user.press(await screen.findByRole('button', { name: /^Announces, 4 of 4/ }));

    expect(await screen.findByRole('switch', { name: 'When it starts' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'When it has too much work' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Before it ends' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'When it ends' })).toBeChecked();
    expect(screen.getByText('"Morning"')).toBeOnTheScreen();
    expect(screen.getByText('"Morning is overbooked by {minutes over}"')).toBeOnTheScreen();
    expect(screen.getByText('"Morning ends in 5 minutes"')).toBeOnTheScreen();
    expect(screen.getByText('"Morning ended"')).toBeOnTheScreen();
  });

  it('saves a switch that you turn off, and counts it on the page of the block', async () => {
    const morning = toBlock('Morning');
    const user = userEvent.setup();
    const { blockApi } = await openBlockPages(`/blocks/${morning.id}/announcements`, {
      blocks: [morning],
    });

    await user.press(await screen.findByRole('switch', { name: 'When it ends' }));
    await waitFor(() => expect(blockApi.savedBlocks[0]).toMatchObject({ announcesEnd: false }));
    expect(screen.queryByText('"Morning ended"')).toBeNull();
    await user.press(screen.getByRole('button', { name: 'Back to the block' }));

    expect(await screen.findByLabelText('Announces, 3 of 4 announcements')).toBeOnTheScreen();
  });

  it('takes back a switch with Undo on the page of the block', async () => {
    const morning = toBlock('Morning');
    const user = userEvent.setup();
    const { blockApi } = await openBlockPages(`/blocks/${morning.id}`, { blocks: [morning] });
    await user.press(await screen.findByRole('button', { name: /^Announces, 4 of 4/ }));
    await user.press(await screen.findByRole('switch', { name: 'When it starts' }));
    await waitFor(() => expect(blockApi.savedBlocks[0]).toMatchObject({ announcesStart: false }));

    await user.press(screen.getByRole('button', { name: 'Back to the block' }));
    await user.press(await screen.findByRole('button', { name: 'Undo' }));

    await waitFor(() => expect(blockApi.savedBlocks[0]).toMatchObject({ announcesStart: true }));
  });

  it('refuses a warning of 0 seconds, and saves one of 1 minute 30 seconds', async () => {
    const morning = toBlock('Morning');
    const user = userEvent.setup();
    const { blockApi } = await openBlockPages(`/blocks/${morning.id}/announcements`, {
      blocks: [morning],
    });

    await user.press(await screen.findByRole('button', { name: 'How long before, 5 min' }));
    await user.press(screen.getByRole('button', { name: '0' }));
    await user.press(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Enter at least 1 second.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: '1' }));
    await user.press(screen.getByRole('button', { name: '3' }));
    await user.press(screen.getByRole('button', { name: '0' }));
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByText('"Morning ends in 1 minute 30 seconds"')).toBeOnTheScreen();
    await waitFor(() => expect(blockApi.savedBlocks[0]).toMatchObject({ warningSeconds: 90 }));
  });

  it('types the warning length with a keyboard, saves it with Enter, and drops it with Cancel', async () => {
    const morning = toBlock('Morning');
    const user = userEvent.setup();
    await openBlockPages(`/blocks/${morning.id}/announcements`, { blocks: [morning] });

    await user.press(await screen.findByRole('button', { name: 'How long before, 5 min' }));
    await pressKey('1');
    await pressKey('0');
    await pressKey('0');
    await pressKey('Enter');
    const saved = await screen.findByRole('button', { name: 'How long before, 1 min' });
    await user.press(saved);
    await pressKey('9');
    await user.press(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByRole('button', { name: 'How long before, 1 min' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull();
  });

  it('says on the announcements page that the empty name of the block is not saved', async () => {
    const morning = toBlock('Morning');
    const user = userEvent.setup();
    const { blockApi } = await openBlockPages(`/blocks/${morning.id}`, { blocks: [morning] });

    await user.clear(await screen.findByLabelText('Name'));
    await user.press(screen.getByRole('button', { name: /^Announces, 4 of 4/ }));

    expect(
      await screen.findByText('Not saved. Fix the errors on the block page to save.')
    ).toBeOnTheScreen();
    expect(blockApi.savedBlocks[0]).toMatchObject({ name: 'Morning' });
  });

  it('hides "How long before" while the warning is off', async () => {
    const morning = toBlock('Morning', { announcesWarning: false });

    await openBlockPages(`/blocks/${morning.id}/announcements`, { blocks: [morning] });

    expect(await screen.findByRole('switch', { name: 'Before it ends' })).not.toBeChecked();
    expect(screen.queryByLabelText(/^How long before/)).toBeNull();
  });

  it('shows the switches of an archived block, and lets you change none of them', async () => {
    const morning = toBlock('Morning', { isArchived: true });
    const user = userEvent.setup();
    await openBlockPages(`/blocks/${morning.id}`, { blocks: [morning] });

    await user.press(await screen.findByRole('button', { name: /^Announces, 4 of 4/ }));

    expect(await screen.findByRole('switch', { name: 'When it starts' })).toBeDisabled();
    expect(screen.getByRole('switch', { name: 'When it ends' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'How long before, 5 min' })).toBeNull();
    expect(screen.getByLabelText('How long before, 5 min')).toBeOnTheScreen();
  });

  it('says once that a deleted block cannot be found', async () => {
    await openBlockPages('/blocks/7c0e6f3a-1d5b-4c8e-9a42-5b1f0d3e6a77/announcements');

    expect(await screen.findByText('This block could not be found.')).toBeOnTheScreen();
    expect(screen.queryByRole('switch')).toBeNull();
  });
});
