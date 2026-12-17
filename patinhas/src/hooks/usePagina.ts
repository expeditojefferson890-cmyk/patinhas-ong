import { useEffect } from 'react'

const NOME = 'Patinhas'
const TITULO_PADRAO = 'Patinhas — Proteção animal em Fortaleza'
const DESCRICAO_PADRAO = 'Patinhas — ONG de proteção animal em Fortaleza/CE. Adote, apadrinhe, doe ou seja voluntário.'

function meta(nome: string): HTMLMetaElement {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[name="${nome}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.name = nome
    document.head.appendChild(el)
  }
  return el
}

/**
 * Define título e descrição da página (SEO e aba do navegador).
 * `indexar: false` pede aos buscadores para não listar a página (área logada, login, 404).
 * Ao sair da página, volta ao padrão do site.
 */
export function usePagina(titulo: string | null | undefined, descricao?: string | null, indexar = true) {
  useEffect(() => {
    document.title = titulo ? `${titulo} — ${NOME}` : TITULO_PADRAO
    meta('description').content = (descricao ?? '').trim().slice(0, 160) || DESCRICAO_PADRAO
    const robots = meta('robots')
    robots.content = indexar ? 'index, follow' : 'noindex, nofollow'
    return () => {
      document.title = TITULO_PADRAO
      meta('description').content = DESCRICAO_PADRAO
      meta('robots').content = 'index, follow'
    }
  }, [titulo, descricao, indexar])
}
