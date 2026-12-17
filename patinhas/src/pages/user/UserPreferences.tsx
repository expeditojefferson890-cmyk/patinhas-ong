import { FormEvent, useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { Alerta, Button, Card, useToast } from '@/components/ui'
import { useUsuarioLogado } from '@/contexts/AuthContext'
import { traduzirErro } from '@/lib/erros'
import type { PreferenciasAlerta } from '@/types/db'
import { usePagina } from '@/hooks/usePagina'

const PADRAO: PreferenciasAlerta = { adocao: true, doacao: true, campanhas: false, noticias: false }

const OPCOES: { chave: keyof PreferenciasAlerta; rotulo: string }[] = [
  { chave: 'adocao', rotulo: 'Atualizações das minhas solicitações de adoção' },
  { chave: 'doacao', rotulo: 'Atualizações das minhas doações e apadrinhamentos' },
  { chave: 'campanhas', rotulo: 'Novidades das campanhas' },
  { chave: 'noticias', rotulo: 'Notícias da ONG' },
]

export default function UserPreferences() {
  usePagina('Preferências', null, false)
  const { profile, atualizarPerfil } = useUsuarioLogado()
  const { toast } = useToast()

  const [prefs, setPrefs] = useState<PreferenciasAlerta>({ ...PADRAO, ...profile.preferencias_alerta })
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErro(null)
    setSalvando(true)
    try {
      await atualizarPerfil({ preferencias_alerta: prefs })
      toast('Preferências salvas.', 'success')
    } catch (err) {
      setErro(traduzirErro(err))
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Preferências"
        description="Escolha sobre o que você quer ser avisado. Os avisos aparecem na página Notificações."
      />
      <Card>
        <form className="space-y-4" onSubmit={onSubmit}>
          {erro && <Alerta>{erro}</Alerta>}
          {OPCOES.map((o) => (
            <label key={o.chave} className="flex items-center gap-3 text-sm">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-sand-dark accent-brand"
                checked={prefs[o.chave]}
                onChange={(e) => setPrefs((p) => ({ ...p, [o.chave]: e.target.checked }))}
              />
              {o.rotulo}
            </label>
          ))}
          <p className="text-xs text-ink-soft">Por enquanto os avisos não são enviados por e-mail.</p>
          <Button type="submit" disabled={salvando}>
            {salvando ? 'Salvando…' : 'Salvar preferências'}
          </Button>
        </form>
      </Card>
    </>
  )
}
