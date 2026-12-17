export function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

/** Recebe uma data ISO (AAAA-MM-DD) e devolve DD/MM/AAAA, sem deslocar fuso. */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' })
}

const FUSO = 'America/Fortaleza'

/** Para timestamps do banco (timestamptz): data no horário de Fortaleza. */
export function formatDateLocal(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: FUSO })
}

/** Para timestamps do banco: data e hora no horário de Fortaleza. */
export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    timeZone: FUSO,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
