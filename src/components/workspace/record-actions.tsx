'use client';

import { useRouter } from 'next/navigation';
import { FormDialog } from './form-dialog';
import { obligationFields } from './obligation-fields';
import { requiredText, textValue, unwrap } from '@/lib/data';
import { currencies, moneyInput, normalizeObligation, optionalAmount } from '@/lib/obligations';
import { browserClient } from '@/lib/supabase/browser';
import type { Tables } from '@/lib/supabase/database.types';

export const evidenceBucket = 'decomledger-evidence';

export function EditObligation({ workspace, record }: { workspace: string; record?: Tables<'obligation_register'> }) {
  const router = useRouter();
  return (
    <FormDialog
      label={record ? 'Edit obligation' : 'Add obligation'}
      title={record ? 'Edit obligation' : 'Add obligation'} primary={!record}
      fields={obligationFields(record)}
      description="Leave an unverified payment or offset blank. The calculation will show as incomplete."
      save={async values => {
        const normalized = normalizeObligation(Object.fromEntries(values));
        const fields = {
          ...normalized,
          approved_amount: Number(normalized.approved_amount),
          paid_amount: normalized.paid_amount == null ? null : Number(normalized.paid_amount),
          offset_amount: normalized.offset_amount == null ? null : Number(normalized.offset_amount),
        };
        const supabase = browserClient();
        if (record?.id) {
          unwrap(await supabase.from('obligations').update(fields).eq('workspace_id', workspace).eq('id', record.id).select('id').single());
          router.refresh();
          return;
        }
        const row = unwrap(await supabase.from('obligations').insert({ ...fields, workspace_id: workspace }).select('id').single());
        router.push(`/workspace/funding/${row.id}`);
      }}
    />
  );
}

export function RecordReview({ workspace, obligation, status }: {
  workspace: string; obligation: string; status: 'Reviewed' | 'Awaiting evidence';
}) {
  const router = useRouter();
  const label = status === 'Reviewed' ? 'Record review' : 'Request evidence';
  return (
    <FormDialog
      label={label} title={label} primary={status === 'Reviewed'}
      fields={[{ name: 'note', label: 'Review note', type: 'textarea', maxLength: 3000 }]}
      description="Your note will be added to the obligation’s review history."
      save={async values => {
        const { error } = await browserClient().from('obligation_reviews').insert({
          workspace_id: workspace, obligation_id: obligation, status,
          note: requiredText(values, 'note', 'Review note', 3000),
        });
        if (error) throw error;
        router.refresh();
      }}
    />
  );
}

