import { expect, test } from '@playwright/test';
import { inquire, open, result } from './support';

test('AS-09 inquire motor policy 1 with customer 3', async ({ page }) => {
  await open(page, 'motor');
  await inquire(page, { customerNumber: '3', policyNumber: '1' });
  await expect(result(page)).toContainText('No data was returned.');
});
