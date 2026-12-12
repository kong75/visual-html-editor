import { expect, test } from '@playwright/test';

test('chooses the slide adapter before opening a file from Try your HTML', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Try your HTML' }).first().click();
  const prompt = page.getByRole('region', { name: 'Try your own HTML' });
  const profile = prompt.getByRole('combobox', { name: 'Import as' });
  await expect(profile).toHaveValue('web');
  await profile.selectOption('slides');
  await expect(page.getByRole('tabpanel', { name: 'Slides' })).toBeVisible();
  const picker = page.waitForEvent('filechooser');
  await prompt.getByRole('button', { name: 'Choose HTML file' }).click();
  await (await picker).setFiles('tests/fixtures/compatibility/slides/ai-product-deck.html');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Replace the current deck with 1 slide');
  await dialog.getByRole('button', { name: 'Import HTML' }).click();
  await expect(prompt).toHaveCount(0);
  await expect(page.frameLocator('iframe[title="Visual HTML canvas"]').locator('h1')).toHaveText('Make complexity understandable');
  await expect(page.getByText('0 validation issues')).toBeVisible();
});
