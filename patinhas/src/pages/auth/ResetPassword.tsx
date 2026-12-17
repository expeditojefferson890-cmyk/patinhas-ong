import { FormEvent, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Alerta, Button, ButtonLink, Input, LoadingState, useToast } from '@/components/ui'
import { useAuth } from '@/contexts/AuthContext'
import { traduzirErro } from '@/lib/erros'
import { AuthShell } from './AuthShell'
import { usePagina } from '@/hooks/usePagina'

const MIN_SENHA = 8

/**
 * Destino do link do e-mail de recuperação. Ao abrir o link, o Supabase cria uma
 * sessão temporária a partir do endereço; só então a nova senha pode ser salva.
 */
export default function ResetPassword() {
  usePagina('Redefinir senha', null, false)
  const { session, carregando, trocarSenha } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()

  const [senha, setSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  if (carregando) return <LoadingState text="Validando o link…" className="py-32" />

  if (!session) {
    return (
      <AuthShell titulo="Link inválido ou vencido">
        <div className="space-y-4 text-center">
          <p className="text-ink-soft">Este link de recuperação não vale mais. Peça um novo e use-o logo.</p>
          <ButtonLink to="/recuperar-senha" className="w-full">
            Pedir novo link
          </ButtonLink>
        </div>
      </AuthShell>
    )
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErro(null)
    if (senha.length < MIN_SENHA) return setErro(`A senha precisa ter pelo menos ${MIN_SENHA} caracteres.`)
    if (senha !== confirmacao) return setErro('As senhas não são iguais.')

    setEnviando(true)
    try {
      await trocarSenha(senha)
      toast('Senha alterada com sucesso.', 'success')
      navigate('/minha-area', { replace: true })
    } catch (err) {
      setErro(traduzirErro(err))
      setEnviando(false)
    }
  }

  return (
    <AuthShell
      titulo="Nova senha"
      descricao="Escolha uma senha nova para a sua conta."
      rodape={
        <Link to="/minha-area" className="hover:underline">
          Cancelar
        </Link>
      }
    >
      <form className="space-y-4" onSubmit={onSubmit}>
        {erro && <Alerta>{erro}</Alerta>}
        <Input
          label="Nova senha"
          type="password"
          autoComplete="new-password"
          required
          minLength={MIN_SENHA}
          hint={`Mínimo de ${MIN_SENHA} caracteres.`}
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />
        <Input
          label="Repita a nova senha"
          type="password"
          autoComplete="new-password"
          required
          value={confirmacao}
          onChange={(e) => setConfirmacao(e.target.value)}
        />
        <Button type="submit" className="w-full" disabled={enviando}>
          {enviando ? 'Salvando…' : 'Salvar nova senha'}
        </Button>
      </form>
    </AuthShell>
  )
}
