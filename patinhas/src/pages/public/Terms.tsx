import { usePagina } from '@/hooks/usePagina'

export default function Terms() {
  usePagina('Termos de Uso e Adoção Responsável', 'Regras da plataforma e compromissos legais de adoção responsável.')

  return (
    <div className="min-h-screen bg-[#09090B] py-16 text-zinc-200">
      <div className="container-page max-w-3xl space-y-8">
        <div>
          <span className="text-xs font-bold tracking-widest text-emerald-400 uppercase">Compromisso Legal</span>
          <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">Termos de Uso e Adoção Responsável</h1>
          <p className="mt-2 text-sm text-zinc-400">Baseado na Lei Federal nº 9.605/98 e na Política Estadual de Proteção Animal do Ceará</p>
        </div>

        <section className="space-y-3 rounded-3xl border border-white/10 bg-zinc-900/50 p-6 sm:p-8">
          <h2 className="text-xl font-bold text-white">1. Requisitos para Adoção</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            A solicitação de adoção é permitida exclusivamente para pessoas maiores de 18 anos, mediante preenchimento verdadeiro do formulário de triagem, entrevista com a equipe da ONG e assinatura do Termo de Guarda Responsável.
          </p>
        </section>

        <section className="space-y-3 rounded-3xl border border-white/10 bg-zinc-900/50 p-6 sm:p-8">
          <h2 className="text-xl font-bold text-white">2. Deveres do Adotante</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            O adotante compromete-se a garantir alimentação adequada, abrigo seguro, atendimento veterinário, vacinação periódica e castração, sendo terminantemente proibido o abandono, maus-tratos ou repasse do animal a terceiros sem autorização prévia da instituição.
          </p>
        </section>

        <section className="space-y-3 rounded-3xl border border-white/10 bg-zinc-900/50 p-6 sm:p-8">
          <h2 className="text-xl font-bold text-white">3. Doações e Apadrinhamento</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            As contribuições financeiras via Pix ou apadrinhamento são destinadas integralmente ao custeio de ração, medicamentos, cirurgias e manutenção dos animais resgatados, com acompanhamento transparente nas campanhas da plataforma.
          </p>
        </section>
      </div>
    </div>
  )
}