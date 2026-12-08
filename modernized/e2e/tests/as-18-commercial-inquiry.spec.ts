import { test } from '@playwright/test';
import { expectFields, inquire, open } from './support';

test('AS-18 inquire commercial policy 9 of customer 5', async ({ page }) => {
  await open(page, 'commercial');
  await inquire(page, { customerNumber: '5', policyNumber: '9' });
  await expectFields(page, { address: 'TURF MOOR', postcode: 'BB104BX', customer: 'Burnley Football Club',
    propertyType: 'STADIUM', firePeril: '1', firePremium: '44000', crimePeril: '2', crimePremium: '25000',
    floodPeril: '3', floodPremium: '15000', weatherPeril: '4', weatherPremium: '6000', status: '1',
    rejectionReason: 'ACTIVE' });
});
