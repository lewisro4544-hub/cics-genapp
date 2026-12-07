import { test } from '@playwright/test';
import { expectFields, inquire, open } from './support';

test('AS-14 inquire endowment policy 4 of customer 8', async ({ page }) => {
  await open(page, 'endowment');
  await inquire(page, { customerNumber: '8', policyNumber: '4' });
  await expectFields(page, { fundName: 'LIONTMR', term: '5', sumAssured: '12500', lifeAssured: 'J. MORRIS',
    withProfits: 'Y', equities: 'Y', managedFund: 'N' });
});
