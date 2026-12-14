import { useId, type ComponentProps, type ReactNode } from 'react';

interface Shared { label: string; error?: string; hint?: string; optional?: boolean }

export function FieldShell({ id, label, error, hint, optional, children }: Shared & { id: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-medium text-navy">
        {label}{optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {children}
      {error ? <p id={`${id}-note`} className="mt-1.5 text-[0.9375rem] text-danger">{error}</p>
        : hint ? <p id={`${id}-note`} className="mt-1.5 text-[0.9375rem] text-muted">{hint}</p> : null}
    </div>
  );
}

const aria = (id: string, { error, hint }: Shared) => ({ id, 'aria-invalid': Boolean(error), 'aria-describedby': error || hint ? `${id}-note` : undefined });
const split = <T extends Shared>({ label, error, hint, optional, ...rest }: T) => ({ shell: { label, error, hint, optional }, rest });

export function TextField(props: Shared & ComponentProps<'input'>) {
  const id = useId();
  const { shell, rest } = split(props);
  return <FieldShell id={id} {...shell}><input {...rest} {...aria(id, shell)} className="input" /></FieldShell>;
}

export function TextAreaField(props: Shared & ComponentProps<'textarea'>) {
  const id = useId();
  const { shell, rest } = split(props);
  return <FieldShell id={id} {...shell}><textarea rows={4} {...rest} {...aria(id, shell)} className="input" /></FieldShell>;
}

export function SelectField({ options, placeholder, ...props }: Shared & ComponentProps<'select'> & { options: readonly (string | { value: string; label: string })[]; placeholder?: string }) {
  const id = useId();
  const { shell, rest } = split(props);
  return (
    <FieldShell id={id} {...shell}>
      <select {...rest} {...aria(id, shell)} className="input">
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => {
          const { value, label } = typeof o === 'string' ? { value: o, label: o } : o;
          return <option key={value} value={value}>{label}</option>;
        })}
      </select>
    </FieldShell>
  );
}

export const FormError = ({ children }: { children?: ReactNode }) =>
  children ? <p role="alert" className="rounded-md border border-danger/30 bg-danger/5 px-4 py-3 text-danger">{children}</p> : null;
