import { createAccount } from './_fixtures/account';
import { openSignedInAppWithServiceWorker, waitForUpdateBar } from './_fixtures/service-worker';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { readUpdateBarLayout } from './_fixtures/update-bar-fit';

test.use({ isWebBuildCopied: true, viewport: { width: 390, height: 844 } });

test.describe('update bar fit', () => {
  test('fits the update bar on the Tasks page and over the task editor at phone size', async ({
    page,
    webDirectory,
  }) => {
    const longTitle = 'Call the insurance company about the cracked windshield claim';
    const laidOut = {
      isBarOnScreen: true,
      isPageInsideScreenWidth: true,
      arePartsInsideBar: true,
      isBarApartFromNeighbor: true,
    };

    await page.setViewportSize({ width: 393, height: 659 });
    await createAccount(page, 'update-bar-fit@example.com');
    await openSignedInAppWithServiceWorker(page);
    await waitForUpdateBar(page, webDirectory);
    await expect
      .poll(() =>
        readUpdateBarLayout(page, page.getByRole('button', { name: 'Quick capture a task' }))
      )
      .toEqual(laidOut);

    await addAndOpenTask(page, longTitle);
    await expect
      .poll(() => readUpdateBarLayout(page, page.getByRole('button', { name: 'Back' })))
      .toEqual(laidOut);
    await expect
      .poll(() => readUpdateBarLayout(page, page.getByRole('toolbar', { name: 'Task actions' })))
      .toEqual(laidOut);
  });
});
