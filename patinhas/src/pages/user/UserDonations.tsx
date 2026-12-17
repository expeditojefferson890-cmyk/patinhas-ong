import { PageHeader } from '@/components/PageHeader'
import { StatusBadge } from '@/components/StatusBadge'
import { ButtonLink, EmptyState, ErrorState, LoadingState, Table } from '@/components/ui'
import { useUsuarioLogado } from '@/contexts/AuthContext'
import { useConsulta } from '@/hooks/useConsulta'
import { dados, um } from '@/lib/consultas'
import { formatBRL, formatDateLocal } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import { usePagina } from '@/hooks/usePagina'

interface Doacao {
  id: string
  tipo: 'dinheiro' | 'produtos'
  valor: number | null
  descricao_produtos: string | null
  campaign_id: string | null
  status: string
  created_at: string
  // campanhas em rascunho não são visíveis ao usuário: o vínculo pode vir nulo
  campaigns: { titulo: string } | { titulo: string }[] | null
}

export default function UserDonations() {
  usePagina('Minhas doações', null, false)
  const { user } = useUsuarioLogado()
  const uid = user.id

  const { data, loading, error, reload } = useConsulta<Doacao[]>(async () => {
    const r = await supabase
      .from('donations')
      .select('id, tipo, valor, descricao_produtos, campaign_id, status, created_at, campaigns(titulo)')
      .eq('user_id', uid)
      .order('created_at', { ascending: false })
    return dados(r) as Doacao[]
  }, [uid])

  return (
    <>
      <PageHeader
        title="Minhas doações"
        description='Doações "aguardando confirmação" ainda serão conferidas pela equipe. Só depois de confirmadas elas entram no total arrecadado.'
        action={
          <ButtonLink to="/doacoes" size="sm">
            Registrar doação
          </ButtonLink>
        }
      />

      {loading && !data && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}

      {data && data.length === 0 && (
        <EmptyState
          title="Você ainda não registrou nenhuma doação"
          text="Faça o PIX e registre aqui para a equipe conferir o comprovante."
          action={<ButtonLink to="/doacoes">Ver como doar</ButtonLink>}
        />
      )}

      {data && data.length > 0 && (
        <Table
          rows={data}
          rowKey={(r) => r.id}
          columns={[
            { header: 'Data', cell: (r) => formatDateLocal(r.created_at) },
            {
              header: 'Destino',
              cell: (r) => um(r.campaigns)?.titulo ?? (r.campaign_id ? 'Campanha' : 'Onde for mais necessário'),
            },
            {
              header: 'Doação',
              cell: (r) =>
                r.tipo === 'dinheiro'
                  ? formatBRL(Number(r.valor ?? 0))
                  : `Produtos: ${r.descricao_produtos ?? '—'}`,
            },
            { header: 'Situação', cell: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      )}
    </>
  )
}
