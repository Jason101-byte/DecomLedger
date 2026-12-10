import { currencies, moneyInput, type csvColumns } from '@/lib/obligations';
import type { FieldSpec } from './form-dialog';

type Fields = Partial<Record<(typeof csvColumns)[number], string | number | null>>;

export function obligationFields(record: Fields = {}): FieldSpec[] {
  return [
    { name: 'reference', label: 'Obligation reference', maxLength: 70, value: record.reference },
    { name: 'asset', label: 'Asset or field', maxLength: 160, value: record.asset },
    { name: 'partner', label: 'JV partner', maxLength: 160, value: record.partner },
    { name: 'fiscal_year', label: 'Fiscal year', type: 'number', min: 1900, max: 2200, value: record.fiscal_year ?? new Date().getFullYear() },
    { name: 'currency', label: 'Currency', options: currencies, value: record.currency || 'USD' },
    { ...moneyInput, name: 'approved_amount', label: 'Approved requirement', value: record.approved_amount },
    { ...moneyInput, name: 'paid_amount', label: 'Verified eligible payments', value: record.paid_amount, required: false },
    { ...moneyInput, name: 'offset_amount', label: 'Verified permitted offsets', value: record.offset_amount, required: false },
  ];
}
