import { useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { StatusBadge } from '@/components/StatusBadge'
import { ComprovanteBotao } from '@/components/admin/ComprovanteBotao'
import { Dado } from '@/components/admin/Campos'
import { StatusPanel } from '@/components/admin/StatusPanel'
import { Badge, Button, EmptyState, ErrorState, LoadingState, Modal, Select, Table } from '@/components/ui'
import { useConsulta } from '@/hooks/useConsulta'
import { dados, um } from '@/lib/consultas'
import { formatBRL, formatDateTime } from '@/lib/format'
import { FREQUENCIA, STATUS_APADRINHAMENTO, opcoes } from '@/lib/labels'
import { supabase } from '@/lib/supabase'
import { usePagina } from '@/hooks/usePagina'

interface Apadrinhamento {
  id: string
  tipo: string
  valor: number
  frequencia: string
  status: string
  observacoes: string | null
  comprovante_path: string | null
  cancelamento_solicitado_em: string | null
  created_at: string
  animals: { nome: string } | { nome: string }[] | null
  profiles: { nome: string; email: string | null } | { nome: string; email: string | null }[] | null
}

const AVISOS = {
  ativo: 'Confirme só depois de conferir o comprovante. Ao ativar, o apadrinhamento passa a contar na meta mensal do animal.',
  cancelado: 'Combine o cancelamento com o padrinho ou madrinha. Ele deixa de contar na meta mensal do animal.',
  pausado: 'Pausado não conta na meta mensal do animal.',
}

const ENCERRADOS = ['cancelado', 'encerrado']

export default function AdminSponsorships() {
  usePagina('Painel — Apadrinhamentos', null, false)
  const [filtro, setFiltro] = useState('todos')
  const [abertoId, setAbertoId] = useState<string | null>(null)

  const { data, loading, error, reload } = useConsulta<Apadrinhamento[]>(async () => {
    const r = await supabase
      .from('sponsorships')
      .select('*, animals(nome), profiles(nome, email)')
      .order('created_at', { ascending: false })
    return dados(r) as Apadrinhamento[]
  }, [])

  const lista = (data ?? []).filter((s) =>
    filtro === 'todos'
      ? true
      : filtro === 'cancelamento'
        ? !!s.cancelamento_solicitado_em && !ENCERRADOS.includes(s.status)
        : s.status === filtro,
  )
  const aberto = data?.find((s) => s.id === abertoId) ?? null
  const pessoa = aberto ? um(aberto.profiles) : null

  return (
    <>
      <PageHeader title="Apadrinhamentos" description="Confirme só depois de conferir o comprovante." />

      <div className="mb-6 max-w-xs">
        <Select
          label="Filtrar"
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          options={[
            { value: 'todos', label: 'Todos' },
            { value: 'cancelamento', label: 'Com pedido de cancelamento' },
            ...opcoes(STATUS_APADRINHAMENTO),
          ]}
        />
      </div>

      {loading && !data && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && data.length === 0 && <EmptyState title="Nenhum apadrinhamento registrado ainda" />}
      {data && data.length > 0 && (
        <Table
          rows={lista}
          rowKey={(s) => s.id}
          emptyText="Nenhum apadrinhamento com esse filtro."
          columns={[
            { header: 'Padrinho/madrinha', cell: (s) => <span className="font-medium">{um(s.profiles)?.nome ?? '—'}</span> },
            { header: 'Animal', cell: (s) => um(s.animals)?.nome ?? '—' },
            { header: 'Valor', cell: (s) => `${formatBRL(Number(s.valor))} · ${FREQUENCIA[s.frequencia as keyof typeof FREQUENCIA] ?? s.frequencia}` },
            { header: 'Data', cell: (s) => formatDateTime(s.created_at) },
            {
              header: 'Situação',
              cell: (s) => (
                <div className="flex flex-wrap gap-1">
                  <StatusBadge status={s.status} />
                  {s.cancelamento_solicitado_em && !ENCERRADOS.includes(s.status) && <Badge tone="amber">Cancelamento solicitado</Badge>}
                </div>
              ),
            },
            {
              header: 'Ações',
              cell: (s) => (
                <Button variant="secondary" size="sm" onClick={() => setAbertoId(s.id)}>
                  Abrir
                </Button>
              ),
            },
          ]}
        />
      )}

      <Modal
        open={aberto !== null}
        onClose={() => setAbertoId(null)}
        title={aberto ? `Apadrinhamento de ${um(aberto.animals)?.nome ?? 'animal'}` : ''}
        size="xl"
      >
        {aberto && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <dl className="grid gap-3 sm:grid-cols-2">
                <Dado rotulo="Padrinho/madrinha">{pessoa?.nome}</Dado>
                <Dado rotulo="E-mail">{pessoa?.email}</Dado>
                <Dado rotulo="Tipo">{aberto.tipo === 'mensal' ? 'Mensal' : 'Pontual'}</Dado>
                <Dado rotulo="Frequência">{FREQUENCIA[aberto.frequencia as keyof typeof FREQUENCIA] ?? aberto.frequencia}</Dado>
                <Dado rotulo="Valor">{formatBRL(Number(aberto.valor))}</Dado>
                <Dado rotulo="Registrado em">{formatDateTime(aberto.created_at)}</Dado>
              </dl>
              <dl>
                <Dado rotulo="Recado do padrinho">{aberto.observacoes}</Dado>
              </dl>
              {aberto.cancelamento_solicitado_em && !ENCERRADOS.includes(aberto.status) && (
                <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm">
                  O padrinho pediu o cancelamento em {formatDateTime(aberto.cancelamento_solicitado_em)}. Para
                  cancelar, mude a situação para &quot;Cancelado&quot;.
                </p>
              )}
              <div>
                <p className="mb-2 text-xs uppercase tracking-wide text-ink-soft">Comprovante</p>
                <ComprovanteBotao caminho={aberto.comprovante_path} />
              </div>
            </div>

            <StatusPanel
              tabela="sponsorships"
              registroId={aberto.id}
              statusAtual={aberto.status}
              opcoes={opcoes(STATUS_APADRINHAMENTO)}
              avisos={AVISOS}
              onSalvo={reload}
            />
          </div>
        )}
      </Modal>
    </>
  )
}
