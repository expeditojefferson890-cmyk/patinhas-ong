/** Valor digitado em reais ("1.234,50", "50", "50.5") → número; NaN se inválido. */
export function lerValor(texto: string): number {
  const t = texto.trim().replace(/\s/g, '')
  if (t === '') return NaN
  // formato brasileiro com milhar: 1.234,50
  const normal = /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t.replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(normal)) return NaN
  return Number(normal)
}

export const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Telefone brasileiro com DDD: 10 ou 11 dígitos. */
export function telefoneValido(t: string): boolean {
  const d = t.replace(/\D/g, '')
  return d.length === 10 || d.length === 11
}

export const UUID_OK = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
