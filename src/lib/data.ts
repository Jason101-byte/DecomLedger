export function unwrap<T>({ data, error }: { data: T; error: unknown }): NonNullable<T> {
  if (error) throw error;
  if (data == null) throw new Error('Supabase returned no data.');
  return data;
}

export function readableError(error: unknown) {
  const code = error != null && typeof error === 'object' && 'code' in error ? error.code : null;
  if (code === '23505') return 'This reference already exists in this workspace.';
  if (code === '42501') return 'Your role does not allow this action.';
  if (code === '23514' || code === '22P02' || code === '22003') {
    return 'One or more values are invalid. Check the form and try again.';
  }
  const name = error != null && typeof error === 'object' && 'name' in error ? error.name : null;
  if (error instanceof TypeError || name === 'AuthRetryableFetchError') {
    return 'Could not reach Supabase. Check your connection and try again.';
  }
  if (error != null && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
    return error.message;
  }
  return 'The request failed. Please try again.';
}

export function textValue(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === 'string' ? value.trim() : '';
}

export function requiredText(form: FormData, key: string, label: string, max: number) {
  const value = textValue(form, key);
  if (!value) throw new Error(`${label} is required.`);
  if (value.length > max) throw new Error(`${label} must be ${max} characters or fewer.`);
  return value;
}

export const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
