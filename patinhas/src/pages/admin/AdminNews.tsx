import { FormEvent, useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { CampoImagem } from '@/components/admin/CampoImagem'
import { Caixa } from '@/components/admin/Campos'
import { ConfirmarModal } from '@/components/admin/ConfirmarModal'
import { Alerta, Badge, Button, EmptyState, ErrorState, Input, LoadingState, Modal, Table, Textarea, useToast } from '@/components/ui'
import { useConsulta } from '@/hooks/useConsulta'
import { dados, exigirLinhas } from '@/lib/consultas'
import { traduzirErro } from '@/lib/erros'
import { formatDateLocal } from '@/lib/format'
import { nuloSeVazio } from '@/lib/labels'
import { supabase } from '@/lib/supabase'
import { usePagina } from '@/hooks/usePagina'

interface Noticia {
  id: string
  titulo: string
  slug: string
  resumo: string | null
  conteudo: string | null
  imagem_url: string | null
  publicada: boolean
  publicada_em: string | null
  created_at: string
}

interface Form {
  titulo: string
  slug: string
  resumo: string
  conteudo: string
  imagem_url: string
  publicada: boolean
}

const FORM_VAZIO: Form = { titulo: '', slug: '', resumo: '', conteudo: '', imagem_url: '', publicada: false }

/** "Mutirão de castração 2027!" → "mutirao-de-castracao-2027" */
function gerarSlug(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

const SLUG_OK = /^[a-z0-9]+(-[a-z0-9]+)*$/

export default function AdminNews() {
  usePagina('Painel — Notícias', null, false)
  const { toast } = useToast()
  const [editando, setEditando] = useState<{ item: Noticia | null } | null>(null)
  const [form, setForm] = useState<Form>(FORM_VAZIO)
  const [slugManual, setSlugManual] = useState(false)
  const [erroForm, setErroForm] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [excluir, setExcluir] = useState<Noticia | null>(null)
  const [excluindo, setExcluindo] = useState(false)

  const { data, loading, error, reload } = useConsulta<Noticia[]>(async () => {
    const r = await supabase.from('news').select('*').order('created_at', { ascending: false })
    return dados(r) as Noticia[]
  }, [])

  const set = <K extends keyof Form>(campo: K, valor: Form[K]) => setForm((f) => ({ ...f, [campo]: valor }))

  function abrirNovo() {
    setForm(FORM_VAZIO)
    setSlugManual(false)
    setErroForm(null)
    setEditando({ item: null })
  }

  function abrirEdicao(n: Noticia) {
    setForm({
      titulo: n.titulo,
      slug: n.slug,
      resumo: n.resumo ?? '',
      conteudo: n.conteudo ?? '',
      imagem_url: n.imagem_url ?? '',
      publicada: n.publicada,
    })
    setSlugManual(true) // não mexe no endereço de uma notícia que já existe
    setErroForm(null)
    setEditando({ item: n })
  }

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErroForm(null)
    if (form.titulo.trim() === '') return setErroForm('Informe o título.')
    const slug = form.slug.trim() || gerarSlug(form.titulo)
    if (!SLUG_OK.test(slug)) return setErroForm('O endereço (slug) só pode ter letras minúsculas, números e hífens.')

    const anterior = editando?.item ?? null
    const payload: Record<string, unknown> = {
      titulo: form.titulo.trim(),
      slug,
      resumo: nuloSeVazio(form.resumo),
      conteudo: nuloSeVazio(form.conteudo),
      imagem_url: nuloSeVazio(form.imagem_url),
      publicada: form.publicada,
      // guarda a data da primeira publicação
      publicada_em: form.publicada ? (anterior?.publicada_em ?? new Date().toISOString()) : (anterior?.publicada_em ?? null),
    }

    setSalvando(true)
    try {
      const consulta = anterior
        ? supabase.from('news').update(payload).eq('id', anterior.id).select('id')
        : supabase.from('news').insert(payload).select('id')
      exigirLinhas(await consulta)
      toast(anterior ? 'Notícia atualizada.' : 'Notícia criada.', 'success')
      setEditando(null)
      reload()
    } catch (err) {
      setErroForm(traduzirErro(err))
    } finally {
      setSalvando(false)
    }
  }

  async function alternarPublicada(n: Noticia) {
    try {
      const publicando = !n.publicada
      exigirLinhas(
        await supabase
          .from('news')
          .update({ publicada: publicando, publicada_em: publicando ? (n.publicada_em ?? new Date().toISOString()) : n.publicada_em })
          .eq('id', n.id)
          .select('id'),
      )
      toast(publicando ? 'Notícia publicada.' : 'Notícia despublicada.', 'success')
      reload()
    } catch (err) {
      toast(traduzirErro(err), 'error')
    }
  }

  async function confirmarExclusao() {
    if (!excluir) return
    setExcluindo(true)
    try {
      exigirLinhas(await supabase.from('news').delete().eq('id', excluir.id).select('id'))
      toast('Notícia excluída.', 'success')
      reload()
    } catch (err) {
      toast(traduzirErro(err), 'error')
    } finally {
      setExcluir(null)
      setExcluindo(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Notícias"
        description="Só notícias publicadas aparecem no site."
        action={<Button onClick={abrirNovo}>Nova notícia</Button>}
      />

      {loading && !data && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && data.length === 0 && <EmptyState title="Nenhuma notícia ainda" action={<Button onClick={abrirNovo}>Escrever a primeira</Button>} />}
      {data && data.length > 0 && (
        <Table
          rows={data}
          rowKey={(n) => n.id}
          columns={[
            { header: 'Título', cell: (n) => <span className="font-medium">{n.titulo}</span> },
            { header: 'Situação', cell: (n) => <Badge tone={n.publicada ? 'green' : 'gray'}>{n.publicada ? 'Publicada' : 'Rascunho'}</Badge> },
            { header: 'Publicada em', cell: (n) => (n.publicada_em ? formatDateLocal(n.publicada_em) : '—') },
            {
              header: 'Ações',
              cell: (n) => (
                <div className="flex flex-wrap gap-1">
                  <Button variant="secondary" size="sm" onClick={() => abrirEdicao(n)}>Editar</Button>
                  <Button variant="ghost" size="sm" onClick={() => void alternarPublicada(n)}>
                    {n.publicada ? 'Despublicar' : 'Publicar'}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setExcluir(n)}>Excluir</Button>
                </div>
              ),
            },
          ]}
        />
      )}

      <Modal
        open={editando !== null}
        onClose={() => (salvando ? undefined : setEditando(null))}
        title={editando?.item ? 'Editar notícia' : 'Nova notícia'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditando(null)} disabled={salvando}>Cancelar</Button>
            <Button type="submit" form="form-noticia" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar'}</Button>
          </>
        }
      >
        <form id="form-noticia" onSubmit={salvar} className="space-y-4">
          {erroForm && <Alerta>{erroForm}</Alerta>}
          <Input
            label="Título *"
            required
            maxLength={200}
            value={form.titulo}
            onChange={(e) => {
              const titulo = e.target.value
              setForm((f) => ({ ...f, titulo, slug: slugManual ? f.slug : gerarSlug(titulo) }))
            }}
          />
          <Input
            label="Endereço (slug)"
            hint="Gerado a partir do título. Só letras minúsculas, números e hífens."
            value={form.slug}
            onChange={(e) => {
              setSlugManual(true)
              set('slug', e.target.value)
            }}
          />
          <Textarea label="Resumo" rows={2} value={form.resumo} onChange={(e) => set('resumo', e.target.value)} />
          <Textarea label="Conteúdo" rows={8} value={form.conteudo} onChange={(e) => set('conteudo', e.target.value)} />
          <CampoImagem rotulo="Imagem de capa" pasta="noticias" valor={form.imagem_url} onChange={(v) => set('imagem_url', v)} />
          <Caixa rotulo="Publicada" checked={form.publicada} onChange={(v) => set('publicada', v)} ajuda="Desmarcada, a notícia fica como rascunho e não aparece no site." />
        </form>
      </Modal>

      <ConfirmarModal
        aberto={excluir !== null}
        titulo="Excluir notícia"
        textoConfirmar="Excluir"
        perigo
        ocupado={excluindo}
        onConfirmar={() => void confirmarExclusao()}
        onCancelar={() => setExcluir(null)}
      >
        Excluir <strong>{excluir?.titulo}</strong> não pode ser desfeito.
      </ConfirmarModal>
    </>
  )
}
