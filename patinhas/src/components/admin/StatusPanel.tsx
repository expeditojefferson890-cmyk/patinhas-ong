import { useEffect, useState } from 'react'
import { Alerta, Button, ErrorState, LoadingState, Select, SelectOption, Textarea, useToast } from '@/components/ui'
import { useConsulta } from '@/hooks/useConsulta'
import { dados, um } from '@/lib/consultas'
import { traduzirErro } from '@/lib/erros'
import { formatDateTime } from '@/lib/format'
import { supabase } from '@/lib/supabase'

export type TabelaStatus = 'adoption_requests' | 'sponsorships' | 'donations' | 'volunteers'

interface Nota {
  id: string
  nota: string
  created_at: string
  profiles: { nome: string } | { nome: string }[] | null
}

/**
 * Mudança de status + observação interna, numa operação só (função admin_alterar_status
 * no banco). O banco confere se quem pede é admin; este painel é só a tela.
 */
export function StatusPanel({
  tabela,
  registroId,
  statusAtual,
  opcoes,
  avisos = {},
  onSalvo,
}: {
  tabela: TabelaStatus
  registroId: string
  statusAtual: string
  opcoes: SelectOption[]
  /** Texto de alerta mostrado quando um certo status está selecionado. */
  avisos?: Record<string, string>
  onSalvo: () => void
}) {
  const { toast } = useToast()
  const [status, setStatus] = useState(statusAtual)
  const [nota, setNota] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => setStatus(statusAtual), [statusAtual])

  const notas = useConsulta<Nota[]>(async () => {
    const r = await supabase
      .from('admin_notes')
      .select('id, nota, created_at, profiles(nome)')
      .eq('entidade', tabela)
      .eq('registro_id', registroId)
      .order('created_at', { ascending: false })
    return dados(r) as Nota[]
  }, [tabela, registroId])

  const mudou = status !== statusAtual
  const temNota = nota.trim().length > 0

  async function salvar() {
    setErro(null)
    setSalvando(true)
    try {
      const { error } = await supabase.rpc('admin_alterar_status', {
        p_tabela: tabela,
        p_id: registroId,
        p_status: status,
        p_nota: temNota ? nota.trim() : null,
      })
      if (error) throw error
      toast('Alterações salvas.', 'success')
      setNota('')
      notas.reload()
      onSalvo()
    } catch (err) {
      setErro(traduzirErro(err))
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div className="space-y-4 rounded-2xl border border-sand-line bg-white/60 p-4">
      <h4 className="!text-lg">Situação e observações internas</h4>
      {erro && <Alerta>{erro}</Alerta>}

      <Select label="Situação" value={status} onChange={(e) => setStatus(e.target.value)} options={opcoes} />
      {mudou && avisos[status] && <Alerta tom="info">{avisos[status]}</Alerta>}

      <Textarea
        label="Observação interna (opcional)"
        hint="Só a equipe vê. O usuário não recebe este texto."
        rows={3}
        maxLength={3000}
        value={nota}
        onChange={(e) => setNota(e.target.value)}
      />

      <Button disabled={salvando || (!mudou && !temNota)} onClick={() => void salvar()}>
        {salvando ? 'Salvando…' : 'Salvar'}
      </Button>

      <div>
        <p className="mb-2 text-sm font-medium text-ink">Observações anteriores</p>
        {notas.loading && !notas.data && <LoadingState className="py-4" />}
        {notas.error && <ErrorState message={notas.error} onRetry={notas.reload} />}
        {notas.data && notas.data.length === 0 && <p className="text-sm text-ink-soft">Nenhuma observação ainda.</p>}
        {notas.data && notas.data.length > 0 && (
          <ul className="space-y-2">
            {notas.data.map((n) => (
              <li key={n.id} className="rounded-xl bg-sand px-3 py-2 text-sm">
                <p className="whitespace-pre-line text-ink">{n.nota}</p>
                <p className="mt-1 text-xs text-ink-soft">
                  {um(n.profiles)?.nome ?? 'Equipe'} · {formatDateTime(n.created_at)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
