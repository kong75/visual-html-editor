import { expect, test } from '@playwright/test';

test('canceling Home keeps a draft and the current document mounted', async ({ page }) => {
  await page.goto('/#/editor?profile=web');
  await page.getByRole('button', { name: 'Source', exact: true }).click();
  const source = page.getByLabel('HTML source');
  await source.fill('<h1>My draft</h1>');
  await expect(page.getByTestId('profile-email')).toBeDisabled();
  const home = page.getByRole('link', { name: 'Visual HTML home' });
  const warning = page.waitForEvent('dialog');
  page.once('dialog', (dialog) => dialog.dismiss());
  await home.click();
  expect((await warning).message()).toContain('discard');
  await expect(page).toHaveURL(/#\/editor\?profile=web$/);
  await expect(source).toHaveValue('<h1>My draft</h1>');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByTestId('profile-email')).toBeEnabled();
  await home.click();
  await expect(page.getByRole('link', { name: 'Open editor' })).toBeVisible();
});

test('starts a fresh checkpoint after export and clears old feedback on the next edit', async ({ page }) => {
  await page.goto('/#/editor?profile=web');
  await page.getByRole('button', { name: 'Source', exact: true }).click();
  await page.getByLabel('HTML source').fill('<h1>My report</h1>');
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(page.getByText('Unsaved changes', { exact: true })).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export HTML' }).click();
  await download;
  await expect(page.locator('.editor-page__export')).toBeVisible();
  await expect(page.getByText('Saved checkpoint')).toBeVisible();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(page.locator('.editor-page__export')).toHaveCount(0);
  await expect(page.getByText('Unsaved changes', { exact: true })).toBeVisible();
});

test('protects imported work on inactive profiles and allows explicit discard', async ({ page }) => {
  await page.goto('/#/editor?profile=web');
  await page.getByLabel('Import HTML file').setInputFiles({
    name: 'report.html', mimeType: 'text/html', buffer: Buffer.from('<h1>Quarterly results</h1>')
  });
  await page.getByRole('dialog').getByRole('button', { name: 'Import HTML' }).click();
  await expect(page.frameLocator('iframe[title="Visual HTML canvas"]').locator('h1')).toHaveText('Quarterly results');
  await page.getByTestId('profile-email').click();
  await expect(page.getByText('Saved checkpoint')).toBeVisible();
  const warning = page.waitForEvent('dialog');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('link', { name: 'Visual HTML home' }).click();
  expect((await warning).type()).toBe('confirm');
  await expect(page.getByRole('link', { name: 'Open editor' })).toBeVisible();
});
