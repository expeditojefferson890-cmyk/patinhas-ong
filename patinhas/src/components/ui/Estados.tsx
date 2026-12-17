import { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { Button } from './Button'

export function LoadingState({ text = 'Carregando…', className }: { text?: string; className?: string }) {
  return (
    <div role="status" className={cn('flex flex-col items-center justify-center gap-3 py-16 text-ink-soft', className)}>
      <span
        className="h-8 w-8 animate-spin rounded-full border-4 border-brand-soft border-t-brand"
        aria-hidden="true"
      />
      <p className="text-sm">{text}</p>
    </div>
  )
}

export function ErrorState({
  message,
  onRetry,
  className,
}: {
  message: string
  onRetry?: () => void
  className?: string
}) {
  return (
    <div role="alert" className={cn('rounded-2xl border border-red-200 bg-red-50 p-6 text-center', className)}>
      <p className="mb-1 font-medium text-red-800">Não foi possível carregar</p>
      <p className="text-sm text-red-800/90">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          Tentar de novo
        </Button>
      )}
    </div>
  )
}

export function EmptyState({
  title,
  text,
  action,
  className,
}: {
  title: string
  text?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('rounded-2xl border border-dashed border-sand-dark bg-sand-card p-8 text-center', className)}>
      <p className="mb-2 text-4xl" aria-hidden="true">🐾</p>
      <p className="font-serif text-lg font-semibold text-brand">{title}</p>
      {text && <p className="mt-1 text-sm text-ink-soft">{text}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  )
}

const tonsAlerta = {
  erro: 'border-red-200 bg-red-50 text-red-800',
  sucesso: 'border-brand/30 bg-brand-soft text-brand',
  info: 'border-sand-dark bg-sand-card text-ink',
} as const

export function Alerta({
  tom = 'erro',
  children,
  className,
}: {
  tom?: keyof typeof tonsAlerta
  children: ReactNode
  className?: string
}) {
  return (
    <p
      role={tom === 'erro' ? 'alert' : 'status'}
      className={cn('rounded-xl border px-4 py-3 text-sm', tonsAlerta[tom], className)}
    >
      {children}
    </p>
  )
}
