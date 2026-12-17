import { Link, useParams } from 'react-router-dom'
import { CapaCampanha, Progresso } from '@/components/publico/Progresso'
import { Alerta, Badge, ButtonLink, Card, ErrorState, LoadingState } from '@/components/ui'
import { usePagina } from '@/hooks/usePagina'
import { useConsulta } from '@/hooks/useConsulta'
import { dados } from '@/lib/consultas'
import { formatBRL, formatDate } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import { UUID_OK } from '@/lib/validar'
import type { CampanhaPublica } from '@/types/publico'

function Bloco({ titulo, texto }: { titulo: string; texto: string | null }) {
  if (!texto) return null
  return (
    <section>
      <h3 className="mb-1">{titulo}</h3>
      <p className="whitespace-pre-line text-ink-soft">{texto}</p>
    </section>
  )
}

export default function CampaignDetail() {
  const { id = '' } = useParams()
  const { data, loading, error, reload } = useConsulta<CampanhaPublica | null>(async () => {
    if (!UUID_OK.test(id)) return null
    const r = await supabase.from('campanhas_resumo').select('*').eq('id', id).in('status', ['ativa', 'encerrada']).maybeSingle()
    return dados(r) as CampanhaPublica | null
  }, [id])

  usePagina(data?.titulo ?? 'Campanha', data?.descricao ?? null)

  if (loading && !data) return <LoadingState className="py-32" />
  if (error) return <div className="container-page section"><ErrorState message={error} onRetry={reload} /></div>
  if (!data) {
    return (
      <div className="container-page section text-center">
        <h2 className="mb-4">Campanha não encontrada</h2>
        <ButtonLink to="/campanhas">Ver campanhas</ButtonLink>
      </div>
    )
  }

  const c = data
  const itens = c.itens_necessarios ?? []
  const atualizacoes = [...(c.atualizacoes ?? [])].filter((a) => a.texto).sort((a, b) => (b.data ?? '').localeCompare(a.data ?? ''))

  return (
    <div className="container-page section max-w-3xl">
      <Link to="/campanhas" className="mb-6 inline-block text-sm text-brand hover:underline">← Voltar para as campanhas</Link>
      <Card padded={false} className="overflow-hidden">
        <CapaCampanha url={c.imagem_url} titulo={c.titulo} className="h-56 w-full" />
        <div className="space-y-6 p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-3">
            <h1>{c.titulo}</h1>
            {c.status === 'encerrada' && <Badge tone="gray">Encerrada</Badge>}
            {c.categoria && <Badge tone="green">{c.categoria}</Badge>}
          </div>
          {c.descricao && <p className="whitespace-pre-line text-lg text-ink-soft">{c.descricao}</p>}

          {Number(c.meta_financeira) > 0 && (
            <div>
              <Progresso pct={c.progresso_percentual} grande />
              <p className="mt-2 text-sm">
                <strong>{formatBRL(Number(c.arrecadado))}</strong> confirmados de {formatBRL(Number(c.meta_financeira))} ({c.progresso_percentual}%)
                {c.fim ? <> · até {formatDate(c.fim)}</> : null}
              </p>
              <p className="mt-1 text-xs text-ink-soft">Só entram nesse valor as doações conferidas e confirmadas pela equipe.</p>
            </div>
          )}

          <Bloco titulo="Objetivo" texto={c.objetivo} />

          {itens.length > 0 && (
            <section>
              <h3 className="mb-1">Itens necessários</h3>
              <ul className="list-disc space-y-1 pl-5 text-ink-soft">{itens.map((i, n) => <li key={`${n}-${i}`}>{i}</li>)}</ul>
              {c.meta_produtos ? <p className="mt-1 text-xs text-ink-soft">Meta de produtos: {c.meta_produtos}</p> : null}
            </section>
          )}
          <Bloco titulo="Como entregar produtos" texto={c.informacoes_entrega} />

          {atualizacoes.length > 0 && (
            <section>
              <h3 className="mb-2">Atualizações</h3>
              <ul className="space-y-3">
                {atualizacoes.map((a, n) => (
                  <li key={n} className="rounded-xl border border-sand-line bg-white/60 p-3 text-sm">
                    {a.data && <p className="text-xs text-ink-soft">{formatDate(a.data)}</p>}
                    <p className="whitespace-pre-line">{a.texto}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <Bloco titulo="Prestação de contas" texto={c.prestacao_contas} />

          {c.status === 'ativa' ? (
            <ButtonLink to={`/doacoes?campanha=${c.id}`} size="lg">Quero contribuir</ButtonLink>
          ) : (
            <Alerta tom="info">Esta campanha foi encerrada. Obrigada a todos que ajudaram!</Alerta>
          )}
        </div>
      </Card>
    </div>
  )
}
