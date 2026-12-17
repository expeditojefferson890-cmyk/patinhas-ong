import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { ButtonLink, ErrorState, LoadingState } from '@/components/ui'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'

type Estado = 'verificando' | 'admin' | 'negado' | 'erro'

/**
 * Exige papel admin. A decisão vem do BANCO (função is_admin(), que consulta a
 * tabela profiles) e não de algo guardado no navegador. Use dentro de <RequireAuth>.
 * Mesmo que alguém burlasse esta tela, os dados do painel continuam protegidos
 * pelas políticas de RLS no banco.
 */
export function RequireAdmin() {
  const { user } = useAuth()
  const [estado, setEstado] = useState<Estado>('verificando')
  const [tentativa, setTentativa] = useState(0)

  useEffect(() => {
    let ativo = true
    setEstado('verificando')
    ;(async () => {
      try {
        const { data, error } = await supabase.rpc('is_admin')
        if (!ativo) return
        if (error) setEstado('erro')
        else setEstado(data === true ? 'admin' : 'negado')
      } catch {
        if (ativo) setEstado('erro')
      }
    })()
    return () => {
      ativo = false
    }
  }, [user?.id, tentativa])

  if (estado === 'verificando') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-sand p-6">
        <LoadingState text="Verificando permissão…" />
      </div>
    )
  }

  if (estado === 'erro') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-sand p-6">
        <div className="w-full max-w-md">
          <ErrorState
            message="Não foi possível confirmar sua permissão agora."
            onRetry={() => setTentativa((t) => t + 1)}
          />
        </div>
      </div>
    )
  }

  if (estado === 'negado') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-sand p-6">
        <div className="w-full max-w-md space-y-4 rounded-3xl border border-sand-line bg-sand-card p-8 text-center shadow-soft">
          <h2>Acesso restrito</h2>
          <p className="text-ink-soft">Esta área é só para a equipe da Patinhas.</p>
          <div className="flex justify-center gap-3">
            <ButtonLink to="/minha-area">Ir para minha área</ButtonLink>
            <ButtonLink to="/" variant="secondary">
              Voltar ao site
            </ButtonLink>
          </div>
        </div>
      </div>
    )
  }

  return <Outlet />
}
