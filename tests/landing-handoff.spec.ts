import { expect, test } from '@playwright/test';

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
