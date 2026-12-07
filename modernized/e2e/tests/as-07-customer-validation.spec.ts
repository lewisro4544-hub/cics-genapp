import { expect, test } from '@playwright/test';
import { customer, fill, open, result } from './support';

test('AS-07 an 11-character first name is rejected with code 98', async ({ page }) => {
  await open(page, 'customers', 'add');
  await fill(page, { ...customer, firstName: 'ABCDEFGHIJK' });
  await page.getByTestId('add').click();
  await expect(result(page)).toContainText('98');
  await expect(result(page)).not.toContainText('New Customer Inserted');
  await expect(page.getByTestId('field-customerNumber')).toHaveValue('');
});
