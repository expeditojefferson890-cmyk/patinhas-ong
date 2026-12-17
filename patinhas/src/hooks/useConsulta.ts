import { useCallback, useEffect, useRef, useState } from 'react'
import { traduzirErro } from '@/lib/erros'

export interface Consulta<T> {
  data: T | null
  loading: boolean
  error: string | null
  reload: () => void
}

/**
 * Busca dados com estados de carregando/erro e "tentar de novo".
 * `deps` = o que, ao mudar, refaz a busca (ex.: o id do usuário).
 * Descarta respostas antigas se a tela trocar no meio da busca.
 */
export function useConsulta<T>(buscar: () => Promise<T>, deps: readonly unknown[]): Consulta<T> {
  const [estado, setEstado] = useState<{ data: T | null; loading: boolean; error: string | null }>({
    data: null,
    loading: true,
    error: null,
  })
  const [tentativa, setTentativa] = useState(0)
  const buscarRef = useRef(buscar)
  buscarRef.current = buscar

  useEffect(() => {
    let ativo = true
    setEstado((e) => ({ data: e.data, loading: true, error: null }))
    buscarRef
      .current()
      .then((data) => {
        if (ativo) setEstado({ data, loading: false, error: null })
      })
      .catch((erro: unknown) => {
        if (ativo) setEstado({ data: null, loading: false, error: traduzirErro(erro) })
      })
    return () => {
      ativo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tentativa])

  const reload = useCallback(() => setTentativa((t) => t + 1), [])
  return { ...estado, reload }
}
