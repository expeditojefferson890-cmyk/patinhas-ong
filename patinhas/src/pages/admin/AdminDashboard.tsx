import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { KpiChartCard } from '@/components/admin/KpiChartCard'
import type { MetricaKpi, PontoKpi } from '@/components/admin/KpiChartCard'
import { StatusBadge } from '@/components/StatusBadge'
import { Card, ErrorState, LoadingState } from '@/components/ui'
import { useConsulta } from '@/hooks/useConsulta'
import { dados, um } from '@/lib/consultas'
import { formatBRL, formatDateLocal } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import { usePagina } from '@/hooks/usePagina'

interface Resumo {
  total_animais: number
  animais_disponiveis: number
  adocoes_abertas: number
  apadrinhamentos_ativos: number
  doacoes_para_conferir: number
  total_arrecadado: number
  campanhas_ativas: number
}

interface RecenteAdocao {
  id: string
  nome: string
  status: string
  created_at: string
  animals: { nome: string } | { nome: string }[] | null
}

interface RecenteDoacao {
  id: string
  nome_doador: string
  tipo: string
  valor: number | null
  status: string
  created_at: string
}

interface RecenteApadrinhamento {
  id: string
  valor: number
  status: string
  created_at: string
  animals: { nome: string } | { nome: string }[] | null
  profiles: { nome: string } | { nome: string }[] | null
}

interface Painel {
  resumo: Resumo | null
  adocoes: RecenteAdocao[]
  doacoes: RecenteDoacao[]
  apadrinhamentos: RecenteApadrinhamento[]
}

/** Gráficos do dashboard: dados das views admin_kpi_*_diario (supabase/views_dashboard.sql). */
function GraficosKpi() {
  const { data, loading, error, reload } = useConsulta<MetricaKpi[]>(async () => {
    const [dinheiro, alimentos, animais] = await Promise.all([
      supabase.from('admin_kpi_dinheiro_diario').select('dia, valor').order('dia'),
      supabase.from('admin_kpi_alimentos_diario').select('dia, quantidade').order('dia'),
      supabase.from('admin_kpi_animais_diario').select('dia, resgates, adocoes').order('dia'),
    ])
    const pontos = (r: unknown, campos: string[]): PontoKpi[] =>
      (dados(r as { data: unknown; error: unknown }) as Record<string, unknown>[]).map((l) => {
        const p: PontoKpi = { dia: String(l.dia) }
        for (const c of campos) p[c] = Number(l[c]) || 0
        return p
      })
    return [
      {
        id: 'dinheiro',
        rotulo: 'Dinheiro',
        unidade: 'moeda',
        series: [{ chave: 'valor', rotulo: 'Doações em dinheiro confirmadas', cor: '#4ade80' }],
        pontos: pontos(dinheiro, ['valor']),
      },
      {
        id: 'animais',
        rotulo: 'Animais',
        unidade: 'numero',
        series: [
          { chave: 'resgates', rotulo: 'Resgates (entradas)', cor: '#38bdf8' },
          { chave: 'adocoes', rotulo: 'Adoções concluídas (saídas)', cor: '#f9a8d4' },
        ],
        pontos: pontos(animais, ['resgates', 'adocoes']),
      },
      {
        id: 'alimentos',
        rotulo: 'Alimentos',
        unidade: 'numero',
        series: [{ chave: 'quantidade', rotulo: 'Doações de produtos confirmadas', cor: '#fbbf24' }],
        pontos: pontos(alimentos, ['quantidade']),
      },
    ]
  }, [])

  if (loading && !data) return <LoadingState text="Carregando gráficos…" />
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (!data || data.some((m) => m.pontos.length === 0)) {
    return <ErrorState message="Os gráficos não receberam dados. Confirme que você é administrador e que o arquivo views_dashboard.sql foi executado." onRetry={reload} />
  }
  return <KpiChartCard metricas={data} metricaInicial="dinheiro" periodoInicial={30} />
}

function ListaRecente({ titulo, to, vazio, children }: { titulo: string; to: string; vazio: boolean; children: ReactNode }) {
  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="!text-lg">{titulo}</h3>
        <Link to={to} className="text-sm text-brand hover:underline">
          Ver todas
        </Link>
      </div>
      {vazio ? <p className="text-sm text-ink-soft">Nada por aqui ainda.</p> : <ul className="space-y-3">{children}</ul>}
    </Card>
  )
}

