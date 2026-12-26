import { createAccount } from './_fixtures/account';
import { countTextLines, hasNoOverlaps, readBox } from './_fixtures/boxes';
import { readRoutineListLayout } from './_fixtures/layout';
import { addRoutine, addRoutineThroughApi, addTaskThroughApi } from './_fixtures/routines';
import { expect, test } from './_fixtures/test-with-server';

const twoLineName = 'Morning routine before the early train to the office';

test.describe('routines screen', () => {
  test('adds a routine from the Plan tab, and keeps it after a reload', async ({ page }) => {
    const tabs = page.getByRole('tablist', { name: 'Plan pages' });
    const list = page.getByRole('list', { name: 'Routines' });
    await createAccount(page, 'routines-screen@example.com');

    await expect(tabs.getByRole('tab')).toHaveText(['Routines', 'Tasks']);
    await tabs.getByRole('tab', { name: 'Routines' }).click();
    await expect(page).toHaveURL('/routines');
    await expect(page.getByText('No routines yet.')).toBeVisible();

    await addRoutine(page, 'Morning routine');

    await expect(list.getByRole('link')).toHaveText(['Morning routine']);
    await expect(page.getByText('No routines yet.')).toHaveCount(0);

    await page.reload();

    await expect(list.getByRole('link')).toHaveText(['Morning routine']);
  });

  test('shows at least 9 whole rows of one height, with a two-line name, the longest length, and an empty routine', async ({
    page,
  }) => {
    const list = page.getByRole('list', { name: 'Routines' });
    const heading = page.getByRole('heading', { name: 'All routines, 14 routines' });
    const areas = page.getByRole('tablist', { name: 'Areas' });
    await createAccount(page, 'routines-screen-fit@example.com');
    const readId = await addTaskThroughApi(page, 'Read', 86_340);
    await addRoutineThroughApi(page, twoLineName, [{ taskId: readId }]);
    for (let index = 2; index <= 14; index++) {
      await addRoutineThroughApi(page, `Routine ${index}`, []);
    }
    await page.goto('/routines');
    await expect(heading).toBeVisible();

    const firstRow = list.getByRole('listitem').first();
    await expect(firstRow.getByRole('link')).toHaveAccessibleName(`${twoLineName}, 23 h 59 min`);
    await expect.poll(() => countTextLines(firstRow.getByText(twoLineName))).toBe(2);
    expect(
      hasNoOverlaps([
        await readBox(firstRow.getByText(twoLineName)),
        await readBox(firstRow.getByText('23 h 59 min')),
        await readBox(firstRow.getByRole('button')),
      ])
    ).toBe(true);

    const areasTop = (await readBox(areas)).y;
    const boxes = await Promise.all((await list.getByRole('listitem').all()).map(readBox));
    expect(new Set(boxes.map(box => box.height))).toEqual(new Set([50]));
    expect(boxes.filter(box => box.y + box.height <= areasTop).length).toBeGreaterThanOrEqual(9);
    await expect
      .poll(() => readRoutineListLayout(page, { form: heading, rows: list.getByRole('listitem') }))
      .toEqual({
        isPageInsideScreenWidth: true,
        areRowsInsideScreenWidth: true,
        areTextsInsideRows: true,
        arePartsApart: true,
      });
  });
});
