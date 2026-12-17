import { Link } from 'react-router-dom'
import { Card } from '@/components/ui'
import { StatusBadge } from '@/components/StatusBadge'
import { PORTE, SEXO } from '@/lib/labels'
import type { AnimalPublico } from '@/types/publico'

export function FotoAnimal({ animal, className }: { animal: Pick<AnimalPublico, 'nome' | 'especie' | 'imagem_url'>; className?: string }) {
  if (animal.imagem_url) {
    return <img src={animal.imagem_url} alt={`Foto de ${animal.nome}`} loading="lazy" className={`object-cover ${className ?? ''}`} />
  }
  return (
    <div className={`flex items-center justify-center bg-brand-soft text-6xl ${className ?? ''}`} aria-hidden="true">
      {animal.especie === 'gato' ? '🐱' : '🐶'}
    </div>
  )
}

export function AnimalCard({ animal }: { animal: AnimalPublico }) {
  return (
    <Link to={`/animais/${animal.id}`} className="group block">
      <Card padded={false} className="overflow-hidden transition group-hover:-translate-y-1">
        <FotoAnimal animal={animal} className="h-48 w-full" />
        <div className="space-y-2 p-5">
          <div className="flex items-center justify-between gap-2">
            <h3>{animal.nome}</h3>
            <StatusBadge status={animal.status} />
          </div>
          <p className="text-sm text-ink-soft">
            {SEXO[animal.sexo]} · {PORTE[animal.porte]}
            {animal.idade_aproximada ? ` · ${animal.idade_aproximada}` : ''}
          </p>
          <p className="text-xs text-ink-soft">{animal.cidade}</p>
        </div>
      </Card>
    </Link>
  )
}
