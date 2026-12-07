import { test } from '@playwright/test';
import { addPolicy, expectFields, inquire, motor, open } from './support';

test('AS-10 add a motor policy for a newly added customer', async ({ page }) => {
  const { customerNumber, policyNumber } = await addPolicy(page, 'motor', 'Motor', motor);
  await open(page, 'motor');
  await inquire(page, { customerNumber, policyNumber });
  await expectFields(page, motor);
});
