import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { Badge, Card, ErrorState, LoadingState } from '@/components/ui'
import { useUsuarioLogado } from '@/contexts/AuthContext'
import { useConsulta } from '@/hooks/useConsulta'
import { ehLinkInterno } from '@/lib/rotas'
import { formatDateTime } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import type { Notificacao } from '@/types/db'
import { usePagina } from '@/hooks/usePagina'

interface Resumo {
  adocoes: number
  apadrinhamentosAtivos: number
  doacoes: number
  naoLidas: number
  ultimas: Notificacao[]
}

export default function UserOverview() {
  usePagina('Minha área', null, false)
  const { user, profile } = useUsuarioLogado()
  const uid = user.id

  const { data, loading, error, reload } = useConsulta<Resumo>(async () => {
    // Todas as consultas filtram por user_id: um admin também pode abrir esta área,
    // e as regras do banco deixam o admin ler tudo.
    const respostas = await Promise.all([
      supabase.from('adoption_requests').select('id', { count: 'exact', head: true }).eq('user_id', uid),
      supabase.from('sponsorships').select('id', { count: 'exact', head: true }).eq('user_id', uid).eq('status', 'ativo'),
      supabase.from('donations').select('id', { count: 'exact', head: true }).eq('user_id', uid),
      supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', uid).eq('lida', false),
      supabase
        .from('notifications')
        .select('id, titulo, mensagem, link, lida, created_at')
        .eq('user_id', uid)
        .order('created_at', { ascending: false })
        .limit(5),
    ])
    for (const r of respostas) if (r.error) throw r.error
    return {
      adocoes: respostas[0].count ?? 0,
      apadrinhamentosAtivos: respostas[1].count ?? 0,
      doacoes: respostas[2].count ?? 0,
      naoLidas: respostas[3].count ?? 0,
      ultimas: (respostas[4].data ?? []) as Notificacao[],
    }
  }, [uid])

  const primeiroNome = profile.nome.split(' ')[0]

  return (
    <>
      <PageHeader title={`Olá, ${primeiroNome}!`} description="Veja o que está acontecendo com suas ações na Patinhas." />

      {loading && !data && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}

      {data && (
        <div className="space-y-8">
          <div className="grid gap-5 sm:grid-cols-2">
            {[
              { rotulo: 'Solicitações de adoção', valor: data.adocoes, to: '/minha-area/adocoes' },
              { rotulo: 'Apadrinhamentos ativos', valor: data.apadrinhamentosAtivos, to: '/minha-area/apadrinhamentos' },
              { rotulo: 'Doações registradas', valor: data.doacoes, to: '/minha-area/doacoes' },
              { rotulo: 'Notificações novas', valor: data.naoLidas, to: '/minha-area/notificacoes' },
            ].map((c) => (
              <Link key={c.rotulo} to={c.to}>
                <Card className="transition hover:-translate-y-1">
                  <p className="font-serif text-4xl font-semibold text-brand">{c.valor}</p>
                  <p className="text-sm text-ink-soft">{c.rotulo}</p>
                </Card>
              </Link>
            ))}
          </div>

          <section aria-labelledby="ultimas-atualizacoes">
            <div className="mb-3 flex items-center justify-between">
              <h3 id="ultimas-atualizacoes">Últimas atualizações</h3>
              <Link to="/minha-area/notificacoes" className="text-sm text-brand hover:underline">
                Ver todas
              </Link>
            </div>
            {data.ultimas.length === 0 ? (
              <Card className="text-center text-sm text-ink-soft">
                Ainda não há atualizações. Quando você pedir uma adoção, apadrinhar ou registrar uma doação, os avisos
                aparecem aqui.
              </Card>
            ) : (
              <div className="space-y-3">
                {data.ultimas.map((n) => (
                  <Card key={n.id} className="flex items-start justify-between gap-4 !p-4">
                    <div>
                      <p className="text-sm font-medium text-ink">{n.titulo}</p>
                      <p className="text-sm text-ink-soft">{n.mensagem}</p>
                      <p className="mt-1 text-xs text-ink-soft">{formatDateTime(n.created_at)}</p>
                      {ehLinkInterno(n.link) && (
                        <Link to={n.link} className="mt-1 inline-block text-xs text-brand hover:underline">
                          Ver detalhes
                        </Link>
                      )}
                    </div>
                    {!n.lida && <Badge tone="amber">Nova</Badge>}
                  </Card>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </>
  )
}
