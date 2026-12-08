import { expect, test } from '@playwright/test';
import { addPolicy, house, mode, result } from './support';

test('AS-17 add a house policy for a new customer, then delete it', async ({ page }) => {
  await addPolicy(page, 'house', 'House', house);
  await mode(page, 'delete');
  await page.getByTestId('delete').click();
  await expect(result(page)).toContainText('House Policy Deleted');
});
