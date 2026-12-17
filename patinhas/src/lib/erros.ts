type ErroLike = { message?: string; code?: string; status?: number }

/**
 * Traduz erros do Supabase (Auth e banco) para mensagens em português, sem
 * vazar detalhes técnicos. Mensagens que NÓS escrevemos no banco (funções e
 * triggers com RAISE EXCEPTION) já estão em português e passam direto.
 */
export function traduzirErro(erro: unknown): string {
  const e = (typeof erro === 'object' && erro !== null ? erro : {}) as ErroLike
  const msg = (e.message ?? '').toLowerCase()
  const code = e.code ?? ''

  if (msg.includes('failed to fetch') || msg.includes('networkerror') || msg.includes('load failed')) {
    return 'Não foi possível conectar ao servidor. Verifique sua internet e tente de novo.'
  }

  // Autenticação
  if (msg.includes('invalid login credentials')) return 'E-mail ou senha incorretos.'
  if (msg.includes('email not confirmed')) {
    return 'Confirme seu e-mail antes de entrar. Procure o link na sua caixa de entrada (e no spam).'
  }
  if (code === 'same_password' || msg.includes('different from the old password')) {
    return 'A nova senha precisa ser diferente da atual.'
  }
  if (code === 'weak_password' || msg.includes('password should be at least') || msg.includes('weak password')) {
    return 'Senha fraca ou curta demais. Use pelo menos 8 caracteres, com letras e números.'
  }
  if (msg.includes('user already registered')) {
    return 'Esse e-mail já tem cadastro. Use "Entrar" ou "Esqueci minha senha".'
  }
  if (msg.includes('unable to validate email') || msg.includes('invalid format')) {
    return 'Esse e-mail não parece válido. Confira e tente de novo.'
  }
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || e.status === 429 || msg.includes('rate limit')) {
    return 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente de novo.'
  }
  if (msg.includes('jwt expired') || code === 'PGRST301' || msg.includes('auth session missing')) {
    return 'Sua sessão expirou. Entre de novo para continuar.'
  }

  // Banco
  if (code === 'PGRST205' || code === '42P01' || msg.includes('could not find the table')) {
    return 'Falta uma atualização no banco de dados. Rode os arquivos SQL mais recentes da pasta supabase (schema.sql e views_dashboard.sql) no SQL Editor do Supabase.'
  }
  if (msg.includes('row-level security') || msg.includes('permission denied')) {
    return 'Você não tem permissão para fazer isso.'
  }
  if (code === '23503') {
    return 'Este registro está ligado a outros (por exemplo, solicitações ou apadrinhamentos) e não pode ser excluído. Despublique ou encerre em vez de excluir.'
  }
  if (code === '23505') return 'Já existe um registro com esse valor. Troque e tente de novo.'
  if (code === '23514' || code === '22P02' || code === '22007') {
    return 'Algum valor informado não é permitido. Confira os campos e tente de novo.'
  }
  if ((code === 'P0001' || code === '42501') && e.message) {
    return e.message // mensagem em português escrita por nós no banco
  }

  return 'Algo deu errado. Tente novamente em instantes.'
}
