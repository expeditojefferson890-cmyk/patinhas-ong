import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Button, ErrorState, LoadingState } from '@/components/ui'
import { useAuth } from '@/contexts/AuthContext'

function TelaCheia({ children }: { children: ReactNode }) {
  return <div className="flex min-h-screen items-center justify-center bg-sand p-6">{children}</div>
}

/** Exige login. Quem não está logado vai para /entrar e volta para onde estava depois. */
export function RequireAuth() {
  const { carregando, user, profile, erroPerfil, sair, recarregarPerfil } = useAuth()
  const location = useLocation()

  if (carregando) {
    return (
      <TelaCheia>
        <LoadingState text="Verificando seu acesso…" />
      </TelaCheia>
    )
  }

  if (!user) {
    return <Navigate to="/entrar" replace state={{ from: location.pathname + location.search }} />
  }

  if (erroPerfil || !profile) {
    return (
      <TelaCheia>
        <div className="w-full max-w-md space-y-4">
          <ErrorState message={erroPerfil ?? 'Não foi possível carregar o seu perfil.'} onRetry={recarregarPerfil} />
          <div className="text-center">
            <Button variant="ghost" size="sm" onClick={() => void sair()}>
              Sair da conta
            </Button>
          </div>
        </div>
      </TelaCheia>
    )
  }

  if (profile.status === 'suspenso') {
    return (
      <TelaCheia>
        <div className="w-full max-w-md space-y-4 rounded-3xl border border-sand-line bg-sand-card p-8 text-center shadow-soft">
          <h2>Conta suspensa</h2>
          <p className="text-ink-soft">
            O acesso a esta área está suspenso. Se você acha que isso foi um engano, fale com a equipe pela página de
            contato.
          </p>
          <Button variant="secondary" onClick={() => void sair()}>
            Sair da conta
          </Button>
        </div>
      </TelaCheia>
    )
  }

  return <Outlet />
}