export default function AdminDashboard() {
  usePagina('Painel — Dashboard', null, false)
  const { data, loading, error, reload } = useConsulta<Painel>(async () => {
    const [resumo, adocoes, doacoes, apadrinhamentos] = await Promise.all([
      supabase.from('admin_resumo_geral').select('*').maybeSingle(),
      supabase.from('adoption_requests').select('id, nome, status, created_at, animals(nome)').order('created_at', { ascending: false }).limit(5),
      supabase.from('donations').select('id, nome_doador, tipo, valor, status, created_at').order('created_at', { ascending: false }).limit(5),
      supabase.from('sponsorships').select('id, valor, status, created_at, animals(nome), profiles(nome)').order('created_at', { ascending: false }).limit(5),
    ])
    return {
      resumo: dados(resumo) as Resumo | null,
      adocoes: dados(adocoes) as RecenteAdocao[],
      doacoes: dados(doacoes) as RecenteDoacao[],
      apadrinhamentos: dados(apadrinhamentos) as RecenteApadrinhamento[],
    }
  }, [])

  const r = data?.resumo

  const cartoes = r
    ? [
        { rotulo: 'Animais', valor: String(r.total_animais), detalhe: `${r.animais_disponiveis} disponíveis`, to: '/admin/animais' },
        { rotulo: 'Solicitações de adoção abertas', valor: String(r.adocoes_abertas), detalhe: 'Ainda sem conclusão', to: '/admin/adocoes' },
        { rotulo: 'Apadrinhamentos ativos', valor: String(r.apadrinhamentos_ativos), detalhe: 'Confirmados pela equipe', to: '/admin/apadrinhamentos' },
        { rotulo: 'Doações aguardando conferência', valor: String(r.doacoes_para_conferir), detalhe: 'Precisam do seu olhar', to: '/admin/doacoes' },
        { rotulo: 'Arrecadado (confirmado)', valor: formatBRL(Number(r.total_arrecadado)), detalhe: 'Só doações confirmadas', to: '/admin/doacoes' },
        { rotulo: 'Campanhas ativas', valor: String(r.campanhas_ativas), detalhe: 'Em andamento', to: '/admin/campanhas' },
      ]
    : []

  return (
    <>
      <PageHeader title="Dashboard" description="Resumo do que precisa de atenção da equipe." />

      {loading && !data && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}

      {data && !data.resumo && (
        <ErrorState message="Não foi possível calcular os totais. Confira se o schema.sql mais recente foi executado no Supabase." onRetry={reload} />
      )}

      {data && (
        <div className="space-y-8">
          {cartoes.length > 0 && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {cartoes.map((c) => (
                <Link key={c.rotulo} to={c.to}>
                  <Card className="h-full transition hover:-translate-y-1">
                    <p className="font-serif text-3xl font-semibold text-brand">{c.valor}</p>
                    <p className="text-sm font-medium text-ink">{c.rotulo}</p>
                    <p className="text-xs text-ink-soft">{c.detalhe}</p>
                  </Card>
                </Link>
              ))}
            </div>
          )}

          <GraficosKpi />

          <div className="grid gap-5 lg:grid-cols-3">
            <ListaRecente titulo="Últimas solicitações de adoção" to="/admin/adocoes" vazio={data.adocoes.length === 0}>
              {data.adocoes.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{a.nome}</span>
                    <span className="block truncate text-xs text-ink-soft">
                      {um(a.animals)?.nome ?? '—'} · {formatDateLocal(a.created_at)}
                    </span>
                  </span>
                  <StatusBadge status={a.status} />
                </li>
              ))}
            </ListaRecente>

            <ListaRecente titulo="Últimas doações" to="/admin/doacoes" vazio={data.doacoes.length === 0}>
              {data.doacoes.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{d.nome_doador}</span>
                    <span className="block truncate text-xs text-ink-soft">
                      {d.tipo === 'dinheiro' ? formatBRL(Number(d.valor ?? 0)) : 'Produtos'} · {formatDateLocal(d.created_at)}
                    </span>
                  </span>
                  <StatusBadge status={d.status} />
                </li>
              ))}
            </ListaRecente>

            <ListaRecente titulo="Últimos apadrinhamentos" to="/admin/apadrinhamentos" vazio={data.apadrinhamentos.length === 0}>
              {data.apadrinhamentos.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{um(s.profiles)?.nome ?? '—'}</span>
                    <span className="block truncate text-xs text-ink-soft">
                      {um(s.animals)?.nome ?? '—'} · {formatBRL(Number(s.valor))}
                    </span>
                  </span>
                  <StatusBadge status={s.status} />
                </li>
              ))}
            </ListaRecente>
          </div>
        </div>
      )}
    </>
  )
}
