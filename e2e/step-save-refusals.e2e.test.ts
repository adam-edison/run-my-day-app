import { fillNewAccount } from './_fixtures/account';
import { changeNextRequest } from './_fixtures/changed-request';
import { rightEdge } from './_fixtures/layout';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { focusAtEnd } from './_fixtures/caret';

test.describe('step save refusals', () => {
  test('shows each refused step save with its own message, saves a step ID of another task as a new step, and keeps a refused step done after a reload', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'step-refusals@example.com',
      password: 'a-long-test-password',
    };
    const title = page.getByLabel('Title', { exact: true });
    const alert = page.getByRole('alert');
    const saved = page.getByText('All changes saved');
    const csrf = { 'X-CSRF-Token': 'orpc' };

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await addAndOpenTask(page, 'Clean kitchen');

    await expect(title).toHaveValue('Clean kitchen');

    await changeNextRequest(page, '**/rpc/tasks/update', body => ({
      ...body,
      json: { ...body.json, steps: [...body.json.steps, ...body.json.steps] },
    }));
    await focusAtEnd(title);
    await title.pressSequentially(' now');

    await expect(alert).toHaveText(
      'The server rejected these steps because one appears twice. Your changes are not saved.'
    );
    await expect(page.getByText('Not saved.', { exact: true })).toBeVisible();
    await expect(title).toHaveValue('Clean kitchen now');
    await expect.poll(() => rightEdge(alert)).toBeLessThanOrEqual(390);

    await page.setViewportSize({ width: 360, height: 680 });

    await expect.poll(() => rightEdge(alert)).toBeLessThanOrEqual(360);

    await page.setViewportSize({ width: 375, height: 660 });

    await expect.poll(() => rightEdge(alert)).toBeLessThanOrEqual(375);

    await page.setViewportSize({ width: 1280, height: 800 });

    await expect.poll(() => rightEdge(alert)).toBeLessThanOrEqual(1280);

    await title.pressSequentially('!');

    await expect(saved).toBeVisible();
    await expect(alert).toBeHidden();

    await changeNextRequest(page, '**/rpc/tasks/update', body => ({
      ...body,
      json: {
        ...body.json,
        steps: body.json.steps.map(step => ({ ...step, estimateSeconds: 2_147_483_648 })),
      },
    }));
    await title.pressSequentially('?');

    await expect(alert).toHaveText(
      'A step can be at most 24 hours. Shorten the step to save again.'
    );
    await expect(title).toHaveValue('Clean kitchen now!?');

    await title.pressSequentially(' ');

    await expect(saved).toBeVisible();
    await expect(alert).toBeHidden();

    const laundry = await page.request.post('/api/tasks', {
      headers: csrf,
      data: { title: 'Do laundry' },
    });
    const laundryTask = await laundry.json();
    const laundryStepId: string = laundryTask.steps[0].id;

    await changeNextRequest(page, '**/rpc/tasks/update', body => ({
      ...body,
      json: {
        ...body.json,
        steps: body.json.steps.map(step => ({ ...step, id: laundryStepId })),
      },
    }));
    await title.fill('Clean kitchen now!? soon');

    await expect(saved).toBeVisible();
    await expect(alert).toBeHidden();

    await page.reload();

    await expect(title).toHaveValue('Clean kitchen now!? soon');

    const savedLaundry = await page.request.get('/api/tasks/' + laundryTask.id, { headers: csrf });

    expect(await savedLaundry.json()).toEqual(laundryTask);

    await changeNextRequest(page, '**/rpc/tasks/markStepDone', body => ({
      ...body,
      json: { ...body.json, timeSpentSeconds: 2_147_483_648 },
    }));
    await page.getByRole('checkbox', { name: 'Mark Clean kitchen done' }).click();
    await page.getByRole('button', { name: 'Mark done' }).click();

    await expect(alert).toHaveText('The server rejected this time spent. Enter a shorter time.');
    await expect(page.getByRole('checkbox', { name: 'Clean kitchen done' })).toBeChecked();

    await page.reload();

    await expect(alert).toHaveText('The server rejected this time spent. Enter a shorter time.');
    await expect(page.getByRole('checkbox', { name: 'Clean kitchen done' })).toBeChecked();
  });
});
