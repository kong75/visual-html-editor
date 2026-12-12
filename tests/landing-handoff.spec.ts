import { expect, test } from '@playwright/test';

test('edits a live Web example on the landing page and protects drafts on exit', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Web content/ }).click();
  const start = page.getByRole('button', { name: 'Try live editor' });
  await start.click();
  const live = page.getByRole('region', { name: 'Live editor' });
  await expect(live.getByRole('tabpanel', { name: 'Web' })).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  const heading = live.frameLocator('iframe[title="Visual HTML canvas"]').locator('h1');
  await heading.click();
  await heading.fill('A new heading');
  await heading.press('Tab');
  await expect(live.getByRole('button', { name: 'Review changes' })).toBeVisible();
  await live.getByRole('button', { name: 'Source', exact: true }).click();
  const source = live.getByLabel('HTML source');
  await expect(source).toHaveValue(/A new heading/);
  await source.fill('<p>Work in progress</p>');
  const back = live.getByRole('button', { name: 'Back to walkthrough' });
  page.once('dialog', (dialog) => dialog.dismiss());
  await back.click();
  await expect(source).toHaveValue('<p>Work in progress</p>');
  page.once('dialog', (dialog) => dialog.dismiss());
  await page.getByRole('link', { name: 'Open editor', exact: true }).click();
  await expect(source).toHaveValue('<p>Work in progress</p>');
  page.once('dialog', (dialog) => dialog.accept());
  await back.click();
  await expect(start).toBeFocused();
  await expect(page.getByRole('button', { name: /Web content/ })).toHaveAttribute('aria-pressed', 'true');
});

test('opens the selected demonstration format and shows a standalone npm command', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.install-command code')).toHaveText('npm install @visual-html/react@next @visual-html/core@next');
  const start = page.getByRole('link', { name: 'Your turn' });
  await expect(start).toHaveAttribute('href', '#/editor?profile=email');
  await page.getByRole('button', { name: /Learning slides/ }).click();
  await expect(start).toHaveAttribute('href', '#/editor?profile=slides');
  await page.getByRole('button', { name: /Web content/ }).click();
  await start.click();
  await expect(page.getByRole('tabpanel', { name: 'Web' })).toBeVisible();
});
