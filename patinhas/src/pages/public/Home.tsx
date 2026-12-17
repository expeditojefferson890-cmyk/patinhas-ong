import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Heart, PawPrint, HandHeart, Home as HomeIcon, Stethoscope, Share2, Users } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { dados } from "@/lib/consultas";

// ADAPTE 1: caminho do seu hook existente (não alterei nada nele).
import { useConsulta } from "@/hooks/useConsulta";

const L = Link as any;

/* ------------------------------------------------------------------ */
/* ADAPTE 2: como o seu hook devolve os dados.                         */
/* Aqui assumo  const { data } = useConsulta()  com                    */
/* data.animais, data.campanhas, data.noticias, data.contadores.       */
/* Se a assinatura for diferente, mude só esta função.                 */
/* ------------------------------------------------------------------ */
function useHomeData() {
  const { data } = useConsulta(async () => {
    const [cont, animais, campanhas, noticias] = await Promise.all([
      supabase.from('site_contadores').select('*').maybeSingle(),
      supabase.from('animals').select('*').eq('publicado', true).eq('status', 'disponivel')
        .order('precisa_padrinho', { ascending: false }).order('created_at', { ascending: false }).limit(6),
      supabase.from('campanhas_resumo').select('*').eq('status', 'ativa').order('created_at', { ascending: false }).limit(3),
      supabase.from('news').select('id, titulo, slug, resumo, imagem_url, publicada_em, created_at')
        .eq('publicada', true).order('publicada_em', { ascending: false, nullsFirst: false }).limit(3),
    ]);
    return {
      contadores: dados(cont),
      animais: dados(animais) as any[],
      campanhas: dados(campanhas) as any[],
      noticias: dados(noticias) as any[],
    };
  }, []);

  return {
    animais: Array.isArray(data?.animais) ? data.animais : [],
    campanhas: Array.isArray(data?.campanhas) ? data.campanhas : [],
    noticias: Array.isArray(data?.noticias) ? data.noticias : [],
    contadores: data?.contadores ?? null,
  };
}
/* ---------- helpers tolerantes a nomes de colunas diferentes ---------- */
const pick = (o: any, keys: string[], fallback: any = undefined) => {
  for (const k of keys) if (o && o[k] !== undefined && o[k] !== null && o[k] !== "") return o[k];
  return fallback;
};
const num = (v: any) => {
  const n = typeof v === "string" ? parseFloat(v.replace(",", ".")) : Number(v);
  return Number.isFinite(n) ? n : 0;
};
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const fmt = (v: any) => (typeof v === "number" ? v.toLocaleString("pt-BR") : String(v));
const dateBR = (v: any) => {
  const d = v ? new Date(v) : null;
  return d && !isNaN(d.getTime()) ? d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" }) : "";
};

type Metric = { label: string; value: string };

/** Normaliza `contadores` (objeto OU lista). Sem números inventados: se faltar, usa contagens reais das listas. */
function buildMetrics(contadores: any, animais: any[], campanhas: any[]): Metric[] {
  const out: Metric[] = [];
  if (Array.isArray(contadores)) {
    for (const c of contadores) {
      const label = pick(c, ["rotulo", "label", "nome", "titulo", "chave"]);
      const value = pick(c, ["valor", "value", "total", "quantidade"]);
      if (label !== undefined && value !== undefined) out.push({ label: String(label), value: fmt(value) });
    }
  } else if (contadores && typeof contadores === "object") {
    for (const [k, v] of Object.entries(contadores)) {
      if (typeof v === "number" || (typeof v === "string" && v !== "")) {
        out.push({ label: k.replace(/_/g, " "), value: fmt(v) });
      }
    }
  }
  if (out.length < 3) {
    if (animais.length) out.push({ label: "animais para adoção", value: fmt(animais.length) });
    if (campanhas.length) out.push({ label: "campanhas ativas", value: fmt(campanhas.length) });
  }
  return out.slice(0, 4);
}

/* ---------- reveal on scroll ---------- */
function useReveal() {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const els = root.querySelectorAll<HTMLElement>(".pt-reveal");
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("is-in")); return; }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }),
      { threshold: 0.12 }
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  });
  return ref;
}

const HERO_IMG =
  "https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=1200&q=80";

/* ------------------------------------------------------------------ */
/* Leque de cards 01..06                                               */
/* ------------------------------------------------------------------ */
type FanItem = { id: string; title: string; subtitle: string; img?: string; to: string };

