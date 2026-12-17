import { FormEvent, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageCircle, X, Send } from 'lucide-react'
import { AVISO, SUGESTOES, linkWhatsapp, responder } from '@/lib/assistente'
import type { ContextoAssistente, LinkResposta } from '@/lib/assistente'
import { cn } from '@/lib/cn'
import { dados } from '@/lib/consultas'
import { traduzirErro } from '@/lib/erros'
import { supabase } from '@/lib/supabase'

interface Mensagem {
  de: 'bot' | 'user'
  texto: string
  links?: LinkResposta[]
}

const BOAS_VINDAS: Mensagem = {
  de: 'bot',
  texto: 'Oi! Eu sou a assistente da Patinhas. Escolha uma pergunta abaixo ou escreva a sua.',
}

async function carregarContexto(): Promise<ContextoAssistente> {
  const [cfg, animais, campanhas] = await Promise.all([
    supabase.from('site_settings').select('*').limit(1).maybeSingle(),
    supabase
      .from('animals')
      .select('id, nome, especie, raca, idade_aproximada, fase, sexo, porte, cidade, resumo, precisa_padrinho')
      .eq('publicado', true)
      .eq('status', 'disponivel')
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('campanhas_resumo')
      .select('id, titulo, meta_financeira, arrecadado, progresso_percentual')
      .eq('status', 'ativa')
      .limit(10),
  ])
  return {
    config: dados(cfg) as ContextoAssistente['config'],
    animais: dados(animais) as ContextoAssistente['animais'],
    campanhas: dados(campanhas) as ContextoAssistente['campanhas'],
  }
}

export function AssistenteFlutuante() {
  const [aberto, setAberto] = useState(false)
  const [ctx, setCtx] = useState<ContextoAssistente | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(false)
  const [mensagens, setMensagens] = useState<Mensagem[]>([BOAS_VINDAS])
  const [texto, setTexto] = useState('')
  const botaoRef = useRef<HTMLButtonElement>(null)
  const campoRef = useRef<HTMLInputElement>(null)
  const fimRef = useRef<HTMLDivElement>(null)

  async function buscar(): Promise<ContextoAssistente | null> {
    setCarregando(true)
    setErro(null)
    try {
      const novoCtx = await carregarContexto()
      setCtx(novoCtx)
      return novoCtx
    } catch (e) {
      setErro(traduzirErro(e))
      return null
    } finally {
      setCarregando(false)
    }
  }

  // Atualiza os dados sempre que a janela do assistente for aberta
  useEffect(() => {
    if (aberto) {
      void buscar()
      campoRef.current?.focus()
    }
  }, [aberto])

  useEffect(() => {
    if (!aberto) return
    const aoTecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAberto(false)
        botaoRef.current?.focus()
      }
    }
    document.addEventListener('keydown', aoTecla)
    return () => document.removeEventListener('keydown', aoTecla)
  }, [aberto])

  useEffect(() => {
    fimRef.current?.scrollIntoView?.({ block: 'end' })
  }, [mensagens, aberto])

  async function perguntar(pergunta: string) {
    const p = pergunta.trim()
    if (!p) return
    setMensagens((m) => [...m, { de: 'user', texto: p }])

    // Busca dados frescos antes de responder
    const contextoAtual = (await buscar()) ?? ctx ?? { config: null, animais: [], campanhas: [] }
    const resp = responder(p, contextoAtual)

    setMensagens((m) => [...m, { de: 'bot', texto: resp.texto, links: resp.links }])
  }

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    void perguntar(texto)
    setTexto('')
  }

  const whatsapp = linkWhatsapp(ctx?.config?.whatsapp)

  return (
    <>
      <button
        ref={botaoRef}
        type="button"
        onClick={() => setAberto((v) => !v)}
        aria-expanded={aberto}
        aria-controls="assistente-janela"
        className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-zinc-950 shadow-[0_10px_30px_-5px_rgba(16,185,129,0.7)] transition hover:bg-emerald-400 focus:outline-none"
      >
        {aberto ? <X size={18} /> : <MessageCircle size={18} />}
        {aberto ? 'Fechar' : 'Assistente'}
      </button>

      {aberto && (
        <section
          id="assistente-janela"
          role="dialog"
          aria-label="Assistente virtual da Patinhas"
          className="fixed inset-x-3 bottom-20 z-50 flex max-h-[75vh] flex-col overflow-hidden rounded-3xl border border-white/15 bg-zinc-900 shadow-2xl sm:inset-x-auto sm:right-5 sm:w-96"
        >
          <header className="border-b border-white/10 bg-emerald-600 px-4 py-3 text-zinc-950">
            <h2 className="text-base font-bold text-zinc-950">Assistente virtual</h2>
            <p className="text-xs font-medium text-zinc-900/90">{AVISO}</p>
          </header>

          <div className="min-h-[12rem] flex-1 space-y-3 overflow-y-auto bg-zinc-950/90 px-4 py-3" aria-live="polite">
            {carregando && <p className="text-xs text-zinc-400">Buscando informações atualizadas…</p>}
            {erro && (
              <p role="alert" className="rounded-xl border border-red-500/30 bg-red-950/50 p-3 text-xs text-red-200">
                Não consegui carregar os dados do site agora. {erro}{' '}
                <button type="button" className="font-semibold underline" onClick={() => void buscar()}>
                  Tentar de novo
                </button>
              </p>
            )}
            {mensagens.map((m, i) => (
              <div key={i} className={cn('flex flex-col gap-1.5', m.de === 'user' ? 'items-end' : 'items-start')}>
                <p
                  className={cn(
                    'max-w-[90%] whitespace-pre-line rounded-2xl px-3.5 py-2 text-sm',
                    m.de === 'bot'
                      ? 'border border-white/10 bg-zinc-800 text-zinc-100'
                      : 'bg-emerald-500 font-medium text-zinc-950',
                  )}
                >
                  {m.texto}
                </p>
                {m.links && m.links.length > 0 && (
                  <div className="flex max-w-[90%] flex-wrap gap-1.5">
                    {m.links.map((l) =>
                      l.to ? (
                        <Link
                          key={l.rotulo + l.to}
                          to={l.to}
                          onClick={() => setAberto(false)}
                          className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
                        >
                          {l.rotulo}
                        </Link>
                      ) : l.href ? (
                        <a
                          key={l.rotulo + l.href}
                          href={l.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
                        >
                          {l.rotulo}
                        </a>
                      ) : null,
                    )}
                  </div>
                )}
              </div>
            ))}
            <div ref={fimRef} />
          </div>

          <div className="space-y-2 border-t border-white/10 bg-zinc-900 px-4 py-3">
            <div className="flex flex-wrap gap-1.5">
              {SUGESTOES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void perguntar(s)}
                  className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
                >
                  {s}
                </button>
              ))}
            </div>
            <form className="flex gap-2" onSubmit={enviar}>
              <input
                ref={campoRef}
                aria-label="Sua pergunta"
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                maxLength={200}
                placeholder="Escreva sua pergunta…"
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3.5 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-400"
              >
                <Send size={14} /> Enviar
              </button>
            </form>
            {whatsapp ? (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="block text-center text-xs font-medium text-emerald-400 hover:underline">
                Prefere falar com uma pessoa? Chame no WhatsApp
              </a>
            ) : (
              <Link to="/contato" onClick={() => setAberto(false)} className="block text-center text-xs font-medium text-emerald-400 hover:underline">
                Falar com a equipe da ONG
              </Link>
            )}
          </div>
        </section>
      )}
    </>
  )
}