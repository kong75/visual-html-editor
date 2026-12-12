import { expect, test } from '@playwright/test';

test('reviews draft and applied HTML without changing imported content or the checkpoint', async ({ page }) => {
  await page.goto('/#/editor?profile=web');
  const fixture = '<main>\r\n<h1>One</h1>\r\n<p>{{name}}</p>\r\n</main>';
  const review = page.getByRole('button', { name: 'Review changes' });
  const dialog = page.getByRole('dialog', { name: 'HTML changes' });
  await page.getByLabel('Import HTML file').setInputFiles({
    name: 'one.html', mimeType: 'text/html', buffer: Buffer.from(fixture)
  });
  await page.getByRole('dialog').getByRole('button', { name: 'Import HTML' }).click();
  await expect(page.getByText('Unsaved changes', { exact: true })).toBeVisible();
  await expect(review).toHaveCount(0);
  await page.getByRole('button', { name: 'Source', exact: true }).click();
  const draft = fixture.replaceAll('\r\n', '\n').replace('One', 'Two');
  const source = page.getByLabel('HTML source');
  await source.fill(draft);
  await review.click();
  await expect(dialog).toContainText('draft');
  await expect(dialog).toContainText('Removed · line 2');
  await expect(dialog).toContainText('Added · line 2');
  await expect(dialog).toContainText('<h1>One</h1>');
  await expect(dialog).toContainText('<h1>Two</h1>');
  await expect(dialog).not.toContainText('{{name}}');
  await expect(dialog.locator('h1')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(review).toBeFocused();
  await expect(source).toHaveValue(draft);
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await review.click();
  await expect(dialog).toContainText('imported');
  await expect(dialog.locator('mark')).toHaveText(['One', 'Two']);
  await dialog.getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(review).toHaveCount(0);
  await page.getByRole('button', { name: 'Redo', exact: true }).click();
  await expect(review).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export HTML' }).click();
  await download;
  await expect(review).toHaveCount(0);
});

test('limits the preview of large edits without truncating the draft', async ({ page }) => {
  await page.goto('/#/editor?profile=web');
  await page.getByRole('button', { name: 'Source', exact: true }).click();
  const source = page.getByLabel('HTML source');
  const large = '<p>' + 'x'.repeat(65_000) + '</p>';
  await source.fill(large);
  await page.getByRole('button', { name: 'Review changes' }).click();
  const dialog = page.getByRole('dialog', { name: 'HTML changes' });
  await expect(dialog).toContainText('too large');
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(source).toHaveValue(large);
});
