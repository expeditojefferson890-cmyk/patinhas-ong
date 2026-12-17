import { FormEvent, useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { Alerta, Button, Card, Input, useToast } from '@/components/ui'
import { useUsuarioLogado } from '@/contexts/AuthContext'
import { traduzirErro } from '@/lib/erros'
import { usePagina } from '@/hooks/usePagina'

export default function UserProfile() {
  usePagina('Meu perfil', null, false)
  const { profile, user, atualizarPerfil } = useUsuarioLogado()
  const { toast } = useToast()

  const [nome, setNome] = useState(profile.nome)
  const [telefone, setTelefone] = useState(profile.telefone ?? '')
  const [cidade, setCidade] = useState(profile.cidade ?? '')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErro(null)
    if (nome.trim().length === 0) return setErro('Informe seu nome.')

    setSalvando(true)
    try {
      await atualizarPerfil({
        nome: nome.trim(),
        telefone: telefone.trim() || null,
        cidade: cidade.trim() || null,
      })
      toast('Perfil salvo.', 'success')
    } catch (err) {
      setErro(traduzirErro(err))
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Perfil"
        description="Seu telefone e sua cidade só aparecem para você e para a equipe da ONG."
      />
      <Card>
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={onSubmit}>
          {erro && (
            <div className="sm:col-span-2">
              <Alerta>{erro}</Alerta>
            </div>
          )}
          <Input label="Nome" required maxLength={120} value={nome} onChange={(e) => setNome(e.target.value)} />
          <Input label="E-mail" type="email" value={profile.email ?? user.email ?? ''} disabled readOnly hint="O e-mail não pode ser alterado aqui." />
          <Input label="Telefone" type="tel" maxLength={30} value={telefone} onChange={(e) => setTelefone(e.target.value)} />
          <Input label="Cidade" maxLength={80} value={cidade} onChange={(e) => setCidade(e.target.value)} />
          <div className="sm:col-span-2">
            <Button type="submit" disabled={salvando}>
              {salvando ? 'Salvando…' : 'Salvar perfil'}
            </Button>
          </div>
        </form>
      </Card>
    </>
  )
}
