import { test } from '@playwright/test';
import { addCustomer, customer, expectFields, inquire, open } from './support';

test('AS-04 add a customer with all fields', async ({ page }) => {
  const number = await addCustomer(page);
  await open(page, 'customers');
  await inquire(page, { customerNumber: number });
  await expectFields(page, customer);
});
