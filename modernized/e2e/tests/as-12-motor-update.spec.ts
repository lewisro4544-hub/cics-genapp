import { expect, test } from '@playwright/test';
import { addPolicy, expectFields, fill, inquire, mode, motor, open, result } from './support';

test('AS-12 add a motor policy, inquire it, change colour and premium, update', async ({ page }) => {
  const { customerNumber, policyNumber } = await addPolicy(page, 'motor', 'Motor', motor);
  await open(page, 'motor');
  await inquire(page, { customerNumber, policyNumber });
  await expect(result(page)).toContainText(`Motor policy ${policyNumber} found`);
  await expectFields(page, { colour: 'BLUE' });
  await mode(page, 'update');
  await fill(page, { colour: 'SILVER', premium: '610' });
  await page.getByTestId('update').click();
  await expect(result(page)).toContainText('Motor Policy Updated');
  await open(page, 'motor');
  await inquire(page, { customerNumber, policyNumber });
  await expect(result(page)).toContainText(`Motor policy ${policyNumber} found`);
  await expectFields(page, { colour: 'SILVER', premium: '610' });
});
