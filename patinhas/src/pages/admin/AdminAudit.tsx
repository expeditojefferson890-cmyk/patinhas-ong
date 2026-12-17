import { useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { Badge, Button, EmptyState, ErrorState, LoadingState, Select, Table } from '@/components/ui'
import { useConsulta } from '@/hooks/useConsulta'
import { dados } from '@/lib/consultas'
import { formatDateTime } from '@/lib/format'
import { TABELAS } from '@/lib/labels'
import { supabase } from '@/lib/supabase'
import { usePagina } from '@/hooks/usePagina'

type Valores = Record<string, unknown>

interface Registro {
  id: string
  admin_nome: string | null
  acao: 'inserir' | 'atualizar' | 'excluir'
  tabela: string
  registro_id: string | null
  valores_antes: Valores | null
  valores_depois: Valores | null
  created_at: string
}

interface Mudanca {
  campo: string
  de: unknown
  para: unknown
}

const IGNORAR = new Set(['updated_at', 'created_at'])
const LIMITE = 300

function formatar(v: unknown): string {
  if (v === null || v === undefined || v === '') return 'vazio'
  if (typeof v === 'boolean') return v ? 'sim' : 'não'
  const texto = typeof v === 'object' ? JSON.stringify(v) : String(v)
  return texto.length > 70 ? `${texto.slice(0, 70)}…` : texto
}

function campoBonito(campo: string): string {
  return campo.replace(/_/g, ' ')
}

function diferencas(r: Registro): Mudanca[] {
  const antes = r.valores_antes ?? {}
  const depois = r.valores_depois ?? {}
  const campos = new Set([...Object.keys(antes), ...Object.keys(depois)])
  const lista: Mudanca[] = []
  for (const campo of campos) {
    if (IGNORAR.has(campo)) continue
    if (JSON.stringify(antes[campo]) !== JSON.stringify(depois[campo])) {
      lista.push({ campo, de: antes[campo], para: depois[campo] })
    }
  }
  return lista
}

/** Um nome legível para o registro mexido (nome, título…). */
function identificar(r: Registro): string {
  const v = r.valores_depois ?? r.valores_antes ?? {}
  const nome = v.nome ?? v.titulo ?? v.nome_doador ?? v.nome_ong
  return typeof nome === 'string' && nome ? nome : (r.registro_id ?? '').slice(0, 8)
}

function Resumo({ r }: { r: Registro }) {
  if (r.acao === 'inserir') return <span>Criou <strong>{identificar(r)}</strong></span>
  if (r.acao === 'excluir') return <span>Excluiu <strong>{identificar(r)}</strong></span>
  const mud = diferencas(r)
  if (mud.length === 0) return <span>Salvou <strong>{identificar(r)}</strong> sem mudar valores</span>
  return (
    <span>
      <strong>{identificar(r)}</strong>:{' '}
      {mud.slice(0, 2).map((m, i) => (
        <span key={m.campo}>
          {i > 0 && '; '}
          {campoBonito(m.campo)} de “{formatar(m.de)}” para “{formatar(m.para)}”
        </span>
      ))}
      {mud.length > 2 && ` (+${mud.length - 2})`}
    </span>
  )
}

function Detalhe({ r }: { r: Registro }) {
  if (r.acao === 'atualizar') {
    const mud = diferencas(r)
    return (
      <ul className="space-y-1 text-xs">
        {mud.map((m) => (
          <li key={m.campo}>
            <span className="font-medium">{campoBonito(m.campo)}:</span> “{formatar(m.de)}” → “{formatar(m.para)}”
          </li>
        ))}
      </ul>
    )
  }
  const base = (r.acao === 'inserir' ? r.valores_depois : r.valores_antes) ?? {}
  return (
    <ul className="space-y-1 text-xs">
      {Object.entries(base)
        .filter(([k]) => !IGNORAR.has(k))
        .map(([k, v]) => (
          <li key={k}>
            <span className="font-medium">{campoBonito(k)}:</span> {formatar(v)}
          </li>
        ))}
    </ul>
  )
}

const TOM = { inserir: 'green', atualizar: 'blue', excluir: 'red' } as const
const ROTULO = { inserir: 'Criou', atualizar: 'Alterou', excluir: 'Excluiu' } as const

export default function AdminAudit() {
  usePagina('Painel — Auditoria', null, false)
  const [tabela, setTabela] = useState('todas')
  const [acao, setAcao] = useState('todas')
  const [expandido, setExpandido] = useState<string | null>(null)

  const { data, loading, error, reload } = useConsulta<Registro[]>(async () => {
    const r = await supabase.from('audit_log').select('*').order('created_at', { ascending: false }).limit(LIMITE)
    return dados(r) as Registro[]
  }, [])

  const lista = (data ?? []).filter((r) => (tabela === 'todas' || r.tabela === tabela) && (acao === 'todas' || r.acao === acao))

  return (
    <>
      <PageHeader
        title="Auditoria"
        description="Registro de tudo o que os administradores fazem no painel. Ninguém consegue editar ou apagar este registro."
        action={<Button variant="secondary" size="sm" onClick={reload}>Atualizar</Button>}
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <Select
          label="Onde"
          value={tabela}
          onChange={(e) => setTabela(e.target.value)}
          options={[{ value: 'todas', label: 'Todos os módulos' }, ...Object.entries(TABELAS).map(([value, label]) => ({ value, label }))]}
        />
        <Select
          label="Ação"
          value={acao}
          onChange={(e) => setAcao(e.target.value)}
          options={[
            { value: 'todas', label: 'Todas' },
            { value: 'inserir', label: 'Criações' },
            { value: 'atualizar', label: 'Alterações' },
            { value: 'excluir', label: 'Exclusões' },
          ]}
        />
      </div>

      {loading && !data && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && data.length === 0 && <EmptyState title="Nenhuma ação registrada ainda" text="As ações feitas no painel aparecem aqui." />}
      {data && data.length > 0 && (
        <>
          <Table
            rows={lista}
            rowKey={(r) => r.id}
            emptyText="Nenhum registro com esses filtros."
            columns={[
              { header: 'Quando', cell: (r) => <span className="whitespace-nowrap">{formatDateTime(r.created_at)}</span> },
              { header: 'Quem', cell: (r) => r.admin_nome ?? '—' },
              { header: 'Ação', cell: (r) => <Badge tone={TOM[r.acao]}>{ROTULO[r.acao]}</Badge> },
              { header: 'Onde', cell: (r) => TABELAS[r.tabela] ?? r.tabela },
              {
                header: 'O que mudou',
                cell: (r) => (
                  <div className="space-y-2">
                    <p className="text-sm"><Resumo r={r} /></p>
                    <button
                      type="button"
                      className="text-xs text-brand hover:underline"
                      aria-expanded={expandido === r.id}
                      onClick={() => setExpandido(expandido === r.id ? null : r.id)}
                    >
                      {expandido === r.id ? 'Ocultar detalhes' : 'Ver detalhes'}
                    </button>
                    {expandido === r.id && <Detalhe r={r} />}
                  </div>
                ),
              },
            ]}
          />
          {data.length >= LIMITE && (
            <p className="mt-3 text-center text-xs text-ink-soft">Mostrando as {LIMITE} ações mais recentes.</p>
          )}
        </>
      )}
    </>
  )
}
