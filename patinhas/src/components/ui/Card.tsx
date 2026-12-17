import { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/cn'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  padded?: boolean
}

export function Card({ children, padded = true, className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-sand-line bg-sand-card shadow-soft',
        padded && 'p-6',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}
