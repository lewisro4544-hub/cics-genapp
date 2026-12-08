import { expect, test } from '@playwright/test';

test('AS-01 the dashboard offers the five areas and reports the backend as available', async ({ page }) => {
  await page.goto('/');
  for (const area of ['customers', 'motor', 'endowment', 'house', 'commercial']) {
    await expect(page.getByTestId(`tile-${area}`)).toBeVisible();
  }
  await expect(page.getByTestId('backend-status')).toContainText('Backend UP');
});
