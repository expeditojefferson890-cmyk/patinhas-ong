# Patinhas — ONG de proteção animal (Fortaleza/CE)

Site completo da ONG "Patinhas", em português do Brasil. Todo texto de interface, mensagens e comentários voltados ao usuário devem estar em pt-BR. Converse com o responsável em português.

O projeto é grande e feito em etapas. O responsável envia uma etapa por vez e Claude faz **somente** o que a etapa pede.

## Stack

- Vite + React + TypeScript
- Tailwind CSS
- React Router
- @supabase/supabase-js
- Backend: Supabase (Postgres, Auth, Storage, RLS)
- Deploy: Netlify ou Vercel
- Nada de serviços pagos

## Partes do sistema

1. **Site público**: início, animais (filtros e página do animal), campanhas, doações, voluntariado, contato com FAQ, assistente virtual.
2. **Área do usuário (logado)**: visão geral, minhas solicitações de adoção, apadrinhamentos, minhas doações, notificações, preferências, perfil.
3. **Painel administrativo (só admin)**: dashboard, animais, solicitações de adoção, apadrinhamentos, doações, campanhas, voluntários, usuários, notícias, configurações da ONG e auditoria.

## Regras de negócio

- Não há gateway de pagamento. Doações e apadrinhamentos são **registrados pelo usuário** e **confirmados manualmente pela equipe** depois de conferir o comprovante. O site nunca diz que um pagamento foi feito sozinho.
- Valores arrecadados e progresso de campanhas contam **só doações com status "confirmada"**.
- Aprovar uma solicitação de adoção **não conclui** a adoção automaticamente.
- Todo ato de admin (mudar status, editar, suspender usuário) grava em uma **tabela de auditoria**.

## Segurança (obrigatório)

- Nunca colocar a chave `service_role` nem a senha do banco no código do front-end. No front só entram a URL e a chave `anon`, via variáveis de ambiente.
- Row Level Security (RLS) ativo em **todas** as tabelas.
- O papel (user/admin) **nunca** pode ser alterado pelo próprio usuário.
- Dados pessoais (telefone, cidade, respostas do formulário de adoção) só aparecem para o dono do registro e para admins.

## Como trabalhar

- Ao fim de cada etapa, listar: (1) arquivos criados, (2) o que o responsável deve testar, (3) o que ele precisa fazer manualmente (se houver).
- Não inventar funcionalidades fora da etapa. Se algo estiver ambíguo, escolher o mais simples e avisar em uma linha.
- Manter estas regras neste arquivo (`CLAUDE.md`, na raiz do projeto).
