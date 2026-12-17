import { Badge, BadgeTone } from '@/components/ui'

const map: Record<string, { label: string; tone: BadgeTone }> = {
  // animais
  disponivel: { label: 'Disponível', tone: 'green' },
  em_processo: { label: 'Em processo', tone: 'amber' },
  adotado: { label: 'Adotado', tone: 'gray' },
  em_tratamento: { label: 'Em tratamento', tone: 'amber' },
  reservado: { label: 'Reservado', tone: 'blue' },
  // solicitações de adoção
  recebida: { label: 'Recebida', tone: 'blue' },
  em_analise: { label: 'Em análise', tone: 'amber' },
  contato_realizado: { label: 'Contato realizado', tone: 'amber' },
  aprovada: { label: 'Aprovada', tone: 'green' },
  nao_aprovada: { label: 'Não aprovada', tone: 'red' },
  encerrada: { label: 'Encerrada', tone: 'gray' },
  adocao_concluida: { label: 'Adoção concluída', tone: 'green' },
  devolvida: { label: 'Devolvida', tone: 'gray' },
  concluida: { label: 'Adoção concluída', tone: 'green' },
  // doações e apadrinhamentos
  informada: { label: 'Informada', tone: 'blue' },
  aguardando_confirmacao: { label: 'Aguardando confirmação', tone: 'amber' },
  pendente: { label: 'Pendente de conferência', tone: 'amber' },
  confirmada: { label: 'Confirmada', tone: 'green' },
  recusada: { label: 'Recusada', tone: 'red' },
  cancelada: { label: 'Cancelada', tone: 'gray' },
  ativo: { label: 'Ativo', tone: 'green' },
  pausado: { label: 'Pausado', tone: 'amber' },
  cancelado: { label: 'Cancelado', tone: 'gray' },
  encerrado: { label: 'Encerrado', tone: 'gray' },
  // campanhas
  rascunho: { label: 'Rascunho', tone: 'gray' },
  ativa: { label: 'Ativa', tone: 'green' },
  // voluntários / usuários
  novo: { label: 'Novo', tone: 'blue' },
  em_contato: { label: 'Em contato', tone: 'amber' },
  aprovado: { label: 'Aprovado', tone: 'green' },
  inativo: { label: 'Inativo', tone: 'gray' },
  suspenso: { label: 'Suspenso', tone: 'red' },
  admin: { label: 'Admin', tone: 'amber' },
  user: { label: 'Usuário', tone: 'gray' },
}

/** Texto em português para um status do banco (ex.: "em_analise" → "Em análise"). */
export function rotuloStatus(status: string): string {
  return map[status]?.label ?? status
}

export function StatusBadge({ status }: { status: string }) {
  const item = map[status] ?? { label: status, tone: 'gray' as BadgeTone }
  return <Badge tone={item.tone}>{item.label}</Badge>
}
