import { FormEvent, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Alerta, Button, Input, LoadingState } from '@/components/ui'
import { useAuth } from '@/contexts/AuthContext'
import { traduzirErro } from '@/lib/erros'
import { destinoSeguro } from '@/lib/rotas'
import { AuthShell } from './AuthShell'
import { usePagina } from '@/hooks/usePagina'

export default function Login() {
  usePagina('Entrar', null, false)
  const { user, carregando, entrar } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const fromState = (location.state as { from?: unknown } | null)?.from
  const destino = fromState ? destinoSeguro(fromState) : '/'

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  if (carregando) return <LoadingState className="py-32" />
  if (user) return <Navigate to={destino} replace />

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErro(null)
    setEnviando(true)
    try {
      await entrar(email.trim(), senha)
      navigate(destino, { replace: true })
    } catch (err) {
      setErro(traduzirErro(err))
      setEnviando(false)
    }
  }

  return (
    <AuthShell
      titulo="Entrar"
      descricao="Acompanhe suas solicitações, doações e apadrinhamentos."
      rodape={
        <>
          Ainda não tem conta?{' '}
          <Link to="/cadastro" className="font-medium text-brand hover:underline">
            Criar conta
          </Link>
        </>
      }
    >
      <form className="space-y-4" onSubmit={onSubmit} noValidate={false}>
        {erro && <Alerta>{erro}</Alerta>}
        <Input
          label="E-mail"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Input
          label="Senha"
          type="password"
          autoComplete="current-password"
          required
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />
        <div className="text-right">
          <Link to="/recuperar-senha" className="text-sm text-brand hover:underline">
            Esqueci minha senha
          </Link>
        </div>
        <Button type="submit" className="w-full" disabled={enviando}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </Button>
      </form>
    </AuthShell>
  )
}