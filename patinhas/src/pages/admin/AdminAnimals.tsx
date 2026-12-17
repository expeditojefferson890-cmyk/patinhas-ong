import { FormEvent, useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { StatusBadge } from '@/components/StatusBadge'
import { CampoImagem } from '@/components/admin/CampoImagem'
import { Caixa } from '@/components/admin/Campos'
import { ConfirmarModal } from '@/components/admin/ConfirmarModal'
import { Alerta, Badge, Button, EmptyState, ErrorState, Input, LoadingState, Modal, Select, Table, Textarea, useToast } from '@/components/ui'
import { useConsulta } from '@/hooks/useConsulta'
import { dados, exigirLinhas } from '@/lib/consultas'
import { traduzirErro } from '@/lib/erros'
import { FASE, ESPECIE, PORTE, SEXO, STATUS_ANIMAL, nuloSeVazio, numeroOuNulo, opcoes } from '@/lib/labels'
import { supabase } from '@/lib/supabase'
import { usePagina } from '@/hooks/usePagina'

interface Animal {
  id: string
  nome: string
  especie: string
  raca: string | null
  idade_aproximada: string | null
  fase: string
  sexo: string
  porte: string
  cidade: string
  status: string
  data_resgate: string | null
  meta_mensal_apadrinhamento: number | null
  resumo: string | null
  historia: string | null
  personalidade: string | null
  saude: string | null
  recomendacoes: string | null
  precisa_padrinho: boolean
  necessidades_especiais: string | null
  vacinado: boolean
  castrado: boolean
  imagem_url: string | null
  publicado: boolean
}

interface Form {
  nome: string
  especie: string
  raca: string
  idade_aproximada: string
  fase: string
  sexo: string
  porte: string
  cidade: string
  status: string
  data_resgate: string
  meta_mensal: string
  resumo: string
  historia: string
  personalidade: string
  saude: string
  recomendacoes: string
  precisa_padrinho: boolean
  necessidades_especiais: string
  vacinado: boolean
  castrado: boolean
  imagem_url: string
  publicado: boolean
}

const FORM_VAZIO: Form = {
  nome: '',
  especie: 'cao',
  raca: '',
  idade_aproximada: '',
  fase: 'adulto',
  sexo: 'macho',
  porte: 'medio',
  cidade: 'Fortaleza',
  status: 'disponivel',
  data_resgate: '',
  meta_mensal: '',
  resumo: '',
  historia: '',
  personalidade: '',
  saude: '',
  recomendacoes: '',
  precisa_padrinho: false,
  necessidades_especiais: '',
  vacinado: false,
  castrado: false,
  imagem_url: '',
  publicado: false,
}

function doAnimal(a: Animal): Form {
  return {
    nome: a.nome,
    especie: a.especie,
    raca: a.raca ?? '',
    idade_aproximada: a.idade_aproximada ?? '',
    fase: a.fase,
    sexo: a.sexo,
    porte: a.porte,
    cidade: a.cidade,
    status: a.status,
    data_resgate: a.data_resgate ?? '',
    meta_mensal: a.meta_mensal_apadrinhamento === null ? '' : String(a.meta_mensal_apadrinhamento),
    resumo: a.resumo ?? '',
    historia: a.historia ?? '',
    personalidade: a.personalidade ?? '',
    saude: a.saude ?? '',
    recomendacoes: a.recomendacoes ?? '',
    precisa_padrinho: a.precisa_padrinho,
    necessidades_especiais: a.necessidades_especiais ?? '',
    vacinado: a.vacinado,
    castrado: a.castrado,
    imagem_url: a.imagem_url ?? '',
    publicado: a.publicado,
  }
}

function paraPayload(f: Form): { erro: string } | { payload: Record<string, unknown> } {
  if (f.nome.trim() === '') return { erro: 'Informe o nome do animal.' }
  if (f.cidade.trim() === '') return { erro: 'Informe a cidade.' }
  const meta = numeroOuNulo(f.meta_mensal)
  if (meta !== null && (Number.isNaN(meta) || meta < 0)) return { erro: 'A meta mensal precisa ser um número maior ou igual a zero.' }
  return {
    payload: {
      nome: f.nome.trim(),
      especie: f.especie,
      raca: nuloSeVazio(f.raca),
      idade_aproximada: nuloSeVazio(f.idade_aproximada),
      fase: f.fase,
      sexo: f.sexo,
      porte: f.porte,
      cidade: f.cidade.trim(),
      status: f.status,
      data_resgate: nuloSeVazio(f.data_resgate),
      meta_mensal_apadrinhamento: meta,
      resumo: nuloSeVazio(f.resumo),
      historia: nuloSeVazio(f.historia),
      personalidade: nuloSeVazio(f.personalidade),
      saude: nuloSeVazio(f.saude),
      recomendacoes: nuloSeVazio(f.recomendacoes),
      precisa_padrinho: f.precisa_padrinho,
      necessidades_especiais: nuloSeVazio(f.necessidades_especiais),
      vacinado: f.vacinado,
      castrado: f.castrado,
      imagem_url: nuloSeVazio(f.imagem_url),
      publicado: f.publicado,
    },
  }
}

export default function AdminAnimals() {
  usePagina('Painel — Animais', null, false)
  const { toast } = useToast()
  const [busca, setBusca] = useState('')
  const [filtroPublicado, setFiltroPublicado] = useState('todos')
  const [editando, setEditando] = useState<{ id: string | null } | null>(null)
  const [form, setForm] = useState<Form>(FORM_VAZIO)
  const [erroForm, setErroForm] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [excluir, setExcluir] = useState<Animal | null>(null)
  const [excluindo, setExcluindo] = useState(false)

  const { data, loading, error, reload } = useConsulta<Animal[]>(async () => {
    const r = await supabase.from('animals').select('*').order('created_at', { ascending: false })
    return dados(r) as Animal[]
  }, [])

  const set = <K extends keyof Form>(campo: K, valor: Form[K]) => setForm((f) => ({ ...f, [campo]: valor }))

  function abrirNovo() {
    setForm(FORM_VAZIO)
    setErroForm(null)
    setEditando({ id: null })
  }

  function abrirEdicao(a: Animal) {
    setForm(doAnimal(a))
    setErroForm(null)
    setEditando({ id: a.id })
  }

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErroForm(null)
    const r = paraPayload(form)
    if ('erro' in r) return setErroForm(r.erro)

    setSalvando(true)
    try {
      const consulta = editando?.id
        ? supabase.from('animals').update(r.payload).eq('id', editando.id).select('id')
        : supabase.from('animals').insert(r.payload).select('id')
      exigirLinhas(await consulta)
      toast(editando?.id ? 'Animal atualizado.' : 'Animal cadastrado.', 'success')
      setEditando(null)
      reload()
    } catch (err) {
      setErroForm(traduzirErro(err))
    } finally {
      setSalvando(false)
    }
  }

  async function alternarPublicado(a: Animal) {
    try {
      exigirLinhas(await supabase.from('animals').update({ publicado: !a.publicado }).eq('id', a.id).select('id'))
      toast(a.publicado ? 'Animal despublicado.' : 'Animal publicado.', 'success')
      reload()
    } catch (err) {
      toast(traduzirErro(err), 'error')
    }
  }

  async function confirmarExclusao() {
    if (!excluir) return
    setExcluindo(true)
    try {
      exigirLinhas(await supabase.from('animals').delete().eq('id', excluir.id).select('id'))
      toast('Animal excluído.', 'success')
      setExcluir(null)
      reload()
    } catch (err) {
      toast(traduzirErro(err), 'error')
      setExcluir(null)
    } finally {
      setExcluindo(false)
    }
  }

  const lista = (data ?? []).filter(
    (a) =>
      (filtroPublicado === 'todos' || (filtroPublicado === 'sim') === a.publicado) &&
      a.nome.toLowerCase().includes(busca.trim().toLowerCase()),
  )

  return (
    <>
      <PageHeader
        title="Animais"
        description="Só animais publicados aparecem no site. Marque como 'Adotado' quando a adoção for concluída."
        action={<Button onClick={abrirNovo}>Novo animal</Button>}
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <Input label="Buscar por nome" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <Select
          label="Publicação"
          value={filtroPublicado}
          onChange={(e) => setFiltroPublicado(e.target.value)}
          options={[
            { value: 'todos', label: 'Todos' },
            { value: 'sim', label: 'Publicados' },
            { value: 'nao', label: 'Não publicados' },
          ]}
        />
      </div>

      {loading && !data && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && data.length === 0 && (
        <EmptyState title="Nenhum animal cadastrado" action={<Button onClick={abrirNovo}>Cadastrar o primeiro</Button>} />
      )}
      {data && data.length > 0 && (
        <Table
          rows={lista}
          rowKey={(a) => a.id}
          emptyText="Nenhum animal com esses filtros."
          columns={[
            {
              header: 'Animal',
              cell: (a) => (
                <div className="flex items-center gap-3">
                  {a.imagem_url ? (
                    <img src={a.imagem_url} alt="" className="h-10 w-10 rounded-lg object-cover" />
                  ) : (
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-soft" aria-hidden="true">
                      {a.especie === 'gato' ? '🐱' : '🐶'}
                    </span>
                  )}
                  <span className="font-medium">{a.nome}</span>
                </div>
              ),
            },
            { header: 'Espécie', cell: (a) => `${ESPECIE[a.especie as keyof typeof ESPECIE] ?? a.especie} · ${PORTE[a.porte as keyof typeof PORTE] ?? a.porte}` },
            { header: 'Situação', cell: (a) => <StatusBadge status={a.status} /> },
            { header: 'Site', cell: (a) => <Badge tone={a.publicado ? 'green' : 'gray'}>{a.publicado ? 'Publicado' : 'Oculto'}</Badge> },
            {
              header: 'Ações',
              cell: (a) => (
                <div className="flex flex-wrap gap-1">
                  <Button variant="secondary" size="sm" onClick={() => abrirEdicao(a)}>Editar</Button>
                  <Button variant="ghost" size="sm" onClick={() => void alternarPublicado(a)}>
                    {a.publicado ? 'Despublicar' : 'Publicar'}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setExcluir(a)}>Excluir</Button>
                </div>
              ),
            },
          ]}
        />
      )}

      <Modal
        open={editando !== null}
        onClose={() => (salvando ? undefined : setEditando(null))}
        title={editando?.id ? 'Editar animal' : 'Novo animal'}
        size="xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditando(null)} disabled={salvando}>Cancelar</Button>
            <Button type="submit" form="form-animal" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar'}</Button>
          </>
        }
      >
        <form id="form-animal" onSubmit={salvar} className="space-y-4">
          {erroForm && <Alerta>{erroForm}</Alerta>}
          <div className="grid gap-4 sm:grid-cols-3">
            <Input label="Nome *" required maxLength={80} value={form.nome} onChange={(e) => set('nome', e.target.value)} />
            <Select label="Espécie *" value={form.especie} onChange={(e) => set('especie', e.target.value)} options={opcoes(ESPECIE)} />
            <Input label="Raça" value={form.raca} onChange={(e) => set('raca', e.target.value)} />
            <Input label="Idade aproximada" placeholder="2 anos, 8 meses…" value={form.idade_aproximada} onChange={(e) => set('idade_aproximada', e.target.value)} />
            <Select label="Fase *" value={form.fase} onChange={(e) => set('fase', e.target.value)} options={opcoes(FASE)} />
            <Select label="Sexo *" value={form.sexo} onChange={(e) => set('sexo', e.target.value)} options={opcoes(SEXO)} />
            <Select label="Porte *" value={form.porte} onChange={(e) => set('porte', e.target.value)} options={opcoes(PORTE)} />
            <Input label="Cidade *" required value={form.cidade} onChange={(e) => set('cidade', e.target.value)} />
            <Select label="Situação *" value={form.status} onChange={(e) => set('status', e.target.value)} options={opcoes(STATUS_ANIMAL)} />
            <Input label="Data do resgate" type="date" value={form.data_resgate} onChange={(e) => set('data_resgate', e.target.value)} />
            <Input label="Meta mensal de apadrinhamento (R$)" inputMode="decimal" placeholder="150,00" value={form.meta_mensal} onChange={(e) => set('meta_mensal', e.target.value)} />
          </div>

          <CampoImagem rotulo="Foto" pasta="animais" valor={form.imagem_url} onChange={(v) => set('imagem_url', v)} />

          <Textarea label="Resumo" rows={2} value={form.resumo} onChange={(e) => set('resumo', e.target.value)} />
          <Textarea label="História" rows={3} value={form.historia} onChange={(e) => set('historia', e.target.value)} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Textarea label="Personalidade" rows={3} value={form.personalidade} onChange={(e) => set('personalidade', e.target.value)} />
            <Textarea label="Saúde" rows={3} value={form.saude} onChange={(e) => set('saude', e.target.value)} />
            <Textarea label="Recomendações" rows={3} value={form.recomendacoes} onChange={(e) => set('recomendacoes', e.target.value)} />
            <Textarea label="Necessidades especiais" rows={3} value={form.necessidades_especiais} onChange={(e) => set('necessidades_especiais', e.target.value)} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Caixa rotulo="Vacinado" checked={form.vacinado} onChange={(v) => set('vacinado', v)} />
            <Caixa rotulo="Castrado" checked={form.castrado} onChange={(v) => set('castrado', v)} />
            <Caixa rotulo="Precisa de padrinho" checked={form.precisa_padrinho} onChange={(v) => set('precisa_padrinho', v)} />
            <Caixa rotulo="Publicado no site" checked={form.publicado} onChange={(v) => set('publicado', v)} ajuda="Desmarcado, o animal fica oculto para os visitantes." />
          </div>
        </form>
      </Modal>

      <ConfirmarModal
        aberto={excluir !== null}
        titulo="Excluir animal"
        textoConfirmar="Excluir"
        perigo
        ocupado={excluindo}
        onConfirmar={() => void confirmarExclusao()}
        onCancelar={() => setExcluir(null)}
      >
        Excluir <strong>{excluir?.nome}</strong> não pode ser desfeito. Se o animal tiver solicitações de adoção ou
        apadrinhamentos, o banco vai recusar. Nesse caso, prefira despublicar ou marcar como adotado.
      </ConfirmarModal>
    </>
  )
}
