import { Link } from 'react-router-dom'

export function Logo({ light = false, to = '/' }: { light?: boolean; to?: string }) {
  return (
    <Link
      to={to}
      className={`flex items-center gap-2 font-serif text-2xl font-semibold ${light ? 'text-white' : 'text-brand'}`}
    >
      <span aria-hidden="true">🐾</span>
      Patinhas
    </Link>
  )
}
