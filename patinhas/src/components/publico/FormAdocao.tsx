import { FormEvent, useEffect, useState } from 'react'
import { Alerta, Button, Input, Select, Textarea } from '@/components/ui'
import { useUsuarioLogado } from '@/contexts/AuthContext'
import { traduzirErro } from '@/lib/erros'
import { RESIDENCIA, nuloSeVazio, opcoes } from '@/lib/labels'
import { supabase } from '@/lib/supabase'
import { EMAIL_OK, telefoneValido } from '@/lib/validar'
import type { AnimalPublico } from '@/types/publico'

const ATIVAS = ['recebida', 'em_analise', 'contato_realizado', 'aprovada']

interface Props {
  animal: AnimalPublico
  regras: string | null
  aoEnviar: () => void
}

type Erros = Partial<Record<string, string>>

export function FormAdocao({ animal, regras, aoEnviar }: Props) {
  const { user, profile } = useUsuarioLogado()
  const [jaTem, setJaTem] = useState<boolean | null>(null)
  const [erroVerificacao, setErroVerificacao] = useState<string | null>(null)

  const [nome, setNome] = useState(profile.nome ?? '')
  const [email, setEmail] = useState(profile.email ?? user.email ?? '')
  const [telefone, setTelefone] = useState(profile.telefone ?? '')
  const [idade, setIdade] = useState('')
  const [cidade, setCidade] = useState(profile.cidade ?? '')
  const [residencia, setResidencia] = useState('casa')
  const [espaco, setEspaco] = useState('nao')
  const [outros, setOutros] = useState('')
  const [experiencia, setExperiencia] = useState('')
  const [motivo, setMotivo] = useState('')
  const [disponibilidade, setDisponibilidade] = useState('')
  const [maior, setMaior] = useState(false)
  const [aceite, setAceite] = useState(false)

  const [erros, setErros] = useState<Erros>({})
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  // Avisa logo se o usuário já tem solicitação ativa para este animal (o banco também barra).
  useEffect(() => {
    let ativo = true
    void supabase
      .from('adoption_requests')
      .select('id')
      .eq('user_id', user.id)
      .eq('animal_id', animal.id)
      .in('status', ATIVAS)
      .limit(1)
      .then(({ data, error }) => {
        if (!ativo) return
        if (error) setErroVerificacao(traduzirErro(error))
        else setJaTem((data ?? []).length > 0)
      })
    return () => {
      ativo = false
    }
  }, [user.id, animal.id])

  if (erroVerificacao) return <Alerta>{erroVerificacao}</Alerta>
  if (jaTem === null) return <p className="py-6 text-center text-sm text-ink-soft">Verificando…</p>
  if (jaTem) {
    return (
      <Alerta tom="info">
        Você já tem uma solicitação em andamento para {animal.nome}. Acompanhe em <strong>Minha área → Solicitações de adoção</strong>.
      </Alerta>
    )
  }

  function validar(): Erros {
    const e: Erros = {}
    const n = Number(idade)
    if (nome.trim().length < 3) e.nome = 'Informe seu nome completo.'
    if (!EMAIL_OK.test(email.trim())) e.email = 'Informe um e-mail válido.'
    if (!telefoneValido(telefone)) e.telefone = 'Informe o telefone com DDD, por exemplo (85) 99999-9999.'
    if (!Number.isInteger(n) || n < 18 || n > 120) e.idade = 'Informe sua idade (18 anos ou mais).'
    if (cidade.trim() === '') e.cidade = 'Informe sua cidade.'
    if (motivo.trim().length < 20) e.motivo = 'Conte um pouco mais (pelo menos 20 caracteres).'
    if (!maior) e.maior = 'Confirme que você tem 18 anos ou mais.'
    if (!aceite) e.aceite = 'É preciso aceitar o termo para continuar.'
    return e
  }

  async function enviar(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    setErroGeral(null)
    const e = validar()
    setErros(e)
    if (Object.keys(e).length > 0) return

    setEnviando(true)
    const { error } = await supabase.from('adoption_requests').insert({
      user_id: user.id,
      animal_id: animal.id,
      nome: nome.trim(),
      email: email.trim(),
      telefone: telefone.trim(),
      idade: Number(idade),
      cidade: cidade.trim(),
      tipo_residencia: residencia,
      espaco_externo: espaco === 'sim',
      outros_animais: nuloSeVazio(outros),
      experiencia: nuloSeVazio(experiencia),
      motivo: motivo.trim(),
      disponibilidade: nuloSeVazio(disponibilidade),
      aceite_termo: true,
      status: 'recebida',
    })
    setEnviando(false)
    if (error) {
      setErroGeral(
        error.code === '23505'
          ? `Você já tem uma solicitação em andamento para ${animal.nome}.`
          : error.code === '42501' || error.message.toLowerCase().includes('row-level security')
            ? `Não foi possível enviar. ${animal.nome} pode não estar mais disponível, ou sua conta está suspensa.`
            : traduzirErro(error),
      )
      return
    }
    aoEnviar()
  }

  return (
    <form id="form-adocao" onSubmit={enviar} className="space-y-4" noValidate>
      <Alerta tom="info">
        Enviar a solicitação <strong>não garante a adoção</strong>. A equipe analisa, conversa com você e só depois a adoção pode ser concluída.
      </Alerta>
      {erroGeral && <Alerta>{erroGeral}</Alerta>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Nome completo *" value={nome} onChange={(e) => setNome(e.target.value)} error={erros.nome} maxLength={120} />
        <Input label="E-mail *" type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={erros.email} />
        <Input label="Telefone / WhatsApp *" value={telefone} onChange={(e) => setTelefone(e.target.value)} error={erros.telefone} maxLength={30} />
        <Input label="Sua idade *" type="number" inputMode="numeric" min={18} max={120} value={idade} onChange={(e) => setIdade(e.target.value)} error={erros.idade} />
        <Input label="Cidade *" value={cidade} onChange={(e) => setCidade(e.target.value)} error={erros.cidade} maxLength={80} />
        <Select label="Tipo de moradia *" value={residencia} onChange={(e) => setResidencia(e.target.value)} options={opcoes(RESIDENCIA)} />
        <Select
          label="Tem espaço externo (quintal, varanda telada)? *"
          value={espaco}
          onChange={(e) => setEspaco(e.target.value)}
          options={[{ value: 'nao', label: 'Não' }, { value: 'sim', label: 'Sim' }]}
        />
      </div>
      <Textarea label="Outros animais em casa" rows={2} value={outros} onChange={(e) => setOutros(e.target.value)} maxLength={1000} placeholder="Quais e quantos? Se não tiver, deixe em branco." />
      <Textarea label="Experiência com animais" rows={2} value={experiencia} onChange={(e) => setExperiencia(e.target.value)} maxLength={2000} />
      <Textarea label={`Por que você quer adotar ${animal.nome}? *`} rows={4} value={motivo} onChange={(e) => setMotivo(e.target.value)} error={erros.motivo} maxLength={3000} />
      <Textarea label="Disponibilidade para visita e acompanhamento" rows={2} value={disponibilidade} onChange={(e) => setDisponibilidade(e.target.value)} maxLength={1000} />

      {regras && (
        <div className="space-y-1">
          <p className="text-sm font-medium">Termo e regras de adoção</p>
          <div className="max-h-40 overflow-y-auto whitespace-pre-line rounded-xl border border-sand-line bg-white/60 p-3 text-sm text-ink-soft">{regras}</div>
        </div>
      )}

      <div className="space-y-2">
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={maior} onChange={(e) => setMaior(e.target.checked)} />
          <span>Declaro que tenho 18 anos ou mais.</span>
        </label>
        {erros.maior && <p className="text-xs text-red-700">{erros.maior}</p>}
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={aceite} onChange={(e) => setAceite(e.target.checked)} />
          <span>Li e aceito o termo e as regras de adoção, e entendo que a solicitação passa por análise da equipe.</span>
        </label>
        {erros.aceite && <p className="text-xs text-red-700">{erros.aceite}</p>}
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={enviando}>
        {enviando ? 'Enviando…' : 'Enviar solicitação de adoção'}
      </Button>
    </form>
  )
}
