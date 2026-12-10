export const currencies = ['USD', 'NGN'] as const;
export const csvColumns = [
  'reference', 'asset', 'partner', 'fiscal_year', 'currency', 'approved_amount', 'paid_amount', 'offset_amount',
] as const;

export const moneyInput = { type: 'number', min: 0, max: 999999999999.99, step: '0.01' } as const;

function requiredText(value: unknown, label: string, max: number) {
  const text = String(value ?? '').trim();
  if (text.length === 0) throw new Error(`${label} is required.`);
  if (text.length > max) throw new Error(`${label} must be ${max} characters or fewer.`);
  return text;
}

function amountText(value: unknown, label: string) {
  const text = String(value ?? '').trim();
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(text)) {
    throw new Error(`${label} must be a nonnegative amount with up to two decimal places.`);
  }
  return text;
}

function optionalAmountText(value: unknown, label: string) {
  return String(value ?? '').trim() ? amountText(value, label) : null;
}

export function optionalAmount(value: unknown, label: string) {
  const amount = optionalAmountText(value, label);
  return amount === null ? null : Number(amount);
}

export function normalizeObligation(input: Record<string, unknown>) {
  const year = String(input.fiscal_year ?? '').trim();
  if (!/^\d{4}$/.test(year) || Number(year) < 1900 || Number(year) > 2200) {
    throw new Error('Enter a fiscal year between 1900 and 2200.');
  }

  const currency = String(input.currency ?? '').trim().toUpperCase();
  if (currency !== 'USD' && currency !== 'NGN') throw new Error('Currency must be USD or NGN.');

  return {
    reference: requiredText(input.reference, 'Reference', 70).toUpperCase(),
    asset: requiredText(input.asset, 'Asset', 160),
    partner: requiredText(input.partner, 'JV partner', 160),
    fiscal_year: Number(year),
    currency,
    approved_amount: amountText(input.approved_amount, 'Approved requirement'),
    paid_amount: optionalAmountText(input.paid_amount, 'Verified eligible payments'),
    offset_amount: optionalAmountText(input.offset_amount, 'Verified permitted offsets'),
  };
}

export type ObligationInput = ReturnType<typeof normalizeObligation>;
