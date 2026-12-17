import { ReactNode } from 'react'

export function Caixa({
  rotulo,
  checked,
  onChange,
  ajuda,
}: {
  rotulo: string
  checked: boolean
  onChange: (v: boolean) => void
  ajuda?: ReactNode
}) {
  return (
    <label className="flex items-start gap-3 text-sm">
      <input
        type="checkbox"
        className="mt-0.5 h-4 w-4 rounded border-sand-dark accent-brand"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>
        <span className="font-medium text-ink">{rotulo}</span>
        {ajuda && <span className="block text-xs text-ink-soft">{ajuda}</span>}
      </span>
    </label>
  )
}

/** Dado (rótulo + valor) para as telas de detalhes. */
export function Dado({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-ink-soft">{rotulo}</dt>
      <dd className="mt-0.5 whitespace-pre-line text-sm text-ink">{children || '—'}</dd>
    </div>
  )
}
