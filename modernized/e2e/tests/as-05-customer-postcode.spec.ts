import { test } from '@playwright/test';
import { addCustomer, customer, expectFields, inquire, open } from './support';

test('AS-05 a postcode entered as ab12cd is stored and shown as AB12CD', async ({ page }) => {
  const number = await addCustomer(page, { ...customer, postcode: 'ab12cd' });
  await expectFields(page, { postcode: 'AB12CD' });
  await open(page, 'customers');
  await inquire(page, { customerNumber: number });
  await expectFields(page, { postcode: 'AB12CD' });
});
