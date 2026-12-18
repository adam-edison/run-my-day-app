import {
  addNestedRoutines,
  openIncluded,
  openKitchenFromRoutines,
  openWipeFromKitchen,
  readCrumbNames,
} from './_fixtures/breadcrumbs';
import { createAccount, fillSignIn } from './_fixtures/account';
import { hasNoOverlaps, isInsideScreen, isPageInsideScreenWidth, readBox } from './_fixtures/boxes';
import { readMenuLayout } from './_fixtures/menu-layout';
import { addRoutineThroughApi } from './_fixtures/routines';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('breadcrumbs on nested screens', () => {
  test('shows the path to a task in a nested routine, and goes back to a pressed crumb', async ({
    page,
  }) => {
    const trail = page.getByRole('navigation', { name: 'Breadcrumbs' });
    await addNestedRoutines(page, 'breadcrumbs-path@example.com');
    await page.goto('/routines');
    await page.getByRole('link', { name: 'House reset' }).click();

    await expect(page.getByRole('heading', { name: 'House reset', exact: true })).toBeVisible();
    expect(await readCrumbNames(page)).toEqual(['Routines']);

    await openIncluded(page, 'Kitchen routine');
    await openWipeFromKitchen(page);

    expect(await readCrumbNames(page)).toEqual(['Routines', 'House reset', 'Kitchen routine']);
    await expect(trail.getByRole('button')).toHaveCount(0);

    await trail.getByRole('link', { name: 'Kitchen routine' }).click();

    await expect(page.getByRole('heading', { name: 'Kitchen routine', exact: true })).toBeVisible();
    expect(await readCrumbNames(page)).toEqual(['Routines', 'House reset']);

    await page.getByRole('button', { name: 'Back to routines' }).click();

    await expect(page.getByRole('heading', { name: 'House reset', exact: true })).toBeVisible();

    await openIncluded(page, 'Kitchen routine');
    await trail.getByRole('link', { name: 'Routines' }).click();

    await expect(page).toHaveURL(/\/routines$/);
    await expect(page.getByLabel('Routine name')).toBeVisible();
  });

  test('folds the middle of a long trail from a link into a menu that opens a folded routine', async ({
    page,
  }) => {
    const trail = page.getByRole('navigation', { name: 'Breadcrumbs' });
    const fold = trail.getByRole('button', { name: 'Show 2 more routines' });
    const menu = page.getByRole('menu', { name: 'More routines in the path' });
    const ids = await addNestedRoutines(page, 'breadcrumbs-fold@example.com');
    const cleaning = await addRoutineThroughApi(page, 'Cleaning routine', [
      { routineId: ids.kitchen },
    ]);
    await page.goto(`/tasks/${ids.wipe}?trail=${ids.house},${cleaning},${ids.kitchen}`);
    await expect(page.getByRole('heading', { name: 'Wipe counters', exact: true })).toBeVisible();
    await expect(trail.getByRole('link', { name: 'Kitchen routine' })).toBeVisible();

    expect(await readCrumbNames(page)).toEqual(['Routines', 'Kitchen routine']);

    await fold.click();

    await expect(menu.getByRole('menuitem')).toHaveText(['House reset', 'Cleaning routine']);
    expect(await isInsideScreen(page, menu)).toBe(true);
    expect((await readMenuLayout(page, 'More routines in the path')).areItemsInsideMenu).toBe(true);

    await page.keyboard.press('Escape');

    await expect(menu).toBeHidden();

    await fold.click();
    await menu.getByRole('menuitem', { name: 'Cleaning routine' }).click();

    await expect(
      page.getByRole('heading', { name: 'Cleaning routine', exact: true })
    ).toBeVisible();
    expect(await readCrumbNames(page)).toEqual(['Routines', 'House reset']);
  });

  test('keeps the trail after a reload, and a crumb still opens its routine', async ({ page }) => {
    const trail = page.getByRole('navigation', { name: 'Breadcrumbs' });
    const ids = await addNestedRoutines(page, 'breadcrumbs-reload@example.com');
    await openKitchenFromRoutines(page);

    await expect(page).toHaveURL(new RegExp(`/routines/${ids.kitchen}\\?trail=${ids.house}$`));

    await page.reload();

    await expect(page.getByRole('heading', { name: 'Kitchen routine', exact: true })).toBeVisible();
    await expect(trail.getByRole('link', { name: 'House reset' })).toBeVisible();
    expect(await readCrumbNames(page)).toEqual(['Routines', 'House reset']);

    await trail.getByRole('link', { name: 'House reset' }).click();

    await expect(page.getByRole('heading', { name: 'House reset', exact: true })).toBeVisible();
    expect(await readCrumbNames(page)).toEqual(['Routines']);
  });

  test('starts a task trail at Tasks from the task list, and a crumb asks before leaving unsaved changes', async ({
    page,
  }) => {
    const trail = page.getByRole('navigation', { name: 'Breadcrumbs' });
    const title = page.getByRole('form', { name: 'Edit task' }).getByLabel('Title');
    const dialog = page.getByRole('dialog', { name: 'Leave without your unsaved changes?' });
    await addNestedRoutines(page, 'breadcrumbs-task@example.com');
    await page.goto('/tasks');

    await page.getByRole('link', { name: /^Wipe counters/ }).click();

    await expect(page.getByRole('heading', { name: 'Wipe counters', exact: true })).toBeVisible();
    expect(await readCrumbNames(page)).toEqual(['Tasks']);

    await title.fill('');
    await trail.getByRole('link', { name: 'Tasks' }).click();

    await expect(dialog).toBeVisible();

    await dialog.getByRole('button', { name: 'Leave without them' }).click();

    await expect(page).toHaveURL(/\/tasks$/);
    await expect(page.getByRole('link', { name: /^Wipe counters/ })).toBeVisible();
  });

  test('opens a crumb with the keyboard, and leaves out a routine that no longer exists', async ({
    page,
  }) => {
    const trail = page.getByRole('navigation', { name: 'Breadcrumbs' });
    const ids = await addNestedRoutines(page, 'breadcrumbs-keyboard@example.com');
    await page.goto(`/routines/${ids.kitchen}?trail=gone-routine,${ids.house}`);

    await expect(page.getByRole('heading', { name: 'Kitchen routine', exact: true })).toBeVisible();
    await expect(trail.getByRole('link', { name: 'House reset' })).toBeVisible();
    expect(await readCrumbNames(page)).toEqual(['Routines', 'House reset']);

    await trail.getByRole('link', { name: 'Routines' }).focus();
    await page.keyboard.press('Enter');

    await expect(page).toHaveURL(/\/routines$/);
  });
});

