import { useState } from 'react'
import { Alerta, Button } from '@/components/ui'
import { TIPO_PIX } from '@/lib/labels'
import type { Config } from '@/types/publico'

/** Dados do Pix vindos das configurações da ONG (nada fixo no código). */
export function PixBox({ config }: { config: Config | null }) {
  const [copiado, setCopiado] = useState(false)

  if (!config?.chave_pix) {
    return <Alerta tom="info">A chave Pix ainda não foi cadastrada pela equipe. Fale com a gente pela página de contato.</Alerta>
  }
  const chave = config.chave_pix

  async function copiar() {
    try {
      await navigator.clipboard.writeText(chave)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2500)
    } catch {
      setCopiado(false)
    }
  }

  return (
    <div className="space-y-3 rounded-xl bg-brand-soft p-4 text-sm">
      <div>
        <p className="text-ink-soft">Chave Pix{config.tipo_chave_pix ? ` (${TIPO_PIX[config.tipo_chave_pix as keyof typeof TIPO_PIX] ?? config.tipo_chave_pix})` : ''}</p>
        <p className="break-all font-mono text-base font-semibold text-brand">{chave}</p>
        {config.nome_recebedor && <p className="mt-1 text-ink-soft">Favorecido: {config.nome_recebedor}</p>}
      </div>
      <Button variant="secondary" size="sm" onClick={() => void copiar()}>
        {copiado ? 'Chave copiada!' : 'Copiar chave'}
      </Button>
      {config.qr_code_pix_url && (
        <img src={config.qr_code_pix_url} alt="QR code do Pix da ONG" className="h-44 w-44 rounded-xl border border-sand-line bg-white p-2" />
      )}
      {config.instrucoes_doacao && <p className="whitespace-pre-line text-ink-soft">{config.instrucoes_doacao}</p>}
    </div>
  )
}

export function AvisoConferencia() {
  return (
    <Alerta tom="info">
      <strong>Importante:</strong> o site não processa pagamentos. Depois de fazer o Pix no app do seu banco, registre aqui. A
      contribuição só é <strong>confirmada depois que a equipe conferir o comprovante</strong> — até lá ela aparece como pendente.
    </Alerta>
  )
}
