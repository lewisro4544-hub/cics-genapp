import { expect, test } from '@playwright/test';
import { addPolicy, commercial, mode, result } from './support';

test('AS-20 add a commercial policy for a new customer, then delete it; no update is offered', async ({ page }) => {
  await addPolicy(page, 'commercial', 'Commercial', commercial);
  await expect(page.getByTestId('mode-update')).toHaveCount(0);
  await expect(page.getByTestId('update')).toHaveCount(0);
  await mode(page, 'delete');
  await page.getByTestId('delete').click();
  await expect(result(page)).toContainText('Commercial Policy Deleted');
});
