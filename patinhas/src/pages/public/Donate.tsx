import { FormEvent, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { AvisoConferencia, PixBox } from '@/components/publico/PixBox'
import { Alerta, Button, ButtonLink, Card, ErrorState, Input, LoadingState, Select, Textarea } from '@/components/ui'
import { useAuth } from '@/contexts/AuthContext'
import { useConfig } from '@/hooks/useConfig'
import { useConsulta } from '@/hooks/useConsulta'
import { dados } from '@/lib/consultas'
import { traduzirErro } from '@/lib/erros'
import { cn } from '@/lib/cn'
import { formatBRL } from '@/lib/format'
import { nuloSeVazio } from '@/lib/labels'
import { ErroImagem, enviarComprovante } from '@/lib/storage'
import { supabase } from '@/lib/supabase'
import { UUID_OK, lerValor } from '@/lib/validar'
import type { Config } from '@/types/publico'
import { usePagina } from '@/hooks/usePagina'

const SUGERIDOS = [20, 50, 100, 200]

interface CampanhaOpcao {
  id: string
  titulo: string
}

function FormDoacao({ tipo, campanhas, userId, nome, email }: { tipo: 'dinheiro' | 'produtos'; campanhas: CampanhaOpcao[]; userId: string; nome: string; email: string | null }) {
  const [params] = useSearchParams()
  const inicial = params.get('campanha') ?? ''
  const [campanha, setCampanha] = useState(campanhas.some((c) => c.id === inicial) ? inicial : '')
  const [sugerido, setSugerido] = useState<number | 'outro'>(50)
  const [outro, setOutro] = useState('')
  const [produtos, setProdutos] = useState('')
  const [obs, setObs] = useState('')
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [feito, setFeito] = useState<{ tipo: 'dinheiro' | 'produtos' } | null>(null)

  async function enviar(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    setErro(null)

    let valor: number | null = null
    if (tipo === 'dinheiro') {
      valor = sugerido === 'outro' ? lerValor(outro) : sugerido
      if (!Number.isFinite(valor) || valor <= 0) return setErro('Informe um valor válido, por exemplo 50 ou 50,00.')
      if (valor > 1000000) return setErro('Esse valor é muito alto. Fale com a equipe pela página de contato.')
    } else if (produtos.trim().length < 3) {
      return setErro('Descreva o que você quer doar (ração, remédios, cobertores…).')
    }

    setEnviando(true)
    try {
      const comprovante = tipo === 'dinheiro' && arquivo ? await enviarComprovante(arquivo, userId) : null
      const { error } = await supabase.from('donations').insert({
        user_id: userId,
        tipo,
        valor,
        campaign_id: campanha || null,
        forma_pagamento: 'pix',
        nome_doador: nome,
        email_doador: email,
        descricao_produtos: tipo === 'produtos' ? produtos.trim() : null,
        // Nunca "confirmada": quem confirma é a equipe.
        status: comprovante ? 'aguardando_confirmacao' : 'informada',
        observacoes: nuloSeVazio(obs),
        comprovante_path: comprovante,
      })
      if (error) throw error
      setFeito({ tipo })
    } catch (err) {
      setErro(err instanceof ErroImagem ? err.message : traduzirErro(err))
    } finally {
      setEnviando(false)
    }
  }

  if (feito) {
    return (
      <div className="space-y-4">
        <Alerta tom="sucesso">
          <strong>Doação registrada — ainda pendente.</strong>{' '}
          {feito.tipo === 'dinheiro'
            ? 'Ela só será confirmada depois que a equipe conferir o comprovante do Pix.'
            : 'A equipe vai entrar em contato para combinar a entrega e confirmar o recebimento.'}{' '}
          Você será avisado(a) em Minha área quando o status mudar.
        </Alerta>
        <div className="flex flex-wrap gap-3">
          <ButtonLink to="/minha-area/doacoes" variant="secondary" size="sm">Ver minhas doações</ButtonLink>
          <Button variant="ghost" size="sm" onClick={() => { setFeito(null); setObs(''); setArquivo(null); setProdutos(''); setOutro('') }}>Registrar outra</Button>
        </div>
      </div>
    )
  }

  return (
    <form className="space-y-4" onSubmit={enviar} noValidate>
      {erro && <Alerta>{erro}</Alerta>}
      <Select
        label="Para onde vai sua doação? (opcional)"
        value={campanha}
        onChange={(e) => setCampanha(e.target.value)}
        options={[{ value: '', label: 'Onde for mais necessário' }, ...campanhas.map((c) => ({ value: c.id, label: c.titulo }))]}
      />

      {tipo === 'dinheiro' ? (
        <>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Valor</legend>
            <div className="flex flex-wrap gap-2">
              {SUGERIDOS.map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={sugerido === v}
                  onClick={() => setSugerido(v)}
                  className={cn('rounded-full border px-4 py-1.5 text-sm font-medium', sugerido === v ? 'border-brand bg-brand text-white' : 'border-brand text-brand hover:bg-brand-soft')}
                >
                  {formatBRL(v)}
                </button>
              ))}
              <button
                type="button"
                aria-pressed={sugerido === 'outro'}
                onClick={() => setSugerido('outro')}
                className={cn('rounded-full border px-4 py-1.5 text-sm font-medium', sugerido === 'outro' ? 'border-brand bg-brand text-white' : 'border-brand text-brand hover:bg-brand-soft')}
              >
                Outro valor
              </button>
            </div>
          </fieldset>
          {sugerido === 'outro' && <Input label="Outro valor (R$)" inputMode="decimal" placeholder="75,00" value={outro} onChange={(e) => setOutro(e.target.value)} />}
          <Input
            label="Comprovante do Pix (opcional, mas acelera a conferência)"
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
            hint="Imagem ou PDF de até 5 MB. Só você e a equipe conseguem ver."
          />
        </>
      ) : (
        <Textarea label="O que você quer doar? *" rows={4} maxLength={2000} placeholder="Ex.: 10 kg de ração para filhotes, 3 cobertores" value={produtos} onChange={(e) => setProdutos(e.target.value)} />
      )}

      <Textarea label="Recado para a equipe (opcional)" rows={2} maxLength={1000} value={obs} onChange={(e) => setObs(e.target.value)} />
      <Button type="submit" size="lg" className="w-full" disabled={enviando}>
        {enviando ? 'Registrando…' : tipo === 'dinheiro' ? 'Já fiz o Pix: registrar doação' : 'Registrar doação de produtos'}
      </Button>
    </form>
  )
}

