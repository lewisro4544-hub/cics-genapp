export type FieldDef = { name: string; label: string; max?: number; numeric?: boolean; readOnly?: boolean };

const f = (name: string, label: string, max?: number, numeric = false): FieldDef => ({ name, label, max, numeric });
const n = (name: string, label: string, max: number) => f(name, label, max, true);

export const customerFields: FieldDef[] = [
  f('firstName', 'First name', 10), f('lastName', 'Last name', 20), f('dateOfBirth', 'Date of birth', 10),
  f('houseName', 'House name', 20), f('houseNumber', 'House number', 4), f('postcode', 'Postcode', 8),
  f('phoneHome', 'Phone home', 20), f('phoneMobile', 'Phone mobile', 20), f('emailAddress', 'Email', 100),
];

const dates: FieldDef[] = [f('issueDate', 'Issue date', 10), f('expiryDate', 'Expiry date', 10)];
const lastChanged: FieldDef = { name: 'lastChanged', label: 'Last changed', readOnly: true };

export type PolicyKind = 'motor' | 'endowment' | 'house' | 'commercial';

export const policyPages: Record<PolicyKind, {
  title: string; subtitle: string; label: string; accent: string; updatable: boolean; fields: FieldDef[];
}> = {
  motor: {
    title: 'Motor Policies', subtitle: 'SSP1 motor policy inquire, add, optimistic update and delete.',
    label: 'Motor', accent: 'blue', updatable: true,
    fields: [f('make', 'Make', 15), f('model', 'Model', 15), n('value', 'Value', 6),
      f('regNumber', 'Registration', 7), f('colour', 'Colour', 8), n('cc', 'CC', 4),
      f('manufactured', 'Manufactured', 10), n('premium', 'Premium', 6), n('accidents', 'Accidents', 6),
      ...dates, lastChanged],
  },
  endowment: {
    title: 'Endowment Policies', subtitle: 'SSP2 endowment policy with fund, term, sum assured and life-assured details.',
    label: 'Life', accent: 'purple', updatable: true,
    fields: [f('withProfits', 'With profits', 1), f('equities', 'Equities', 1), f('managedFund', 'Managed fund', 1),
      f('fundName', 'Fund name', 10), n('term', 'Term', 2), n('sumAssured', 'Sum assured', 6),
      f('lifeAssured', 'Life assured', 31), ...dates, lastChanged],
  },
  house: {
    title: 'House Policies', subtitle: 'SSP3 house policy inquire, add, optimistic update and delete.',
    label: 'House', accent: 'orange', updatable: true,
    fields: [f('propertyType', 'Property type', 15), n('bedrooms', 'Bedrooms', 3), n('value', 'Value', 8),
      f('houseName', 'House name', 20), f('houseNumber', 'House number', 4), f('postcode', 'Postcode', 8),
      ...dates, lastChanged],
  },
  commercial: {
    title: 'Commercial Policies',
    subtitle: 'SSP4 commercial inquire, search, add and delete — update intentionally absent.',
    label: 'Commercial', accent: 'red', updatable: false,
    fields: [f('address', 'Address', 255), f('postcode', 'Zipcode', 8), f('latitude', 'Latitude', 11),
      f('longitude', 'Longitude', 11), f('customer', 'Customer', 255), f('propertyType', 'Property type', 255),
      n('firePeril', 'Fire peril', 4), n('firePremium', 'Fire premium', 8),
      n('crimePeril', 'Crime peril', 4), n('crimePremium', 'Crime premium', 8),
      n('floodPeril', 'Flood peril', 4), n('floodPremium', 'Flood premium', 8),
      n('weatherPeril', 'Weather peril', 4), n('weatherPremium', 'Weather premium', 8),
      n('status', 'Status', 4), f('rejectionReason', 'Rejection reason', 255), ...dates],
  },
};

/** Text stays text; numeric fields are sent as numbers so the backend can reject non-numbers with code 98. */
export function toBody(fields: FieldDef[], values: Record<string, string>): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  for (const field of fields) {
    const raw = (values[field.name] ?? '').trim();
    if (field.numeric) {
      if (raw !== '') body[field.name] = /^\d+$/.test(raw) ? Number(raw) : raw;
    } else {
      body[field.name] = raw;
    }
  }
  return body;
}

export function fromRecord(fields: FieldDef[], record: Record<string, unknown>): Record<string, string> {
  const values: Record<string, string> = {};
  for (const field of fields) {
    const v = record[field.name];
    values[field.name] = v === null || v === undefined ? '' : String(v);
  }
  return values;
}
