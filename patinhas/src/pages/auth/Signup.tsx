import { FormEvent, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Alerta, Button, ButtonLink, Input, LoadingState } from '@/components/ui'
import { useAuth } from '@/contexts/AuthContext'
import { traduzirErro } from '@/lib/erros'
import { AuthShell } from './AuthShell'
import { usePagina } from '@/hooks/usePagina'

const MIN_SENHA = 8

export default function Signup() {
  usePagina('Criar conta', null, false)
  const { user, carregando, cadastrar } = useAuth()
  const navigate = useNavigate()

  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [telefone, setTelefone] = useState('')
  const [cidade, setCidade] = useState('')
  const [senha, setSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [confirmarEmail, setConfirmarEmail] = useState(false)

  if (carregando) return <LoadingState className="py-32" />
  if (user && !confirmarEmail) return <Navigate to="/minha-area" replace />

  if (confirmarEmail) {
    return (
      <AuthShell titulo="Confira seu e-mail">
        <div className="space-y-4 text-center">
          <p className="text-ink-soft">
            Enviamos um link de confirmação para <strong>{email.trim()}</strong>. Clique nele para ativar a conta e
            depois entre.
          </p>
          <p className="text-sm text-ink-soft">
            Não chegou? Olhe a caixa de spam. Se você já tinha cadastro com esse e-mail, use &quot;Entrar&quot; ou
            &quot;Esqueci minha senha&quot;.
          </p>
          <ButtonLink to="/entrar" className="w-full">
            Ir para o login
          </ButtonLink>
        </div>
      </AuthShell>
    )
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErro(null)

    if (nome.trim().length === 0) return setErro('Informe seu nome.')
    if (senha.length < MIN_SENHA) return setErro(`A senha precisa ter pelo menos ${MIN_SENHA} caracteres.`)
    if (senha !== confirmacao) return setErro('As senhas não são iguais.')

    setEnviando(true)
    try {
      const { precisaConfirmarEmail } = await cadastrar({
        nome: nome.trim(),
        email: email.trim(),
        senha,
        telefone: telefone.trim() || undefined,
        cidade: cidade.trim() || undefined,
      })
      if (precisaConfirmarEmail) setConfirmarEmail(true)
      else navigate('/minha-area', { replace: true })
    } catch (err) {
      setErro(traduzirErro(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <AuthShell
      titulo="Criar conta"
      descricao="Leva um minuto. Você precisa de conta para pedir adoção, apadrinhar e registrar doações."
      rodape={
        <>
          Já tem conta?{' '}
          <Link to="/entrar" className="font-medium text-brand hover:underline">
            Entrar
          </Link>
        </>
      }
    >
      <form className="space-y-4" onSubmit={onSubmit}>
        {erro && <Alerta>{erro}</Alerta>}
        <Input label="Nome completo" autoComplete="name" required maxLength={120} value={nome} onChange={(e) => setNome(e.target.value)} />
        <Input label="E-mail" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Telefone (opcional)"
            type="tel"
            autoComplete="tel"
            maxLength={30}
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
          />
          <Input label="Cidade (opcional)" autoComplete="address-level2" maxLength={80} value={cidade} onChange={(e) => setCidade(e.target.value)} />
        </div>
        <Input
          label="Senha"
          type="password"
          autoComplete="new-password"
          required
          minLength={MIN_SENHA}
          hint={`Mínimo de ${MIN_SENHA} caracteres.`}
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />
        <Input
          label="Repita a senha"
          type="password"
          autoComplete="new-password"
          required
          value={confirmacao}
          onChange={(e) => setConfirmacao(e.target.value)}
        />
        <p className="text-xs text-ink-soft">
          Seu telefone e sua cidade só aparecem para você e para a equipe da ONG.
        </p>
        <Button type="submit" className="w-full" disabled={enviando}>
          {enviando ? 'Criando conta…' : 'Criar conta'}
        </Button>
      </form>
    </AuthShell>
  )
}
