#!/usr/bin/env node
// 50 functional test cases derived from docs/TECHNICAL_ANALYSIS.md.
// Usage: API_URL=http://localhost:8080 node run.mjs   (exit code 1 when the pass rate is below THRESHOLD)
import { writeFileSync, mkdirSync } from 'node:fs';

const API = (process.env.API_URL ?? 'http://localhost:8080').replace(/\/$/, '');
const THRESHOLD = Number(process.env.THRESHOLD ?? 90);

async function api(method, path, body) {
  const res = await fetch(`${API}/api${path}`, {
    method,
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  return { status: res.status, json };
}
function eq(actual, expected, what) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${what}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}
function ok(condition, what) { if (!condition) throw new Error(what); }
function failed(r, status, code) {
  eq(r.status, status, 'HTTP status');
  eq(r.json?.returnCode, code, 'return code');
}
function has(obj, expected) {
  for (const [k, v] of Object.entries(expected)) eq(obj?.[k], v, k);
}

const customer = (over = {}) => ({
  firstName: 'Test', lastName: 'Person', dateOfBirth: '1980-02-29', houseName: 'Rose Cottage', houseNumber: '12',
  postcode: 'SO21 2JN', phoneHome: '01962 000000', phoneMobile: '07000 000000', emailAddress: 't.person@example.com',
  ...over,
});
const motor = (over = {}) => ({
  issueDate: '2026-01-01', expiryDate: '2027-01-01', make: 'TESLA', model: 'MODEL 3', value: 30000,
  regNumber: 'EV11ABC', colour: 'WHITE', cc: 0, manufactured: '2024-03-01', premium: 600, accidents: 0, ...over,
});
const endowment = (over = {}) => ({
  issueDate: '2026-01-01', expiryDate: '2046-01-01', withProfits: 'Y', equities: 'N', managedFund: 'N',
  fundName: 'GROWTH', term: 20, sumAssured: 50000, lifeAssured: 'T PERSON', ...over,
});
const house = (over = {}) => ({
  issueDate: '2026-01-01', expiryDate: '2027-01-01', propertyType: 'FLAT', bedrooms: 2, value: 250000,
  houseName: 'THE LOFT', houseNumber: '7', postcode: 'SO212JN', ...over,
});
const commercial = (over = {}) => ({
  issueDate: '2026-01-01', expiryDate: '2027-01-01', address: '1 HIGH STREET', postcode: 'ZZ99ZZ',
  latitude: '51.0', longitude: '-1.3', customer: 'Test Ltd', propertyType: 'SHOP', firePeril: 1, firePremium: 100,
  crimePeril: 2, crimePremium: 200, floodPeril: 3, floodPremium: 300, weatherPeril: 4, weatherPremium: 400,
  status: 1, rejectionReason: 'ACTIVE', ...over,
});
async function newCustomer(over) {
  const r = await api('POST', '/customers', customer(over));
  eq(r.status, 201, 'customer add status');
  return r.json.customerNumber;
}
async function newPolicy(type, body, customerNumber) {
  const c = customerNumber ?? await newCustomer();
  const r = await api('POST', `/customers/${c}/policies/${type}`, body);
  eq(r.status, 201, 'policy add status');
  return { c, p: r.json.policyNumber, policy: r.json };
}

const cases = [
  // --- system (7.4, LGSETUP, LGASTAT1) ---
  ['FT-01', 'System', 'Health endpoint reports UP', async () => {
    const r = await api('GET', '/health'); eq(r.status, 200, 'status'); eq(r.json.status, 'UP', 'health');
  }],
  ['FT-02', 'System', 'Summary reports seeded customer range 1..10 at minimum', async () => {
    const r = await api('GET', '/summary'); eq(r.json.lowCustomer, 1, 'low'); ok(r.json.customers >= 10, 'customers >= 10');
    ok(r.json.policies >= 1, 'policies present');
  }],
  ['FT-03', 'System', 'Statistics count a successful customer inquiry under 01ICUS', async () => {
    const before = (await api('GET', '/statistics')).json.find((s) => s.requestId === '01ICUS')?.succeeded ?? 0;
    await api('GET', '/customers/1');
    const after = (await api('GET', '/statistics')).json.find((s) => s.requestId === '01ICUS').succeeded;
    eq(after, before + 1, 'succeeded counter');
  }],
  ['FT-04', 'System', 'Statistics count a failed customer inquiry', async () => {
    const before = (await api('GET', '/statistics')).json.find((s) => s.requestId === '01ICUS')?.failed ?? 0;
    await api('GET', '/customers/999999');
    const after = (await api('GET', '/statistics')).json.find((s) => s.requestId === '01ICUS').failed;
    eq(after, before + 1, 'failed counter');
  }],
  ['FT-05', 'System', 'Unknown API route answers return code 99', async () => {
    failed(await api('GET', '/nothing-here'), 404, '99');
  }],
  // --- customer inquiry (BR-C1) ---
  ['FT-06', 'Customer', 'Inquire seeded customer 1', async () => {
    const r = await api('GET', '/customers/1'); eq(r.status, 200, 'status');
    has(r.json, { firstName: 'Andrew', lastName: 'Pandy', dateOfBirth: '1950-07-11', houseNumber: '34',
      postcode: 'PI101OO', phoneHome: '01962 811234', phoneMobile: '07799 123456',
      emailAddress: 'A.Pandy@beebhouse.com' });
  }],
  ['FT-07', 'Customer', 'Inquire seeded customer 10', async () => {
    const r = await api('GET', '/customers/10'); eq(r.status, 200, 'status'); eq(r.json.customerNumber, 10, 'number');
  }],
  ['FT-08', 'Customer', 'Inquire unknown customer returns 01', async () => {
    const r = await api('GET', '/customers/999999'); failed(r, 404, '01'); eq(r.json.message, 'No data was returned.', 'message');
  }],
  ['FT-09', 'Customer', 'Non-numeric customer number returns 98', async () => {
    failed(await api('GET', '/customers/abc'), 400, '98');
  }],
  // --- customer add (BR-C2, BR-C3, 7.3) ---
  ['FT-10', 'Customer', 'Add customer issues a number at or above 1000001', async () => {
    const r = await api('POST', '/customers', customer()); eq(r.status, 201, 'status');
    ok(r.json.customerNumber >= 1000001, 'number >= 1000001');
  }],
  ['FT-11', 'Customer', 'Added customer can be inquired with the entered values', async () => {
    const c = await newCustomer({ firstName: 'Round', lastName: 'Trip' });
    has((await api('GET', `/customers/${c}`)).json, { firstName: 'Round', lastName: 'Trip', dateOfBirth: '1980-02-29',
      houseName: 'Rose Cottage', emailAddress: 't.person@example.com' });
  }],
  ['FT-12', 'Customer', 'Two added customers get different, increasing numbers', async () => {
    const a = await newCustomer(); const b = await newCustomer(); ok(b > a, 'second number is higher');
  }],
  ['FT-13', 'Customer', 'Postcode is stored in upper case', async () => {
    const r = await api('POST', '/customers', customer({ postcode: 'ab12cd' })); eq(r.json.postcode, 'AB12CD', 'postcode');
  }],
  ['FT-14', 'Customer', 'First name longer than 10 characters returns 98', async () => {
    failed(await api('POST', '/customers', customer({ firstName: 'ABCDEFGHIJK' })), 400, '98');
  }],
  ['FT-15', 'Customer', 'Last name longer than 20 characters returns 98', async () => {
    failed(await api('POST', '/customers', customer({ lastName: 'X'.repeat(21) })), 400, '98');
  }],
  ['FT-16', 'Customer', 'Invalid date of birth returns 98', async () => {
    failed(await api('POST', '/customers', customer({ dateOfBirth: '1980-02-30' })), 400, '98');
  }],
  ['FT-17', 'Customer', 'Malformed JSON body returns 98', async () => {
    failed(await api('POST', '/customers', '{"firstName":'), 400, '98');
  }],
  ['FT-18', 'Customer', 'A rejected add does not issue a customer number', async () => {
    const before = (await api('GET', '/summary')).json.customers;
    await api('POST', '/customers', customer({ firstName: 'ABCDEFGHIJK' }));
    eq((await api('GET', '/summary')).json.customers, before, 'customer count');
  }],
  // --- customer update (BR-C4) ---
  ['FT-19', 'Customer', 'Update changes house name and home phone', async () => {
    const c = await newCustomer();
    const r = await api('PUT', `/customers/${c}`, customer({ houseName: 'New House', phoneHome: '01111 222333' }));
    eq(r.status, 200, 'status');
    has((await api('GET', `/customers/${c}`)).json, { houseName: 'New House', phoneHome: '01111 222333' });
  }],
  ['FT-20', 'Customer', 'Update of unknown customer returns 01', async () => {
    failed(await api('PUT', '/customers/999999', customer()), 404, '01');
  }],
  ['FT-21', 'Customer', 'Update with an over-long email returns 98 and keeps the old value', async () => {
    const c = await newCustomer();
    failed(await api('PUT', `/customers/${c}`, customer({ emailAddress: 'e'.repeat(101) })), 400, '98');
    eq((await api('GET', `/customers/${c}`)).json.emailAddress, 't.person@example.com', 'email');
  }],
  // --- policy inquiry (BR-P1) ---
  ['FT-22', 'Motor', 'Inquire seeded motor policy 1 of customer 2', async () => {
    const r = await api('GET', '/customers/2/policies/motor/1'); eq(r.status, 200, 'status');
    has(r.json, { make: 'FORD', model: 'KA', value: 8500, regNumber: 'LL60LOO', colour: 'ORANGE', cc: 1000,
      manufactured: '1999-07-19', premium: 450, accidents: 0, issueDate: '2011-05-11', expiryDate: '2012-05-10' });
  }],
  ['FT-23', 'Motor', 'Policy inquiry with the wrong customer returns 01', async () => {
    failed(await api('GET', '/customers/3/policies/motor/1'), 404, '01');
  }],
  ['FT-24', 'Motor', 'Policy inquiry with the wrong policy type returns 01', async () => {
    failed(await api('GET', '/customers/2/policies/house/1'), 404, '01');
  }],
  ['FT-25', 'Endowment', 'Inquire seeded endowment policy 4 of customer 8', async () => {
    has((await api('GET', '/customers/8/policies/endowment/4')).json, { fundName: 'LIONTMR', term: 5,
      sumAssured: 12500, lifeAssured: 'J. MORRIS', withProfits: 'Y', equities: 'Y', managedFund: 'N' });
  }],
  ['FT-26', 'House', 'Inquire seeded house policy 6 of customer 4', async () => {
    has((await api('GET', '/customers/4/policies/house/6')).json, { propertyType: 'HOUSE', bedrooms: 5,
      value: 1500000, houseNumber: '5', postcode: 'SO211UP' });
  }],
  ['FT-27', 'Commercial', 'Inquire seeded commercial policy 9 of customer 5', async () => {
    has((await api('GET', '/customers/5/policies/commercial/9')).json, { address: 'TURF MOOR', postcode: 'BB104BX',
      customer: 'Burnley Football Club', propertyType: 'STADIUM', firePeril: 1, firePremium: 44000, crimePeril: 2,
      crimePremium: 25000, floodPeril: 3, floodPremium: 15000, weatherPeril: 4, weatherPremium: 6000, status: 1,
      rejectionReason: 'ACTIVE' });
  }],
  ['FT-28', 'Policy', 'Unknown policy type returns 99', async () => {
    failed(await api('GET', '/customers/1/policies/travel/1'), 400, '99');
  }],
  // --- policy add (BR-P2) ---
  ['FT-29', 'Motor', 'Add motor policy issues a number at or above 1000001 with type M', async () => {
    const { p, policy } = await newPolicy('motor', motor()); ok(p >= 1000001, 'number >= 1000001');
    eq(policy.policyType, 'M', 'type');
  }],
  ['FT-30', 'Motor', 'Added motor policy can be inquired with the entered values', async () => {
    const { c, p } = await newPolicy('motor', motor());
    has((await api('GET', `/customers/${c}/policies/motor/${p}`)).json, { make: 'TESLA', model: 'MODEL 3',
      value: 30000, regNumber: 'EV11ABC', colour: 'WHITE', premium: 600, issueDate: '2026-01-01' });
  }],
  ['FT-31', 'Motor', 'Add motor policy for an unknown customer returns 70', async () => {
    const r = await api('POST', '/customers/999999/policies/motor', motor()); failed(r, 422, '70');
    eq(r.json.message, 'Customer does not exist', 'message');
  }],
  ['FT-32', 'Motor', 'Add motor policy without an issue date returns 98', async () => {
    const c = await newCustomer();
    failed(await api('POST', `/customers/${c}/policies/motor`, motor({ issueDate: '' })), 400, '98');
  }],
  ['FT-33', 'Motor', 'Add motor policy with a non-numeric premium returns 98', async () => {
    const c = await newCustomer();
    failed(await api('POST', `/customers/${c}/policies/motor`, motor({ premium: 'lots' })), 400, '98');
  }],
  ['FT-34', 'Motor', 'Add motor policy with an 8-character registration returns 98', async () => {
    const c = await newCustomer();
    failed(await api('POST', `/customers/${c}/policies/motor`, motor({ regNumber: 'ABCDEFGH' })), 400, '98');
  }],
  ['FT-35', 'Endowment', 'Add endowment policy stores type E and the flags', async () => {
    const { policy } = await newPolicy('endowment', endowment());
    has(policy, { policyType: 'E', withProfits: 'Y', equities: 'N', fundName: 'GROWTH', sumAssured: 50000 });
  }],
  ['FT-36', 'Endowment', 'Endowment flag other than Y or N returns 98', async () => {
    const c = await newCustomer();
    failed(await api('POST', `/customers/${c}/policies/endowment`, endowment({ withProfits: 'X' })), 400, '98');
  }],
  ['FT-37', 'House', 'Add house policy stores type H and the property details', async () => {
    const { policy } = await newPolicy('house', house());
    has(policy, { policyType: 'H', propertyType: 'FLAT', bedrooms: 2, value: 250000, postcode: 'SO212JN' });
  }],
  ['FT-38', 'Commercial', 'Add commercial policy stores type C and the peril data', async () => {
    const { policy } = await newPolicy('commercial', commercial());
    has(policy, { policyType: 'C', address: '1 HIGH STREET', firePeril: 1, firePremium: 100, weatherPremium: 400 });
  }],
  // --- policy update (BR-P4) ---
  ['FT-39', 'Motor', 'Update motor policy changes colour and premium and moves lastChanged', async () => {
    const { c, p, policy } = await newPolicy('motor', motor());
    await new Promise((r) => setTimeout(r, 5));
    const r = await api('PUT', `/customers/${c}/policies/motor/${p}`,
      { ...motor({ colour: 'RED', premium: 700 }), lastChanged: policy.lastChanged });
    eq(r.status, 200, 'status'); has(r.json, { colour: 'RED', premium: 700 });
    ok(r.json.lastChanged > policy.lastChanged, 'lastChanged moved forward');
  }],
  ['FT-40', 'Motor', 'Update with a stale lastChanged returns 02 and changes nothing', async () => {
    const { c, p, policy } = await newPolicy('motor', motor());
    await new Promise((r) => setTimeout(r, 5));
    await api('PUT', `/customers/${c}/policies/motor/${p}`, { ...motor({ colour: 'RED' }), lastChanged: policy.lastChanged });
    failed(await api('PUT', `/customers/${c}/policies/motor/${p}`,
      { ...motor({ colour: 'GREEN' }), lastChanged: policy.lastChanged }), 409, '02');
    eq((await api('GET', `/customers/${c}/policies/motor/${p}`)).json.colour, 'RED', 'colour');
  }],
  ['FT-41', 'Motor', 'Update without lastChanged returns 98', async () => {
    const { c, p } = await newPolicy('motor', motor());
    failed(await api('PUT', `/customers/${c}/policies/motor/${p}`, motor()), 400, '98');
  }],
  ['FT-42', 'Motor', 'Update of an unknown policy returns 01', async () => {
    failed(await api('PUT', '/customers/2/policies/motor/999999',
      { ...motor(), lastChanged: '2011-05-11 17:12:17.000000' }), 404, '01');
  }],
  ['FT-43', 'Endowment', 'Update endowment policy changes the sum assured', async () => {
    const { c, p, policy } = await newPolicy('endowment', endowment());
    const r = await api('PUT', `/customers/${c}/policies/endowment/${p}`,
      { ...endowment({ sumAssured: 75000 }), lastChanged: policy.lastChanged });
    eq(r.status, 200, 'status');
    eq((await api('GET', `/customers/${c}/policies/endowment/${p}`)).json.sumAssured, 75000, 'sum assured');
  }],
  ['FT-44', 'House', 'Update house policy changes bedrooms and value', async () => {
    const { c, p, policy } = await newPolicy('house', house());
    const r = await api('PUT', `/customers/${c}/policies/house/${p}`,
      { ...house({ bedrooms: 3, value: 300000 }), lastChanged: policy.lastChanged });
    eq(r.status, 200, 'status'); has(r.json, { bedrooms: 3, value: 300000 });
  }],
  ['FT-45', 'Commercial', 'Commercial update is not supported (99)', async () => {
    const { c, p, policy } = await newPolicy('commercial', commercial());
    failed(await api('PUT', `/customers/${c}/policies/commercial/${p}`,
      { ...commercial(), lastChanged: policy.lastChanged }), 400, '99');
  }],
  // --- policy delete (BR-P3) ---
  ['FT-46', 'Motor', 'Delete motor policy, then inquiry returns 01', async () => {
    const { c, p } = await newPolicy('motor', motor());
    eq((await api('DELETE', `/customers/${c}/policies/motor/${p}`)).status, 204, 'delete status');
    failed(await api('GET', `/customers/${c}/policies/motor/${p}`), 404, '01');
  }],
  ['FT-47', 'Motor', 'Deleting an already deleted policy still succeeds', async () => {
    const { c, p } = await newPolicy('motor', motor());
    await api('DELETE', `/customers/${c}/policies/motor/${p}`);
    eq((await api('DELETE', `/customers/${c}/policies/motor/${p}`)).status, 204, 'second delete status');
  }],
  ['FT-48', 'House', 'Deleting with the wrong customer leaves the policy in place', async () => {
    const { c, p } = await newPolicy('house', house());
    await api('DELETE', `/customers/1/policies/house/${p}`);
    eq((await api('GET', `/customers/${c}/policies/house/${p}`)).status, 200, 'policy still there');
  }],
  // --- commercial search (BR-B1) ---
  ['FT-49', 'Commercial', 'Search by postcode SO212JN finds policy 10 of customer 1', async () => {
    const r = await api('GET', '/policies/commercial?postcode=SO212JN'); eq(r.status, 200, 'status');
    const row = r.json.find((x) => x.policyNumber === 10); ok(row, 'policy 10 in results');
    has(row, { customerNumber: 1, address: 'HURSLEY PARK', customer: 'IBM', propertyType: 'OFFICES' });
  }],
  ['FT-50', 'Commercial', 'Search by customer and by policy number; no match returns 01', async () => {
    const byCustomer = await api('GET', '/policies/commercial?customerNumber=5');
    ok(byCustomer.json.some((x) => x.policyNumber === 9), 'customer 5 has policy 9');
    const byPolicy = await api('GET', '/policies/commercial?policyNumber=9');
    eq(byPolicy.json.length, 1, 'one result'); eq(byPolicy.json[0].address, 'TURF MOOR', 'address');
    failed(await api('GET', '/policies/commercial?postcode=NOPE'), 404, '01');
  }],
];

const results = [];
for (const [id, area, title, run] of cases) {
  try {
    await run();
    results.push({ id, area, title, status: 'passed' });
  } catch (e) {
    results.push({ id, area, title, status: 'failed', error: String(e.message ?? e) });
  }
}
const passed = results.filter((r) => r.status === 'passed').length;
const failedCount = results.length - passed;
const rate = Math.round((passed / results.length) * 1000) / 10;
const summary = { api: API, total: results.length, passed, failed: failedCount, skipped: 0, passRate: rate,
  threshold: THRESHOLD, results };
mkdirSync(new URL('./report/', import.meta.url), { recursive: true });
writeFileSync(new URL('./report/functional-report.json', import.meta.url), JSON.stringify(summary, null, 2));
const md = [`# GenApp functional test report`, '',
  `Total ${summary.total} · Passed ${passed} · Failed ${failedCount} · Skipped 0 · Pass rate ${rate}% (threshold ${THRESHOLD}%)`,
  '', '| ID | Area | Test case | Result |', '| --- | --- | --- | --- |',
  ...results.map((r) => `| ${r.id} | ${r.area} | ${r.title} | ${r.status}${r.error ? ` — ${r.error.replace(/\|/g, '/')}` : ''} |`)];
writeFileSync(new URL('./report/functional-report.md', import.meta.url), md.join('\n') + '\n');
for (const r of results.filter((x) => x.status === 'failed')) console.log(`FAIL ${r.id} ${r.title}: ${r.error}`);
console.log(`Functional tests: total ${summary.total}, passed ${passed}, failed ${failedCount}, skipped 0, pass rate ${rate}%`);
process.exit(rate >= THRESHOLD ? 0 : 1);
