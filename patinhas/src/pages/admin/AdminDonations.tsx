import { useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { StatusBadge } from '@/components/StatusBadge'
import { ComprovanteBotao } from '@/components/admin/ComprovanteBotao'
import { Dado } from '@/components/admin/Campos'
import { StatusPanel } from '@/components/admin/StatusPanel'
import { Alerta, Button, Card, EmptyState, ErrorState, LoadingState, Modal, Select, Table } from '@/components/ui'
import { useConsulta } from '@/hooks/useConsulta'
import { dados, um } from '@/lib/consultas'
import { formatBRL, formatDateTime } from '@/lib/format'
import { STATUS_DOACAO, opcoes } from '@/lib/labels'
import { supabase } from '@/lib/supabase'
import { usePagina } from '@/hooks/usePagina'

interface Doacao {
  id: string
  tipo: 'dinheiro' | 'produtos'
  valor: number | null
  descricao_produtos: string | null
  forma_pagamento: string
  nome_doador: string
  email_doador: string | null
  status: string
  observacoes: string | null
  comprovante_path: string | null
  campaign_id: string | null
  created_at: string
  campaigns: { titulo: string } | { titulo: string }[] | null
}

interface Dados {
  linhas: Doacao[]
  totalConfirmado: number
}

const AVISOS = {
  confirmada:
    'Ao confirmar, a doação passa a contar no total arrecadado e no progresso da campanha. Confirme só depois de conferir o comprovante.',
  recusada: 'Doações recusadas não entram nos totais.',
  cancelada: 'Doações canceladas não entram nos totais.',
}

const PARA_CONFERIR = ['informada', 'aguardando_confirmacao']

export default function AdminDonations() {
  usePagina('Painel — Doações', null, false)
  const [filtro, setFiltro] = useState('para_conferir')
  const [abertoId, setAbertoId] = useState<string | null>(null)

  const { data, loading, error, reload } = useConsulta<Dados>(async () => {
    const [lista, resumo] = await Promise.all([
      supabase.from('donations').select('*, campaigns(titulo)').order('created_at', { ascending: false }),
      supabase.from('admin_resumo_geral').select('total_arrecadado').maybeSingle(),
    ])
    const linhas = dados(lista) as Doacao[]
    const total = (dados(resumo) as { total_arrecadado: number } | null)?.total_arrecadado ?? 0
    return { linhas, totalConfirmado: Number(total) }
  }, [])

  const lista = (data?.linhas ?? []).filter((d) =>
    filtro === 'todos' ? true : filtro === 'para_conferir' ? PARA_CONFERIR.includes(d.status) : d.status === filtro,
  )
  const aberto = data?.linhas.find((d) => d.id === abertoId) ?? null

  return (
    <>
      <PageHeader
        title="Doações"
        description="Confira o comprovante antes de confirmar. Só doações confirmadas contam no arrecadado."
      />

      {data && (
        <Card className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="font-serif text-3xl font-semibold text-brand">{formatBRL(data.totalConfirmado)}</p>
            <p className="text-sm text-ink-soft">Arrecadado em dinheiro (somente doações confirmadas)</p>
          </div>
          <p className="text-sm text-ink-soft">
            {data.linhas.filter((d) => PARA_CONFERIR.includes(d.status)).length} aguardando conferência
          </p>
        </Card>
      )}

      <div className="mb-6 max-w-xs">
        <Select
          label="Filtrar"
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          options={[
            { value: 'para_conferir', label: 'Aguardando conferência' },
            { value: 'todos', label: 'Todas' },
            ...opcoes(STATUS_DOACAO),
          ]}
        />
      </div>

      {loading && !data && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && data.linhas.length === 0 && <EmptyState title="Nenhuma doação registrada ainda" />}
      {data && data.linhas.length > 0 && (
        <Table
          rows={lista}
          rowKey={(d) => d.id}
          emptyText="Nenhuma doação com esse filtro."
          columns={[
            { header: 'Doador(a)', cell: (d) => <span className="font-medium">{d.nome_doador}</span> },
            { header: 'Doação', cell: (d) => (d.tipo === 'dinheiro' ? formatBRL(Number(d.valor ?? 0)) : `Produtos: ${d.descricao_produtos ?? '—'}`) },
            { header: 'Destino', cell: (d) => um(d.campaigns)?.titulo ?? (d.campaign_id ? 'Campanha' : 'Geral') },
            { header: 'Data', cell: (d) => formatDateTime(d.created_at) },
            { header: 'Situação', cell: (d) => <StatusBadge status={d.status} /> },
            {
              header: 'Ações',
              cell: (d) => (
                <Button variant="secondary" size="sm" onClick={() => setAbertoId(d.id)}>
                  Conferir
                </Button>
              ),
            },
          ]}
        />
      )}

      <Modal
        open={aberto !== null}
        onClose={() => setAbertoId(null)}
        title={aberto ? `Doação de ${aberto.nome_doador}` : ''}
        size="xl"
      >
        {aberto && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <dl className="grid gap-3 sm:grid-cols-2">
                <Dado rotulo="Doador(a)">{aberto.nome_doador}</Dado>
                <Dado rotulo="E-mail">{aberto.email_doador}</Dado>
                <Dado rotulo="Tipo">{aberto.tipo === 'dinheiro' ? 'Dinheiro' : 'Produtos'}</Dado>
                <Dado rotulo="Forma">{aberto.forma_pagamento.toUpperCase()}</Dado>
                <Dado rotulo="Valor">{aberto.tipo === 'dinheiro' ? formatBRL(Number(aberto.valor ?? 0)) : null}</Dado>
                <Dado rotulo="Destino">{um(aberto.campaigns)?.titulo ?? (aberto.campaign_id ? 'Campanha' : 'Geral')}</Dado>
                <Dado rotulo="Registrada em">{formatDateTime(aberto.created_at)}</Dado>
              </dl>
              {aberto.tipo === 'produtos' && (
                <>
                  <dl>
                    <Dado rotulo="Produtos informados">{aberto.descricao_produtos}</Dado>
                  </dl>
                  <Alerta tom="info">Doações de produtos não entram no valor arrecadado em dinheiro.</Alerta>
                </>
              )}
              <dl>
                <Dado rotulo="Recado do doador">{aberto.observacoes}</Dado>
              </dl>
              <div>
                <p className="mb-2 text-xs uppercase tracking-wide text-ink-soft">Comprovante</p>
                <ComprovanteBotao caminho={aberto.comprovante_path} />
              </div>
            </div>

            <StatusPanel
              tabela="donations"
              registroId={aberto.id}
              statusAtual={aberto.status}
              opcoes={opcoes(STATUS_DOACAO)}
              avisos={AVISOS}
              onSalvo={reload}
            />
          </div>
        )}
      </Modal>
    </>
  )
}
