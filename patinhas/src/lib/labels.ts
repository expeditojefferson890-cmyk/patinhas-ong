import type { SelectOption } from '@/components/ui'

export function opcoes(mapa: Record<string, string>): SelectOption[] {
  return Object.entries(mapa).map(([value, label]) => ({ value, label }))
}

export const ESPECIE = { cao: 'Cão', gato: 'Gato' }
export const FASE = { filhote: 'Filhote', adulto: 'Adulto', idoso: 'Idoso' }
export const SEXO = { macho: 'Macho', femea: 'Fêmea' }
export const PORTE = { pequeno: 'Pequeno', medio: 'Médio', grande: 'Grande' }
export const STATUS_ANIMAL = {
  disponivel: 'Disponível',
  em_tratamento: 'Em tratamento',
  reservado: 'Reservado',
  adotado: 'Adotado',
}
export const STATUS_CAMPANHA = { rascunho: 'Rascunho', ativa: 'Ativa', encerrada: 'Encerrada' }

export const STATUS_ADOCAO = {
  recebida: 'Recebida',
  em_analise: 'Em análise',
  contato_realizado: 'Contato realizado',
  aprovada: 'Aprovada',
  nao_aprovada: 'Não aprovada',
  encerrada: 'Encerrada',
  adocao_concluida: 'Adoção concluída',
  devolvida: 'Devolvida',
}
export const STATUS_APADRINHAMENTO = {
  aguardando_confirmacao: 'Aguardando confirmação',
  ativo: 'Ativo',
  pausado: 'Pausado',
  cancelado: 'Cancelado',
  encerrado: 'Encerrado',
}
export const STATUS_DOACAO = {
  informada: 'Informada',
  aguardando_confirmacao: 'Aguardando confirmação',
  confirmada: 'Confirmada',
  recusada: 'Recusada',
  cancelada: 'Cancelada',
}
export const STATUS_VOLUNTARIO = { novo: 'Novo', em_contato: 'Em contato', ativo: 'Ativo', inativo: 'Inativo' }

export const RESIDENCIA = { casa: 'Casa', apartamento: 'Apartamento', sitio_chacara: 'Sítio ou chácara', outro: 'Outro' }
export const FREQUENCIA = { unica: 'Única', mensal: 'Mensal', trimestral: 'Trimestral', semestral: 'Semestral', anual: 'Anual' }
export const TIPO_PIX = { cpf: 'CPF', cnpj: 'CNPJ', email: 'E-mail', telefone: 'Telefone', aleatoria: 'Chave aleatória' }

/** Nomes das tabelas em português (usado na auditoria). */
export const TABELAS: Record<string, string> = {
  profiles: 'Usuários',
  animals: 'Animais',
  campaigns: 'Campanhas',
  adoption_requests: 'Solicitações de adoção',
  sponsorships: 'Apadrinhamentos',
  donations: 'Doações',
  volunteers: 'Voluntários',
  news: 'Notícias',
  site_settings: 'Configurações da ONG',
  admin_notes: 'Observações internas',
}

/** Texto vazio → null (colunas opcionais do banco). */
export function nuloSeVazio(v: string): string | null {
  const t = v.trim()
  return t === '' ? null : t
}

/** "12,50" ou "12.50" → 12.5; vazio → null. Devolve NaN se não for número. */
export function numeroOuNulo(v: string): number | null {
  const t = v.trim().replace(',', '.')
  if (t === '') return null
  return Number(t)
}
