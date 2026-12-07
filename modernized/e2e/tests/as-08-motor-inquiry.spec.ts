import { test } from '@playwright/test';
import { expectFields, inquire, open } from './support';

test('AS-08 inquire motor policy 1 of customer 2', async ({ page }) => {
  await open(page, 'motor');
  await inquire(page, { customerNumber: '2', policyNumber: '1' });
  await expectFields(page, { make: 'FORD', model: 'KA', value: '8500', regNumber: 'LL60LOO', colour: 'ORANGE',
    cc: '1000', manufactured: '1999-07-19', premium: '450', accidents: '0', issueDate: '2011-05-11',
    expiryDate: '2012-05-10' });
});