export default function Donate() {
  usePagina('Doações', 'Doe por Pix ou entregue produtos para a Patinhas. A doação é confirmada pela equipe depois de conferir o comprovante.')
  const { user, profile } = useAuth()
  const location = useLocation()
  const { data: cfg, loading: carregandoCfg, error: erroCfg, reload: recarregarCfg } = useConfig()
  const [aba, setAba] = useState<'dinheiro' | 'produtos'>('dinheiro')

  const { data: campanhas } = useConsulta<CampanhaOpcao[]>(async () => {
    const r = await supabase.from('campanhas_resumo').select('id, titulo').eq('status', 'ativa').order('created_at', { ascending: false })
    return dados(r) as CampanhaOpcao[]
  }, [])

  const config: Config | null = cfg?.config ?? null
  const from = location.pathname + location.search

  return (
    <div className="container-page section">
      <PageHeader title="Doações" description="Doe por Pix ou entregue produtos, e registre aqui para a equipe conferir." />
      <div className="mb-6"><AvisoConferencia /></div>

      <div className="grid gap-8 md:grid-cols-2">
        <Card className="space-y-4">
          <h3>1. Faça o Pix</h3>
          <p className="text-sm text-ink-soft">Use a chave abaixo no app do seu banco. O site não processa pagamentos.</p>
          {carregandoCfg && !cfg && <LoadingState />}
          {erroCfg && <ErrorState message={erroCfg} onRetry={recarregarCfg} />}
          {cfg && <PixBox config={config} />}
        </Card>

        <Card className="space-y-4">
          <h3>2. Registre sua doação</h3>
          <div className="flex gap-2" role="tablist" aria-label="Tipo de doação">
            {(['dinheiro', 'produtos'] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={aba === t}
                onClick={() => setAba(t)}
                className={cn('rounded-full px-4 py-1.5 text-sm font-medium', aba === t ? 'bg-brand text-white' : 'bg-brand-soft text-brand')}
              >
                {t === 'dinheiro' ? 'Dinheiro (Pix)' : 'Produtos'}
              </button>
            ))}
          </div>

          {user && profile ? (
            <FormDoacao key={aba} tipo={aba} campanhas={campanhas ?? []} userId={user.id} nome={profile.nome} email={profile.email ?? user.email ?? null} />
          ) : (
            <div className="space-y-3">
              <Alerta tom="info">Para registrar uma doação e acompanhar a conferência, entre na sua conta.</Alerta>
              <div className="flex flex-wrap gap-3">
                <ButtonLink to="/entrar" state={{ from }}>Entrar</ButtonLink>
                <Link to="/cadastro" className="inline-flex items-center px-2 text-sm text-brand hover:underline">Criar conta</Link>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
