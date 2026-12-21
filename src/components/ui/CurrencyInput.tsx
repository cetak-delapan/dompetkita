import { formatNumberInput, parseNumberInput } from '../../lib/format';

interface CurrencyInputProps {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  placeholder?: string;
  required?: boolean;
  helperText?: string;
}

export function CurrencyInput({
  id,
  label,
  value,
  onChange,
  placeholder = '0',
  required = false,
  helperText,
}: CurrencyInputProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
        {label}
        {required && <span className="ml-0.5 text-rose-700 dark:text-rose-400">*</span>}
      </label>
      <div className="relative flex items-center">
        <span className="pointer-events-none absolute left-3.5 text-sm font-semibold text-[var(--text-secondary)]">
          Rp
        </span>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          required={required}
          value={value > 0 ? formatNumberInput(value) : ''}
          placeholder={placeholder}
          onChange={(e) => onChange(parseNumberInput(e.target.value))}
          className="h-12 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] pl-11 pr-3.5 text-base font-semibold tabular-nums text-[var(--text-primary)] placeholder:font-normal placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25"
        />
      </div>
      {helperText && <p className="mt-1 text-xs text-[var(--text-secondary)]">{helperText}</p>}
    </div>
  );
}
