import { expect, test } from '@playwright/test';
import { fill, open } from './support';

test('AS-19 search commercial policies by postcode SO212JN', async ({ page }) => {
  await open(page, 'commercial', 'search');
  await fill(page, { searchPostcode: 'SO212JN' });
  await page.getByTestId('search').click();
  const row = page.getByTestId('search-results').locator('tbody tr').filter({ hasText: 'HURSLEY PARK' });
  await expect(row).toHaveCount(1);
  await expect(row.locator('td')).toHaveText(['10', '1', 'HURSLEY PARK', 'SO212JN', 'IBM', 'OFFICES', /.*/]);
});
