'use client';

import { useId, useRef, useState, type FormEvent, type HTMLInputTypeAttribute } from 'react';
import { readableError } from '@/lib/data';

export type FieldSpec = {
  name: string;
  label: string;
  type?: HTMLInputTypeAttribute | 'textarea';
  value?: string | number | null;
  options?: readonly string[];
  required?: boolean;
  maxLength?: number;
  min?: number;
  max?: number;
  step?: string;
  placeholder?: string;
  accept?: string;
};

function Field({ spec }: { spec: FieldSpec }) {
  const { label, name, type, value, options, required = true, maxLength, ...rest } = spec;
  return (
    <label className="form-field">
      {label}
      {options ? (
        <select className="form-control" name={name} defaultValue={value ?? ''} required={required}>
          {options.map(option => <option key={option} value={option}>{option}</option>)}
        </select>
      ) : type === 'textarea' ? (
        <textarea className="form-control" name={name} defaultValue={value ?? ''} required={required} maxLength={maxLength} />
      ) : (
        <input className="form-control" name={name} type={type} defaultValue={value ?? ''} required={required} maxLength={maxLength} {...rest} />
      )}
    </label>
  );
}

export function FormDialog({ label, title, description, fields, save, primary = false, disabled = false }: {
  label: string;
  title: string;
  description?: string;
  fields: FieldSpec[];
  save: (values: FormData) => Promise<void>;
  primary?: boolean;
  disabled?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const values = new FormData(event.currentTarget);
    setPending(true);
    setError('');
    try {
      await save(values);
      dialog.current?.close();
      setSaved(true);
    } catch (error) {
      setError(readableError(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button type="button" className={`action ${primary ? 'action-primary' : ''}`} disabled={disabled} onClick={() => {
        setError('');
        setSaved(false);
        form.current?.reset();
        dialog.current?.showModal();
      }}>{label}</button>
      <dialog
        ref={dialog} aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[min(100%-2rem,32.5rem)] overflow-auto rounded-md border border-line bg-white p-5 text-ink backdrop:bg-rail/55"
        onCancel={event => { if (pending) event.preventDefault(); }}
      >
        <form ref={form} className="grid gap-3" onSubmit={submit} aria-busy={pending}>
          <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
          {description && <p id={descriptionId} className="text-muted">{description}</p>}
          {fields.map(spec => <Field key={spec.name} spec={spec} />)}
          {error && <p role="alert" className="text-danger">{error}</p>}
          <div className="actions justify-end">
            <button type="button" className="action" disabled={pending} onClick={() => dialog.current?.close()}>Cancel</button>
            <button type="submit" className="action action-primary" disabled={pending}>{pending ? 'Saving…' : 'Save'}</button>
          </div>
        </form>
      </dialog>
      <span role="status" className="sr-only">{saved ? 'Saved.' : ''}</span>
    </>
  );
}
