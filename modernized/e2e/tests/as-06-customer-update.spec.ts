import { expect, test } from '@playwright/test';
import { addCustomer, expectFields, fill, inquire, mode, open, result } from './support';

test('AS-06 add a customer, then update house name and home phone', async ({ page }) => {
  const number = await addCustomer(page);
  await mode(page, 'update');
  await fill(page, { houseName: 'Elm Lodge', phoneHome: '01962 777888' });
  await page.getByTestId('update').click();
  await expect(result(page)).toContainText('Customer details updated');
  await open(page, 'customers');
  await inquire(page, { customerNumber: number });
  await expectFields(page, { houseName: 'Elm Lodge', phoneHome: '01962 777888' });
});
