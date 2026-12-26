import { createAccount } from './_fixtures/account';
import { readBox } from './_fixtures/boxes';
import { keptRunControls } from './_fixtures/kept-run';
import { findNextStep, openRunSteps, startRoutine } from './_fixtures/routine-run';
import { addWorkoutRoutine, readShownStyle } from './_fixtures/run-screen';
import { expect, test } from './_fixtures/test-with-server';
import { darkBackground, lightBackground, readPageBackground } from './_fixtures/theme';

test.use({ timezoneId: 'America/New_York', colorScheme: 'light' });

test.describe('the run screen in the phone design', () => {
  test('gives Done, Pause, Resume, Stop, and the next step a height of at least 44', async ({
    page,
  }) => {
    const { done, pause, resume } = keptRunControls(page);
    await createAccount(page, 'run-screen@example.com');
    await addWorkoutRoutine(page);
    await startRoutine(page, 'Morning routine');
    await expect(done).toBeVisible();
    for (const button of [done, pause, findNextStep(page)]) {
      expect((await readBox(button)).height).toBeGreaterThanOrEqual(44);
    }

    await pause.click();
    await expect(resume).toBeVisible();
    for (const button of [resume, page.getByRole('button', { name: 'Stop', exact: true })]) {
      expect((await readBox(button)).height).toBeGreaterThanOrEqual(44);
    }
  });

  test('uses the colors of the design on the run screen and the page of steps in both themes', async ({
    page,
  }) => {
    const { done } = keptRunControls(page);
    await createAccount(page, 'run-screen-colors@example.com');
    await addWorkoutRoutine(page);
    await startRoutine(page, 'Morning routine');
    await expect(done).toBeVisible();

    for (const { colorScheme, background, accent, now, focus } of [
      {
        colorScheme: 'light' as const,
        background: lightBackground,
        accent: 'rgb(226, 163, 59)',
        now: 'rgb(251, 238, 219)',
        focus: 'rgb(135, 81, 0)',
      },
      {
        colorScheme: 'dark' as const,
        background: darkBackground,
        accent: 'rgb(205, 175, 110)',
        now: 'rgb(72, 68, 59)',
        focus: 'rgb(220, 197, 145)',
      },
    ]) {
      await page.emulateMedia({ colorScheme });
      await expect.poll(() => readPageBackground(page)).toBe(background);
      expect(await readShownStyle(done, 'backgroundColor')).toBe(accent);
      const steps = await openRunSteps(page);
      const currentRow = steps.locator('[aria-current="step"]');
      expect(await readShownStyle(currentRow, 'backgroundColor')).toBe(now);
      expect(await readShownStyle(currentRow.getByText('Drink water'), 'color')).toBe(focus);
      await page.getByRole('button', { name: 'Back', exact: true }).click();
    }
  });
});
