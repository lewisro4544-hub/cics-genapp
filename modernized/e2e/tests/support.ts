import { expect, Page } from '@playwright/test';

// Selector and setup helpers only. Scenarios and expected results come from
// docs/TECHNICAL_ANALYSIS.md section 9 (AS-01 .. AS-20).

export type Area = 'customers' | 'motor' | 'endowment' | 'house' | 'commercial';
export type Mode = 'inquire' | 'add' | 'update' | 'delete' | 'search';

export async function open(page: Page, area: Area, mode: Mode = 'inquire') {
  await page.goto(`/#/${area}`);
  await page.getByTestId(`mode-${mode}`).click();
}
export async function mode(page: Page, m: Mode) {
  await page.getByTestId(`mode-${m}`).click();
}
export async function fill(page: Page, values: Record<string, string>) {
  for (const [name, value] of Object.entries(values)) {
    await page.getByTestId(`field-${name}`).fill(value);
  }
}
export async function expectFields(page: Page, values: Record<string, string>) {
  for (const [name, value] of Object.entries(values)) {
    await expect(page.getByTestId(`field-${name}`)).toHaveValue(value);
  }
}
export const result = (page: Page) => page.getByTestId('result');

export async function inquire(page: Page, keys: Record<string, string>) {
  await fill(page, keys);
  await page.getByTestId('inquire').click();
}

export const customer = {
  firstName: 'Pat', lastName: 'Tester', dateOfBirth: '1985-06-15', houseName: 'Oak House', houseNumber: '21',
  postcode: 'SO212JN', phoneHome: '01962 555000', phoneMobile: '07700 900000', emailAddress: 'pat@example.com',
};
export const motor = {
  make: 'VOLVO', model: 'XC40', value: '32000', regNumber: 'PW24ABC', colour: 'BLUE', cc: '1969',
  manufactured: '2024-02-01', premium: '520', accidents: '0', issueDate: '2026-01-01', expiryDate: '2027-01-01',
};
export const endowment = {
  withProfits: 'Y', equities: 'N', managedFund: 'N', fundName: 'GROWTH', term: '20', sumAssured: '40000',
  lifeAssured: 'P TESTER', issueDate: '2026-01-01', expiryDate: '2046-01-01',
};
export const house = {
  propertyType: 'FLAT', bedrooms: '2', value: '250000', houseName: 'THE LOFT', houseNumber: '7', postcode: 'SO212JN',
  issueDate: '2026-01-01', expiryDate: '2027-01-01',
};
export const commercial = {
  address: '1 HIGH STREET', postcode: 'ZZ99ZZ', latitude: '51.0', longitude: '-1.3', customer: 'Tester Ltd',
  propertyType: 'SHOP', firePeril: '1', firePremium: '100', crimePeril: '2', crimePremium: '200', floodPeril: '3',
  floodPremium: '300', weatherPeril: '4', weatherPremium: '400', status: '1', rejectionReason: 'ACTIVE',
  issueDate: '2026-01-01', expiryDate: '2027-01-01',
};

/** Adds a customer through the UI and returns the issued customer number. */
export async function addCustomer(page: Page, values: Record<string, string> = customer): Promise<string> {
  await open(page, 'customers', 'add');
  await fill(page, values);
  await page.getByTestId('add').click();
  await expect(result(page)).toContainText('New Customer Inserted');
  const number = await page.getByTestId('field-customerNumber').inputValue();
  expect(Number(number)).toBeGreaterThanOrEqual(1000001);
  return number;
}

/** Adds a policy through the UI for a newly added customer; returns both numbers. */
export async function addPolicy(page: Page, area: Exclude<Area, 'customers'>, label: string,
                                values: Record<string, string>) {
  const customerNumber = await addCustomer(page);
  await open(page, area, 'add');
  await fill(page, { customerNumber, ...values });
  await page.getByTestId('add').click();
  await expect(result(page)).toContainText(`New ${label} Policy Inserted`);
  const policyNumber = await page.getByTestId('field-policyNumber').inputValue();
  expect(Number(policyNumber)).toBeGreaterThanOrEqual(1000001);
  return { customerNumber, policyNumber };
}
