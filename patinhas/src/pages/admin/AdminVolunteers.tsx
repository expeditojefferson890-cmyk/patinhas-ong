import { useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { StatusBadge } from '@/components/StatusBadge'
import { Dado } from '@/components/admin/Campos'
import { StatusPanel } from '@/components/admin/StatusPanel'
import { Button, EmptyState, ErrorState, LoadingState, Modal, Select, Table } from '@/components/ui'
import { useConsulta } from '@/hooks/useConsulta'
import { dados } from '@/lib/consultas'
import { formatDateTime } from '@/lib/format'
import { STATUS_VOLUNTARIO, opcoes } from '@/lib/labels'
import { supabase } from '@/lib/supabase'
import { usePagina } from '@/hooks/usePagina'

interface Voluntario {
  id: string
  nome: string
  email: string
  telefone: string | null
  cidade: string | null
  area_interesse: string
  disponibilidade: string | null
  mensagem: string | null
  status: string
  created_at: string
}

export default function AdminVolunteers() {
  usePagina('Painel — Voluntários', null, false)
  const [filtro, setFiltro] = useState('todos')
  const [abertoId, setAbertoId] = useState<string | null>(null)

  const { data, loading, error, reload } = useConsulta<Voluntario[]>(async () => {
    const r = await supabase.from('volunteers').select('*').order('created_at', { ascending: false })
    return dados(r) as Voluntario[]
  }, [])

  const lista = (data ?? []).filter((v) => filtro === 'todos' || v.status === filtro)
  const aberto = data?.find((v) => v.id === abertoId) ?? null

  return (
    <>
      <PageHeader title="Voluntários" description="Quem se cadastrou para ajudar. Os contatos só aparecem para a equipe." />

      <div className="mb-6 max-w-xs">
        <Select
          label="Filtrar por situação"
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          options={[{ value: 'todos', label: 'Todos' }, ...opcoes(STATUS_VOLUNTARIO)]}
        />
      </div>

      {loading && !data && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && data.length === 0 && <EmptyState title="Nenhum voluntário cadastrado ainda" />}
      {data && data.length > 0 && (
        <Table
          rows={lista}
          rowKey={(v) => v.id}
          emptyText="Nenhum voluntário com essa situação."
          columns={[
            { header: 'Nome', cell: (v) => <span className="font-medium">{v.nome}</span> },
            { header: 'Área', cell: (v) => v.area_interesse },
            { header: 'Disponibilidade', cell: (v) => v.disponibilidade ?? '—' },
            { header: 'Data', cell: (v) => formatDateTime(v.created_at) },
            { header: 'Situação', cell: (v) => <StatusBadge status={v.status} /> },
            {
              header: 'Ações',
              cell: (v) => (
                <Button variant="secondary" size="sm" onClick={() => setAbertoId(v.id)}>
                  Abrir
                </Button>
              ),
            },
          ]}
        />
      )}

      <Modal open={aberto !== null} onClose={() => setAbertoId(null)} title={aberto ? `Voluntário: ${aberto.nome}` : ''} size="xl">
        {aberto && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <dl className="grid gap-3 sm:grid-cols-2">
                <Dado rotulo="Nome">{aberto.nome}</Dado>
                <Dado rotulo="E-mail">{aberto.email}</Dado>
                <Dado rotulo="Telefone">{aberto.telefone}</Dado>
                <Dado rotulo="Cidade">{aberto.cidade}</Dado>
                <Dado rotulo="Área de interesse">{aberto.area_interesse}</Dado>
                <Dado rotulo="Cadastrado em">{formatDateTime(aberto.created_at)}</Dado>
              </dl>
              <dl className="space-y-3">
                <Dado rotulo="Disponibilidade">{aberto.disponibilidade}</Dado>
                <Dado rotulo="Mensagem">{aberto.mensagem}</Dado>
              </dl>
            </div>
            <StatusPanel
              tabela="volunteers"
              registroId={aberto.id}
              statusAtual={aberto.status}
              opcoes={opcoes(STATUS_VOLUNTARIO)}
              onSalvo={reload}
            />
          </div>
        )}
      </Modal>
    </>
  )
}
