import { screen, userEvent } from '@testing-library/react-native';

import { openBlockPages, readBlockRows, toBlock } from '../../_fixtures/block/block-pages';
import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';

describe('archiving a block', () => {
  it('asks first, goes back to the list, and shows the block on the page of archived blocks', async () => {
    const morning = toBlock('Morning');
    await openBlockPages('/blocks', { blocks: [morning, toBlock('Evening')] });
    const user = userEvent.setup();

    await user.press(await screen.findByRole('link', { name: 'Morning' }));
    await chooseInEditorMenu(user, 'Archive block');
    expect(await screen.findByText('Its calendar events stop starting it.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Archive' }));

    expect(await screen.findByText('Morning is archived.')).toBeOnTheScreen();
    expect(await screen.findByRole('link', { name: 'Archived blocks, 1' })).toBeOnTheScreen();
    expect(readBlockRows()).not.toContain('Morning');
    await user.press(screen.getByRole('link', { name: 'Archived blocks, 1' }));
    expect(await screen.findByRole('link', { name: 'Morning' })).toBeOnTheScreen();
  });

  it('refuses to restore a block while another block has its name', async () => {
    const archived = toBlock('Morning', { isArchived: true });
    await openBlockPages(`/blocks/${archived.id}`, { blocks: [archived, toBlock('morning')] });
    const user = userEvent.setup();

    expect(await screen.findByText('Archived, read-only')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Add a routine or a view' })).toBeNull();
    await chooseInEditorMenu(user, 'Restore block');

    expect(await screen.findByText('You already have a block named morning.')).toBeOnTheScreen();
  });
});
