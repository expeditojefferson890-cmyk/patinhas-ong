# Patinhas — site completo da ONG (Fortaleza/CE)

Tudo o que foi feito nas Etapas 1 a 6 está nesta pasta, mais os gráficos do dashboard.
Para usar, siga na ordem. O passo a passo detalhado, para quem não é da área técnica, está em **PASSO_A_PASSO.md**.

## Ordem rápida
1. **Supabase** (supabase.com, plano gratuito): crie um projeto.
2. No **SQL Editor** do Supabase, rode estes arquivos da pasta `supabase/`, nesta ordem:
   1. `schema.sql` — tabelas, segurança (RLS), funções e buckets
   2. `seed.sql` — 6 animais e 2 campanhas de exemplo
   3. `views_dashboard.sql` — dados dos gráficos do painel
   (`teste_dois_usuarios.sql` é só para testar localmente; **não rode no site de verdade**.)
3. Copie `.env.example` para `.env` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (só a chave **anon**; nunca a `service_role`).
4. No terminal, dentro desta pasta: `npm install` e depois `npm run dev`.
5. Crie sua conta no site e vire administrador (SQL no PASSO_A_PASSO.md, seção 5).
6. Para publicar de graça (Netlify ou Vercel), veja a seção "Etapa 6" do PASSO_A_PASSO.md.

## Mapa das pastas
- `src/pages/public` — site público (início, animais, campanhas, doações, notícias, voluntariado, contato)
- `src/pages/user` — área do usuário (logado)
- `src/pages/admin` — painel administrativo (só admin), com gráficos em `src/components/admin/KpiChartCard.tsx`
- `src/components/publico` — formulários de adoção, apadrinhamento e Pix
- `src/components/AssistenteFlutuante.tsx` — assistente virtual (sem IA paga)
- `supabase/` — SQL do banco
- `CLAUDE.md` — regras do projeto
- `netlify.toml` e `vercel.json` — configuração de publicação

## Atenção
- O código **não foi compilado** durante o desenvolvimento (sem acesso a `npm install` no ambiente). Rode `npm run build`; se aparecer erro de TypeScript, me mande a mensagem.
- Antes de divulgar, troque a chave Pix, o e-mail e o telefone de exemplo em **Painel → Configurações da ONG**.
