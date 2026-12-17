import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  description?: string
  eyebrow?: string
  action?: ReactNode
  children?: ReactNode
}

export function PageHeader({ title, description, eyebrow, action, children }: PageHeaderProps) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-2">
        {eyebrow && (
          <span className="block text-xs font-bold tracking-widest text-emerald-400 uppercase">
            {eyebrow}
          </span>
        )}
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{title}</h1>
        {description && <p className="max-w-2xl text-sm text-stone-400 sm:text-base">{description}</p>}
      </div>
      {(action || children) && <div className="flex shrink-0 items-center gap-3">{action || children}</div>}
    </div>
  )
}
