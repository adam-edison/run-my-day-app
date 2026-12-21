import { fillNewAccount } from './_fixtures/account';
import { dayFromToday, toIsoDate, toShortWeekdayName } from './_fixtures/dates';
import { readCrowdedTaskRowLayout } from './_fixtures/task-row-layout';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const csrf = { 'X-CSRF-Token': 'orpc' };

const laidOut = {
  isRowOnScreen: true,
  isPageInsideScreenWidth: true,
  arePartsInsideRow: true,
  arePartsApart: true,
  isEachPartOnOneLine: true,
};

test.describe('the last done date in a crowded task row', () => {
  test('keeps a last done date from last year on one line, inside the row and apart from the due date, repeat icon, priority, and estimate of an overdue Urgent row with the longest repeat, at phone and desktop width', async ({
    page,
  }) => {
    const longTitle = 'Call the insurance company about the cracked windshield claim';
    const threeDaysAgo = dayFromToday(-3);
    const lastYear = new Date().getFullYear() - 1;
    const repeatText = 'Mon, Tue, Wed, Thu, Fri, Sat';
    const overdueText = `${toShortWeekdayName(threeDaysAgo)} 08:00`;
    const claim = page.getByRole('link', { name: `${longTitle}, Priority 1, Urgent` });
    const claimRepeat = claim.getByRole('img', { name: `Repeats ${repeatText}`, exact: true });
    const claimRow = {
      row: claim,
      parts: [
        claim.getByText(overdueText, { exact: true }),
        claimRepeat.locator('svg'),
        claim.getByText(`last done Nov 4 ${lastYear}`, { exact: true }),
        claim.getByRole('img', { name: 'Priority 1, Urgent' }),
        claim.getByText(/^\d+ min$/),
      ],
    };

    await page.goto('/create-account');
    await fillNewAccount(page, {
      name: 'Ada',
      email: 'repeat-last-done-fit@example.com',
      password: 'a-long-test-password',
    });
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByLabel('Task title')).toBeVisible();
    const created = await page.request.post('/api/tasks', {
      headers: csrf,
      data: { title: longTitle, status: 'ready' },
    });
    const { id, steps } = await created.json();
    await page.request.patch('/api/tasks/' + id, {
      headers: csrf,
      failOnStatusCode: true,
      data: {
        title: longTitle,
        priority: 'urgent',
        steps: [{ id: steps[0].id, title: longTitle, estimateSeconds: 300 }],
        due: { date: toIsoDate(threeDaysAgo), time: '08:00', isOptional: false },
        repeat: {
          type: 'dueDates',
          ifMissed: 'oweAll',
          rule: {
            frequency: 'weekly',
            interval: 1,
            days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
          },
          ends: { type: 'never' },
        },
        editEventId: null,
      },
    });
    await page.route('**/rpc/tasks/list', async route => {
      const response = await route.fetch();
      const body = await response.json();
      const tasks = body.json.map((task: object) => ({
        ...task,
        lastCompletedAt: `${lastYear}-11-04T15:00:00.000Z`,
        completionCount: 0,
      }));
      await route.fulfill({ response, json: { ...body, json: tasks } });
    });
    await page.reload();

    for (const viewport of [
      { width: 393, height: 659 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(viewport);
      await expect(claim).toBeVisible();
      await expect.poll(() => readCrowdedTaskRowLayout(page, claimRow)).toEqual(laidOut);
    }
  });
});
