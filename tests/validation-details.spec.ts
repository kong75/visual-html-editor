import { expect, test } from '@playwright/test';

test('shows the blocking rule at import, export and the affected location in Source', async ({ page }) => {
  await page.goto('/#/editor?profile=web');
  const line = '<header style="border-bottom: 1px solid red">Header</header>';
  await page.getByLabel('Import HTML file').setInputFiles({
    name: 'example.html', mimeType: 'text/html', buffer: Buffer.from('<main>\r\n' + line + '\r\n</main>')
  });
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('border-bottom');
  await dialog.getByRole('button', { name: 'Import HTML' }).click();
  await page.getByRole('button', { name: 'Export HTML' }).click();
  await expect(page.locator('.vhe-notice')).toContainText('border-bottom');
  await page.getByRole('button', { name: '1 validation issue' }).click();
  await expect(dialog).toContainText('Blocks export');
  await dialog.getByRole('button', { name: 'Show in source' }).click();
  const source = page.getByLabel('HTML source');
  await expect(source).toBeFocused();
  expect(await source.evaluate((el: HTMLTextAreaElement) => el.value.slice(el.selectionStart, el.selectionEnd))).toBe(line);
  await source.fill('<main><header>Header</header></main>');
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(page.getByText('0 validation issues')).toBeVisible();
});
