import { PageHeader } from '@/components/PageHeader'
import { StatusBadge, rotuloStatus } from '@/components/StatusBadge'
import { Card, EmptyState, ButtonLink, ErrorState, LoadingState } from '@/components/ui'
import { useUsuarioLogado } from '@/contexts/AuthContext'
import { useConsulta } from '@/hooks/useConsulta'
import { dados, um } from '@/lib/consultas'
import { formatDateTime } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import { usePagina } from '@/hooks/usePagina'

interface Evento {
  status_novo: string
  created_at: string
}

interface Solicitacao {
  id: string
  status: string
  created_at: string
  // o animal pode vir nulo se ele foi despublicado depois do pedido
  animals: { nome: string } | { nome: string }[] | null
  adoption_request_history: Evento[] | null
}

export default function UserAdoptions() {
  usePagina('Minhas solicitações de adoção', null, false)
  const { user } = useUsuarioLogado()
  const uid = user.id

  const { data, loading, error, reload } = useConsulta<Solicitacao[]>(async () => {
    const r = await supabase
      .from('adoption_requests')
      .select('id, status, created_at, animals(nome), adoption_request_history(status_novo, created_at)')
      .eq('user_id', uid)
      .order('created_at', { ascending: false })
    return dados(r) as Solicitacao[]
  }, [uid])

  return (
    <>
      <PageHeader
        title="Minhas solicitações de adoção"
        description='"Aprovada" significa que a equipe aprovou o seu perfil. A adoção só termina quando aparecer "Adoção concluída".'
        action={
          <ButtonLink to="/animais" size="sm">
            Ver animais
          </ButtonLink>
        }
      />

      {loading && !data && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}

      {data && data.length === 0 && (
        <EmptyState
          title="Você ainda não enviou nenhuma solicitação"
          text="Quando encontrar um bichinho que combina com você, é só pedir a adoção pela página dele."
          action={<ButtonLink to="/animais">Conhecer os animais</ButtonLink>}
        />
      )}

      {data && data.length > 0 && (
        <div className="space-y-4">
          {data.map((s) => {
            const animal = um(s.animals)
            const historico = [...(s.adoption_request_history ?? [])].sort((a, b) =>
              a.created_at.localeCompare(b.created_at),
            )
            return (
              <Card key={s.id} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3>{animal?.nome ?? 'Animal indisponível'}</h3>
                    <p className="text-xs text-ink-soft">Enviada em {formatDateTime(s.created_at)}</p>
                  </div>
                  <StatusBadge status={s.status} />
                </div>

                {s.status === 'aprovada' && (
                  <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-ink">
                    Sua solicitação foi aprovada, mas a adoção ainda não foi concluída. A equipe vai combinar os
                    próximos passos com você.
                  </p>
                )}

                {historico.length > 0 && (
                  <details className="group">
                    <summary className="cursor-pointer text-sm font-medium text-brand">Ver histórico</summary>
                    <ol className="mt-3 space-y-2 border-l-2 border-brand-soft pl-4">
                      {historico.map((e, i) => (
                        <li key={`${e.created_at}-${i}`} className="text-sm">
                          <span className="font-medium text-ink">{rotuloStatus(e.status_novo)}</span>
                          <span className="block text-xs text-ink-soft">{formatDateTime(e.created_at)}</span>
                        </li>
                      ))}
                    </ol>
                  </details>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </>
  )
}
