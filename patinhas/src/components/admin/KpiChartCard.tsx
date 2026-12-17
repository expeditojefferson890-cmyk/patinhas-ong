import { useId, useMemo, useState } from 'react'
import { Area, AreaChart, Bar, BarChart, Cell, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { cn } from '@/lib/cn'
import { descreverGrafico, diaCompleto, diaCurto, formatarValor, formatarVariacao, resumir } from '@/lib/kpi'
import type { Periodo, Unidade } from '@/lib/kpi'

/** Uma linha/barra do gráfico (ex.: "Resgates"). `chave` é o nome da coluna nos pontos. */
export interface SerieKpi {
  chave: string
  rotulo: string
  cor: string
}

/** Um ponto = um dia. Os dias vêm em ordem e o último é hoje. */
export type PontoKpi = { dia: string } & { [chave: string]: number | string }

export interface MetricaKpi {
  id: string
  rotulo: string
  unidade: Unidade
  series: SerieKpi[]
  /** Uma linha por dia, dias sem registro = 0. Precisa cobrir 2x o maior período (para a variação). */
  pontos: PontoKpi[]
}

interface Props {
  metricas: MetricaKpi[]
  metricaInicial?: string
  periodoInicial?: Periodo
  className?: string
}

const PERIODOS: Periodo[] = [7, 30, 90]
const TEXTO_SUAVE = '#9fb8aa'

function IconeLinha() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 17c3 0 3-8 6-8s3 6 6 6 3-9 6-9" />
    </svg>
  )
}

function IconeBarras() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
      <rect x="4" y="11" width="4" height="9" rx="1" />
      <rect x="10" y="5" width="4" height="15" rx="1" />
      <rect x="16" y="9" width="4" height="11" rx="1" />
    </svg>
  )
}

function Seta({ sobe }: { sobe: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {sobe ? <path d="M12 19V5M5 12l7-7 7 7" /> : <path d="M12 5v14M5 12l7 7 7-7" />}
    </svg>
  )
}

interface TooltipProps {
  active?: boolean
  payload?: ReadonlyArray<{ dataKey?: unknown; value?: unknown }>
  label?: unknown
  series: SerieKpi[]
  unidade: Unidade
}

function TooltipKpi({ active, payload, label, series, unidade }: TooltipProps) {
  if (!active || !payload || payload.length === 0 || typeof label !== 'string') return null
  return (
    <div className="rounded-xl border border-white/15 bg-[#0b1a13] px-3 py-2 text-xs text-white shadow-lg">
      <p className="mb-1 font-medium text-white/70">{diaCompleto(label)}</p>
      {series.map((s) => {
        const item = payload.find((p) => p.dataKey === s.chave)
        if (!item) return null
        return (
          <p key={s.chave} className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ background: s.cor }} aria-hidden="true" />
            <span className="text-white/80">{series.length > 1 ? `${s.rotulo}: ` : ''}</span>
            <strong>{formatarValor(Number(item.value) || 0, unidade)}</strong>
          </p>
        )
      })}
    </div>
  )
}

/**
 * Cartão de indicador com gráfico (tema escuro). Reutilizável: recebe uma lista de métricas
 * (o seletor aparece quando há mais de uma) e cada métrica tem 1 ou mais séries diárias.
 * Número grande, variação, período e rodapé se referem à "série em foco" (a 1ª, ou a
 * escolhida nos botões quando a métrica tem mais de uma série).
 */
