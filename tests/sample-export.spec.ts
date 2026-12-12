import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

for (const profile of ['email', 'slides', 'web']) {
  test(`exports the built-in ${profile} example without a workaround`, async ({ page }) => {
    await page.goto(`/#/editor?profile=${profile}`);
    const canvas = page.frameLocator('iframe[title="Visual HTML canvas"]');
    const heading = await canvas.locator('h1').innerText();
    await expect(page.getByText('0 validation issues')).toBeVisible();
    if (profile === 'web') {
      for (const viewport of ['Tablet', 'Mobile']) {
        await page.getByRole('combobox', { name: /Viewport:/ }).click();
        await page.getByRole('option', { name: new RegExp(viewport) }).click();
        await expect(page.getByRole('combobox', { name: `Viewport: ${viewport}` })).toBeVisible();
        await expect.poll(() => canvas.locator('html').evaluate((root) => root.scrollWidth - root.clientWidth)).toBe(0);
      }
      await expect(canvas.locator('.intro')).toHaveCSS('flex-direction', 'column');
    }
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export HTML' }).click()
    ]);
    const html = await readFile((await download.path())!, 'utf8');
    expect(html).toContain(heading);
    expect(html).not.toContain('data-vhe-node');
    if (profile === 'slides') expect(html.match(/data-deck-active/g)).toHaveLength(3);
  });
}
