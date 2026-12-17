import { useEffect, useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import { Heart, Menu, X, PawPrint, ArrowUpRight, ShieldCheck, User, LogOut } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";
import { CookieBanner } from "./CookieBanner";
import { AssistenteFlutuante } from "@/components/AssistenteFlutuante";

const LINKS: { label: string; to: string }[] = [
  { label: "Início", to: "/" },
  { label: "Animais", to: "/animais" },
  { label: "Campanhas", to: "/campanhas" },
  { label: "Notícias", to: "/noticias" },
  { label: "Voluntariado", to: "/voluntariado" },
];
const CTA = { label: "Quero Ajudar", to: "/doacoes" };

export function PublicLayout({ children }: { children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const isAdmin =
    (profile as any)?.papel === "admin" ||
    (profile as any)?.role === "admin" ||
    (profile as any)?.is_admin === true;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();
    setOpen(false);
    navigate("/");
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-50">
      <header className="fixed inset-x-0 top-4 z-50 flex justify-center px-4">
        <nav
          className={`flex w-full max-w-5xl items-center justify-between rounded-full border border-white/10 bg-zinc-900/85 py-2 pl-5 pr-2 backdrop-blur-md transition-all duration-300 ${
            scrolled ? "shadow-[0_10px_40px_-10px_rgba(0,0,0,.8)]" : ""
          }`}
          aria-label="Navegação principal"
        >
          <Link to="/" className="flex items-center gap-2 text-[15px] font-bold tracking-tight">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-emerald-500 text-zinc-950">
              <PawPrint size={15} strokeWidth={2.5} />
            </span>
            Patinhas
          </Link>

          <ul className="hidden items-center gap-1 lg:flex">
            {LINKS.map((l) => (
              <li key={l.to}>
                <Link
                  to={l.to}
                  className="rounded-full px-3.5 py-2 text-[13px] font-medium text-zinc-400 transition-colors hover:bg-white/5 hover:text-white"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2">
            {user ? (
              <>
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="hidden rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-[12px] font-semibold text-emerald-300 transition hover:bg-emerald-500/20 sm:inline-flex"
                  >
                    Painel Admin
                  </Link>
                )}
                <Link
                  to="/minha-area"
                  className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-2 text-[13px] font-medium text-zinc-200 transition hover:bg-white/10 sm:inline-flex"
                >
                  <User size={14} className="text-emerald-400" />
                  {profile?.nome?.split(" ")[0] || "Minha Área"}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sair da conta"
                  className="hidden h-9 w-9 items-center justify-center rounded-full border border-white/10 text-zinc-400 transition hover:border-red-500/40 hover:text-red-400 sm:inline-flex"
                >
                  <LogOut size={14} />
                </button>
              </>
            ) : (
              <Link
                to="/entrar"
                className="hidden rounded-full px-3.5 py-2 text-[13px] font-medium text-zinc-300 transition hover:text-white sm:inline-flex"
              >
                Entrar
              </Link>
            )}

            <Link
              to={CTA.to}
              className="hidden items-center gap-1.5 rounded-full bg-emerald-500 px-5 py-2.5 text-[13px] font-semibold text-zinc-950 shadow-[0_6px_24px_-6px_rgba(16,185,129,.8)] transition hover:bg-emerald-400 sm:inline-flex"
            >
              <Heart size={14} strokeWidth={2.5} /> {CTA.label}
            </Link>

            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/5 lg:hidden"
              aria-label={open ? "Fechar menu" : "Abrir menu"}
              aria-expanded={open}
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </nav>

        {open && (
          <div className="absolute top-16 w-[calc(100%-2rem)] max-w-5xl rounded-3xl border border-white/10 bg-zinc-900/95 p-3 backdrop-blur-md lg:hidden">
            {LINKS.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setOpen(false)}
                className="block rounded-2xl px-4 py-3 text-sm font-medium text-zinc-300 hover:bg-white/5"
              >
                {l.label}
              </Link>
            ))}

            {user ? (
              <>
                <Link
                  to="/minha-area"
                  onClick={() => setOpen(false)}
                  className="block rounded-2xl px-4 py-3 text-sm font-semibold text-emerald-400 hover:bg-white/5"
                >
                  Minha Área ({profile?.nome?.split(" ")[0] || "Conta"})
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setOpen(false)}
                    className="block rounded-2xl px-4 py-3 text-sm font-semibold text-emerald-300 hover:bg-white/5"
                  >
                    Painel Admin
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="block w-full rounded-2xl px-4 py-3 text-left text-sm font-medium text-red-400 hover:bg-white/5"
                >
                  Sair da conta
                </button>
              </>
            ) : (
              <Link
                to="/entrar"
                onClick={() => setOpen(false)}
                className="block rounded-2xl px-4 py-3 text-sm font-medium text-zinc-300 hover:bg-white/5"
              >
                Entrar / Criar conta
              </Link>
            )}

            <Link
              to={CTA.to}
              onClick={() => setOpen(false)}
              className="mt-2 flex items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-zinc-950"
            >
              <Heart size={14} /> {CTA.label}
            </Link>
          </div>
        )}
      </header>

      <main>{children ?? <Outlet />}</main>

      <footer className="border-t border-white/10 bg-[#0b0b0e]">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2 text-lg font-bold tracking-tight">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-emerald-500 text-zinc-950">
                <PawPrint size={16} strokeWidth={2.5} />
              </span>
              Patinhas
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-zinc-400">
              ONG de proteção animal que resgata, cuida e encontra lares responsáveis para cães e gatos em Araripe, Ceará.
            </p>
            <p className="mt-3 text-xs text-zinc-500">
              Araripe - CE · CNPJ: 00.000.000/0001-00 (Atualizar)
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Navegar</p>
            <ul className="mt-4 space-y-2.5">
              {LINKS.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="text-sm text-zinc-300 transition hover:text-emerald-400">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Transparência & Leis</p>
            <ul className="mt-4 space-y-2.5">
              <li>
                <Link to="/privacidade" className="text-sm text-zinc-300 transition hover:text-emerald-400">
                  Política de Privacidade (LGPD)
                </Link>
              </li>
              <li>
                <Link to="/termos" className="text-sm text-zinc-300 transition hover:text-emerald-400">
                  Termos de Adoção Responsável
                </Link>
              </li>
              <li>
                <Link to="/contato" className="text-sm text-zinc-300 transition hover:text-emerald-400">
                  Canal Oficial / Ouvidoria
                </Link>
              </li>
            </ul>
          </div>
             <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Apoie</p>
            <Link
              to={CTA.to}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-medium transition hover:bg-white/10"
            >
              Doar via PIX <ArrowUpRight size={14} />
            </Link>
            <div className="mt-4 flex items-center gap-1.5 text-xs text-emerald-400/90">
              <ShieldCheck size={14} />
              <span>Dados protegidos pela LGPD</span>
            </div>
          </div>
        </div>

        <div className="border-t border-white/5 py-5 text-center text-xs text-zinc-600">
          © {new Date().getFullYear()} Patinhas Proteção Animal · Araripe - CE · Todos os direitos reservados
        </div>
      </footer>

      <CookieBanner />
      <AssistenteFlutuante />
    </div>
  );
}