const attachmentTypes = new Map([
  ['pdf', 'application/pdf'], ['csv', 'text/csv'],
  ['xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  ['png', 'image/png'], ['jpg', 'image/jpeg'], ['jpeg', 'image/jpeg'],
]);

export function AddEvidence({ workspace, obligation, user }: { workspace: string; obligation: string; user: string }) {
  const router = useRouter();
  return (
    <FormDialog
      label="Add evidence" title="Add supporting evidence"
      description="Attachments are accessible to members of this workspace."
      fields={[
        { name: 'label', label: 'Evidence label', maxLength: 160 },
        { name: 'locator', label: 'Source locator', maxLength: 250, placeholder: 'e.g. Escrow statement, sheet 1, row 15' },
        { name: 'attachment', label: 'Private attachment (optional)', type: 'file', accept: '.pdf,.csv,.xlsx,.png,.jpg,.jpeg', required: false },
      ]}
      save={async values => {
        const label = requiredText(values, 'label', 'Evidence label', 160);
        const locator = requiredText(values, 'locator', 'Source locator', 250);
        const attachment = values.get('attachment');
        const file = attachment instanceof File && attachment.name ? attachment : null;
        const supabase = browserClient();
        let path: string | null = null;

        if (file) {
          const extension = file.name.split('.').at(-1)?.toLowerCase() ?? '';
          const contentType = attachmentTypes.get(extension);
          if (!contentType || file.size > 10 * 1024 * 1024 || file.size === 0) {
            throw new Error('Choose a non-empty PDF, CSV, XLSX, PNG, or JPEG up to 10 MB.');
          }
          path = `${workspace}/${user}/${crypto.randomUUID()}.${extension}`;
          unwrap(await supabase.storage.from(evidenceBucket).upload(path, file, { contentType }));
        }

        const { error } = await supabase.from('obligation_evidence').insert({
          workspace_id: workspace, obligation_id: obligation, label, locator,
          object_path: path, filename: file?.name.slice(0, 255) ?? null,
        });

        if (error) {
          if (path) await supabase.storage.from(evidenceBucket).remove([path]);
          throw error;
        }
        router.refresh();
      }}
    />
  );
}

const lifecycles = ['Producing', 'Suspended', 'Awaiting abandonment', 'Abandoned', 'Unknown'];

export function AddWell({ workspace }: { workspace: string }) {
  const router = useRouter();
  return (
    <FormDialog
      label="Add well" title="Add well record" primary
      fields={[
        { name: 'reference', label: 'Well ID', maxLength: 70 },
        { name: 'field', label: 'Field or lease', maxLength: 160 },
        { name: 'lifecycle', label: 'Lifecycle status', options: lifecycles, value: 'Unknown' },
      ]}
      save={async values => {
        const row = unwrap(await browserClient().from('wells').insert({
          workspace_id: workspace,
          reference: requiredText(values, 'reference', 'Well ID', 70).toUpperCase(),
          field: requiredText(values, 'field', 'Field or lease', 160),
          lifecycle: textValue(values, 'lifecycle'),
        }).select('id').single());
        router.push(`/workspace/wells/${row.id}`);
      }}
    />
  );
}

export function AddWellEvent({ workspace, well, previous }: { workspace: string; well: string; previous?: Tables<'well_events'> }) {
  const router = useRouter();
  const label = previous ? 'Correct event' : 'Add well event';
  const descriptionLabel = previous ? 'Corrected event and reason' : 'Event description';
  return (
    <FormDialog
      label={label} title={previous ? 'Correct well event' : label} primary={!previous}
      description={previous ? 'The original entry stays in the timeline and the correction is appended.' : undefined}
      fields={[
        { name: 'event_date', label: 'Event date', type: 'date', value: previous?.event_date },
        { name: 'description', label: descriptionLabel, type: 'textarea', maxLength: 1500, value: previous?.description },
        { name: 'source_locator', label: 'Source locator', maxLength: 250, value: previous?.source_locator },
      ]}
      save={async values => {
        const { error } = await browserClient().from('well_events').insert({
          workspace_id: workspace, well_id: well, correction_of: previous?.id ?? null,
          event_date: textValue(values, 'event_date'),
          description: requiredText(values, 'description', descriptionLabel, 1500),
          source_locator: requiredText(values, 'source_locator', 'Source locator', 250),
        });
        if (error) throw error;
        router.refresh();
      }}
    />
  );
}

export function AddRecovery({ workspace }: { workspace: string }) {
  const router = useRouter();
  return (
    <FormDialog
      label="Add recovery item" title="Add recovery item" primary
      fields={[
        { name: 'reference', label: 'Recovery reference', maxLength: 70 },
        { name: 'asset', label: 'Asset or field', maxLength: 160 },
        { name: 'description', label: 'Equipment description', type: 'textarea', maxLength: 500 },
        { name: 'currency', label: 'Currency', options: currencies, value: 'USD' },
        { ...moneyInput, name: 'estimated_amount', label: 'Estimated net recovery', required: false },
        { name: 'stage', label: 'Recovery stage', options: ['Estimated', 'Assessed', 'Approved', 'Realized'], value: 'Estimated' },
      ]}
      save={async values => {
        const { error } = await browserClient().from('recovery_items').insert({
          workspace_id: workspace,
          reference: requiredText(values, 'reference', 'Recovery reference', 70).toUpperCase(),
          asset: requiredText(values, 'asset', 'Asset or field', 160),
          description: requiredText(values, 'description', 'Equipment description', 500),
          currency: textValue(values, 'currency'),
          estimated_amount: optionalAmount(values.get('estimated_amount'), 'Estimated net recovery'),
          stage: textValue(values, 'stage'),
        });
        if (error) throw error;
        router.refresh();
      }}
    />
  );
}

export function RenameWorkspace({ workspace, name }: { workspace: string; name: string }) {
  const router = useRouter();
  return (
    <FormDialog
      label="Rename workspace" title="Rename workspace"
      fields={[{ name: 'name', label: 'Workspace name', value: name, maxLength: 100 }]}
      save={async values => {
        unwrap(await browserClient().from('workspaces')
          .update({ name: requiredText(values, 'name', 'Workspace name', 100) })
          .eq('id', workspace).select('id').single());
        router.refresh();
      }}
    />
  );
}
