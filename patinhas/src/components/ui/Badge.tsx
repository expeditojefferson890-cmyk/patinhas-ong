import { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type BadgeTone = 'green' | 'amber' | 'red' | 'blue' | 'gray'

const tones: Record<BadgeTone, string> = {
  green: 'bg-brand-soft text-brand',
  amber: 'bg-accent-soft text-accent-dark',
  red: 'bg-red-100 text-red-800',
  blue: 'bg-sky-100 text-sky-800',
  gray: 'bg-sand-line text-ink-soft',
}

export function Badge({
  tone = 'gray',
  children,
  className,
}: {
  tone?: BadgeTone
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-3 py-0.5 text-xs font-medium',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
