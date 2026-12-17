import { FormEvent, useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { CampoImagem } from '@/components/admin/CampoImagem'
import { Alerta, Button, Card, ErrorState, Input, LoadingState, Select, Textarea, useToast } from '@/components/ui'
import { useConsulta } from '@/hooks/useConsulta'
import { dados, exigirLinhas } from '@/lib/consultas'
import { traduzirErro } from '@/lib/erros'
import { TIPO_PIX, nuloSeVazio, opcoes } from '@/lib/labels'
import { supabase } from '@/lib/supabase'
import { usePagina } from '@/hooks/usePagina'

interface Faq {
  pergunta: string
  resposta: string
}

interface Config {
  id: string
  nome_ong: string
  slogan: string | null
  sobre: string | null
  logo_url: string | null
  email_contato: string | null
  telefone: string | null
  whatsapp: string | null
  endereco: string | null
  cidade: string | null
  estado: string | null
  instagram: string | null
  chave_pix: string | null
  tipo_chave_pix: string | null
  nome_recebedor: string | null
  qr_code_pix_url: string | null
  instrucoes_doacao: string | null
  regras_adocao: string | null
  regras_apadrinhamento: string | null
  faq: Faq[] | null
}

interface Form {
  nome_ong: string
  slogan: string
  sobre: string
  logo_url: string
  email_contato: string
  telefone: string
  whatsapp: string
  endereco: string
  cidade: string
  estado: string
  instagram: string
  chave_pix: string
  tipo_chave_pix: string
  nome_recebedor: string
  qr_code_pix_url: string
  instrucoes_doacao: string
  regras_adocao: string
  regras_apadrinhamento: string
  faq: Faq[]
}

function doRegistro(c: Config | null): Form {
  return {
    nome_ong: c?.nome_ong ?? 'Patinhas',
    slogan: c?.slogan ?? '',
    sobre: c?.sobre ?? '',
    logo_url: c?.logo_url ?? '',
    email_contato: c?.email_contato ?? '',
    telefone: c?.telefone ?? '',
    whatsapp: c?.whatsapp ?? '',
    endereco: c?.endereco ?? '',
    cidade: c?.cidade ?? 'Fortaleza',
    estado: c?.estado ?? 'CE',
    instagram: c?.instagram ?? '',
    chave_pix: c?.chave_pix ?? '',
    tipo_chave_pix: c?.tipo_chave_pix ?? '',
    nome_recebedor: c?.nome_recebedor ?? '',
    qr_code_pix_url: c?.qr_code_pix_url ?? '',
    instrucoes_doacao: c?.instrucoes_doacao ?? '',
    regras_adocao: c?.regras_adocao ?? '',
    regras_apadrinhamento: c?.regras_apadrinhamento ?? '',
    faq: c?.faq ?? [],
  }
}

function Formulario({ config, aoSalvar }: { config: Config | null; aoSalvar: () => void }) {
  const { toast } = useToast()
  const [form, setForm] = useState<Form>(doRegistro(config))
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  const set = <K extends keyof Form>(campo: K, valor: Form[K]) => setForm((f) => ({ ...f, [campo]: valor }))

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErro(null)
    if (form.nome_ong.trim() === '') return setErro('Informe o nome da ONG.')
    if (form.tipo_chave_pix === '' && form.chave_pix.trim() !== '') return setErro('Escolha o tipo da chave Pix.')

    const payload = {
      nome_ong: form.nome_ong.trim(),
      slogan: nuloSeVazio(form.slogan),
      sobre: nuloSeVazio(form.sobre),
      logo_url: nuloSeVazio(form.logo_url),
      email_contato: nuloSeVazio(form.email_contato),
      telefone: nuloSeVazio(form.telefone),
      whatsapp: nuloSeVazio(form.whatsapp),
      endereco: nuloSeVazio(form.endereco),
      cidade: nuloSeVazio(form.cidade),
      estado: nuloSeVazio(form.estado),
      instagram: nuloSeVazio(form.instagram),
      chave_pix: nuloSeVazio(form.chave_pix),
      tipo_chave_pix: nuloSeVazio(form.tipo_chave_pix),
      nome_recebedor: nuloSeVazio(form.nome_recebedor),
      qr_code_pix_url: nuloSeVazio(form.qr_code_pix_url),
      instrucoes_doacao: nuloSeVazio(form.instrucoes_doacao),
      regras_adocao: nuloSeVazio(form.regras_adocao),
      regras_apadrinhamento: nuloSeVazio(form.regras_apadrinhamento),
      faq: form.faq
        .filter((f) => f.pergunta.trim() !== '' && f.resposta.trim() !== '')
        .map((f) => ({ pergunta: f.pergunta.trim(), resposta: f.resposta.trim() })),
    }

    setSalvando(true)
    try {
      const consulta = config
        ? supabase.from('site_settings').update(payload).eq('id', config.id).select('id')
        : supabase.from('site_settings').insert(payload).select('id')
      exigirLinhas(await consulta)
      toast('Configurações salvas.', 'success')
      aoSalvar()
    } catch (err) {
      setErro(traduzirErro(err))
    } finally {
      setSalvando(false)
    }
  }

  return (
    <form onSubmit={salvar} className="space-y-6">
      <Alerta tom="info">
        Tudo o que está nesta página é <strong>público</strong> (qualquer visitante pode ler). Nunca coloque senhas ou dados
        privados aqui.
      </Alerta>
      {erro && <Alerta>{erro}</Alerta>}

      <Card className="space-y-4">
        <h3 className="!text-lg">Identidade</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Nome da ONG *" required value={form.nome_ong} onChange={(e) => set('nome_ong', e.target.value)} />
          <Input label="Slogan" value={form.slogan} onChange={(e) => set('slogan', e.target.value)} />
        </div>
        <Textarea label="Sobre a ONG" rows={4} value={form.sobre} onChange={(e) => set('sobre', e.target.value)} />
        <CampoImagem rotulo="Logo" pasta="logo" valor={form.logo_url} onChange={(v) => set('logo_url', v)} />
      </Card>

      <Card className="space-y-4">
        <h3 className="!text-lg">Contato</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="E-mail de contato" type="email" value={form.email_contato} onChange={(e) => set('email_contato', e.target.value)} />
          <Input label="Instagram" placeholder="@patinhas" value={form.instagram} onChange={(e) => set('instagram', e.target.value)} />
          <Input label="Telefone" value={form.telefone} onChange={(e) => set('telefone', e.target.value)} />
          <Input label="WhatsApp" value={form.whatsapp} onChange={(e) => set('whatsapp', e.target.value)} />
          <Input label="Endereço" value={form.endereco} onChange={(e) => set('endereco', e.target.value)} />
          <div className="grid grid-cols-[1fr_90px] gap-4">
            <Input label="Cidade" value={form.cidade} onChange={(e) => set('cidade', e.target.value)} />
            <Input label="UF" maxLength={2} value={form.estado} onChange={(e) => set('estado', e.target.value.toUpperCase())} />
          </div>
        </div>
      </Card>

      <Card className="space-y-4">
        <h3 className="!text-lg">Doações (Pix)</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <Input label="Chave Pix" value={form.chave_pix} onChange={(e) => set('chave_pix', e.target.value)} />
          <Select label="Tipo da chave" value={form.tipo_chave_pix} onChange={(e) => set('tipo_chave_pix', e.target.value)} options={[{ value: '', label: '—' }, ...opcoes(TIPO_PIX)]} />
          <Input label="Nome do recebedor" value={form.nome_recebedor} onChange={(e) => set('nome_recebedor', e.target.value)} />
        </div>
        <CampoImagem rotulo="QR code do Pix (aparece na página de doações)" pasta="pix" valor={form.qr_code_pix_url} onChange={(v) => set('qr_code_pix_url', v)} />
        <Textarea label="Instruções para doar" rows={3} value={form.instrucoes_doacao} onChange={(e) => set('instrucoes_doacao', e.target.value)} />
      </Card>

      <Card className="space-y-4">
        <h3 className="!text-lg">Regras</h3>
        <Textarea label="Regras de adoção" rows={4} value={form.regras_adocao} onChange={(e) => set('regras_adocao', e.target.value)} />
        <Textarea label="Regras de apadrinhamento" rows={4} value={form.regras_apadrinhamento} onChange={(e) => set('regras_apadrinhamento', e.target.value)} />
      </Card>

      <Card className="space-y-4">
        <h3 className="!text-lg">Perguntas frequentes (FAQ)</h3>
        {form.faq.length === 0 && <p className="text-sm text-ink-soft">Nenhuma pergunta cadastrada.</p>}
        {form.faq.map((f, i) => (
          <div key={i} className="space-y-2 rounded-xl border border-sand-line bg-white/60 p-3">
            <Input
              aria-label={`Pergunta ${i + 1}`}
              placeholder="Pergunta"
              value={f.pergunta}
              onChange={(e) => set('faq', form.faq.map((x, j) => (j === i ? { ...x, pergunta: e.target.value } : x)))}
            />
            <Textarea
              aria-label={`Resposta ${i + 1}`}
              placeholder="Resposta"
              rows={3}
              value={f.resposta}
              onChange={(e) => set('faq', form.faq.map((x, j) => (j === i ? { ...x, resposta: e.target.value } : x)))}
            />
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" disabled={i === 0} onClick={() => set('faq', trocar(form.faq, i, i - 1))}>Subir</Button>
              <Button variant="ghost" size="sm" disabled={i === form.faq.length - 1} onClick={() => set('faq', trocar(form.faq, i, i + 1))}>Descer</Button>
              <Button variant="ghost" size="sm" onClick={() => set('faq', form.faq.filter((_, j) => j !== i))}>Remover</Button>
            </div>
          </div>
        ))}
        <Button variant="secondary" size="sm" onClick={() => set('faq', [...form.faq, { pergunta: '', resposta: '' }])}>
          Adicionar pergunta
        </Button>
      </Card>

      <Button type="submit" size="lg" disabled={salvando}>
        {salvando ? 'Salvando…' : 'Salvar configurações'}
      </Button>
    </form>
  )
}

function trocar<T>(lista: T[], a: number, b: number): T[] {
  const copia = [...lista]
  ;[copia[a], copia[b]] = [copia[b], copia[a]]
  return copia
}

export default function AdminSettings() {
  usePagina('Painel — Configurações', null, false)
  const { data, loading, error, reload } = useConsulta<{ config: Config | null }>(async () => {
    const r = await supabase.from('site_settings').select('*').limit(1).maybeSingle()
    return { config: dados(r) as Config | null }
  }, [])

  return (
    <>
      <PageHeader title="Configurações da ONG" description="Dados que aparecem no site público." />
      {loading && !data && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {/* key: recria o formulário com os dados novos depois de salvar */}
      {data && <Formulario key={data.config?.id ?? 'novo'} config={data.config} aoSalvar={reload} />}
    </>
  )
}