export function KpiChartCard({ metricas, metricaInicial, periodoInicial = 30, className }: Props) {
  const idBase = useId().replace(/[^a-zA-Z0-9]/g, '')
  const [metricaId, setMetricaId] = useState(metricaInicial ?? metricas[0]?.id)
  const [periodo, setPeriodo] = useState<Periodo>(periodoInicial)
  const [modo, setModo] = useState<'linha' | 'barras'>('linha')
  const [serieId, setSerieId] = useState<string | null>(null)

  const metrica = metricas.find((m) => m.id === metricaId) ?? metricas[0]
  const serie = metrica?.series.find((s) => s.chave === serieId) ?? metrica?.series[0]

  const calculo = useMemo(() => {
    if (!metrica || !serie) return null
    const valores = metrica.pontos.map((p) => Number(p[serie.chave]) || 0)
    const dados = metrica.pontos.slice(-periodo)
    const resumo = resumir(valores, periodo)
    const diaPico = dados[resumo.idxPico]?.dia ?? ''
    return { dados, resumo, diaPico }
  }, [metrica, serie, periodo])

  if (!metrica || !serie || !calculo) return null
  const { dados, resumo, diaPico } = calculo
  const f = (v: number) => formatarValor(v, metrica.unidade)
  const reduzMovimento = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  const textoResumo = descreverGrafico({
    metrica: metrica.rotulo,
    serie: serie.rotulo,
    dias: periodo,
    unidade: metrica.unidade,
    resumo,
    diaPico,
  })

  const subiu = resumo.variacao !== null && resumo.variacao > 0
  const caiu = resumo.variacao !== null && resumo.variacao < 0
  const descId = `${idBase}-desc`
  const margem = { top: 18, right: 10, left: 10, bottom: 0 }
  const eixoX = (
    <XAxis
      dataKey="dia"
      tickFormatter={diaCurto}
      tickLine={false}
      axisLine={false}
      interval="preserveStartEnd"
      minTickGap={28}
      tick={{ fill: TEXTO_SUAVE, fontSize: 11 }}
    />
  )
  const eixoY = <YAxis hide domain={[0, (max: number) => Math.max(max, 1)]} />
  const dica = (
    <Tooltip
      cursor={modo === 'linha' ? { stroke: 'rgba(255,255,255,0.35)', strokeDasharray: '4 4' } : { fill: 'rgba(255,255,255,0.06)' }}
      content={(p) => <TooltipKpi active={p.active} payload={p.payload} label={p.label} series={metrica.series} unidade={metrica.unidade} />}
    />
  )

  return (
    <section
      className={cn('overflow-hidden rounded-3xl bg-[#0f241b] p-5 text-white shadow-soft sm:p-6', className)}
      aria-label={`Indicador: ${metrica.rotulo}`}
    >
      {/* Seletor de métrica */}
      {metricas.length > 1 && (
        <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Escolher métrica">
          {metricas.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={m.id === metrica.id}
              onClick={() => {
                setMetricaId(m.id)
                setSerieId(null)
              }}
              className={cn(
                'rounded-full px-4 py-1.5 text-sm font-medium transition',
                m.id === metrica.id ? 'bg-white text-[#0f241b]' : 'bg-white/10 text-white/80 hover:bg-white/20',
              )}
            >
              {m.rotulo}
            </button>
          ))}
        </div>
      )}

      {/* Título + alternar linha/barras */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="!text-lg !text-white">{metrica.rotulo}</h3>
          <p className="text-xs text-white/60">{metrica.series.length > 1 ? 'Entradas e saídas' : serie.rotulo}</p>
        </div>
        <div className="flex gap-1 rounded-full bg-white/10 p-1" role="group" aria-label="Tipo de gráfico">
          {(['linha', 'barras'] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={modo === m}
              aria-label={m === 'linha' ? 'Gráfico de linha' : 'Gráfico de barras'}
              onClick={() => setModo(m)}
              className={cn('rounded-full p-1.5 transition', modo === m ? 'bg-white text-[#0f241b]' : 'text-white/70 hover:text-white')}
            >
              {m === 'linha' ? <IconeLinha /> : <IconeBarras />}
            </button>
          ))}
        </div>
      </div>

      {/* Séries (só quando há mais de uma) */}
      {metrica.series.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Série em destaque">
          {metrica.series.map((s) => (
            <button
              key={s.chave}
              type="button"
              aria-pressed={s.chave === serie.chave}
              onClick={() => setSerieId(s.chave)}
              className={cn(
                'flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition',
                s.chave === serie.chave ? 'border-white bg-white/15 text-white' : 'border-white/20 text-white/70 hover:text-white',
              )}
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.cor }} aria-hidden="true" />
              {s.rotulo}
            </button>
          ))}
        </div>
      )}

      {/* Número grande + variação + período */}
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-serif text-4xl font-semibold leading-none sm:text-5xl">{f(resumo.total)}</p>
          <p
            className={cn(
              'mt-2 flex items-center gap-1.5 text-sm font-medium',
              subiu ? 'text-[#4ade80]' : caiu ? 'text-[#f87171]' : 'text-white/60',
            )}
          >
            {resumo.variacao === null ? (
              <span>Sem período anterior para comparar</span>
            ) : (
              <>
                {(subiu || caiu) && <Seta sobe={subiu} />}
                <span>{formatarVariacao(resumo.variacao)}</span>
                <span className="font-normal text-white/60">vs. {periodo} dias anteriores</span>
              </>
            )}
          </p>
        </div>

        <div className="flex gap-1 rounded-full bg-white/10 p-1" role="group" aria-label="Período">
          {PERIODOS.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={periodo === p}
              onClick={() => setPeriodo(p)}
              className={cn('rounded-full px-3 py-1 text-xs font-medium transition', periodo === p ? 'bg-white text-[#0f241b]' : 'text-white/70 hover:text-white')}
            >
              {p} dias
            </button>
          ))}
        </div>
      </div>

      {/* Gráfico (fundo pontilhado). O resumo em texto abaixo é o equivalente para leitores de tela. */}
      <div
        role="img"
        aria-labelledby={descId}
        className="relative mt-5 h-56 rounded-2xl"
        style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.14) 1px, transparent 1px)', backgroundSize: '16px 16px' }}
      >
        <ResponsiveContainer width="100%" height="100%">
          {modo === 'linha' ? (
            <AreaChart data={dados} margin={margem}>
              <defs>
                {metrica.series.map((s) => (
                  <linearGradient key={s.chave} id={`${idBase}-${s.chave}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={s.cor} stopOpacity={s.chave === serie.chave ? 0.45 : 0.2} />
                    <stop offset="100%" stopColor={s.cor} stopOpacity={0} />
                  </linearGradient>
                ))}
              </defs>
              {eixoX}
              {eixoY}
              {dica}
              {metrica.series.map((s) => (
                <Area
                  key={s.chave}
                  type="monotone"
                  dataKey={s.chave}
                  stroke={s.cor}
                  strokeWidth={s.chave === serie.chave ? 2.5 : 1.5}
                  fill={`url(#${idBase}-${s.chave})`}
                  dot={false}
                  activeDot={{ r: 4, stroke: '#fff', strokeWidth: 1.5 }}
                  isAnimationActive={!reduzMovimento}
                />
              ))}
              {!resumo.vazio && diaPico && (
                <ReferenceDot x={diaPico} y={resumo.max} r={5} fill={serie.cor} stroke="#fff" strokeWidth={2} ifOverflow="visible" />
              )}
            </AreaChart>
          ) : (
            <BarChart data={dados} margin={margem}>
              {eixoX}
              {eixoY}
              {dica}
              {metrica.series.map((s) => (
                <Bar key={s.chave} dataKey={s.chave} fill={s.cor} radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={!reduzMovimento}>
                  {dados.map((p, i) => (
                    <Cell key={p.dia} fillOpacity={s.chave === serie.chave && i === resumo.idxPico && !resumo.vazio ? 1 : 0.55} />
                  ))}
                </Bar>
              ))}
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
      <p id={descId} className="sr-only" aria-live="polite">
        {textoResumo}
      </p>

      {/* Rodapé: hoje + máx/mín/média */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
        <span className="rounded-full bg-white/10 px-3 py-1 font-medium">
          +{f(resumo.hoje)} hoje
        </span>
        <dl className="flex flex-wrap gap-x-5 gap-y-1 text-white/70" aria-label="Valores diários do período">
          <span className="text-white/50">Por dia:</span>
          <div className="flex gap-1.5"><dt>Máx</dt><dd className="font-medium text-white">{f(resumo.max)}</dd></div>
          <div className="flex gap-1.5"><dt>Mín</dt><dd className="font-medium text-white">{f(resumo.min)}</dd></div>
          <div className="flex gap-1.5"><dt>Média</dt><dd className="font-medium text-white">{f(resumo.media)}</dd></div>
        </dl>
      </div>
      {resumo.vazio && <p className="mt-3 text-xs text-white/60">Nenhum registro nestes {periodo} dias.</p>}
    </section>
  )
}
