import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { Badge, Button, Card, EmptyState, ErrorState, LoadingState, useToast } from '@/components/ui'
import { useUsuarioLogado } from '@/contexts/AuthContext'
import { useConsulta } from '@/hooks/useConsulta'
import { dados } from '@/lib/consultas'
import { traduzirErro } from '@/lib/erros'
import { formatDateTime } from '@/lib/format'
import { ehLinkInterno } from '@/lib/rotas'
import { supabase } from '@/lib/supabase'
import type { Notificacao } from '@/types/db'
import { usePagina } from '@/hooks/usePagina'

export default function UserNotifications() {
  usePagina('Notificações', null, false)
  const { user } = useUsuarioLogado()
  const { toast } = useToast()
  const uid = user.id
  const [ocupado, setOcupado] = useState(false)

  const { data, loading, error, reload } = useConsulta<Notificacao[]>(async () => {
    const r = await supabase
      .from('notifications')
      .select('id, titulo, mensagem, link, lida, created_at')
      .eq('user_id', uid)
      .order('created_at', { ascending: false })
      .limit(100)
    return dados(r) as Notificacao[]
  }, [uid])

  const naoLidas = data?.filter((n) => !n.lida).length ?? 0

  async function marcarUma(id: string) {
    setOcupado(true)
    try {
      const { error: e } = await supabase.from('notifications').update({ lida: true }).eq('id', id).eq('user_id', uid)
      if (e) throw e
      reload()
    } catch (err) {
      toast(traduzirErro(err), 'error')
    } finally {
      setOcupado(false)
    }
  }

  async function marcarTodas() {
    setOcupado(true)
    try {
      const { error: e } = await supabase
        .from('notifications')
        .update({ lida: true })
        .eq('user_id', uid)
        .eq('lida', false)
      if (e) throw e
      toast('Todas as notificações foram marcadas como lidas.', 'success')
      reload()
    } catch (err) {
      toast(traduzirErro(err), 'error')
    } finally {
      setOcupado(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Notificações"
        description="Avisos sobre suas solicitações, apadrinhamentos e doações."
        action={
          <Button variant="secondary" size="sm" disabled={ocupado || naoLidas === 0} onClick={() => void marcarTodas()}>
            Marcar todas como lidas
          </Button>
        }
      />

      {loading && !data && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}

      {data && data.length === 0 && (
        <EmptyState
          title="Nenhuma notificação por enquanto"
          text="Avisaremos aqui quando houver novidades nas suas solicitações, apadrinhamentos e doações."
        />
      )}

      {data && data.length > 0 && (
        <div className="space-y-3">
          {data.map((n) => (
            <Card key={n.id} className={n.lida ? '!bg-sand/60 !p-4' : '!p-4'}>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">{n.titulo}</p>
                  <p className="text-sm text-ink-soft">{n.mensagem}</p>
                  <p className="mt-1 text-xs text-ink-soft">{formatDateTime(n.created_at)}</p>
                  {ehLinkInterno(n.link) && (
                    <Link to={n.link} className="mt-1 inline-block text-xs text-brand hover:underline">
                      Ver detalhes
                    </Link>
                  )}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  {!n.lida && <Badge tone="amber">Nova</Badge>}
                  {!n.lida && (
                    <Button variant="ghost" size="sm" disabled={ocupado} onClick={() => void marcarUma(n.id)}>
                      Marcar como lida
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  )
}
