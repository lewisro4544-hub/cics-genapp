import { test } from '@playwright/test';
import { expectFields, inquire, open } from './support';

test('AS-16 inquire house policy 6 of customer 4', async ({ page }) => {
  await open(page, 'house');
  await inquire(page, { customerNumber: '4', policyNumber: '6' });
  await expectFields(page, { propertyType: 'HOUSE', bedrooms: '5', value: '1500000', houseNumber: '5',
    postcode: 'SO211UP' });
});
