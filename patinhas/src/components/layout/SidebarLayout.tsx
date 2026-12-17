import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { PawPrint, ArrowLeft, LogOut, Menu, X } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/cn'

export interface SidebarLink {
  to: string
  label: string
  end?: boolean
}

interface SidebarLayoutProps {
  title: string
  links: SidebarLink[]
  variant: 'user' | 'admin'
}

const SITE_LINKS = [
  { label: 'Início', to: '/' },
  { label: 'Animais', to: '/animais' },
  { label: 'Campanhas', to: '/campanhas' },
  { label: 'Notícias', to: '/noticias' },
  { label: 'Doações', to: '/doacoes' },
]

export function SidebarLayout({ title, links, variant }: SidebarLayoutProps) {
  const [open, setOpen] = useState(false)
  const { profile, user, sair } = useAuth()
  const isAdminPanel = variant === 'admin'

  const quem = (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5 text-sm">
      <p className="truncate font-semibold text-white">{profile?.nome ?? 'Minha conta'}</p>
      <p className="truncate text-xs text-zinc-400">{profile?.email ?? user?.email}</p>
    </div>
  )

  const nav = (
    <nav className="flex flex-col gap-1" aria-label={title}>
      {links.map((l) => (
        <NavLink
          key={l.to}
          to={l.to}
          end={l.end}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
            cn(
              'rounded-xl px-4 py-2.5 text-sm font-medium transition',
              isActive
                ? 'bg-emerald-500 text-zinc-950 font-semibold shadow-sm'
                : 'text-zinc-400 hover:bg-white/5 hover:text-white',
            )
          }
        >
          {l.label}
        </NavLink>
      ))}
    </nav>
  )

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100">
      {/* Barra superior do site sempre acessível */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-zinc-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2 text-[15px] font-bold tracking-tight text-white">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-emerald-500 text-zinc-950">
                <PawPrint size={15} strokeWidth={2.5} />
              </span>
              Patinhas
            </Link>

            <div className="hidden items-center gap-1 md:flex">
              {SITE_LINKS.map((s) => (
                <Link
                  key={s.to}
                  to={s.to}
                  className="rounded-full px-3.5 py-1.5 text-xs font-medium text-zinc-400 transition hover:bg-white/5 hover:text-white"
                >
                  {s.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/10 sm:inline-flex"
            >
              <ArrowLeft size={13} /> Voltar ao site
            </Link>

            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-label="Abrir menu"
              className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/5 text-white lg:hidden"
            >
              {open ? <X size={17} /> : <Menu size={17} />}
            </button>
          </div>
        </div>

        {/* Menu mobile expansível */}
        {open && (
          <div className="space-y-4 border-t border-white/10 bg-zinc-900/95 p-4 lg:hidden">
            {quem}
            {nav}
            <div className="border-t border-white/10 pt-3">
              <p className="mb-2 px-2 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">Páginas do Site</p>
              <div className="flex flex-wrap gap-2">
                {SITE_LINKS.map((s) => (
                  <Link
                    key={s.to}
                    to={s.to}
                    onClick={() => setOpen(false)}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-zinc-300"
                  >
                    {s.label}
                  </Link>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void sair()}
              className="flex w-full items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-red-400 hover:bg-white/5"
            >
              <LogOut size={15} /> Sair da conta
            </button>
          </div>
        )}
      </header>

      {/* Corpo com sidebar lateral + conteúdo */}
      <div className="mx-auto flex max-w-7xl">
        <aside className="hidden w-64 shrink-0 flex-col gap-5 border-r border-white/10 bg-zinc-950/40 p-5 lg:flex">
          <div className="flex items-center justify-between px-2">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">{title}</p>
            {isAdminPanel && (
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                ADMIN
              </span>
            )}
          </div>
          {nav}
          <div className="mt-auto space-y-3 pt-6">
            {quem}
            <button
              type="button"
              onClick={() => void sair()}
              className="flex w-full items-center gap-2 rounded-xl px-4 py-2.5 text-left text-sm font-medium text-zinc-400 transition hover:bg-red-500/10 hover:text-red-400"
            >
              <LogOut size={15} /> Sair da conta
            </button>
          </div>
        </aside>

        <main id="conteudo" tabIndex={-1} className="min-w-0 flex-1 px-4 py-8 focus:outline-none sm:px-8">
          <div className="mx-auto max-w-5xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}