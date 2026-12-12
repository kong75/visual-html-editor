import { expect, test } from '@playwright/test';

test('keeps a source draft until Apply or Cancel, including when selecting a layer', async ({ page }) => {
  await page.goto('/#/editor?profile=web');
  const source = page.getByLabel('HTML source');
  const status = page.locator('.vhe-status__save');
  await page.getByRole('button', { name: 'Source', exact: true }).click();
  const draft = '<h1>Keep this draft</h1>';
  await source.fill(draft);
  await expect(status).toHaveText('Unapplied source changes');
  await expect(page.getByRole('button', { name: 'Import HTML' })).toBeDisabled();
  await page.getByRole('button', { name: 'Visual', exact: true }).click();
  await expect(page.locator('.vhe-notice')).toContainText('Apply or cancel');
  await expect(source).toHaveValue(draft);
  await page.getByRole('button', { name: 'Select Component (header)' }).click();
  await expect(source).toHaveValue(draft);
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(page.frameLocator('iframe[title="Visual HTML canvas"]').locator('h1')).toHaveText('Keep this draft');
  await expect(status).toHaveText('Unsaved changes');
  await page.getByRole('button', { name: 'Source', exact: true }).click();
  // Document history must not change the underlying document behind a clean source view.
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeDisabled();
  await expect(status).toHaveText('Unsaved changes');
  await source.fill('Discard this change');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.getByRole('button', { name: 'Source', exact: true }).click();
  await expect(source).toHaveValue(draft);
});
