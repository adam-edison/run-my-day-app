import { fireEvent, screen } from '@testing-library/react-native';

import {
  gardenId,
  gardenWateringId,
  homeId,
  toTag,
  workId,
} from '../../../../../packages/core/tests/_fixtures/label/labels';
import { moveRow } from '../../_fixtures/form/move-row';
import {
  chooseLabelAction,
  openWithLabels,
  readLabelRows,
  sendChanges,
} from '../../_fixtures/label/label-screens';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the Tags page', () => {
  it('says that there are no tags yet, and adds the first one with the chosen random color', async () => {
    jest.spyOn(Math, 'random').mockReturnValue(0);
    const { user, server } = await openWithLabels({}, '/settings/tags');
    expect(await screen.findByText('No tags yet.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'New tag' }));
    expect(screen.getByRole('radio', { name: 'Berry red' })).toBeChecked();
    await user.type(screen.getByLabelText('Name'), 'Home');
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByLabelText('Move Home')).toBeOnTheScreen();
    expect(screen.getByText('Added "Home".')).toBeOnTheScreen();
    expect(screen.getByLabelText('Name')).toHaveDisplayValue('');
    await user.press(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByLabelText('Name')).toBeNull();
    expect(readLabelRows('Tags')).toEqual(['Home']);
    await sendChanges();
    expect(server.labelApi.labels.map(({ name, color }) => [name, color])).toEqual([
      ['Home', 'berryRed'],
    ]);
  });

  it('adds two tags in a row with Enter, and then says why it refuses the third', async () => {
    const { user } = await openWithLabels({}, '/settings/tags');
    await user.press(await screen.findByRole('button', { name: 'New tag' }));
    const name = screen.getByLabelText('Name');

    await user.type(name, 'Home', { submitEditing: true });
    expect(await screen.findByText('Added "Home".')).toBeOnTheScreen();
    expect(name).toHaveDisplayValue('');
    await user.type(name, 'Garden', { submitEditing: true });
    expect(await screen.findByText('Added "Garden".')).toBeOnTheScreen();
    expect(name).toHaveDisplayValue('');
    await user.type(name, 'Home', { submitEditing: true });

    expect(
      await screen.findByText('A tag with this name exists in the same place.')
    ).toBeOnTheScreen();
    expect(screen.queryByText(/^Added /)).toBeNull();
    expect(name).toHaveDisplayValue('Home');
    await user.press(screen.getByRole('button', { name: 'Close' }));
    expect(readLabelRows('Tags')).toEqual(['Home', 'Garden']);
  });

  it('closes the window when a tag gets a new name with Enter', async () => {
    const { user } = await openWithLabels({ labels: [toTag(homeId, 'Home')] }, '/settings/tags');
    await screen.findByLabelText('Move Home');

    await chooseLabelAction(user, 'Home', 'Edit');
    await user.type(screen.getByLabelText('Name'), ' and garden', { submitEditing: true });

    expect(await screen.findByLabelText('Move Home and garden')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Name')).toBeNull();
  });

  it('refuses a name of only spaces, and the name of another tag in the same place', async () => {
    const labels = [toTag(homeId, 'Home')];
    const { user } = await openWithLabels({ labels }, '/settings/tags');
    await screen.findByLabelText('Move Home');

    await user.press(screen.getByRole('button', { name: 'New tag' }));
    await user.type(screen.getByLabelText('Name'), '   ');
    await user.press(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Enter a name.')).toBeOnTheScreen();

    await user.clear(screen.getByLabelText('Name'));
    await user.type(screen.getByLabelText('Name'), ' home ');
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(
      await screen.findByText('A tag with this name exists in the same place.')
    ).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Close' }));
    expect(readLabelRows('Tags')).toEqual(['Home']);
  });

  it('changes the name and the color of a tag, and sends both to the server', async () => {
    const labels = [toTag(homeId, 'Home')];
    const { user, server } = await openWithLabels({ labels }, '/settings/tags');
    await screen.findByLabelText('Move Home');

    await chooseLabelAction(user, 'Home', 'Edit');
    await user.clear(screen.getByLabelText('Name'));
    await user.type(screen.getByLabelText('Name'), 'House');
    await user.press(screen.getByRole('radio', { name: 'Teal' }));
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByLabelText('Move House')).toBeOnTheScreen();
    expect(
      screen.getByTestId('label-icon-teal', { includeHiddenElements: true })
    ).toBeOnTheScreen();
    await sendChanges();
    expect(server.labelApi.labels).toMatchObject([{ id: homeId, name: 'House', color: 'teal' }]);
  });

  it('nests a tag, moves it with its nested tags, and takes it out again', async () => {
    const labels = [toTag(homeId, 'Home'), toTag(gardenId, 'Garden'), toTag(workId, 'Work')];
    const { server } = await openWithLabels({ labels }, '/settings/tags');
    await screen.findByLabelText('Move Home');

    await moveRow('Garden', 'moveIn');
    expect(readLabelRows('Tags')).toEqual(['Home', '> Garden', 'Work']);

    await moveRow('Home', 'moveDown');
    expect(readLabelRows('Tags')).toEqual(['Work', 'Home', '> Garden']);

    await moveRow('Garden', 'moveOut');
    expect(readLabelRows('Tags')).toEqual(['Work', 'Home', 'Garden']);
    await sendChanges();
    expect(server.labelApi.labels.map(({ name, parentId }) => [name, parentId])).toEqual([
      ['Work', null],
      ['Home', null],
      ['Garden', null],
    ]);
  });

  it('keeps a tag at the third level when the user moves it further in', async () => {
    const labels = [
      toTag(homeId, 'Home'),
      toTag(gardenId, 'Garden', { parentId: homeId }),
      toTag(gardenWateringId, 'Watering', { parentId: gardenId }),
      toTag(workId, 'Work', { parentId: gardenId }),
    ];
    await openWithLabels({ labels }, '/settings/tags');
    await screen.findByLabelText('Move Work');

    await moveRow('Work', 'moveIn');

    expect(readLabelRows('Tags')).toEqual(['Home', '> Garden', '> > Watering', '> > Work']);
  });

  it('refuses to nest a tag beside one with the same name', async () => {
    const labels = [
      toTag(homeId, 'Home'),
      toTag(gardenWateringId, 'Garden', { parentId: homeId }),
      toTag(gardenId, 'Garden'),
    ];
    await openWithLabels({ labels }, '/settings/tags');
    await screen.findByLabelText('Move Home');
    const [, handle] = screen.getAllByLabelText('Move Garden');

    await fireEvent(handle!, 'accessibilityAction', { nativeEvent: { actionName: 'moveIn' } });

    expect(
      await screen.findByText('A tag with this name exists in the same place.')
    ).toBeOnTheScreen();
    expect(readLabelRows('Tags')).toEqual(['Home', '> Garden', 'Garden']);
  });

  it('collapses and expands one tag, and then all of them', async () => {
    const labels = [
      toTag(homeId, 'Home'),
      toTag(gardenId, 'Garden', { parentId: homeId }),
      toTag(gardenWateringId, 'Watering', { parentId: gardenId }),
    ];
    const { user } = await openWithLabels({ labels }, '/settings/tags');
    await screen.findByLabelText('Move Watering');

    await user.press(screen.getByRole('button', { name: 'Collapse Garden' }));
    expect(readLabelRows('Tags')).toEqual(['Home', '> Garden']);

    await user.press(screen.getByRole('button', { name: 'Expand Garden' }));
    expect(readLabelRows('Tags')).toEqual(['Home', '> Garden', '> > Watering']);

    await user.press(screen.getByRole('button', { name: 'Collapse all tags' }));
    expect(readLabelRows('Tags')).toEqual(['Home']);

    await user.press(screen.getByRole('button', { name: 'Expand all tags' }));
    expect(readLabelRows('Tags')).toEqual(['Home', '> Garden', '> > Watering']);
  });

  it('finds a tag by a part of its name, and shows where it is', async () => {
    const labels = [
      toTag(homeId, 'Home'),
      toTag(gardenId, 'Garden', { parentId: homeId }),
      toTag(gardenWateringId, 'Watering', { parentId: gardenId }),
    ];
    const { user } = await openWithLabels({ labels }, '/settings/tags');
    await screen.findByLabelText('Move Watering');

    await user.press(screen.getByRole('button', { name: 'Search tags' }));
    await user.type(screen.getByLabelText('Search tags'), 'wat');

    expect(readLabelRows('Tags')).toEqual(['Watering']);
    expect(screen.getByText(/ in Home › Garden/)).toBeOnTheScreen();

    await user.type(screen.getByLabelText('Search tags'), 'x');
    expect(screen.getByText('No tag matches.')).toBeOnTheScreen();
  });
});
