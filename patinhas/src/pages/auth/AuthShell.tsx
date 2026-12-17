import { ReactNode } from 'react'
import { Card } from '@/components/ui'

export function AuthShell({
  titulo,
  descricao,
  children,
  rodape,
}: {
  titulo: string
  descricao?: string
  children: ReactNode
  rodape?: ReactNode
}) {
  return (
    <div className="container-page section flex justify-center">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <p className="mb-2 text-4xl" aria-hidden="true">🐾</p>
          <h1 className="!text-3xl sm:!text-4xl">{titulo}</h1>
          {descricao && <p className="mt-2 text-ink-soft">{descricao}</p>}
        </div>
        <Card>{children}</Card>
        {rodape && <div className="text-center text-sm text-ink-soft">{rodape}</div>}
      </div>
    </div>
  )
}
