/** Lança o erro do Supabase (se houver) e devolve os dados; quem chama faz o "as" do tipo. */
export function dados(resposta: { data: unknown; error: unknown }): unknown {
  if (resposta.error) throw resposta.error
  return resposta.data
}

/** O Supabase devolve um objeto (ou lista de 1) nas relações "para um". Normaliza. */
export function um<T>(valor: T | T[] | null | undefined): T | null {
  if (Array.isArray(valor)) return valor[0] ?? null
  return valor ?? null
}

/**
 * Confere o resultado de um insert/update/delete feito com ".select('id')".
 * Quando as regras do banco (RLS) barram a escrita, o Supabase NÃO dá erro: apenas
 * devolve 0 linhas. Aqui isso vira um erro claro de "sem permissão".
 */
export function exigirLinhas(resposta: { data: unknown; error: unknown }): void {
  if (resposta.error) throw resposta.error
  if (!Array.isArray(resposta.data) || resposta.data.length === 0) {
    throw { code: '42501', message: 'permission denied' }
  }
}
