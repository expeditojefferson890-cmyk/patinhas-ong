export function Progresso({ pct, grande }: { pct: number; grande?: boolean }) {
  return (
    <div
      className={`overflow-hidden rounded-full bg-sand-line ${grande ? 'h-3' : 'h-2'}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
    >
      <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
    </div>
  )
}

export function CapaCampanha({ url, titulo, className }: { url: string | null; titulo: string; className?: string }) {
  if (url) return <img src={url} alt={`Imagem da campanha ${titulo}`} loading="lazy" className={`object-cover ${className ?? ''}`} />
  return (
    <div className={`flex items-center justify-center bg-brand-soft text-5xl ${className ?? ''}`} aria-hidden="true">
      🐾
    </div>
  )
}
