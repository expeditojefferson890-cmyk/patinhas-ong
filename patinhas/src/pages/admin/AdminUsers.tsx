import { useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { StatusBadge } from '@/components/StatusBadge'
import { ConfirmarModal } from '@/components/admin/ConfirmarModal'
import { Button, EmptyState, ErrorState, Input, LoadingState, Table, useToast } from '@/components/ui'
import { useUsuarioLogado } from '@/contexts/AuthContext'
import { useConsulta } from '@/hooks/useConsulta'
import { dados, exigirLinhas } from '@/lib/consultas'
import { traduzirErro } from '@/lib/erros'
import { formatDateLocal } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import { usePagina } from '@/hooks/usePagina'

interface Usuario {
  id: string
  nome: string
  email: string | null
  telefone: string | null
  cidade: string | null
  papel: 'user' | 'admin'
  status: 'ativo' | 'suspenso'
  created_at: string
}

type Acao = 'suspender' | 'reativar' | 'promover' | 'rebaixar'

const TEXTOS: Record<Acao, { titulo: string; botao: string; perigo: boolean; sucesso: string }> = {
  suspender: { titulo: 'Suspender usuário', botao: 'Suspender', perigo: true, sucesso: 'Usuário suspenso.' },
  reativar: { titulo: 'Reativar usuário', botao: 'Reativar', perigo: false, sucesso: 'Usuário reativado.' },
  promover: { titulo: 'Promover a administrador', botao: 'Promover a admin', perigo: true, sucesso: 'Usuário promovido a administrador.' },
  rebaixar: { titulo: 'Remover permissão de administrador', botao: 'Remover permissão', perigo: true, sucesso: 'Permissão de administrador removida.' },
}

export default function AdminUsers() {
  usePagina('Painel — Usuários', null, false)
  const { user: eu } = useUsuarioLogado()
  const { toast } = useToast()
  const [busca, setBusca] = useState('')
  const [pendente, setPendente] = useState<{ acao: Acao; usuario: Usuario } | null>(null)
  const [executando, setExecutando] = useState(false)

  const { data, loading, error, reload } = useConsulta<Usuario[]>(async () => {
    const r = await supabase
      .from('profiles')
      .select('id, nome, email, telefone, cidade, papel, status, created_at')
      .order('created_at', { ascending: false })
    return dados(r) as Usuario[]
  }, [])

  async function executar() {
    if (!pendente) return
    const { acao, usuario } = pendente
    const mudanca =
      acao === 'suspender' ? { status: 'suspenso' }
      : acao === 'reativar' ? { status: 'ativo' }
      : acao === 'promover' ? { papel: 'admin' }
      : { papel: 'user' }

    setExecutando(true)
    try {
      // O banco decide: se quem pede não for admin, ou tentar mudar a si mesmo, ele recusa.
      exigirLinhas(await supabase.from('profiles').update(mudanca).eq('id', usuario.id).select('id'))
      toast(TEXTOS[acao].sucesso, 'success')
      reload()
    } catch (err) {
      toast(traduzirErro(err), 'error')
    } finally {
      setPendente(null)
      setExecutando(false)
    }
  }

  const termo = busca.trim().toLowerCase()
  const lista = (data ?? []).filter((u) => `${u.nome} ${u.email ?? ''}`.toLowerCase().includes(termo))

  return (
    <>
      <PageHeader
        title="Usuários"
        description="Toda alteração aqui é registrada na auditoria. Você não pode alterar a sua própria conta."
      />

      <div className="mb-6 max-w-sm">
        <Input label="Buscar por nome ou e-mail" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </div>

      {loading && !data && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && data.length === 0 && <EmptyState title="Nenhum usuário cadastrado" />}
      {data && data.length > 0 && (
        <Table
          rows={lista}
          rowKey={(u) => u.id}
          emptyText="Nenhum usuário encontrado."
          columns={[
            { header: 'Nome', cell: (u) => <span className="font-medium">{u.nome}{u.id === eu.id ? ' (você)' : ''}</span> },
            { header: 'E-mail', cell: (u) => u.email ?? '—' },
            { header: 'Contato', cell: (u) => [u.telefone, u.cidade].filter(Boolean).join(' · ') || '—' },
            { header: 'Desde', cell: (u) => formatDateLocal(u.created_at) },
            { header: 'Papel', cell: (u) => <StatusBadge status={u.papel} /> },
            { header: 'Situação', cell: (u) => <StatusBadge status={u.status} /> },
            {
              header: 'Ações',
              cell: (u) =>
                u.id === eu.id ? (
                  <span className="text-xs text-ink-soft">—</span>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {u.status === 'ativo' ? (
                      <Button variant="ghost" size="sm" onClick={() => setPendente({ acao: 'suspender', usuario: u })}>Suspender</Button>
                    ) : (
                      <Button variant="ghost" size="sm" onClick={() => setPendente({ acao: 'reativar', usuario: u })}>Reativar</Button>
                    )}
                    {u.papel === 'user' ? (
                      <Button variant="secondary" size="sm" onClick={() => setPendente({ acao: 'promover', usuario: u })}>Promover a admin</Button>
                    ) : (
                      <Button variant="secondary" size="sm" onClick={() => setPendente({ acao: 'rebaixar', usuario: u })}>Remover admin</Button>
                    )}
                  </div>
                ),
            },
          ]}
        />
      )}

      <ConfirmarModal
        aberto={pendente !== null}
        titulo={pendente ? TEXTOS[pendente.acao].titulo : ''}
        textoConfirmar={pendente ? TEXTOS[pendente.acao].botao : ''}
        perigo={pendente ? TEXTOS[pendente.acao].perigo : false}
        ocupado={executando}
        onConfirmar={() => void executar()}
        onCancelar={() => setPendente(null)}
      >
        {pendente?.acao === 'promover' && (
          <p>
            Você vai dar acesso de <strong>administrador</strong> a <strong>{pendente.usuario.nome}</strong>. Quem é admin vê os
            dados pessoais de todos os usuários e altera qualquer informação do painel. Promova só pessoas de confiança.
          </p>
        )}
        {pendente?.acao === 'rebaixar' && (
          <p><strong>{pendente.usuario.nome}</strong> perde o acesso ao painel administrativo e volta a ser usuário comum.</p>
        )}
        {pendente?.acao === 'suspender' && (
          <p><strong>{pendente.usuario.nome}</strong> não conseguirá mais usar a área do usuário nem registrar nada novo. Os dados dele são mantidos.</p>
        )}
        {pendente?.acao === 'reativar' && (
          <p><strong>{pendente.usuario.nome}</strong> volta a poder usar a conta normalmente.</p>
        )}
      </ConfirmarModal>
    </>
  )
}
