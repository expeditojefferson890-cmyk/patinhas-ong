import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ImageDown, Loader2 } from 'lucide-react'
import { FotoAnimal } from '@/components/AnimalCard'
import { StatusBadge } from '@/components/StatusBadge'
import { FormAdocao } from '@/components/publico/FormAdocao'
import { FormApadrinhar } from '@/components/publico/FormApadrinhar'
import { Alerta, Badge, Button, ButtonLink, Card, ErrorState, LoadingState, Modal } from '@/components/ui'
import { useAuth } from '@/contexts/AuthContext'
import { usePagina } from '@/hooks/usePagina'
import { useConfig } from '@/hooks/useConfig'
import { useConsulta } from '@/hooks/useConsulta'
import { dados } from '@/lib/consultas'
import { formatBRL } from '@/lib/format'
import { ESPECIE, FASE, PORTE, SEXO } from '@/lib/labels'
import { supabase } from '@/lib/supabase'
import { UUID_OK } from '@/lib/validar'
import type { AnimalPublico } from '@/types/publico'

interface Apadrinhamento {
  meta_mensal_apadrinhamento: number | null
  arrecadado_mensal: number
  padrinhos_ativos: number
}

function Texto({ titulo, texto }: { titulo: string; texto: string | null }) {
  if (!texto) return null
  return (
    <div>
      <h4 className="mb-1">{titulo}</h4>
      <p className="whitespace-pre-line text-ink-soft">{texto}</p>
    </div>
  )
}

