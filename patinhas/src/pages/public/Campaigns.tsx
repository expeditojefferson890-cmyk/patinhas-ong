import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { CapaCampanha, Progresso } from '@/components/publico/Progresso'
import { Badge, Card, EmptyState, ErrorState, LoadingState } from '@/components/ui'
import { useConsulta } from '@/hooks/useConsulta'
import { dados } from '@/lib/consultas'
import { formatBRL, formatDate } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import type { CampanhaPublica } from '@/types/publico'
import { usePagina } from '@/hooks/usePagina'

export default function Campaigns() {
  usePagina('Campanhas', 'Campanhas de arrecadação da Patinhas. O progresso considera só doações confirmadas pela equipe.')
  // A view só devolve campanhas ativas e encerradas; o arrecadado soma SÓ doações confirmadas.
  const { data, loading, error, reload } = useConsulta<CampanhaPublica[]>(async () => {
    const r = await supabase.from('campanhas_resumo').select('*').in('status', ['ativa', 'encerrada']).order('created_at', { ascending: false })
    const lista = dados(r) as CampanhaPublica[]
    return [...lista].sort((a, b) => Number(b.status === 'ativa') - Number(a.status === 'ativa'))
  }, [])

  return (
    <div className="container-page section">
      <PageHeader title="Campanhas" description="O valor arrecadado considera apenas doações já confirmadas pela nossa equipe." />
      {loading && !data && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && data.length === 0 && <EmptyState title="Nenhuma campanha por enquanto" text="Quando a equipe abrir uma nova campanha, ela aparece aqui." />}
      {data && data.length > 0 && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {data.map((c) => (
            <Link key={c.id} to={`/campanhas/${c.id}`}>
              <Card padded={false} className="h-full overflow-hidden transition hover:-translate-y-1">
                <CapaCampanha url={c.imagem_url} titulo={c.titulo} className="h-40 w-full" />
                <div className="space-y-3 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h3>{c.titulo}</h3>
                    {c.status === 'encerrada' && <Badge tone="gray">Encerrada</Badge>}
                  </div>
                  {c.descricao && <p className="line-clamp-3 text-sm text-ink-soft">{c.descricao}</p>}
                  {Number(c.meta_financeira) > 0 && (
                    <>
                      <Progresso pct={c.progresso_percentual} />
                      <p className="text-sm">
                        <strong>{formatBRL(Number(c.arrecadado))}</strong> confirmados de {formatBRL(Number(c.meta_financeira))} ({c.progresso_percentual}%)
                      </p>
                    </>
                  )}
                  {c.fim && <p className="text-xs text-ink-soft">Até {formatDate(c.fim)}</p>}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
