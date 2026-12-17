import { FormEvent, useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { StatusBadge } from '@/components/StatusBadge'
import { CampoImagem } from '@/components/admin/CampoImagem'
import { ConfirmarModal } from '@/components/admin/ConfirmarModal'
import { Alerta, Button, EmptyState, ErrorState, Input, LoadingState, Modal, Select, Table, Textarea, useToast } from '@/components/ui'
import { useConsulta } from '@/hooks/useConsulta'
import { dados, exigirLinhas } from '@/lib/consultas'
import { traduzirErro } from '@/lib/erros'
import { formatBRL, formatDate } from '@/lib/format'
import { STATUS_CAMPANHA, nuloSeVazio, numeroOuNulo, opcoes } from '@/lib/labels'
import { supabase } from '@/lib/supabase'
import { usePagina } from '@/hooks/usePagina'

interface Atualizacao {
  data: string
  texto: string
}

// Vem da view "campanhas_resumo" (já traz o arrecadado: SÓ doações confirmadas).
interface Campanha {
  id: string
  titulo: string
  categoria: string | null
  meta_financeira: number | null
  meta_produtos: number | null
  inicio: string | null
  fim: string | null
  status: string
  responsavel: string | null
  descricao: string | null
  objetivo: string | null
  itens_necessarios: string[] | null
  informacoes_entrega: string | null
  atualizacoes: Atualizacao[] | null
  prestacao_contas: string | null
  imagem_url: string | null
  arrecadado: number
  progresso_percentual: number
  total_doacoes_confirmadas: number
}

interface Form {
  titulo: string
  categoria: string
  status: string
  responsavel: string
  meta_financeira: string
  meta_produtos: string
  inicio: string
  fim: string
  descricao: string
  objetivo: string
  itens: string
  informacoes_entrega: string
  atualizacoes: Atualizacao[]
  prestacao_contas: string
  imagem_url: string
}

const FORM_VAZIO: Form = {
  titulo: '',
  categoria: '',
  status: 'rascunho',
  responsavel: '',
  meta_financeira: '',
  meta_produtos: '',
  inicio: '',
  fim: '',
  descricao: '',
  objetivo: '',
  itens: '',
  informacoes_entrega: '',
  atualizacoes: [],
  prestacao_contas: '',
  imagem_url: '',
}

function doRegistro(c: Campanha): Form {
  return {
    titulo: c.titulo,
    categoria: c.categoria ?? '',
    status: c.status,
    responsavel: c.responsavel ?? '',
    meta_financeira: c.meta_financeira === null ? '' : String(c.meta_financeira),
    meta_produtos: c.meta_produtos === null ? '' : String(c.meta_produtos),
    inicio: c.inicio ?? '',
    fim: c.fim ?? '',
    descricao: c.descricao ?? '',
    objetivo: c.objetivo ?? '',
    itens: (c.itens_necessarios ?? []).join('\n'),
    informacoes_entrega: c.informacoes_entrega ?? '',
    atualizacoes: c.atualizacoes ?? [],
    prestacao_contas: c.prestacao_contas ?? '',
    imagem_url: c.imagem_url ?? '',
  }
}

function paraPayload(f: Form): { erro: string } | { payload: Record<string, unknown> } {
  if (f.titulo.trim() === '') return { erro: 'Informe o título da campanha.' }
  const metaF = numeroOuNulo(f.meta_financeira)
  if (metaF !== null && (Number.isNaN(metaF) || metaF < 0)) return { erro: 'A meta financeira precisa ser um número maior ou igual a zero.' }
  const metaP = numeroOuNulo(f.meta_produtos)
  if (metaP !== null && (Number.isNaN(metaP) || metaP < 0 || !Number.isInteger(metaP))) return { erro: 'A meta de produtos precisa ser um número inteiro maior ou igual a zero.' }
  if (f.inicio && f.fim && f.fim < f.inicio) return { erro: 'A data de fim não pode ser antes da data de início.' }
  return {
    payload: {
      titulo: f.titulo.trim(),
      categoria: nuloSeVazio(f.categoria),
      status: f.status,
      responsavel: nuloSeVazio(f.responsavel),
      meta_financeira: metaF,
      meta_produtos: metaP,
      inicio: nuloSeVazio(f.inicio),
      fim: nuloSeVazio(f.fim),
      descricao: nuloSeVazio(f.descricao),
      objetivo: nuloSeVazio(f.objetivo),
      itens_necessarios: f.itens.split('\n').map((l) => l.trim()).filter(Boolean),
      informacoes_entrega: nuloSeVazio(f.informacoes_entrega),
      atualizacoes: f.atualizacoes.filter((a) => a.texto.trim() !== '').map((a) => ({ data: a.data, texto: a.texto.trim() })),
      prestacao_contas: nuloSeVazio(f.prestacao_contas),
      imagem_url: nuloSeVazio(f.imagem_url),
    },
  }
}

export default function AdminCampaigns() {
  usePagina('Painel — Campanhas', null, false)
  const { toast } = useToast()
  const [filtro, setFiltro] = useState('todos')
  const [editando, setEditando] = useState<{ id: string | null } | null>(null)
  const [form, setForm] = useState<Form>(FORM_VAZIO)
  const [erroForm, setErroForm] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [excluir, setExcluir] = useState<Campanha | null>(null)
  const [excluindo, setExcluindo] = useState(false)

  const { data, loading, error, reload } = useConsulta<Campanha[]>(async () => {
    const r = await supabase.from('campanhas_resumo').select('*').order('created_at', { ascending: false })
    return dados(r) as Campanha[]
  }, [])

  const set = <K extends keyof Form>(campo: K, valor: Form[K]) => setForm((f) => ({ ...f, [campo]: valor }))

  function abrirNovo() {
    setForm(FORM_VAZIO)
    setErroForm(null)
    setEditando({ id: null })
  }

  function abrirEdicao(c: Campanha) {
    setForm(doRegistro(c))
    setErroForm(null)
    setEditando({ id: c.id })
  }

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErroForm(null)
    const r = paraPayload(form)
    if ('erro' in r) return setErroForm(r.erro)

    setSalvando(true)
    try {
      const consulta = editando?.id
        ? supabase.from('campaigns').update(r.payload).eq('id', editando.id).select('id')
        : supabase.from('campaigns').insert(r.payload).select('id')
      exigirLinhas(await consulta)
      toast(editando?.id ? 'Campanha atualizada.' : 'Campanha criada.', 'success')
      setEditando(null)
      reload()
    } catch (err) {
      setErroForm(traduzirErro(err))
    } finally {
      setSalvando(false)
    }
  }

  async function mudarStatus(c: Campanha, novo: 'ativa' | 'encerrada') {
    try {
      exigirLinhas(await supabase.from('campaigns').update({ status: novo }).eq('id', c.id).select('id'))
      toast(novo === 'ativa' ? 'Campanha ativada.' : 'Campanha encerrada.', 'success')
      reload()
    } catch (err) {
      toast(traduzirErro(err), 'error')
    }
  }

  async function confirmarExclusao() {
    if (!excluir) return
    setExcluindo(true)
    try {
      exigirLinhas(await supabase.from('campaigns').delete().eq('id', excluir.id).select('id'))
      toast('Campanha excluída.', 'success')
      reload()
    } catch (err) {
      toast(traduzirErro(err), 'error')
    } finally {
      setExcluir(null)
      setExcluindo(false)
    }
  }

  const lista = (data ?? []).filter((c) => filtro === 'todos' || c.status === filtro)

  return (
    <>
      <PageHeader
        title="Campanhas"
        description="O arrecadado soma só doações confirmadas pela equipe. Campanhas em rascunho não aparecem no site."
        action={<Button onClick={abrirNovo}>Nova campanha</Button>}
      />

      <div className="mb-6 max-w-xs">
        <Select
          label="Situação"
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          options={[{ value: 'todos', label: 'Todas' }, ...opcoes(STATUS_CAMPANHA)]}
        />
      </div>

      {loading && !data && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && data.length === 0 && <EmptyState title="Nenhuma campanha cadastrada" action={<Button onClick={abrirNovo}>Criar a primeira</Button>} />}
      {data && data.length > 0 && (
        <Table
          rows={lista}
          rowKey={(c) => c.id}
          emptyText="Nenhuma campanha com esse filtro."
          columns={[
            { header: 'Campanha', cell: (c) => <span className="font-medium">{c.titulo}</span> },
            { header: 'Situação', cell: (c) => <StatusBadge status={c.status} /> },
            {
              header: 'Arrecadado (confirmadas)',
              cell: (c) => (
                <div className="min-w-[160px]">
                  <p>
                    {formatBRL(Number(c.arrecadado))}
                    {c.meta_financeira ? ` de ${formatBRL(Number(c.meta_financeira))}` : ''}
                  </p>
                  {c.meta_financeira ? (
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-sand-line">
                      <div className="h-full rounded-full bg-brand" style={{ width: `${c.progresso_percentual}%` }} />
                    </div>
                  ) : null}
                </div>
              ),
            },
            { header: 'Período', cell: (c) => (c.inicio || c.fim ? `${c.inicio ? formatDate(c.inicio) : '…'} a ${c.fim ? formatDate(c.fim) : '…'}` : '—') },
            {
              header: 'Ações',
              cell: (c) => (
                <div className="flex flex-wrap gap-1">
                  <Button variant="secondary" size="sm" onClick={() => abrirEdicao(c)}>Editar</Button>
                  {c.status === 'rascunho' && <Button variant="ghost" size="sm" onClick={() => void mudarStatus(c, 'ativa')}>Ativar</Button>}
                  {c.status === 'ativa' && <Button variant="ghost" size="sm" onClick={() => void mudarStatus(c, 'encerrada')}>Encerrar</Button>}
                  {c.status === 'rascunho' && <Button variant="ghost" size="sm" onClick={() => setExcluir(c)}>Excluir</Button>}
                </div>
              ),
            },
          ]}
        />
      )}

      <Modal
        open={editando !== null}
        onClose={() => (salvando ? undefined : setEditando(null))}
        title={editando?.id ? 'Editar campanha' : 'Nova campanha'}
        size="xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditando(null)} disabled={salvando}>Cancelar</Button>
            <Button type="submit" form="form-campanha" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar'}</Button>
          </>
        }
      >
        <form id="form-campanha" onSubmit={salvar} className="space-y-4">
          {erroForm && <Alerta>{erroForm}</Alerta>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Título *" required maxLength={150} value={form.titulo} onChange={(e) => set('titulo', e.target.value)} />
            <Select label="Situação *" value={form.status} onChange={(e) => set('status', e.target.value)} options={opcoes(STATUS_CAMPANHA)} />
            <Input label="Categoria" placeholder="Saúde, alimentação…" value={form.categoria} onChange={(e) => set('categoria', e.target.value)} />
            <Input label="Responsável" value={form.responsavel} onChange={(e) => set('responsavel', e.target.value)} />
            <Input label="Meta financeira (R$)" inputMode="decimal" value={form.meta_financeira} onChange={(e) => set('meta_financeira', e.target.value)} />
            <Input label="Meta de produtos (quantidade)" inputMode="numeric" value={form.meta_produtos} onChange={(e) => set('meta_produtos', e.target.value)} />
            <Input label="Início" type="date" value={form.inicio} onChange={(e) => set('inicio', e.target.value)} />
            <Input label="Fim" type="date" value={form.fim} onChange={(e) => set('fim', e.target.value)} />
          </div>

          <CampoImagem rotulo="Imagem da campanha" pasta="campanhas" valor={form.imagem_url} onChange={(v) => set('imagem_url', v)} />

          <Textarea label="Descrição" rows={3} value={form.descricao} onChange={(e) => set('descricao', e.target.value)} />
          <Textarea label="Objetivo" rows={2} value={form.objetivo} onChange={(e) => set('objetivo', e.target.value)} />
          <Textarea label="Itens necessários" hint="Um item por linha." rows={3} value={form.itens} onChange={(e) => set('itens', e.target.value)} />
          <Textarea label="Informações de entrega" rows={2} value={form.informacoes_entrega} onChange={(e) => set('informacoes_entrega', e.target.value)} />

          <div className="space-y-2">
            <p className="text-sm font-medium text-ink">Atualizações da campanha</p>
            {form.atualizacoes.length === 0 && <p className="text-sm text-ink-soft">Nenhuma atualização.</p>}
            {form.atualizacoes.map((a, i) => (
              <div key={i} className="grid gap-2 rounded-xl border border-sand-line bg-white/60 p-3 sm:grid-cols-[160px_1fr_auto]">
                <Input
                  aria-label="Data da atualização"
                  type="date"
                  value={a.data}
                  onChange={(e) => set('atualizacoes', form.atualizacoes.map((x, j) => (j === i ? { ...x, data: e.target.value } : x)))}
                />
                <Input
                  aria-label="Texto da atualização"
                  placeholder="O que aconteceu?"
                  value={a.texto}
                  onChange={(e) => set('atualizacoes', form.atualizacoes.map((x, j) => (j === i ? { ...x, texto: e.target.value } : x)))}
                />
                <Button variant="ghost" size="sm" onClick={() => set('atualizacoes', form.atualizacoes.filter((_, j) => j !== i))}>
                  Remover
                </Button>
              </div>
            ))}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => set('atualizacoes', [...form.atualizacoes, { data: new Date().toISOString().slice(0, 10), texto: '' }])}
            >
              Adicionar atualização
            </Button>
          </div>

          <Textarea label="Prestação de contas" rows={3} value={form.prestacao_contas} onChange={(e) => set('prestacao_contas', e.target.value)} />
        </form>
      </Modal>

      <ConfirmarModal
        aberto={excluir !== null}
        titulo="Excluir campanha"
        textoConfirmar="Excluir"
        perigo
        ocupado={excluindo}
        onConfirmar={() => void confirmarExclusao()}
        onCancelar={() => setExcluir(null)}
      >
        Excluir o rascunho <strong>{excluir?.titulo}</strong> não pode ser desfeito. (Campanhas ativas ou encerradas
        não têm botão de excluir, para não perder o vínculo com as doações.)
      </ConfirmarModal>
    </>
  )
}
