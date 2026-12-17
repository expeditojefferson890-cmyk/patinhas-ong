import { InputHTMLAttributes, TextareaHTMLAttributes, forwardRef, useId } from 'react'
import { cn } from '@/lib/cn'

export const fieldClass =
  'w-full rounded-xl border border-sand-dark bg-white px-4 py-2.5 text-sm text-ink placeholder:text-ink-soft/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:bg-sand'

interface FieldProps {
  label?: string
  hint?: string
  error?: string
}

function Wrapper({
  id,
  label,
  hint,
  error,
  children,
}: FieldProps & { id: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-ink">
          {label}
        </label>
      )}
      {children}
      {hint && !error && <p className="text-xs text-ink-soft">{hint}</p>}
      {error && <p className="text-xs text-red-700">{error}</p>}
    </div>
  )
}

export const Input = forwardRef<HTMLInputElement, FieldProps & InputHTMLAttributes<HTMLInputElement>>(
  ({ label, hint, error, className, id, ...props }, ref) => {
    const auto = useId()
    const fieldId = id ?? auto
    return (
      <Wrapper id={fieldId} label={label} hint={hint} error={error}>
        <input ref={ref} id={fieldId} className={cn(fieldClass, className)} {...props} />
      </Wrapper>
    )
  },
)
Input.displayName = 'Input'

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ label, hint, error, className, id, ...props }, ref) => {
  const auto = useId()
  const fieldId = id ?? auto
  return (
    <Wrapper id={fieldId} label={label} hint={hint} error={error}>
      <textarea ref={ref} id={fieldId} rows={4} className={cn(fieldClass, className)} {...props} />
    </Wrapper>
  )
})
Textarea.displayName = 'Textarea'
