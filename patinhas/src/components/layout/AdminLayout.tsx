import { SidebarLayout, SidebarLink } from './SidebarLayout'

const links: SidebarLink[] = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/animais', label: 'Animais' },
  { to: '/admin/adocoes', label: 'Solicitações de adoção' },
  { to: '/admin/apadrinhamentos', label: 'Apadrinhamentos' },
  { to: '/admin/doacoes', label: 'Doações' },
  { to: '/admin/campanhas', label: 'Campanhas' },
  { to: '/admin/voluntarios', label: 'Voluntários' },
  { to: '/admin/usuarios', label: 'Usuários' },
  { to: '/admin/noticias', label: 'Notícias' },
  { to: '/admin/configuracoes', label: 'Configurações da ONG' },
  { to: '/admin/auditoria', label: 'Auditoria' },
]

export function AdminLayout() {
  return <SidebarLayout title="Painel administrativo" links={links} variant="admin" />
}
