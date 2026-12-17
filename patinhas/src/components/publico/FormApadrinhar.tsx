import { FormEvent, useState } from 'react'
import { AvisoConferencia, PixBox } from '@/components/publico/PixBox'
import { Alerta, Button, Input, Select, Textarea } from '@/components/ui'
import { useUsuarioLogado } from '@/contexts/AuthContext'
import { traduzirErro } from '@/lib/erros'
import { FREQUENCIA, nuloSeVazio } from '@/lib/labels'
import { ErroImagem, enviarComprovante } from '@/lib/storage'
import { supabase } from '@/lib/supabase'
import { lerValor } from '@/lib/validar'
import type { AnimalPublico, Config } from '@/types/publico'

const SUGERIDOS = ['30', '50', '100']

interface Props {
  animal: AnimalPublico
  config: Config | null
  aoEnviar: () => void
}

export function FormApadrinhar({ animal, config, aoEnviar }: Props) {
  const { user } = useUsuarioLogado()
  const [tipo, setTipo] = useState<'mensal' | 'pontual'>('mensal')
  const [sugerido, setSugerido] = useState('50')
  const [outro, setOutro] = useState('')
  const [frequencia, setFrequencia] = useState('mensal')
  const [obs, setObs] = useState('')
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const valor = sugerido === 'outro' ? lerValor(outro) : Number(sugerido)

  async function enviar(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    setErro(null)
    if (!Number.isFinite(valor) || valor <= 0) return setErro('Informe um valor válido, por exemplo 50 ou 50,00.')
    if (valor > 100000) return setErro('Esse valor é muito alto. Fale com a equipe pela página de contato.')

    setEnviando(true)
    try {
      const comprovante = arquivo ? await enviarComprovante(arquivo, user.id) : null
      const { error } = await supabase.from('sponsorships').insert({
        user_id: user.id,
        animal_id: animal.id,
        tipo,
        valor,
        frequencia: tipo === 'pontual' ? 'unica' : frequencia,
        status: 'aguardando_confirmacao',
        observacoes: nuloSeVazio(obs),
        comprovante_path: comprovante,
      })
      if (error) throw error
      aoEnviar()
    } catch (err) {
      setErro(err instanceof ErroImagem ? err.message : traduzirErro(err))
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-4" noValidate>
      <AvisoConferencia />
      {erro && <Alerta>{erro}</Alerta>}

      <div className="space-y-2">
        <p className="text-sm font-medium">1. Faça o Pix</p>
        <PixBox config={config} />
        {config?.regras_apadrinhamento && (
          <details className="text-sm">
            <summary className="cursor-pointer text-brand">Regras do apadrinhamento</summary>
            <p className="mt-2 whitespace-pre-line text-ink-soft">{config.regras_apadrinhamento}</p>
          </details>
        )}
      </div>

      <div className="space-y-4">
        <p className="text-sm font-medium">2. Registre o apadrinhamento de {animal.nome}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Tipo"
            value={tipo}
            onChange={(e) => setTipo(e.target.value as 'mensal' | 'pontual')}
            options={[{ value: 'mensal', label: 'Recorrente (todo mês ou período)' }, { value: 'pontual', label: 'Pontual (uma vez)' }]}
          />
          {tipo === 'mensal' && (
            <Select
              label="Frequência"
              value={frequencia}
              onChange={(e) => setFrequencia(e.target.value)}
              options={Object.entries(FREQUENCIA).filter(([k]) => k !== 'unica').map(([value, label]) => ({ value, label }))}
            />
          )}
          <Select
            label="Valor"
            value={sugerido}
            onChange={(e) => setSugerido(e.target.value)}
            options={[...SUGERIDOS.map((v) => ({ value: v, label: `R$ ${v},00` })), { value: 'outro', label: 'Outro valor' }]}
          />
          {sugerido === 'outro' && <Input label="Outro valor (R$)" inputMode="decimal" placeholder="75,00" value={outro} onChange={(e) => setOutro(e.target.value)} />}
        </div>
        <Textarea label="Recado para a equipe (opcional)" rows={2} maxLength={1000} value={obs} onChange={(e) => setObs(e.target.value)} />
        <Input
          label="Comprovante do Pix (opcional, mas ajuda a equipe a confirmar)"
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
          hint="Imagem ou PDF de até 5 MB. Só você e a equipe conseguem ver."
        />
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={enviando}>
        {enviando ? 'Registrando…' : 'Registrar apadrinhamento'}
      </Button>
    </form>
  )
}
