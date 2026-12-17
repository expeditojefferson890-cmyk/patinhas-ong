export function ConfigPendente({ mensagem }: { mensagem: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-sand p-6">
      <div className="max-w-lg rounded-3xl border border-sand-line bg-sand-card p-8 shadow-soft">
        <p className="mb-3 text-4xl" aria-hidden="true">🐾</p>
        <h1 className="mb-3 !text-3xl">Falta configurar o site</h1>
        <p className="mb-4 text-ink-soft">{mensagem}</p>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-ink-soft">
          <li>Copie o arquivo <code>.env.example</code> para <code>.env</code>.</li>
          <li>Preencha a URL e a chave <strong>anon</strong> do seu projeto no Supabase.</li>
          <li>Pare o <code>npm run dev</code> (Ctrl+C) e rode de novo.</li>
        </ol>
        <p className="mt-4 text-sm text-ink-soft">
          <strong>Site publicado na Netlify ou Vercel?</strong> Cadastre <code>VITE_SUPABASE_URL</code> e{' '}
          <code>VITE_SUPABASE_ANON_KEY</code> no painel da hospedagem e publique de novo (faça um novo deploy).
        </p>
        <p className="mt-2 text-sm text-ink-soft">Os detalhes estão no arquivo <code>PASSO_A_PASSO.md</code>.</p>
      </div>
    </div>
  )
}
