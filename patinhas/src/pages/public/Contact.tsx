import { useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { Card, EmptyState, ErrorState, LoadingState } from '@/components/ui'
import { useConfig } from '@/hooks/useConfig'
import { cn } from '@/lib/cn'
import { usePagina } from '@/hooks/usePagina'

function linkWhatsapp(numero: string): string | null {
  const d = numero.replace(/\D/g, '')
  if (d.length < 10 || d.length > 13) return null
  return `https://wa.me/${d.length <= 11 ? `55${d}` : d}`
}

function linkInstagram(valor: string): { href: string; texto: string } | null {
  const usuario = valor.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/\/$/, '')
  if (!/^[A-Za-z0-9._]{1,30}$/.test(usuario)) return null
  return { href: `https://instagram.com/${usuario}`, texto: `@${usuario}` }
}

export default function Contact() {
  usePagina('Contato e perguntas frequentes', 'Fale com a Patinhas e tire dúvidas sobre adoção, doações e apadrinhamento.')
  const { data, loading, error, reload } = useConfig()
  const [aberto, setAberto] = useState<number | null>(0)
  const c = data?.config
  const faq = c?.faq ?? []
  const wa = c?.whatsapp ? linkWhatsapp(c.whatsapp) : null
  const ig = c?.instagram ? linkInstagram(c.instagram) : null
  const semContato = !c || !(c.email_contato || c.telefone || c.whatsapp || c.instagram || c.endereco)

  return (
    <div className="container-page section">
      <PageHeader title="Contato" description="Dúvidas, sugestões ou parcerias? Fale com a gente." />
      {loading && !data && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}

      {data && (
        <div className="grid gap-8 md:grid-cols-2">
          <Card className="space-y-4">
            <h3>Nossos canais</h3>
            {semContato ? (
              <p className="text-sm text-ink-soft">A equipe ainda não cadastrou os canais de contato.</p>
            ) : (
              <ul className="space-y-3 text-sm">
                {c?.email_contato && <li><span className="block text-ink-soft">E-mail</span><a className="font-medium text-brand hover:underline" href={`mailto:${c.email_contato}`}>{c.email_contato}</a></li>}
                {c?.whatsapp && <li><span className="block text-ink-soft">WhatsApp</span>{wa ? <a className="font-medium text-brand hover:underline" href={wa} target="_blank" rel="noopener noreferrer">{c.whatsapp}</a> : <span className="font-medium">{c.whatsapp}</span>}</li>}
                {c?.telefone && <li><span className="block text-ink-soft">Telefone</span><span className="font-medium">{c.telefone}</span></li>}
                {ig && <li><span className="block text-ink-soft">Instagram</span><a className="font-medium text-brand hover:underline" href={ig.href} target="_blank" rel="noopener noreferrer">{ig.texto}</a></li>}
                {c?.endereco && <li><span className="block text-ink-soft">Endereço</span><span className="font-medium">{c.endereco}{c.cidade ? `, ${c.cidade}` : ''}{c.estado ? `/${c.estado}` : ''}</span></li>}
              </ul>
            )}
            {c?.sobre && <p className="whitespace-pre-line border-t border-sand-line pt-4 text-sm text-ink-soft">{c.sobre}</p>}
          </Card>

          <div>
            <h3 className="mb-4">Perguntas frequentes</h3>
            {faq.length === 0 ? (
              <EmptyState title="Ainda não há perguntas cadastradas" />
            ) : (
              <div className="space-y-3">
                {faq.map((item, i) => (
                  <Card key={`${i}-${item.pergunta}`} className="!p-0">
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-medium text-brand"
                      aria-expanded={aberto === i}
                      onClick={() => setAberto(aberto === i ? null : i)}
                    >
                      {item.pergunta}
                      <span aria-hidden="true">{aberto === i ? '−' : '+'}</span>
                    </button>
                    <p className={cn('whitespace-pre-line px-5 pb-4 text-sm text-ink-soft', aberto !== i && 'hidden')}>{item.resposta}</p>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
