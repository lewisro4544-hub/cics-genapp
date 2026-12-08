import { expect, test } from '@playwright/test';
import { fill, motor, open, result } from './support';

test('AS-11 add a motor policy for customer 999999', async ({ page }) => {
  await open(page, 'motor', 'add');
  await fill(page, { customerNumber: '999999', ...motor });
  await page.getByTestId('add').click();
  await expect(result(page)).toContainText('Customer does not exist');
});