const STEPS: FanItem[] = [
  { id: "s1", title: "Adote", subtitle: "Dê um lar a quem já foi resgatado.", to: "/animais" },
  { id: "s2", title: "Doe via PIX", subtitle: "Qualquer valor vira ração e cuidado.", to: "/doacoes" },
  { id: "s3", title: "Apadrinhe", subtitle: "Ajude um animal mensalmente.", to: "/animais" },
  { id: "s4", title: "Seja voluntário", subtitle: "Doe seu tempo nos resgates e feiras.", to: "/voluntarios" },
  { id: "s5", title: "Lar temporário", subtitle: "Abrigue um animal até a adoção.", to: "/voluntarios" },
  { id: "s6", title: "Divulgue", subtitle: "Compartilhe e alcance novas famílias.", to: "/noticias" },
];
const STEP_ICONS = [HomeIcon, HandHeart, Heart, Users, Stethoscope, Share2];

function FanStack({ items, usesIcons }: { items: FanItem[]; usesIcons: boolean }) {
  const [active, setActive] = useState(0);
  const n = items.length;
  const width = `calc(var(--fs) * ${Math.max(n - 1, 0)} + var(--fw) + var(--fx))`;

  return (
    <div className="pt-scroll-x -mx-6 px-6">
      <div
        className="pt-fan mx-auto"
        style={{ width }}
        onMouseLeave={() => setActive(0)}
        role="list"
      >
        {items.map((it, i) => {
          const isActive = i === active;
          const Icon = STEP_ICONS[i % STEP_ICONS.length];
          const dist = Math.abs(i - active);
          return (
            <div
              key={it.id}
              role="listitem"
              tabIndex={0}
              className={`pt-fan-card ${isActive ? "is-active" : ""}`}
              style={{
                left: `calc(var(--fs) * ${i} + ${i > active ? "var(--fx)" : "0px"})`,
                zIndex: 100 - dist,
              }}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onClick={() => setActive(i)}
            >
              {it.img && (
                <img
                  src={it.img}
                  alt={it.title}
                  loading="lazy"
                  className="pt-fan-img absolute inset-0 h-full w-full object-cover"
                  onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = "none")}
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/40 to-transparent" />

              <div className="relative flex h-full flex-col justify-between p-5">
                <div className="flex items-start justify-between">
                  <span className="pt-fan-num">{String(i + 1).padStart(2, "0")}</span>
                  {!it.img && usesIcons && (
                    <span className="grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/5 text-emerald-400">
                      <Icon size={18} />
                    </span>
                  )}
                </div>
                <div>
                  <h3 className="text-xl font-bold uppercase leading-tight tracking-tight sm:text-2xl">{it.title}</h3>
                  <p
                    className={`mt-2 text-sm text-zinc-300 transition-all duration-500 ${
                      isActive ? "max-h-20 opacity-100" : "max-h-0 opacity-0"
                    } overflow-hidden`}
                  >
                    {it.subtitle}
                  </p>
                  <L
                    to={it.to}
                    className={`mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 transition-all duration-500 ${
                      isActive ? "opacity-100" : "pointer-events-none opacity-0"
                    }`}
                  >
                    Ver mais <ArrowUpRight size={14} />
                  </L>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Página                                                              */
/* ------------------------------------------------------------------ */
export default function Home() {
  const { animais, campanhas, noticias, contadores } = useHomeData();
  const rootRef = useReveal();
  const [heroOk, setHeroOk] = useState(true);

  const metrics = useMemo(() => buildMetrics(contadores, animais, campanhas), [contadores, animais, campanhas]);

  const fanItems: FanItem[] = useMemo(() => {
    if (animais.length === 0) return STEPS;
    return animais.slice(0, 6).map((a, i) => ({
      id: String(pick(a, ["id"], i)),
      title: String(pick(a, ["nome", "name"], "Sem nome")),
      subtitle: [pick(a, ["especie", "tipo"]), pick(a, ["idade"]), pick(a, ["porte"])].filter(Boolean).join(" · ") || "Disponível para adoção",
      img: pick(a, ["foto_url", "foto", "imagem", "imagem_url", "image_url", "photo_url"]),
      to: "/animais",
    }));
  }, [animais]);

  const sortedCampaigns = useMemo(() => campanhas.slice(0, 3), [campanhas]);
  const news = useMemo(() => noticias.slice(0, 3), [noticias]);

  return (
    <div ref={rootRef} className="pt-radial overflow-x-clip">
      {/* ===================== HERO ===================== */}
      <section className="relative mx-auto grid max-w-7xl gap-8 px-6 pb-20 pt-32 lg:grid-cols-[1.05fr_1fr] lg:pt-40">
        {/* Esquerda */}
        <div className="flex flex-col justify-center">
          <span className="pt-glass inline-flex w-fit items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-zinc-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#10b981]" />
            Proteção animal no Araripe · Ceará
          </span>

          <h1 className="pt-title mt-6 text-5xl sm:text-6xl xl:text-7xl">
            Adote amor.
            <br />
            <span className="pt-grad-text">Transforme vidas.</span>
          </h1>

          <p className="mt-6 max-w-md text-base leading-relaxed text-zinc-400">
            Resgatamos, tratamos e encontramos lares para cães e gatos. Cada adoção, doação ou hora de voluntariado muda a história de um animal.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <L to="/animais" className="pt-btn pt-btn-solid">
              Conhecer animais <ArrowRight size={16} />
            </L>
            <L to="/doacoes" className="pt-btn pt-btn-glass">
              <Heart size={15} /> Fazer uma doação
            </L>
          </div>

          {metrics.length > 0 && (
            <div className="mt-12 grid max-w-lg grid-cols-3 gap-3">
              {metrics.slice(0, 3).map((m) => (
                <div key={m.label} className="pt-card px-4 py-4">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">{m.label}</p>
                  <p className="pt-title mt-2 text-3xl">{m.value}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Centro / Direita */}
        <div className="relative min-h-[420px] lg:min-h-[600px]">
          <div className="absolute left-1/2 top-1/2 h-[75%] w-[75%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-500/25 blur-[110px]" />

          <div className="pt-float relative h-full min-h-[420px] overflow-hidden rounded-[2rem] border border-white/10 bg-zinc-900 shadow-[0_40px_120px_-30px_rgba(16,185,129,.35)] lg:min-h-[600px] lg:mr-24">
            {heroOk ? (
              <img
                src={HERO_IMG}
                alt="Cão resgatado esperando por um lar"
                className="absolute inset-0 h-full w-full object-cover"
                onError={() => setHeroOk(false)}
              />
            ) : (
              <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-emerald-900/40 to-zinc-900">
                <PawPrint size={64} className="text-emerald-400/60" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#09090B]/70 via-transparent to-transparent" />
            <div className="pt-glass absolute bottom-4 left-4 rounded-full px-4 py-2 text-xs font-medium">
              Cada resgate começa com um gesto
            </div>
          </div>

          {/* KPIs flutuantes */}
          <div className="pointer-events-none absolute right-0 top-8 hidden w-44 flex-col gap-4 lg:flex">
            {[metrics[0] ?? { label: "animais para adoção", value: fmt(animais.length) }, metrics[1] ?? { label: "campanhas ativas", value: fmt(campanhas.length) }].map((m, i) => (
              <div key={i} className={`pt-glass rounded-3xl p-5 ${i === 0 ? "pt-float-slow" : "pt-float"}`}>
                <p className="pt-title text-4xl">{m.value}</p>
                <p className="mt-2 text-xs text-zinc-400">{m.label}</p>
                <div className="pt-bar mt-4"><span style={{ width: i === 0 ? "72%" : "48%" }} /></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===================== LEQUE 01–06 ===================== */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="pt-reveal mb-12 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
              {animais.length ? "Esperando por você" : "Como ajudar"}
            </p>
            <h2 className="pt-title mt-3 max-w-xl text-4xl sm:text-5xl">
              {animais.length ? "Conheça quem está pronto para ser amado." : "Seis formas de fazer a diferença."}
            </h2>
          </div>
          <L to={animais.length ? "/animais" : "/doacoes"} className="pt-btn pt-btn-glass">
            {animais.length ? "Ver todos os animais" : "Começar agora"} <ArrowUpRight size={15} />
          </L>
        </div>
        <div className="pt-reveal">
          <FanStack items={fanItems} usesIcons={!animais.length} />
        </div>
      </section>

      {/* ===================== BENTO: MISSÃO + CAMPANHAS ===================== */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="pt-reveal mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">Missão e campanhas</p>
          <h2 className="pt-title mt-3 max-w-2xl text-4xl sm:text-5xl">Projetamos cuidado com o animal no centro.</h2>
        </div>

        <div className="grid gap-4 lg:grid-cols-6 lg:auto-rows-[minmax(220px,auto)]">
          {/* Missão */}
          <div className="pt-card pt-reveal relative overflow-hidden p-8 lg:col-span-3 lg:row-span-2">
            <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald-500/20 blur-[90px]" />
            <PawPrint className="relative text-emerald-400" size={28} />
            <p className="pt-title relative mt-8 text-3xl leading-tight sm:text-4xl">
              Resgatamos, <span className="text-emerald-400">cuidamos</span> e encontramos{" "}
              <span className="text-amber-400">famílias</span> para quem não tem voz.
            </p>
            <p className="relative mt-6 max-w-md text-sm leading-relaxed text-zinc-400">
              A Patinhas atua no Araripe, no Ceará, com resgate, atendimento veterinário, castração e adoção responsável. Tudo é sustentado por doações e voluntários.
            </p>
            <div className="relative mt-8 flex flex-wrap gap-3">
              <L to="/doacoes" className="pt-btn pt-btn-solid">Quero ajudar <ArrowRight size={16} /></L>
              <L to="/voluntarios" className="pt-btn pt-btn-glass">Ser voluntário</L>
            </div>
          </div>

          {/* Campanhas */}
          {sortedCampaigns.length === 0 ? (
            <div className="pt-card pt-reveal grid place-items-center p-8 text-center text-sm text-zinc-500 lg:col-span-3 lg:row-span-2">
              Nenhuma campanha ativa no momento.
            </div>
          ) : (
            sortedCampaigns.map((c, i) => {
              const meta = num(pick(c, ["meta", "meta_valor", "valor_meta", "objetivo"], 0));
              const arr = num(pick(c, ["arrecadado", "valor_arrecadado", "total_arrecadado", "atual"], 0));
              const pct = meta > 0 ? Math.min(100, Math.round((arr / meta) * 100)) : 0;
              return (
                <div key={String(pick(c, ["id"], i))} className="pt-card pt-reveal flex flex-col justify-between p-6 lg:col-span-3">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-400">
                        Campanha
                      </span>
                      {meta > 0 && <span className="pt-title text-2xl">{pct}%</span>}
                    </div>
                    <h3 className="mt-4 text-lg font-bold tracking-tight">{String(pick(c, ["titulo", "nome", "title"], "Campanha"))}</h3>
                    <p className="mt-2 line-clamp-2 text-sm text-zinc-400">
                      {String(pick(c, ["descricao", "resumo", "description"], ""))}
                    </p>
                  </div>
                  {meta > 0 && (
                    <div className="mt-5">
                      <div className="pt-bar"><span style={{ width: `${pct}%` }} /></div>
                      <div className="mt-2 flex justify-between text-xs text-zinc-500">
                        <span>{brl(arr)} arrecadados</span>
                        <span>meta {brl(meta)}</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* ===================== NOTÍCIAS ===================== */}
      {news.length > 0 && (
        <section className="mx-auto max-w-7xl px-6 pb-24 pt-10">
          <div className="pt-reveal mb-8 flex items-end justify-between">
            <h2 className="pt-title text-3xl sm:text-4xl">Últimas notícias</h2>
            <L to="/noticias" className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-400 hover:text-emerald-300">
              Ver todas <ArrowUpRight size={15} />
            </L>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {news.map((n, i) => {
              const img = pick(n, ["imagem", "imagem_url", "image_url", "capa", "foto_url"]);
              return (
                <article
                  key={String(pick(n, ["id"], i))}
                  className={`pt-card pt-reveal group overflow-hidden transition-colors hover:border-emerald-500/40 ${i === 0 ? "lg:col-span-2" : ""}`}
                >
                  {img && (
                    <div className="relative h-48 overflow-hidden">
                      <img
                        src={img}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        onError={(e) => ((e.currentTarget as HTMLImageElement).parentElement!.style.display = "none")}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#111114] to-transparent" />
                    </div>
                  )}
                  <div className="p-6">
                    <p className="text-xs text-zinc-500">{dateBR(pick(n, ["created_at", "data", "publicado_em"]))}</p>
                    <h3 className="mt-2 text-lg font-bold tracking-tight">{String(pick(n, ["titulo", "title"], "Notícia"))}</h3>
                    <p className="mt-2 line-clamp-2 text-sm text-zinc-400">
                      {String(pick(n, ["resumo", "descricao", "conteudo", "texto"], ""))}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* ===================== CTA FINAL ===================== */}
      <section className="mx-auto max-w-5xl px-6 pb-28">
        <div className="pt-card pt-reveal relative overflow-hidden px-8 py-16 text-center">
          <div className="absolute left-1/2 top-0 h-56 w-[70%] -translate-x-1/2 rounded-full bg-emerald-500/25 blur-[100px]" />
          <h2 className="pt-title relative text-4xl sm:text-5xl">Um gesto hoje, uma vida amanhã.</h2>
          <p className="relative mx-auto mt-4 max-w-md text-zinc-400">Doe via PIX, adote ou aprenda como ajudar de outras formas.</p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <L to="/doacoes" className="pt-btn pt-btn-solid"><Heart size={15} /> Quero ajudar</L>
            <L to="/animais" className="pt-btn pt-btn-glass">Ver animais</L>
          </div>
        </div>
      </section>
    </div>
  );
}
