import { describe, expect, it } from 'vitest';
import { customerFields, fromRecord, policyPages, toBody } from './fields';

describe('field mapping', () => {
  it('sends numeric fields as numbers and trims text', () => {
    const body = toBody(policyPages.motor.fields, { make: ' FORD ', value: '8500', cc: '' });
    expect(body.make).toBe('FORD');
    expect(body.value).toBe(8500);
    expect('cc' in body).toBe(false);
  });
  it('passes non-numeric input through so the backend rejects it', () => {
    expect(toBody(policyPages.motor.fields, { value: '12x' }).value).toBe('12x');
  });
  it('turns a record into form values', () => {
    const v = fromRecord(customerFields, { firstName: 'Andrew', houseName: null });
    expect(v.firstName).toBe('Andrew');
    expect(v.houseName).toBe('');
  });
  it('offers no update for commercial policies', () => {
    expect(policyPages.commercial.updatable).toBe(false);
    expect(policyPages.motor.updatable && policyPages.endowment.updatable && policyPages.house.updatable).toBe(true);
  });
});
