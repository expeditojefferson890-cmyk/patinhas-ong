import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimalCard } from '@/components/AnimalCard'
import { PageHeader } from '@/components/PageHeader'
import { PetDetailsModal } from '@/components/PetDetailsModal'
import { EmptyState, ErrorState, Input, LoadingState, Select } from '@/components/ui'
import { useConsulta } from '@/hooks/useConsulta'
import { dados } from '@/lib/consultas'
import { ESPECIE, FASE, PORTE, opcoes } from '@/lib/labels'
import { supabase } from '@/lib/supabase'
import type { AnimalPublico } from '@/types/publico'
import { usePagina } from '@/hooks/usePagina'

const ORDEM_STATUS: Record<string, number> = { disponivel: 0, em_tratamento: 1, reservado: 2, adotado: 3 }

function semAcento(t: string): string {
  return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

export default function Animals() {
  usePagina('Animais para adoção', 'Cães e gatos resgatados esperando uma família em Araripe. Filtre por espécie, porte, fase e cidade.')
  const navigate = useNavigate()
  const [especie, setEspecie] = useState('todos')
  const [porte, setPorte] = useState('todos')
  const [fase, setFase] = useState('todos')
  const [cidade, setCidade] = useState('todos')
  const [busca, setBusca] = useState('')
  const [selectedPet, setSelectedPet] = useState<AnimalPublico | null>(null)

  // O banco só entrega animais publicados (regra de RLS); o filtro .eq é só reforço.
  const { data, loading, error, reload } = useConsulta<AnimalPublico[]>(async () => {
    const r = await supabase.from('animals').select('*').eq('publicado', true).order('created_at', { ascending: false })
    const lista = dados(r) as AnimalPublico[]
    return [...lista].sort((a, b) => (ORDEM_STATUS[a.status] ?? 9) - (ORDEM_STATUS[b.status] ?? 9))
  }, [])

  const cidades = useMemo(() => [...new Set((data ?? []).map((a) => a.cidade))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [data])

  const filtrados = useMemo(() => {
    const termo = semAcento(busca.trim())
    return (data ?? []).filter(
      (a) =>
        (especie === 'todos' || a.especie === especie) &&
        (porte === 'todos' || a.porte === porte) &&
        (fase === 'todos' || a.fase === fase) &&
        (cidade === 'todos' || a.cidade === cidade) &&
        (termo === '' || semAcento(`${a.nome} ${a.raca ?? ''}`).includes(termo)),
    )
  }, [data, especie, porte, fase, cidade, busca])

  return (
    <div className="container-page section">
      <PageHeader title="Animais" description="Conheça quem está esperando por uma família." />

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Input label="Buscar" placeholder="Nome ou raça" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <Select label="Espécie" value={especie} onChange={(e) => setEspecie(e.target.value)} options={[{ value: 'todos', label: 'Todas' }, ...opcoes(ESPECIE)]} />
        <Select label="Porte" value={porte} onChange={(e) => setPorte(e.target.value)} options={[{ value: 'todos', label: 'Todos' }, ...opcoes(PORTE)]} />
        <Select label="Fase" value={fase} onChange={(e) => setFase(e.target.value)} options={[{ value: 'todos', label: 'Todas' }, ...opcoes(FASE)]} />
        <Select
          label="Cidade"
          value={cidade}
          onChange={(e) => setCidade(e.target.value)}
          options={[{ value: 'todos', label: 'Todas' }, ...cidades.map((c) => ({ value: c, label: c }))]}
        />
      </div>

      {loading && !data && <LoadingState text="Buscando os bichinhos…" />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && data.length === 0 && <EmptyState title="Ainda não há animais cadastrados" text="Volte em breve: a equipe está atualizando a lista." />}
      {data && data.length > 0 && filtrados.length === 0 && <EmptyState title="Nenhum animal encontrado com esses filtros" text="Tente mudar ou limpar os filtros." />}
      {filtrados.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtrados.map((a) => (
            <div
              key={a.id}
              onClickCapture={(e) => {
                e.preventDefault()
                e.stopPropagation()
                setSelectedPet(a)
              }}
              className="cursor-pointer"
            >
              <AnimalCard animal={a} />
            </div>
          ))}
        </div>
      )}

      <PetDetailsModal
        pet={selectedPet}
        cidade={selectedPet?.cidade || 'Araripe/CE'}
        onClose={() => setSelectedPet(null)}
        onAdopt={(pet) => {
          setSelectedPet(null)
          navigate(`/animais/${pet.id}`)
        }}
      />
    </div>
  )
}
