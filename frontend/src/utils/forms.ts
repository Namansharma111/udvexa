import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { fieldErrorsOf, messageOf } from '@/api/client';

/** Shows server-side errors next to their fields, with anything else at the top of the form. */
export function showServerErrors<T extends FieldValues>(error: unknown, setError: UseFormSetError<T>) {
  const fields = fieldErrorsOf(error);
  fields.forEach((f) => setError(f.field as Path<T>, { message: f.message }));
  setError('root', { message: messageOf(error) });
}
