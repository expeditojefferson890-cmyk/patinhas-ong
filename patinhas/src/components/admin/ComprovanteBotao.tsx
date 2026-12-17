import { useState } from 'react'
import { Alerta, Button } from '@/components/ui'
import { traduzirErro } from '@/lib/erros'
import { supabase } from '@/lib/supabase'

/** Abre o comprovante (bucket PRIVADO) por um link temporário de 2 minutos. */
export function ComprovanteBotao({ caminho }: { caminho: string | null }) {
  const [abrindo, setAbrindo] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  if (!caminho) return <p className="text-sm text-ink-soft">Nenhum comprovante anexado.</p>

  async function abrir() {
    if (!caminho) return
    setErro(null)
    setAbrindo(true)
    try {
      const { data, error } = await supabase.storage.from('comprovantes').createSignedUrl(caminho, 120)
      if (error) throw error
      window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
    } catch (err) {
      setErro(traduzirErro(err))
    } finally {
      setAbrindo(false)
    }
  }

  return (
    <div className="space-y-2">
      <Button variant="secondary" size="sm" disabled={abrindo} onClick={() => void abrir()}>
        {abrindo ? 'Abrindo…' : 'Ver comprovante'}
      </Button>
      {erro && <Alerta>{erro}</Alerta>}
    </div>
  )
}
