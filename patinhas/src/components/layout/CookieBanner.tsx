import { useState, useEffect } from "react";
import { Link } from "react-router-dom";

export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const accepted = localStorage.getItem("patinhas_lgpd_cookies");
    if (!accepted) setVisible(true);
  }, []);

  const handleAccept = () => {
    localStorage.setItem("patinhas_lgpd_cookies", "accepted");
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed right-4 bottom-4 left-4 z-50 mx-auto max-w-3xl rounded-2xl border border-white/10 bg-zinc-900/95 p-4 shadow-2xl backdrop-blur-md sm:flex sm:items-center sm:justify-between sm:gap-6">
      <p className="text-xs leading-relaxed text-zinc-300">
        Utilizamos cookies essenciais para manter sua sessão segura e melhorar sua navegação, conforme a{" "}
        <Link to="/privacidade" className="font-semibold text-emerald-400 underline hover:text-emerald-300">
          Política de Privacidade (LGPD)
        </Link>.
      </p>
      <button
        type="button"
        onClick={handleAccept}
        className="mt-3 w-full shrink-0 rounded-full bg-emerald-500 px-5 py-2 text-xs font-bold text-zinc-950 transition hover:bg-emerald-400 sm:mt-0 sm:w-auto"
      >
        Entendi e Aceito
      </button>
    </div>
  );
}