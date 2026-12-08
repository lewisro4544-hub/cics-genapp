import { expect, test } from '@playwright/test';
import { inquire, open, result } from './support';

test('AS-03 inquire customer 999999', async ({ page }) => {
  await open(page, 'customers');
  await inquire(page, { customerNumber: '999999' });
  await expect(result(page)).toContainText('No data was returned.');
});