export default function AnimalDetail() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { data: cfg } = useConfig()
  const [modal, setModal] = useState<'adotar' | 'apadrinhar' | null>(null)
  const [enviado, setEnviado] = useState<'adotar' | 'apadrinhar' | null>(null)
  const [gerandoCartaz, setGerandoCartaz] = useState(false)

  const { data, loading, error, reload } = useConsulta<{ animal: AnimalPublico | null; apad: Apadrinhamento | null }>(async () => {
    if (!UUID_OK.test(id)) return { animal: null, apad: null }
    const [a, p] = await Promise.all([
      supabase.from('animals').select('*').eq('id', id).eq('publicado', true).maybeSingle(),
      supabase.from('animais_apadrinhamento_resumo').select('*').eq('animal_id', id).maybeSingle(),
    ])
    return { animal: dados(a) as AnimalPublico | null, apad: dados(p) as Apadrinhamento | null }
  }, [id])

  function abrir(qual: 'adotar' | 'apadrinhar') {
    setEnviado(null)
    if (!user) {
      navigate('/entrar', { state: { from: location.pathname } })
      return
    }
    setModal(qual)
  }

  usePagina(data?.animal ? `${data.animal.nome} para adoção` : 'Animal', data?.animal?.resumo ?? null)

  if (loading && !data) return <LoadingState className="py-32" />
  if (error) return <div className="container-page section"><ErrorState message={error} onRetry={reload} /></div>

  const animal = data?.animal
  if (!animal) {
    return (
      <div className="container-page section text-center">
        <h2 className="mb-4">Animal não encontrado</h2>
        <p className="mb-4 text-ink-soft">Ele pode ter sido despublicado ou o endereço está incorreto.</p>
        <ButtonLink to="/animais">Ver todos os animais</ButtonLink>
      </div>
    )
  }

  const podeAdotar = animal.status === 'disponivel'
  const apad = data?.apad
  const meta = Number(apad?.meta_mensal_apadrinhamento ?? 0)
  const arrecadado = Number(apad?.arrecadado_mensal ?? 0)
  const pct = meta > 0 ? Math.min(100, Math.round((arrecadado / meta) * 100)) : 0
  const sim = (v: boolean) => (v ? 'Sim' : 'Ainda não')

  async function gerarCartazStories() {
    if (!animal) return
    setGerandoCartaz(true)
    try {
      const raw = animal as unknown as Record<string, unknown>
      const fotoUrl =
        (typeof raw.foto_url === 'string' && raw.foto_url) ||
        (typeof raw.imagem_url === 'string' && raw.imagem_url) ||
        ''

      const canvas = document.createElement('canvas')
      canvas.width = 1080
      canvas.height = 1920
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      ctx.fillStyle = '#07120E'
      ctx.fillRect(0, 0, 1080, 1920)

      const grad = ctx.createRadialGradient(540, 200, 50, 540, 200, 600)
      grad.addColorStop(0, 'rgba(16, 185, 129, 0.25)')
      grad.addColorStop(1, 'rgba(7, 18, 14, 0)')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, 1080, 900)

      ctx.fillStyle = '#34D399'
      ctx.font = 'bold 34px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('🐾 ONG PATINHAS · PROTEÇÃO ANIMAL', 540, 130)

      ctx.fillStyle = '#FFFFFF'
      ctx.font = 'bold 74px sans-serif'
      ctx.fillText('PROCURO UM LAR!', 540, 230)

      const boxX = 110
      const boxY = 310
      const boxW = 860
      const boxH = 880
      const radius = 56

      if (fotoUrl) {
        const img = new Image()
        img.crossOrigin = 'anonymous'
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve()
          img.onerror = () => reject(new Error('Erro ao carregar foto'))
          img.src = fotoUrl
        })

        ctx.save()
        ctx.beginPath()
        ctx.roundRect(boxX, boxY, boxW, boxH, radius)
        ctx.clip()

        const scale = Math.max(boxW / img.width, boxH / img.height)
        const drawW = img.width * scale
        const drawH = img.height * scale
        ctx.drawImage(img, boxX + (boxW - drawW) / 2, boxY + (boxH - drawH) / 2, drawW, drawH)
        ctx.restore()
      } else {
        ctx.fillStyle = '#0D211A'
        ctx.beginPath()
        ctx.roundRect(boxX, boxY, boxW, boxH, radius)
        ctx.fill()
      }

      ctx.strokeStyle = 'rgba(52, 211, 153, 0.5)'
      ctx.lineWidth = 8
      ctx.beginPath()
      ctx.roundRect(boxX, boxY, boxW, boxH, radius)
      ctx.stroke()

      ctx.fillStyle = '#FFFFFF'
      ctx.font = 'bold 92px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(animal.nome.toUpperCase(), 540, 1320)

      const infoTexto = [
        ESPECIE[animal.especie],
        `Porte ${PORTE[animal.porte]}`,
        SEXO[animal.sexo],
        animal.idade_aproximada,
      ]
        .filter(Boolean)
        .join('  •  ')
        .toUpperCase()

      ctx.fillStyle = '#34D399'
      ctx.font = 'bold 34px sans-serif'
      ctx.fillText(infoTexto, 540, 1400)

      ctx.fillStyle = '#D6D3D1'
      ctx.font = '34px sans-serif'
      ctx.fillText(`📍 ${animal.cidade || 'Araripe/CE'}`, 540, 1475)

      ctx.fillStyle = '#10B981'
      ctx.beginPath()
      ctx.roundRect(140, 1570, 800, 130, 65)
      ctx.fill()

      ctx.fillStyle = '#07120E'
      ctx.font = 'bold 42px sans-serif'
      ctx.fillText('ADOTE NO NOSSO SITE ❤️', 540, 1650)

      ctx.fillStyle = '#A8A29E'
      ctx.font = '30px sans-serif'
      ctx.fillText('patinhas-ong-01.vercel.app', 540, 1775)

      const link = document.createElement('a')
      link.download = `cartaz-adocao-${animal.nome.toLowerCase().replace(/\s+/g, '-')}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
    } catch {
      alert('Não foi possível baixar o cartaz desta imagem.')
    } finally {
      setGerandoCartaz(false)
    }
  }

  return (
    <div className="container-page section">
      <Link to="/animais" className="mb-6 inline-block text-sm text-brand hover:underline">← Voltar para os animais</Link>

      <div className="grid gap-10 md:grid-cols-2">
        <FotoAnimal animal={animal} className="aspect-square w-full rounded-3xl text-9xl shadow-soft" />

        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <h1>{animal.nome}</h1>
            <StatusBadge status={animal.status} />
            {animal.precisa_padrinho && <Badge tone="amber">Precisa de padrinho</Badge>}
          </div>
          {animal.resumo && <p className="text-lg text-ink-soft">{animal.resumo}</p>}

          <Card className="grid grid-cols-2 gap-4 text-sm">
            <div><span className="text-ink-soft">Espécie</span><p className="font-medium">{ESPECIE[animal.especie]}</p></div>
            <div><span className="text-ink-soft">Sexo</span><p className="font-medium">{SEXO[animal.sexo]}</p></div>
            <div><span className="text-ink-soft">Idade</span><p className="font-medium">{animal.idade_aproximada ?? '—'} ({FASE[animal.fase]})</p></div>
            <div><span className="text-ink-soft">Porte</span><p className="font-medium">{PORTE[animal.porte]}</p></div>
            <div><span className="text-ink-soft">Raça</span><p className="font-medium">{animal.raca ?? 'Sem raça definida'}</p></div>
            <div><span className="text-ink-soft">Cidade</span><p className="font-medium">{animal.cidade}</p></div>
            <div><span className="text-ink-soft">Castrado(a)</span><p className="font-medium">{sim(animal.castrado)}</p></div>
            <div><span className="text-ink-soft">Vacinado(a)</span><p className="font-medium">{sim(animal.vacinado)}</p></div>
          </Card>

          {meta > 0 && (
            <Card className="space-y-2">
              <p className="text-sm font-medium">Apadrinhamento mensal</p>
              <div className="h-2 overflow-hidden rounded-full bg-sand-line">
                <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
              </div>
              <p className="text-sm text-ink-soft">
                {formatBRL(arrecadado)} confirmados de {formatBRL(meta)} por mês · {apad?.padrinhos_ativos ?? 0} padrinho(s)
              </p>
            </Card>
          )}

          {enviado === 'adotar' && (
            <Alerta tom="sucesso">Solicitação enviada! A equipe vai analisar e entrar em contato. Acompanhe em Minha área → Solicitações de adoção.</Alerta>
          )}
          {enviado === 'apadrinhar' && (
            <Alerta tom="sucesso">Apadrinhamento registrado! Ele ficará pendente até a equipe conferir o comprovante. Acompanhe em Minha área.</Alerta>
          )}

          <div className="flex flex-wrap gap-3">
            <Button size="lg" disabled={!podeAdotar} onClick={() => abrir('adotar')}>
              {podeAdotar ? 'Quero adotar' : 'Adoção indisponível'}
            </Button>
            <Button size="lg" variant="secondary" disabled={animal.status === 'adotado'} onClick={() => abrir('apadrinhar')}>
              Quero apadrinhar
            </Button>
            <Button size="lg" variant="secondary" disabled={gerandoCartaz} onClick={gerarCartazStories}>
              {gerandoCartaz ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Gerando...
                </span>
              ) : (
                <span className="inline-flex items-center gap-2">
                  <ImageDown className="h-4 w-4" />
                  Cartaz Stories
                </span>
              )}
            </Button>
          </div>
          {!user && (
            <p className="text-xs text-ink-soft">
              Para adotar ou apadrinhar você precisa entrar na sua conta (ou criar uma, é rápido).
            </p>
          )}
        </div>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <Texto titulo="A história" texto={animal.historia} />
        <Texto titulo="Personalidade" texto={animal.personalidade} />
        <Texto titulo="Saúde" texto={animal.saude} />
        <Texto titulo="Necessidades especiais" texto={animal.necessidades_especiais} />
        <Texto titulo="Recomendações para a adoção" texto={animal.recomendacoes} />
      </div>

      <Modal open={modal === 'adotar'} onClose={() => setModal(null)} title={`Quero adotar ${animal.nome}`} size="lg">
        <FormAdocao animal={animal} regras={cfg?.config?.regras_adocao ?? null} aoEnviar={() => { setModal(null); setEnviado('adotar') }} />
      </Modal>
      <Modal open={modal === 'apadrinhar'} onClose={() => setModal(null)} title={`Quero apadrinhar ${animal.nome}`} size="lg">
        <FormApadrinhar animal={animal} config={cfg?.config ?? null} aoEnviar={() => { setModal(null); setEnviado('apadrinhar'); reload() }} />
      </Modal>
    </div>
  )
}
