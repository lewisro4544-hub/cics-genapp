import { test } from '@playwright/test';
import { expectFields, inquire, open } from './support';

test('AS-02 inquire customer 1', async ({ page }) => {
  await open(page, 'customers');
  await inquire(page, { customerNumber: '1' });
  await expectFields(page, { firstName: 'Andrew', lastName: 'Pandy', dateOfBirth: '1950-07-11', houseNumber: '34',
    postcode: 'PI101OO', phoneHome: '01962 811234', phoneMobile: '07799 123456',
    emailAddress: 'A.Pandy@beebhouse.com' });
});
