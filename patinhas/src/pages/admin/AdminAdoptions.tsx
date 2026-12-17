import { useState } from 'react'
import { Download } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { StatusBadge, rotuloStatus } from '@/components/StatusBadge'
import { Dado } from '@/components/admin/Campos'
import { StatusPanel } from '@/components/admin/StatusPanel'
import { Button, EmptyState, ErrorState, LoadingState, Modal, Select, Table } from '@/components/ui'
import { useConsulta } from '@/hooks/useConsulta'
import { dados, um } from '@/lib/consultas'
import { exportarParaExcel } from '@/lib/exportarExcel'
import { formatDateTime } from '@/lib/format'
import { RESIDENCIA, STATUS_ADOCAO, opcoes } from '@/lib/labels'
import { supabase } from '@/lib/supabase'
import { usePagina } from '@/hooks/usePagina'

interface Solicitacao {
  id: string
  nome: string
  email: string
  telefone: string
  idade: number
  cidade: string
  tipo_residencia: string
  espaco_externo: boolean
  outros_animais: string | null
  experiencia: string | null
  motivo: string
  disponibilidade: string | null
  aceite_termo: boolean
  status: string
  created_at: string
  animals: { nome: string } | { nome: string }[] | null
}

interface Evento {
  status_anterior: string | null
  status_novo: string
  created_at: string
}

const AVISOS = {
  aprovada:
    'Aprovar NÃO conclui a adoção. Só marque "Adoção concluída" depois da entrega do animal e da assinatura do termo.',
  adocao_concluida:
    'Confirme que o animal já foi entregue. Depois, marque o animal como "Adotado" na tela Animais (isso não é automático).',
  nao_aprovada: 'O interessado receberá um aviso de que a situação mudou.',
}

function Detalhes({ s, onSalvo }: { s: Solicitacao; onSalvo: () => void }) {
  const historico = useConsulta<Evento[]>(async () => {
    const r = await supabase
      .from('adoption_request_history')
      .select('status_anterior, status_novo, created_at')
      .eq('request_id', s.id)
      .order('created_at', { ascending: true })
    return dados(r) as Evento[]
  }, [s.id, s.status])

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-5">
        <section>
          <h4 className="mb-3 !text-lg">Dados do interessado</h4>
          <dl className="grid gap-3 sm:grid-cols-2">
            <Dado rotulo="Nome">{s.nome}</Dado>
            <Dado rotulo="Idade">{s.idade} anos</Dado>
            <Dado rotulo="E-mail">{s.email}</Dado>
            <Dado rotulo="Telefone">{s.telefone}</Dado>
            <Dado rotulo="Cidade">{s.cidade}</Dado>
            <Dado rotulo="Residência">{RESIDENCIA[s.tipo_residencia as keyof typeof RESIDENCIA] ?? s.tipo_residencia}</Dado>
            <Dado rotulo="Espaço externo">{s.espaco_externo ? 'Sim' : 'Não'}</Dado>
            <Dado rotulo="Aceitou o termo">{s.aceite_termo ? 'Sim' : 'Não'}</Dado>
          </dl>
          <dl className="mt-3 space-y-3">
            <Dado rotulo="Outros animais">{s.outros_animais}</Dado>
            <Dado rotulo="Experiência com animais">{s.experiencia}</Dado>
            <Dado rotulo="Motivo da adoção">{s.motivo}</Dado>
            <Dado rotulo="Disponibilidade">{s.disponibilidade}</Dado>
          </dl>
        </section>

        <section>
          <h4 className="mb-3 !text-lg">Histórico de situações</h4>
          {historico.loading && !historico.data && <LoadingState className="py-4" />}
          {historico.error && <ErrorState message={historico.error} onRetry={historico.reload} />}
          {historico.data && (
            <ol className="space-y-2 border-l-2 border-brand-soft pl-4">
              {historico.data.map((e, i) => (
                <li key={`${e.created_at}-${i}`} className="text-sm">
                  <span className="font-medium">{rotuloStatus(e.status_novo)}</span>
                  <span className="block text-xs text-ink-soft">{formatDateTime(e.created_at)}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <StatusPanel
        tabela="adoption_requests"
        registroId={s.id}
        statusAtual={s.status}
        opcoes={opcoes(STATUS_ADOCAO)}
        avisos={AVISOS}
        onSalvo={onSalvo}
      />
    </div>
  )
}

export default function AdminAdoptions() {
  usePagina('Painel — Solicitações de adoção', null, false)
  const [filtro, setFiltro] = useState('todos')
  const [abertoId, setAbertoId] = useState<string | null>(null)

  const { data, loading, error, reload } = useConsulta<Solicitacao[]>(async () => {
    const r = await supabase.from('adoption_requests').select('*, animals(nome)').order('created_at', { ascending: false })
    return dados(r) as Solicitacao[]
  }, [])

  const lista = (data ?? []).filter((s) => filtro === 'todos' || s.status === filtro)
  const aberto = data?.find((s) => s.id === abertoId) ?? null

  const handleExportar = () => {
    const dadosFormatados = lista.map((s) => ({
      Interessado: s.nome,
      Animal: um(s.animals)?.nome ?? '—',
      Telefone: s.telefone,
      Email: s.email,
      Cidade: s.cidade,
      Idade: `${s.idade} anos`,
      Residencia: RESIDENCIA[s.tipo_residencia as keyof typeof RESIDENCIA] ?? s.tipo_residencia,
      'Espaco Externo': s.espaco_externo ? 'Sim' : 'Não',
      Situacao: rotuloStatus(s.status),
      Data: formatDateTime(s.created_at),
    }))
    exportarParaExcel(dadosFormatados, 'solicitacoes_adocao_patinhas')
  }

  return (
    <>
      <PageHeader
        title="Solicitações de adoção"
        description="Aprovar não conclui a adoção: a conclusão é um passo separado, feito pela equipe."
      />

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="w-full max-w-xs">
          <Select
            label="Filtrar por situação"
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
            options={[{ value: 'todos', label: 'Todas' }, ...opcoes(STATUS_ADOCAO)]}
          />
        </div>

        {lista.length > 0 && (
          <Button type="button" variant="secondary" onClick={handleExportar}>
            <Download className="mr-2 h-4 w-4" />
            Exportar Planilha (Excel)
          </Button>
        )}
      </div>

      {loading && !data && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && data.length === 0 && <EmptyState title="Nenhuma solicitação de adoção ainda" />}
      {data && data.length > 0 && (
        <Table
          rows={lista}
          rowKey={(s) => s.id}
          emptyText="Nenhuma solicitação com essa situação."
          columns={[
            { header: 'Interessado', cell: (s) => <span className="font-medium">{s.nome}</span> },
            { header: 'Animal', cell: (s) => um(s.animals)?.nome ?? '—' },
            { header: 'Data', cell: (s) => formatDateTime(s.created_at) },
            { header: 'Situação', cell: (s) => <StatusBadge status={s.status} /> },
            {
              header: 'Ações',
              cell: (s) => (
                <Button variant="secondary" size="sm" onClick={() => setAbertoId(s.id)}>
                  Ver detalhes
                </Button>
              ),
            },
          ]}
        />
      )}

      <Modal
        open={aberto !== null}
        onClose={() => setAbertoId(null)}
        title={aberto ? `Adoção de ${um(aberto.animals)?.nome ?? 'animal'} · ${aberto.nome}` : ''}
        size="xl"
      >
        {aberto && <Detalhes s={aberto} onSalvo={reload} />}
      </Modal>
    </>
  )
}
