import { expect, test } from '@playwright/test';
import { addPolicy, endowment, expectFields, fill, inquire, mode, open, result } from './support';

test('AS-15 add an endowment policy for a new customer, then update the sum assured', async ({ page }) => {
  const { customerNumber, policyNumber } = await addPolicy(page, 'endowment', 'Life', endowment);
  await mode(page, 'update');
  await fill(page, { sumAssured: '45000' });
  await page.getByTestId('update').click();
  await expect(result(page)).toContainText('Life Policy Updated');
  await open(page, 'endowment');
  await inquire(page, { customerNumber, policyNumber });
  await expectFields(page, { sumAssured: '45000' });
});
