import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { Card, EmptyState, ErrorState, LoadingState } from '@/components/ui'
import { useConsulta } from '@/hooks/useConsulta'
import { dados } from '@/lib/consultas'
import { formatDateLocal } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import type { Noticia } from '@/types/publico'
import { usePagina } from '@/hooks/usePagina'

export default function News() {
  usePagina('Notícias', 'Novidades da Patinhas: resgates, adoções e prestação de contas.')
  const { data, loading, error, reload } = useConsulta<Noticia[]>(async () => {
    const r = await supabase
      .from('news')
      .select('id, titulo, slug, resumo, imagem_url, publicada_em, created_at')
      .eq('publicada', true)
      .order('publicada_em', { ascending: false, nullsFirst: false })
    return dados(r) as Noticia[]
  }, [])

  return (
    <div className="container-page section">
      <PageHeader title="Notícias" description="Novidades da Patinhas: resgates, adoções e prestação de contas." />
      {loading && !data && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && data.length === 0 && <EmptyState title="Ainda não há notícias" text="Volte em breve." />}
      {data && data.length > 0 && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {data.map((n) => (
            <Link key={n.id} to={`/noticias/${n.slug}`}>
              <Card padded={false} className="h-full overflow-hidden transition hover:-translate-y-1">
                {n.imagem_url && <img src={n.imagem_url} alt="" loading="lazy" className="h-44 w-full object-cover" />}
                <div className="space-y-2 p-5">
                  <p className="text-xs text-ink-soft">{formatDateLocal(n.publicada_em ?? n.created_at)}</p>
                  <h3>{n.titulo}</h3>
                  {n.resumo && <p className="line-clamp-3 text-sm text-ink-soft">{n.resumo}</p>}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
