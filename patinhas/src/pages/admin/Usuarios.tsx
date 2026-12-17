import { useEffect, useState } from "react";
import { Shield, ShieldOff, Search, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";

type Profile = {
  id: string;
  nome: string | null;
  email: string | null;
  papel: "user" | "admin";
  status: string | null;
  created_at: string;
};

export function AdminUsuarios() {
  const { user } = useAuth();
  const [usuarios, setUsuarios] = useState<Profile[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [busca, setBusca] = useState("");
  const [confirmandoId, setConfirmandoId] = useState<string | null>(null);

  async function carregarUsuarios() {
    setCarregando(true);
    const { data, error } = await supabase
      .from("profiles")
      .select("id, nome, email, papel, status, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      alert("Erro ao carregar usuários: " + error.message);
    } else {
      setUsuarios((data as Profile[]) || []);
    }
    setCarregando(false);
  }

  useEffect(() => {
    carregarUsuarios();
  }, []);

  async function alterarPapel(userId: string, novoPapel: "user" | "admin") {
    setSalvando(true);
    const { error } = await supabase
      .from("profiles")
      .update({ papel: novoPapel })
      .eq("id", userId);

    if (error) {
      alert(error.message || "Erro ao alterar permissão do usuário.");
    } else {
      setUsuarios((listaAtual) =>
        listaAtual.map((item) =>
          item.id === userId ? { ...item, papel: novoPapel } : item
        )
      );
      setConfirmandoId(null);
    }
    setSalvando(false);
  }

  const filtrados = usuarios.filter((u: Profile) => {
    const termo = busca.toLowerCase();
    return (
      (u.nome || "").toLowerCase().includes(termo) ||
      (u.email || "").toLowerCase().includes(termo)
    );
  });

  return (
    <div className="space-y-6 text-zinc-100">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold">Usuários e Permissões</h1>
          <p className="text-sm text-zinc-400">
            Gerencie quem tem acesso ao painel administrativo da ONG.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Buscar por nome ou e-mail..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="w-full rounded-lg border border-white/10 bg-zinc-900 py-2 pl-9 pr-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-white/10 bg-zinc-900/60">
        {carregando ? (
          <div className="flex items-center justify-center p-10 text-zinc-400">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Carregando usuários...
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-zinc-900 text-xs uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3">Nome</th>
                <th className="px-4 py-3">E-mail</th>
                <th className="px-4 py-3">Cargo</th>
                <th className="px-4 py-3 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtrados.map((u: Profile) => {
                const ehVoce = u.id === user?.id;
                const ehAdmin = u.papel === "admin";

                return (
                  <tr key={u.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-medium">
                      {u.nome || "Sem nome"}{" "}
                      {ehVoce && (
                        <span className="ml-1 rounded bg-white/10 px-1.5 py-0.5 text-xs text-zinc-300">
                          Você
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-zinc-400">{u.email}</td>
                    <td className="px-4 py-3">
                      {ehAdmin ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
                          <Shield className="h-3 w-3" /> Admin
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-zinc-800 px-2.5 py-0.5 text-xs text-zinc-400">
                          Usuário
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {ehVoce ? (
                        <span className="text-xs text-zinc-500">Conta atual</span>
                      ) : confirmandoId === u.id ? (
                        <div className="inline-flex items-center gap-2">
                          <span className="text-xs text-amber-400">Confirmar?</span>
                          <button
                            onClick={() =>
                              alterarPapel(u.id, ehAdmin ? "user" : "admin")
                            }
                            disabled={salvando}
                            className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
                          >
                            Sim
                          </button>
                          <button
                            onClick={() => setConfirmandoId(null)}
                            className="rounded bg-zinc-800 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-700"
                          >
                            Não
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmandoId(u.id)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                            ehAdmin
                              ? "border border-red-500/30 text-red-400 hover:bg-red-500/10"
                              : "border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
                          }`}
                        >
                          {ehAdmin ? (
                            <>
                              <ShieldOff className="h-3.5 w-3.5" /> Remover Admin
                            </>
                          ) : (
                            <>
                              <Shield className="h-3.5 w-3.5" /> Tornar Admin
                            </>
                          )}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}