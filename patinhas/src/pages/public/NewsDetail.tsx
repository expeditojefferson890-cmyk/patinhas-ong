import { Link, useParams } from 'react-router-dom'
import { ButtonLink, ErrorState, LoadingState } from '@/components/ui'
import { usePagina } from '@/hooks/usePagina'
import { useConsulta } from '@/hooks/useConsulta'
import { dados } from '@/lib/consultas'
import { formatDateLocal } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import type { Noticia } from '@/types/publico'

export default function NewsDetail() {
  const { slug = '' } = useParams()
  const { data, loading, error, reload } = useConsulta<Noticia | null>(async () => {
    const r = await supabase.from('news').select('*').eq('slug', slug).eq('publicada', true).maybeSingle()
    return dados(r) as Noticia | null
  }, [slug])

  usePagina(data?.titulo ?? 'Notícia', data?.resumo ?? null)

  if (loading && !data) return <LoadingState className="py-32" />
  if (error) return <div className="container-page section"><ErrorState message={error} onRetry={reload} /></div>
  if (!data) {
    return (
      <div className="container-page section text-center">
        <h2 className="mb-4">Notícia não encontrada</h2>
        <ButtonLink to="/noticias">Ver notícias</ButtonLink>
      </div>
    )
  }

  return (
    <article className="container-page section max-w-3xl">
      <Link to="/noticias" className="mb-6 inline-block text-sm text-brand hover:underline">← Voltar para as notícias</Link>
      <p className="text-sm text-ink-soft">{formatDateLocal(data.publicada_em ?? data.created_at)}</p>
      <h1 className="mb-4">{data.titulo}</h1>
      {data.imagem_url && <img src={data.imagem_url} alt="" className="mb-6 max-h-96 w-full rounded-3xl object-cover" />}
      {data.resumo && <p className="mb-4 text-lg text-ink-soft">{data.resumo}</p>}
      {/* Texto puro (nunca HTML): evita injeção de código vindo do banco. */}
      <div className="whitespace-pre-line text-ink">{data.conteudo}</div>
    </article>
  )
}
