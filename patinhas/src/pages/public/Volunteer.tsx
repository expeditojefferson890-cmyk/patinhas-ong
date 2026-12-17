import { FormEvent, useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { Alerta, Button, ButtonLink, Card, Input, Select, Textarea } from '@/components/ui'
import { useAuth } from '@/contexts/AuthContext'
import { useConfig } from '@/hooks/useConfig'
import { traduzirErro } from '@/lib/erros'
import { nuloSeVazio } from '@/lib/labels'
import { supabase } from '@/lib/supabase'
import { EMAIL_OK } from '@/lib/validar'
import { usePagina } from '@/hooks/usePagina'

const AREAS = [
  'Cuidados no abrigo (alimentação e limpeza)',
  'Transporte de animais para consultas',
  'Eventos e feiras de adoção',
  'Redes sociais e fotografia',
  'Lar temporário',
  'Outra área',
]

export default function Volunteer() {
  usePagina('Voluntariado', 'Cadastre-se como voluntário na Patinhas: cuidados no abrigo, transporte, eventos e redes sociais.')
  const { user, profile } = useAuth()
  const { data: cfg } = useConfig()
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [telefone, setTelefone] = useState('')
  const [cidade, setCidade] = useState('')
  const [area, setArea] = useState(AREAS[0])
  const [disponibilidade, setDisponibilidade] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [feito, setFeito] = useState(false)

  // Preenche com os dados da conta, uma vez, se a pessoa estiver logada e ainda não digitou nada.
  const [preenchido, setPreenchido] = useState(false)
  if (profile && !preenchido) {
    setPreenchido(true)
    setNome(profile.nome ?? '')
    setEmail(profile.email ?? user?.email ?? '')
    setTelefone(profile.telefone ?? '')
    setCidade(profile.cidade ?? '')
  }

  async function enviar(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    setErro(null)
    if (nome.trim().length < 3) return setErro('Informe seu nome completo.')
    if (!EMAIL_OK.test(email.trim())) return setErro('Informe um e-mail válido.')

    setEnviando(true)
    // Sem ".select()": quem não está logado não pode reler o próprio cadastro (só a equipe lê).
    const { error } = await supabase.from('volunteers').insert({
      user_id: user?.id ?? null,
      nome: nome.trim(),
      email: email.trim(),
      telefone: nuloSeVazio(telefone),
      cidade: nuloSeVazio(cidade),
      area_interesse: area,
      disponibilidade: nuloSeVazio(disponibilidade),
      mensagem: nuloSeVazio(mensagem),
      status: 'novo',
    })
    setEnviando(false)
    if (error) return setErro(traduzirErro(error))
    setFeito(true)
  }

  const contato = cfg?.config

  return (
    <div className="container-page section">
      <PageHeader title="Voluntariado" description="Precisamos de gente que ame bichos. Conte com o tempo que tiver." />

      <div className="grid gap-8 md:grid-cols-2">
        <Card className="space-y-3">
          <h3>Onde você pode ajudar</h3>
          <ul className="list-disc space-y-2 pl-5 text-ink-soft">
            {AREAS.slice(0, 5).map((a) => <li key={a}>{a}</li>)}
          </ul>
          {contato && (contato.email_contato || contato.whatsapp) && (
            <p className="text-sm text-ink-soft">
              Prefere conversar? {contato.whatsapp ? <>WhatsApp {contato.whatsapp}</> : null}
              {contato.whatsapp && contato.email_contato ? ' · ' : null}
              {contato.email_contato}
            </p>
          )}
        </Card>

        <Card>
          {feito ? (
            <div className="space-y-4">
              <Alerta tom="sucesso"><strong>Cadastro recebido!</strong> Obrigada por querer ajudar. A equipe vai entrar em contato pelo e-mail ou telefone informado.</Alerta>
              <div className="flex gap-3">
                <Button variant="secondary" size="sm" onClick={() => { setFeito(false); setDisponibilidade(''); setMensagem('') }}>Fazer outro cadastro</Button>
                <ButtonLink to="/animais" variant="ghost" size="sm">Conhecer os animais</ButtonLink>
              </div>
            </div>
          ) : (
            <form className="space-y-4" onSubmit={enviar} noValidate>
              {erro && <Alerta>{erro}</Alerta>}
              <Input label="Nome completo *" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={120} />
              <Input label="E-mail *" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Telefone / WhatsApp" value={telefone} onChange={(e) => setTelefone(e.target.value)} maxLength={30} />
                <Input label="Cidade" value={cidade} onChange={(e) => setCidade(e.target.value)} maxLength={80} />
              </div>
              <Select label="Área de interesse *" value={area} onChange={(e) => setArea(e.target.value)} options={AREAS.map((a) => ({ value: a, label: a }))} />
              <Textarea label="Disponibilidade" rows={2} maxLength={1000} placeholder="Ex.: sábados de manhã" value={disponibilidade} onChange={(e) => setDisponibilidade(e.target.value)} />
              <Textarea label="Mensagem (opcional)" rows={3} maxLength={2000} value={mensagem} onChange={(e) => setMensagem(e.target.value)} />
              <Button type="submit" className="w-full" disabled={enviando}>{enviando ? 'Enviando…' : 'Quero ser voluntário'}</Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  )
}
