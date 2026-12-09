export const currencies = ['USD', 'NGN'];
export const csvColumns = [
  'reference', 'asset', 'partner', 'fiscal_year', 'currency', 'approved_amount', 'paid_amount', 'offset_amount',
];

export function obligationFields(record = {}) {
  return [
    { name: 'reference', label: 'Obligation reference', maxlength: 70, value: record.reference },
    { name: 'asset', label: 'Asset or field', maxlength: 160, value: record.asset },
    { name: 'partner', label: 'JV partner', maxlength: 160, value: record.partner },
    { name: 'fiscal_year', label: 'Fiscal year', type: 'number', min: 1900, max: 2200, value: record.fiscal_year ?? new Date().getFullYear() },
    { name: 'currency', label: 'Currency', options: currencies, value: record.currency || 'USD' },
    { name: 'approved_amount', label: 'Approved requirement', type: 'number', min: 0, max: '999999999999.99', step: '0.01', value: record.approved_amount },
    { name: 'paid_amount', label: 'Verified eligible payments', type: 'number', min: 0, max: '999999999999.99', step: '0.01', required: false, value: record.paid_amount },
    { name: 'offset_amount', label: 'Verified permitted offsets', type: 'number', min: 0, max: '999999999999.99', step: '0.01', required: false, value: record.offset_amount },
  ];
}

export function normalizeObligation(input) {
  const output = {};
  for (const [key, label, max] of [['reference', 'Reference', 70], ['asset', 'Asset', 160], ['partner', 'JV partner', 160]]) {
    const value = String(input[key] ?? '').trim();
    if (!value || value.length > max) throw new Error(label + ' is required.');
    output[key] = key === 'reference' ? value.toUpperCase() : value;
  }
  const year = String(input.fiscal_year ?? '').trim();
  if (!/^\d{4}$/.test(year) || Number(year) < 1900 || Number(year) > 2200) throw new Error('Enter a fiscal year between 1900 and 2200.');
  output.fiscal_year = Number(year);
  output.currency = String(input.currency ?? '').trim().toUpperCase();
  if (!currencies.includes(output.currency)) throw new Error('Currency must be USD or NGN.');
  for (const [key, label] of [['approved_amount', 'Approved requirement'], ['paid_amount', 'Verified eligible payments'], ['offset_amount', 'Verified permitted offsets']]) {
    const amount = String(input[key] ?? '').trim();
    if (!amount && key !== 'approved_amount') {
      output[key] = null;
    } else {
      if (!/^\d{1,12}(\.\d{1,2})?$/.test(amount)) throw new Error(label + ' must be a nonnegative amount with up to two decimal places.');
      output[key] = amount;
    }
  }
  return output;
}
