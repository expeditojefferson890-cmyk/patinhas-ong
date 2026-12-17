/** Cálculos do KpiChartCard (funções puras, sem React). */

export type Periodo = 7 | 30 | 90

export interface Resumo {
  /** Soma do período atual. */
  total: number
  /** Soma do período anterior, do mesmo tamanho. */
  anterior: number
  /** Variação em %, ou null quando não há base de comparação (anterior = 0). */
  variacao: number | null
  /** Valor de hoje (último dia da série). */
  hoje: number
  max: number
  min: number
  media: number
  /** Posição do pico dentro do período (o primeiro, se houver empate). */
  idxPico: number
  /** O período todo está zerado. */
  vazio: boolean
}

export function somar(valores: number[]): number {
  return valores.reduce((a, b) => a + b, 0)
}

/**
 * `valores` = a série diária em ordem cronológica (o último é hoje).
 * Compara os últimos `dias` dias com os `dias` anteriores. Dias que faltam no
 * começo da série contam como 0.
 */
export function resumir(valores: number[], dias: number): Resumo {
  const atual = valores.slice(-dias)
  const anteriorLista = valores.slice(-dias * 2, -dias)
  const total = somar(atual)
  const anterior = somar(anteriorLista)
  const max = atual.length ? Math.max(...atual) : 0
  const min = atual.length ? Math.min(...atual) : 0
  return {
    total,
    anterior,
    variacao: anterior > 0 ? ((total - anterior) / anterior) * 100 : null,
    hoje: atual.length ? atual[atual.length - 1] : 0,
    max,
    min,
    media: atual.length ? total / atual.length : 0,
    idxPico: Math.max(0, atual.indexOf(max)),
    vazio: total === 0,
  }
}

export type Unidade = 'moeda' | 'numero'

export function formatarValor(v: number, unidade: Unidade): string {
  if (unidade === 'moeda') return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  return v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
}

export function formatarVariacao(v: number): string {
  const abs = Math.abs(v).toLocaleString('pt-BR', { maximumFractionDigits: 1 })
  return `${v > 0 ? '+' : v < 0 ? '−' : ''}${abs}%`
}

/** "2026-12-01" → "01/12" (sem fuso: é só texto). */
export function diaCurto(iso: string): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`
}

/** "2026-12-01" → "01/12/2026". */
export function diaCompleto(iso: string): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`
}

/** Texto para leitores de tela: descreve o gráfico em palavras. */
export function descreverGrafico(args: {
  metrica: string
  serie: string
  dias: number
  unidade: Unidade
  resumo: Resumo
  diaPico: string
}): string {
  const { metrica, serie, dias, unidade, resumo, diaPico } = args
  const f = (v: number) => formatarValor(v, unidade)
  if (resumo.vazio) return `${metrica}, ${serie}, últimos ${dias} dias: nenhum registro no período.`
  const comparacao =
    resumo.variacao === null
      ? 'sem período anterior para comparar'
      : resumo.variacao === 0
        ? 'estável em relação ao período anterior'
        : `${resumo.variacao > 0 ? 'alta' : 'queda'} de ${formatarVariacao(Math.abs(resumo.variacao)).replace('+', '')} em relação aos ${dias} dias anteriores`
  return (
    `${metrica}, ${serie}, últimos ${dias} dias: total ${f(resumo.total)}, ${comparacao}. ` +
    `Pico de ${f(resumo.max)} em ${diaCompleto(diaPico)}. Mínimo diário ${f(resumo.min)}, média diária ${f(resumo.media)}. ` +
    `Hoje: ${f(resumo.hoje)}.`
  )
}
