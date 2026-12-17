import { ChangeEvent, useRef, useState } from 'react'
import { Alerta, Button, Input } from '@/components/ui'
import { traduzirErro } from '@/lib/erros'
import { ErroImagem, enviarImagem } from '@/lib/storage'

/** Escolher imagem: enviar um arquivo (vai para o Storage) ou colar um endereço (URL). */
export function CampoImagem({
  rotulo = 'Imagem',
  valor,
  onChange,
  pasta,
}: {
  rotulo?: string
  valor: string
  onChange: (url: string) => void
  pasta: string
}) {
  const inputArquivo = useRef<HTMLInputElement>(null)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function aoEscolher(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0]
    e.target.value = ''
    if (!arquivo) return
    setErro(null)
    setEnviando(true)
    try {
      onChange(await enviarImagem(arquivo, pasta))
    } catch (err) {
      setErro(err instanceof ErroImagem ? err.message : traduzirErro(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-ink">{rotulo}</p>
      <div className="flex flex-wrap items-start gap-4">
        {valor ? (
          <img src={valor} alt="Pré-visualização" className="h-24 w-24 rounded-xl border border-sand-line object-cover" />
        ) : (
          <div className="flex h-24 w-24 items-center justify-center rounded-xl border border-dashed border-sand-dark text-2xl" aria-hidden="true">
            🖼️
          </div>
        )}
        <div className="min-w-[220px] flex-1 space-y-2">
          <Input
            aria-label={`${rotulo}: endereço (URL)`}
            placeholder="Cole o endereço de uma imagem (https://…)"
            value={valor}
            onChange={(e) => onChange(e.target.value)}
          />
          <div className="flex flex-wrap items-center gap-2">
            <input ref={inputArquivo} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={aoEscolher} />
            <Button variant="secondary" size="sm" disabled={enviando} onClick={() => inputArquivo.current?.click()}>
              {enviando ? 'Enviando…' : 'Enviar arquivo'}
            </Button>
            {valor && (
              <Button variant="ghost" size="sm" onClick={() => onChange('')}>
                Remover
              </Button>
            )}
            <span className="text-xs text-ink-soft">JPG, PNG, WEBP ou GIF, até 5 MB.</span>
          </div>
        </div>
      </div>
      {erro && <Alerta>{erro}</Alerta>}
    </div>
  )
}
