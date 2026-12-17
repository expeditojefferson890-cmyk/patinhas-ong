import { usePagina } from '@/hooks/usePagina'

export default function Privacy() {
  usePagina('Política de Privacidade', 'Como coletamos, protegemos e utilizamos seus dados conforme a LGPD.')

  return (
    <div className="min-h-screen bg-[#09090B] py-16 text-zinc-200">
      <div className="container-page max-w-3xl space-y-8">
        <div>
          <span className="text-xs font-bold tracking-widest text-emerald-400 uppercase">Conformidade LGPD</span>
          <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">Política de Privacidade</h1>
          <p className="mt-2 text-sm text-zinc-400">Última atualização: Dezembro de 2026 · Araripe, Ceará</p>
        </div>

        <section className="space-y-3 rounded-3xl border border-white/10 bg-zinc-900/50 p-6 sm:p-8">
          <h2 className="text-xl font-bold text-white">1. Dados Coletados e Finalidade</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            Em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018), coletamos apenas os dados estritamente necessários (nome completo, e-mail, telefone/WhatsApp, endereço e documentos de identificação quando aplicável) para viabilizar processos de adoção responsável, apadrinhamento, voluntariado e emissão de comprovantes de doação.
          </p>
        </section>

        <section className="space-y-3 rounded-3xl border border-white/10 bg-zinc-900/50 p-6 sm:p-8">
          <h2 className="text-xl font-bold text-white">2. Compartilhamento e Sigilo</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            Seus dados pessoais nunca são vendidos ou divulgados publicamente no site. O acesso é restrito à diretoria e equipe autorizada da ONG exclusivamente para avaliação de adoção, acompanhamento pós-adoção e prestação de contas legal.
          </p>
        </section>

        <section className="space-y-3 rounded-3xl border border-white/10 bg-zinc-900/50 p-6 sm:p-8">
          <h2 className="text-xl font-bold text-white">3. Seus Direitos como Titular</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            Você pode consultar, atualizar ou solicitar a exclusão definitiva dos seus dados pessoais a qualquer momento através do painel <strong>Minha Área → Preferências</strong> ou entrando em contato pelos nossos canais oficiais em Araripe-CE.
          </p>
        </section>
      </div>
    </div>
  )
}