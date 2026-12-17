import { SelectHTMLAttributes, forwardRef, useId } from 'react'
import { cn } from '@/lib/cn'
import { fieldClass } from './Input'

export interface SelectOption {
  value: string
  label: string
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  hint?: string
  error?: string
  options: SelectOption[]
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, hint, error, options, className, id, ...props }, ref) => {
    const auto = useId()
    const fieldId = id ?? auto
    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={fieldId} className="block text-sm font-medium text-ink">
            {label}
          </label>
        )}
        <select ref={ref} id={fieldId} className={cn(fieldClass, 'pr-8', className)} {...props}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        {hint && !error && <p className="text-xs text-ink-soft">{hint}</p>}
        {error && <p className="text-xs text-red-700">{error}</p>}
      </div>
    )
  },
)
Select.displayName = 'Select'
