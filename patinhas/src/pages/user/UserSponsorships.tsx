import { useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { StatusBadge } from '@/components/StatusBadge'
import {
  Badge,
  Button,
  ButtonLink,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  Table,
  useToast,
} from '@/components/ui'
import { useUsuarioLogado } from '@/contexts/AuthContext'
import { useConsulta } from '@/hooks/useConsulta'
import { dados, um } from '@/lib/consultas'
import { traduzirErro } from '@/lib/erros'
import { formatBRL, formatDateLocal } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import { usePagina } from '@/hooks/usePagina'

interface Apadrinhamento {
  id: string
  tipo: 'pontual' | 'mensal'
  valor: number
  frequencia: string
  status: string
  created_at: string
  cancelamento_solicitado_em: string | null
  animals: { nome: string } | { nome: string }[] | null
}

const FREQUENCIA: Record<string, string> = {
  unica: 'Única',
  mensal: 'Mensal',
  trimestral: 'Trimestral',
  semestral: 'Semestral',
  anual: 'Anual',
}

const ENCERRADOS = ['cancelado', 'encerrado']

export default function UserSponsorships() {
  usePagina('Meus apadrinhamentos', null, false)
  const { user } = useUsuarioLogado()
  const { toast } = useToast()
  const uid = user.id

  const [alvo, setAlvo] = useState<Apadrinhamento | null>(null)
  const [enviando, setEnviando] = useState(false)

  const { data, loading, error, reload } = useConsulta<Apadrinhamento[]>(async () => {
    const r = await supabase
      .from('sponsorships')
      .select('id, tipo, valor, frequencia, status, created_at, cancelamento_solicitado_em, animals(nome)')
      .eq('user_id', uid)
      .order('created_at', { ascending: false })
    return dados(r) as Apadrinhamento[]
  }, [uid])

  async function confirmarPedido() {
    if (!alvo) return
    setEnviando(true)
    try {
      const { error: erroRpc } = await supabase.rpc('solicitar_cancelamento_apadrinhamento', { p_id: alvo.id })
      if (erroRpc) throw erroRpc
      toast('Pedido de cancelamento enviado. A equipe vai confirmar com você.', 'success')
      setAlvo(null)
      reload()
    } catch (err) {
      toast(traduzirErro(err), 'error')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Apadrinhamentos"
        description="Um apadrinhamento só fica ativo depois que a equipe confere o comprovante. O cancelamento também é confirmado pela equipe."
        action={
          <ButtonLink to="/animais" size="sm">
            Ver animais
          </ButtonLink>
        }
      />

      {loading && !data && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}

      {data && data.length === 0 && (
        <EmptyState
          title="Você ainda não apadrinhou nenhum animal"
          text="Apadrinhar é ajudar nos cuidados de um bichinho que continua no abrigo."
          action={<ButtonLink to="/animais">Conhecer os animais</ButtonLink>}
        />
      )}

      {data && data.length > 0 && (
        <Table
          rows={data}
          rowKey={(r) => r.id}
          columns={[
            { header: 'Animal', cell: (r) => um(r.animals)?.nome ?? 'Animal indisponível' },
            { header: 'Tipo', cell: (r) => `${r.tipo === 'mensal' ? 'Mensal' : 'Pontual'} · ${FREQUENCIA[r.frequencia] ?? r.frequencia}` },
            { header: 'Valor', cell: (r) => formatBRL(Number(r.valor)) },
            { header: 'Desde', cell: (r) => formatDateLocal(r.created_at) },
            {
              header: 'Situação',
              cell: (r) => (
                <div className="flex flex-wrap gap-1">
                  <StatusBadge status={r.status} />
                  {r.cancelamento_solicitado_em && !ENCERRADOS.includes(r.status) && (
                    <Badge tone="amber">Cancelamento solicitado</Badge>
                  )}
                </div>
              ),
            },
            {
              header: 'Ações',
              cell: (r) =>
                ENCERRADOS.includes(r.status) || r.cancelamento_solicitado_em ? (
                  <span className="text-xs text-ink-soft">—</span>
                ) : (
                  <Button variant="secondary" size="sm" onClick={() => setAlvo(r)}>
                    Solicitar cancelamento
                  </Button>
                ),
            },
          ]}
        />
      )}

      <Modal
        open={alvo !== null}
        onClose={() => (enviando ? undefined : setAlvo(null))}
        title="Solicitar cancelamento"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAlvo(null)} disabled={enviando}>
              Voltar
            </Button>
            <Button variant="danger" onClick={() => void confirmarPedido()} disabled={enviando}>
              {enviando ? 'Enviando…' : 'Pedir cancelamento'}
            </Button>
          </>
        }
      >
        <p>
          Você quer pedir o cancelamento do apadrinhamento de{' '}
          <strong>{alvo ? um(alvo.animals)?.nome ?? 'este animal' : ''}</strong>? Isso envia um pedido para a equipe. O
          apadrinhamento só é cancelado depois que ela confirmar.
        </p>
      </Modal>
    </>
  )
}
