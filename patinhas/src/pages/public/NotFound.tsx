import { ButtonLink } from '@/components/ui'
import { usePagina } from '@/hooks/usePagina'

export default function NotFound() {
  usePagina('Página não encontrada', 'Esta página não existe.', false)
  return (
    <div className="container-page section text-center">
      <p className="mb-4 text-6xl" aria-hidden="true">🐾</p>
      <h1 className="mb-3">Página não encontrada</h1>
      <p className="mb-6 text-ink-soft">Parece que esse caminho não leva a nenhum bichinho.</p>
      <ButtonLink to="/">Voltar ao início</ButtonLink>
    </div>
  )
}
