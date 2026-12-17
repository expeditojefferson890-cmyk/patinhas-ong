import { FormEvent, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alerta, Button, Input } from '@/components/ui'
import { useAuth } from '@/contexts/AuthContext'
import { traduzirErro } from '@/lib/erros'
import { AuthShell } from './AuthShell'
import { usePagina } from '@/hooks/usePagina'

export default function ForgotPassword() {
  usePagina('Recuperar senha', null, false)
  const { enviarLinkRecuperacao } = useAuth()
  const [email, setEmail] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [enviado, setEnviado] = useState(false)

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErro(null)
    setEnviando(true)
    try {
      await enviarLinkRecuperacao(email.trim())
      setEnviado(true)
    } catch (err) {
      setErro(traduzirErro(err))
    } finally {
      setEnviando(false)
    }
  }

  const rodape = (
    <Link to="/entrar" className="font-medium text-brand hover:underline">
      ← Voltar para o login
    </Link>
  )

  if (enviado) {
    return (
      <AuthShell titulo="Confira seu e-mail" rodape={rodape}>
        <p className="text-center text-ink-soft">
          Se existir uma conta com <strong>{email.trim()}</strong>, enviamos um link para criar uma nova senha. Ele
          vale por pouco tempo. Olhe também o spam.
        </p>
      </AuthShell>
    )
  }

  return (
    <AuthShell titulo="Recuperar senha" descricao="Informe seu e-mail e enviaremos um link para criar uma nova senha." rodape={rodape}>
      <form className="space-y-4" onSubmit={onSubmit}>
        {erro && <Alerta>{erro}</Alerta>}
        <Input label="E-mail" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Button type="submit" className="w-full" disabled={enviando}>
          {enviando ? 'Enviando…' : 'Enviar link'}
        </Button>
      </form>
    </AuthShell>
  )
}
