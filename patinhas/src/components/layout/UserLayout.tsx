import { SidebarLayout, SidebarLink } from './SidebarLayout'

const links: SidebarLink[] = [
  { to: '/minha-area', label: 'Visão geral', end: true },
  { to: '/minha-area/adocoes', label: 'Minhas solicitações de adoção' },
  { to: '/minha-area/apadrinhamentos', label: 'Apadrinhamentos' },
  { to: '/minha-area/doacoes', label: 'Minhas doações' },
  { to: '/minha-area/notificacoes', label: 'Notificações' },
  { to: '/minha-area/preferencias', label: 'Preferências' },
  { to: '/minha-area/perfil', label: 'Perfil' },
]

export function UserLayout() {
  return <SidebarLayout title="Minha área" links={links} variant="user" />
}