test.describe('breadcrumbs after an expired session', () => {
  test('brings back the trail after signing in again', async ({ page, context }) => {
    const ids = await addNestedRoutines(page, 'breadcrumbs-expiry@example.com');
    await openKitchenFromRoutines(page);

    await context.clearCookies();
    await page.reload();
    await expect(page).toHaveURL(/\/sign-in/);
    await fillSignIn(page, {
      name: 'Ada',
      email: 'breadcrumbs-expiry@example.com',
      password: 'a-long-test-password',
    });
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'Kitchen routine', exact: true })).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/routines/${ids.kitchen}\\?trail=${ids.house}$`));
    await expect(
      page.getByRole('navigation', { name: 'Breadcrumbs' }).getByRole('link', {
        name: 'House reset',
      })
    ).toBeVisible();
  });
});

test.describe('breadcrumbs by touch', () => {
  test.use({ hasTouch: true });

  test('goes back to a crumb with a tap', async ({ page }) => {
    const trail = page.getByRole('navigation', { name: 'Breadcrumbs' });
    await addNestedRoutines(page, 'breadcrumbs-touch@example.com');
    await openKitchenFromRoutines(page);

    await trail.getByRole('link', { name: 'House reset' }).tap();

    await expect(page.getByRole('heading', { name: 'House reset', exact: true })).toBeVisible();
    expect(await readCrumbNames(page)).toEqual(['Routines']);
  });
});

test.describe('breadcrumbs layout at 393 by 659', () => {
  test('fits the header with one crumb, and with two crumbs of long names', async ({ page }) => {
    const trail = page.getByRole('navigation', { name: 'Breadcrumbs' });
    const longOuter = 'An outer routine with a name that is sixty characters long ab';
    const longInner = 'An inner routine with a name that is sixty characters long ab';
    await createAccount(page, 'breadcrumbs-layout@example.com');
    const inner = await addRoutineThroughApi(page, longInner, []);
    const outer = await addRoutineThroughApi(page, longOuter, [{ routineId: inner }]);
    await page.goto(`/routines/${outer}`);
    await expect(page.getByRole('heading', { name: longOuter })).toBeVisible();

    expect(await isInsideScreen(page, trail)).toBe(true);
    expect(await isPageInsideScreenWidth(page)).toBe(true);

    await page.goto(`/routines/${inner}?trail=${outer}`);
    await expect(trail.getByRole('link', { name: longOuter })).toBeVisible();
    const back = page.getByRole('button', { name: 'Back to routines' });
    const heading = page.getByRole('heading', { name: longInner });

    expect(await isInsideScreen(page, trail)).toBe(true);
    expect(await isInsideScreen(page, heading)).toBe(true);
    expect(await isPageInsideScreenWidth(page)).toBe(true);
    expect(hasNoOverlaps([await readBox(back), await readBox(trail), await readBox(heading)])).toBe(
      true
    );
  });
});
