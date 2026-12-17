import { ReactLenis } from 'lenis/react'
import { AssistenteFlutuante } from '@/components/AssistenteFlutuante'
import { AdminUsuarios } from "@/pages/admin/Usuarios";
import Privacy from '@/pages/public/Privacy'
import Terms from '@/pages/public/Terms'
import 'lenis/dist/lenis.css'
import { Navigate, Route, Routes } from 'react-router-dom'
import { PublicLayout } from '@/components/layout/PublicLayout'
import { UserLayout } from '@/components/layout/UserLayout'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { RequireAuth } from '@/components/auth/RequireAuth'
import { RequireAdmin } from '@/components/auth/RequireAdmin'

import Home from '@/pages/public/Home'
import Animals from '@/pages/public/Animals'
import AnimalDetail from '@/pages/public/AnimalDetail'
import Campaigns from '@/pages/public/Campaigns'
import CampaignDetail from '@/pages/public/CampaignDetail'
import Donate from '@/pages/public/Donate'
import News from '@/pages/public/News'
import NewsDetail from '@/pages/public/NewsDetail'
import Volunteer from '@/pages/public/Volunteer'
import Contact from '@/pages/public/Contact'
import NotFound from '@/pages/public/NotFound'

import Login from '@/pages/auth/Login'
import Signup from '@/pages/auth/Signup'
import ForgotPassword from '@/pages/auth/ForgotPassword'
import ResetPassword from '@/pages/auth/ResetPassword'

import UserOverview from '@/pages/user/UserOverview'
import UserAdoptions from '@/pages/user/UserAdoptions'
import UserSponsorships from '@/pages/user/UserSponsorships'
import UserDonations from '@/pages/user/UserDonations'
import UserNotifications from '@/pages/user/UserNotifications'
import UserPreferences from '@/pages/user/UserPreferences'
import UserProfile from '@/pages/user/UserProfile'

import AdminDashboard from '@/pages/admin/AdminDashboard'
import AdminAnimals from '@/pages/admin/AdminAnimals'
import AdminAdoptions from '@/pages/admin/AdminAdoptions'
import AdminSponsorships from '@/pages/admin/AdminSponsorships'
import AdminDonations from '@/pages/admin/AdminDonations'
import AdminCampaigns from '@/pages/admin/AdminCampaigns'
import AdminVolunteers from '@/pages/admin/AdminVolunteers'
import AdminNews from '@/pages/admin/AdminNews'
import AdminSettings from '@/pages/admin/AdminSettings'
import AdminAudit from '@/pages/admin/AdminAudit'

export default function App() {
  return (
    <ReactLenis root options={{ lerp: 0.09, duration: 1.2, smoothWheel: true }}>
      <Routes>
        {/* 1) Site público */}
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="animais" element={<Animals />} />
          <Route path="privacidade" element={<Privacy />} />
          <Route path="termos" element={<Terms />} />
          <Route path="animais/:id" element={<AnimalDetail />} />
          <Route path="campanhas" element={<Campaigns />} />
          <Route path="campanhas/:id" element={<CampaignDetail />} />
          <Route path="doacoes" element={<Donate />} />
          <Route path="noticias" element={<News />} />
          <Route path="noticias/:slug" element={<NewsDetail />} />
          <Route path="voluntariado" element={<Volunteer />} />
          <Route path="contato" element={<Contact />} />
          <Route path="assistente" element={<Navigate to="/" replace />} />
          <Route path="entrar" element={<Login />} />
          <Route path="cadastro" element={<Signup />} />
          <Route path="recuperar-senha" element={<ForgotPassword />} />
          <Route path="redefinir-senha" element={<ResetPassword />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* 2) Área do usuário: exige login */}
        <Route element={<RequireAuth />}>
          <Route path="minha-area" element={<UserLayout />}>
            <Route index element={<UserOverview />} />
            <Route path="adocoes" element={<UserAdoptions />} />
            <Route path="apadrinhamentos" element={<UserSponsorships />} />
            <Route path="doacoes" element={<UserDonations />} />
            <Route path="notificacoes" element={<UserNotifications />} />
            <Route path="preferencias" element={<UserPreferences />} />
            <Route path="perfil" element={<UserProfile />} />
          </Route>

          {/* 3) Painel administrativo: exige login + papel admin */}
          <Route element={<RequireAdmin />}>
            <Route path="admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="animais" element={<AdminAnimals />} />
              <Route path="usuarios" element={<AdminUsuarios />} />
              <Route path="adocoes" element={<AdminAdoptions />} />
              <Route path="apadrinhamentos" element={<AdminSponsorships />} />
              <Route path="doacoes" element={<AdminDonations />} />
              <Route path="campanhas" element={<AdminCampaigns />} />
              <Route path="voluntarios" element={<AdminVolunteers />} />
              <Route path="noticias" element={<AdminNews />} />
              <Route path="configuracoes" element={<AdminSettings />} />
              <Route path="auditoria" element={<AdminAudit />} />
            </Route>
          </Route>
        </Route>
              </Routes>
      <AssistenteFlutuante />
    </ReactLenis>
  )
}