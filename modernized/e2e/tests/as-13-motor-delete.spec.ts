import { expect, test } from '@playwright/test';
import { addPolicy, inquire, mode, motor, result } from './support';

test('AS-13 add a motor policy, delete it, inquire it', async ({ page }) => {
  const { customerNumber, policyNumber } = await addPolicy(page, 'motor', 'Motor', motor);
  await mode(page, 'delete');
  await page.getByTestId('delete').click();
  await expect(result(page)).toContainText('Motor Policy Deleted');
  await mode(page, 'inquire');
  await inquire(page, { customerNumber, policyNumber });
  await expect(result(page)).toContainText('No data was returned.');
});
