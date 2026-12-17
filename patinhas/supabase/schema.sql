-- =====================================================================
-- PATINHAS — schema do banco de dados (Supabase / PostgreSQL)
--
-- Como usar: Supabase > SQL Editor > New query > cole TUDO > Run.
-- Pode ser executado de novo sem erro (usa "if not exists" / "or replace").
--
-- Resumo da segurança:
--   * RLS (Row Level Security) ligado em TODAS as tabelas.
--   * O papel ('user'|'admin') e o status do perfil só mudam por admin
--     (ou pelo SQL Editor), nunca pelo próprio usuário.
--   * Valores arrecadados: só doações com status 'confirmada'.
--   * Todo ato de admin vira linha em audit_log (feito por trigger no
--     banco, não depende do front-end).
--
-- Convenção de valores de status: minúsculas, sem acento, com "_"
-- (ex.: 'em_analise'). A tela traduz para o texto bonito em português.
-- =====================================================================


-- =====================================================================
-- 1) FUNÇÕES AUXILIARES
-- =====================================================================

-- Atualiza updated_at automaticamente.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;


-- =====================================================================
-- 2) TABELAS
-- =====================================================================

-- ---------- profiles (1 linha por conta do Auth) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 120),
  email text,
  telefone text check (telefone is null or char_length(telefone) <= 30),
  cidade text check (cidade is null or char_length(cidade) <= 80),
  papel text not null default 'user' check (papel in ('user', 'admin')),
  status text not null default 'ativo' check (status in ('ativo', 'suspenso')),
  preferencias_alerta jsonb not null default
    '{"adocao": true, "doacao": true, "campanhas": false, "noticias": false}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Funções que dependem de profiles (usadas nas políticas de RLS).
-- SECURITY DEFINER: leem profiles sem passar pelo RLS (evita recursão).

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.papel = 'admin'
      and p.status = 'ativo'
  );
$$;

-- Usuário logado e não suspenso (suspensos não criam novos registros).
create or replace function public.usuario_ativo()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.status = 'ativo'
  );
$$;

-- ---------- animals ----------
create table if not exists public.animals (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 1 and 80),
  especie text not null check (especie in ('cao', 'gato')),
  raca text,
  idade_aproximada text,                       -- ex.: '2 anos', '8 meses'
  fase text not null check (fase in ('filhote', 'adulto', 'idoso')),
  sexo text not null check (sexo in ('macho', 'femea')),
  porte text not null check (porte in ('pequeno', 'medio', 'grande')),
  cidade text not null default 'Fortaleza',
  status text not null default 'disponivel'
    check (status in ('disponivel', 'em_tratamento', 'reservado', 'adotado')),
  data_resgate date,
  meta_mensal_apadrinhamento numeric(10, 2)
    check (meta_mensal_apadrinhamento is null or meta_mensal_apadrinhamento >= 0),
  resumo text,
  historia text,
  personalidade text,
  saude text,
  recomendacoes text,
  precisa_padrinho boolean not null default false,
  necessidades_especiais text,
  vacinado boolean not null default false,
  castrado boolean not null default false,
  imagem_url text,
  publicado boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists animals_publicado_status_idx on public.animals (publicado, status);
create index if not exists animals_especie_idx on public.animals (especie);

-- ---------- campaigns ----------
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(titulo) between 1 and 150),
  categoria text,
  meta_financeira numeric(12, 2) check (meta_financeira is null or meta_financeira >= 0),
  meta_produtos integer check (meta_produtos is null or meta_produtos >= 0),
  inicio date,
  fim date,
  status text not null default 'rascunho' check (status in ('rascunho', 'ativa', 'encerrada')),
  responsavel text,
  descricao text,
  objetivo text,
  itens_necessarios text[] not null default '{}',
  informacoes_entrega text,
  atualizacoes jsonb not null default '[]'::jsonb
    check (jsonb_typeof(atualizacoes) = 'array'),   -- [{"data": "...", "texto": "..."}]
  prestacao_contas text,
  imagem_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (fim is null or inicio is null or fim >= inicio)
);
create index if not exists campaigns_status_idx on public.campaigns (status);

-- ---------- adoption_requests ----------
-- As observações internas da equipe ficam em admin_notes (mais abaixo): numa
-- coluna aqui, o próprio solicitante conseguiria ler pela API do Supabase.
create table if not exists public.adoption_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  animal_id uuid not null references public.animals (id) on delete restrict,
  -- dados do formulário
  nome text not null check (char_length(nome) between 1 and 120),
  email text not null check (char_length(email) <= 200),
  telefone text not null check (char_length(telefone) <= 30),
  idade integer not null check (idade between 18 and 120),
  cidade text not null check (char_length(cidade) <= 80),
  tipo_residencia text not null
    check (tipo_residencia in ('casa', 'apartamento', 'sitio_chacara', 'outro')),
  espaco_externo boolean not null default false,
  outros_animais text check (outros_animais is null or char_length(outros_animais) <= 1000),
  experiencia text check (experiencia is null or char_length(experiencia) <= 2000),
  motivo text not null check (char_length(motivo) between 1 and 3000),
  disponibilidade text check (disponibilidade is null or char_length(disponibilidade) <= 1000),
  aceite_termo boolean not null check (aceite_termo = true),
  status text not null default 'recebida' check (status in (
    'recebida', 'em_analise', 'contato_realizado', 'aprovada',
    'nao_aprovada', 'encerrada', 'adocao_concluida', 'devolvida'
  )),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists adoption_requests_user_idx on public.adoption_requests (user_id);
create index if not exists adoption_requests_animal_idx on public.adoption_requests (animal_id);
create index if not exists adoption_requests_status_idx on public.adoption_requests (status);
-- Etapa 4: o mesmo usuário não pode ter duas solicitações ATIVAS para o mesmo animal.
-- (Se já existir duplicata antiga, o índice não é criado e o banco avisa; resolva e rode de novo.)
do $$
begin
  create unique index if not exists adoption_requests_uma_ativa_idx
    on public.adoption_requests (user_id, animal_id)
    where status in ('recebida', 'em_analise', 'contato_realizado', 'aprovada');
exception when unique_violation then
  raise warning 'Existem solicitações ativas duplicadas (mesmo usuário e animal). Encerre as repetidas e rode o schema de novo.';
end $$;

-- ---------- adoption_request_history (Etapa 3: histórico de status) ----------
-- Preenchido SÓ por trigger. Imutável (sem updated_at): o dono vê o histórico
-- da própria solicitação, mas ninguém edita ou apaga pela API.
create table if not exists public.adoption_request_history (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.adoption_requests (id) on delete cascade,
  status_anterior text,
  status_novo text not null,
  created_at timestamptz not null default now()
);
create index if not exists adoption_history_request_idx
  on public.adoption_request_history (request_id, created_at);

-- ---------- sponsorships ----------
-- "observacoes" = recado escrito pelo próprio usuário (ele pode ler).
create table if not exists public.sponsorships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  animal_id uuid not null references public.animals (id) on delete restrict,
  tipo text not null check (tipo in ('pontual', 'mensal')),
  valor numeric(10, 2) not null check (valor > 0),
  frequencia text not null default 'mensal'
    check (frequencia in ('unica', 'mensal', 'trimestral', 'semestral', 'anual')),
  status text not null default 'aguardando_confirmacao' check (status in (
    'aguardando_confirmacao', 'ativo', 'pausado', 'cancelado', 'encerrado'
  )),
  observacoes text check (observacoes is null or char_length(observacoes) <= 1000),
  comprovante_path text,                      -- caminho no bucket privado "comprovantes"
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists sponsorships_user_idx on public.sponsorships (user_id);
create index if not exists sponsorships_animal_status_idx on public.sponsorships (animal_id, status);
-- Etapa 3: o usuário PEDE o cancelamento (pela função solicitar_cancelamento_apadrinhamento);
-- quem muda o status para 'cancelado' continua sendo a equipe.
alter table public.sponsorships add column if not exists cancelamento_solicitado_em timestamptz;

-- ---------- donations ----------
-- user_id vira NULL se a conta for apagada: o registro financeiro permanece.
create table if not exists public.donations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  tipo text not null check (tipo in ('dinheiro', 'produtos')),
  valor numeric(12, 2) check (valor is null or valor > 0),
  campaign_id uuid references public.campaigns (id) on delete set null,
  forma_pagamento text not null default 'pix' check (forma_pagamento in ('pix')),
  nome_doador text not null check (char_length(nome_doador) between 1 and 120),
  email_doador text check (email_doador is null or char_length(email_doador) <= 200),
  descricao_produtos text check (descricao_produtos is null or char_length(descricao_produtos) <= 2000),
  status text not null default 'informada' check (status in (
    'informada', 'aguardando_confirmacao', 'confirmada', 'recusada', 'cancelada'
  )),
  observacoes text check (observacoes is null or char_length(observacoes) <= 1000),
  comprovante_path text,                      -- caminho no bucket privado "comprovantes"
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (tipo = 'dinheiro' and valor is not null)
    or (tipo = 'produtos' and descricao_produtos is not null
        and char_length(trim(descricao_produtos)) > 0)
  )
);
create index if not exists donations_user_idx on public.donations (user_id);
create index if not exists donations_campaign_status_idx on public.donations (campaign_id, status);
create index if not exists donations_status_idx on public.donations (status);

-- ---------- volunteers ----------
-- Qualquer pessoa pode se cadastrar (user_id é opcional).
create table if not exists public.volunteers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  nome text not null check (char_length(nome) between 1 and 120),
  email text not null check (char_length(email) <= 200),
  telefone text check (telefone is null or char_length(telefone) <= 30),
  cidade text check (cidade is null or char_length(cidade) <= 80),
  area_interesse text not null check (char_length(area_interesse) <= 100),
  disponibilidade text check (disponibilidade is null or char_length(disponibilidade) <= 1000),
  mensagem text check (mensagem is null or char_length(mensagem) <= 2000),
  status text not null default 'novo' check (status in ('novo', 'em_contato', 'ativo', 'inativo')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists volunteers_status_idx on public.volunteers (status);

-- ---------- news ----------
create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(titulo) between 1 and 200),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  resumo text,
  conteudo text,
  imagem_url text,
  publicada boolean not null default false,
  publicada_em timestamptz,
  autor_id uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists news_publicada_idx on public.news (publicada, publicada_em desc);

-- ---------- notifications ----------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  titulo text not null check (char_length(titulo) <= 150),
  mensagem text not null check (char_length(mensagem) <= 1000),
  link text,
  lida boolean not null default false,
  lida_em timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists notifications_user_lida_idx on public.notifications (user_id, lida);

-- ---------- site_settings (UMA linha só) ----------
-- ATENÇÃO: tudo aqui é PÚBLICO (qualquer visitante lê). Nunca guarde
-- senha, token ou dado privado nesta tabela.
create table if not exists public.site_settings (
  id uuid primary key default gen_random_uuid(),
  nome_ong text not null default 'Patinhas',
  slogan text,
  sobre text,
  logo_url text,
  email_contato text,
  telefone text,
  whatsapp text,
  endereco text,
  cidade text default 'Fortaleza',
  estado text default 'CE',
  instagram text,
  chave_pix text,
  tipo_chave_pix text check (tipo_chave_pix in ('cpf', 'cnpj', 'email', 'telefone', 'aleatoria')),
  nome_recebedor text,
  instrucoes_doacao text,
  regras_adocao text,
  regras_apadrinhamento text,
  faq jsonb not null default '[]'::jsonb check (jsonb_typeof(faq) = 'array'),  -- [{"pergunta": "...", "resposta": "..."}]
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Garante que nunca exista mais de uma linha.
create unique index if not exists site_settings_uma_linha on public.site_settings ((true));
-- Etapa 4: imagem do QR code do Pix (enviada pelo admin para o bucket "imagens").
alter table public.site_settings add column if not exists qr_code_pix_url text;

-- ---------- audit_log (imutável: ninguém edita nem apaga) ----------
-- Não tem updated_at de propósito: registro de auditoria nunca muda.
create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.profiles (id) on delete set null,
  admin_nome text,                             -- cópia do nome na hora da ação
  acao text not null check (acao in ('inserir', 'atualizar', 'excluir')),
  tabela text not null,
  registro_id text,
  valores_antes jsonb,
  valores_depois jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_log_created_idx on public.audit_log (created_at desc);
create index if not exists audit_log_tabela_idx on public.audit_log (tabela, registro_id);

-- ---------- admin_notes (observações internas da equipe) ----------
create table if not exists public.admin_notes (
  id uuid primary key default gen_random_uuid(),
  entidade text not null check (entidade in ('adoption_requests', 'sponsorships', 'donations', 'volunteers')),
  registro_id uuid not null,
  nota text not null check (char_length(nota) between 1 and 3000),
  autor_id uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists admin_notes_registro_idx on public.admin_notes (entidade, registro_id);

-- Linha inicial de configurações (valores de exemplo: edite no painel admin).
insert into public.site_settings (
  nome_ong, slogan, sobre, email_contato, telefone, whatsapp, endereco,
  chave_pix, tipo_chave_pix, nome_recebedor, instrucoes_doacao,
  regras_adocao, regras_apadrinhamento, faq
)
select
  'Patinhas',
  'Todo animal merece um lar cheio de carinho.',
  'ONG de proteção animal em Fortaleza/CE. Resgatamos, cuidamos e encontramos lares para cães e gatos abandonados.',
  'contato@patinhas.example',
  '(85) 90000-0000',
  '(85) 90000-0000',
  'Fortaleza/CE',
  'doacoes@patinhas.example',
  'email',
  'ONG Patinhas',
  'Faça o PIX pelo app do seu banco, registre a doação no site e anexe o comprovante. A equipe confere e confirma manualmente.',
  'A solicitação passa por análise da equipe. Aprovar a solicitação não conclui a adoção: ela só termina após a entrega do animal e a assinatura do termo.',
  'O apadrinhamento só fica ativo depois que a equipe conferir o comprovante.',
  $faq$[
    {"pergunta": "Como funciona a adoção?", "resposta": "Você envia uma solicitação, nossa equipe analisa e entra em contato. Aprovar a solicitação não conclui a adoção."},
    {"pergunta": "Como confirmam minha doação?", "resposta": "Você faz o PIX, registra no site e anexa o comprovante. A equipe confere e confirma manualmente."},
    {"pergunta": "O que é apadrinhar?", "resposta": "É contribuir com os cuidados de um animal que continua no abrigo. Também é confirmado manualmente pela equipe."},
    {"pergunta": "Posso visitar o abrigo?", "resposta": "Sim, com agendamento. Fale com a gente pelo formulário de contato."}
  ]$faq$::jsonb
where not exists (select 1 from public.site_settings);


-- =====================================================================
-- 3) TRIGGERS
-- =====================================================================

-- ---------- 3.1 Cria o profile quando alguém se cadastra no Auth ----------
-- O papel é SEMPRE 'user' e o status SEMPRE 'ativo': não lemos nada disso
-- dos metadados enviados pelo navegador.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nome, email, telefone, cidade, papel, status)
  values (
    new.id,
    left(
      coalesce(
        nullif(trim(new.raw_user_meta_data ->> 'nome'), ''),
        nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
        'Usuário'
      ),
      120
    ),
    new.email,
    left(nullif(trim(new.raw_user_meta_data ->> 'telefone'), ''), 30),
    left(nullif(trim(new.raw_user_meta_data ->> 'cidade'), ''), 80),
    'user',
    'ativo'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Quem já tinha criado conta antes de rodar este script também ganha profile.
insert into public.profiles (id, nome, email)
select u.id,
       left(coalesce(nullif(split_part(coalesce(u.email, ''), '@', 1), ''), 'Usuário'), 120),
       u.email
from auth.users u
on conflict (id) do nothing;

-- ---------- 3.2 O usuário não muda o próprio papel, status nem e-mail ----------
-- auth.uid() é nulo no SQL Editor: por isso o comando para virar admin
-- (rodado lá) funciona, mas pela API do site não.
create or replace function public.proteger_perfil()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() is not null then
    if not public.is_admin() then
      if new.id is distinct from old.id
         or new.papel is distinct from old.papel
         or new.status is distinct from old.status
         or new.email is distinct from old.email then
        raise exception 'Você não tem permissão para alterar papel, status ou e-mail do perfil.'
          using errcode = '42501';
      end if;
    elsif new.id = auth.uid()
          and (new.papel is distinct from old.papel or new.status is distinct from old.status) then
      -- Etapa 5: nem o admin muda o PRÓPRIO papel/status (evita ficar sem acesso por engano).
      raise exception 'Você não pode alterar o seu próprio papel ou status.'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_proteger on public.profiles;
create trigger trg_profiles_proteger
  before update on public.profiles
  for each row execute function public.proteger_perfil();

-- ---------- 3.3 Notificações: o dono só pode marcar como lida ----------
create or replace function public.proteger_notificacao()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if (to_jsonb(new) - 'lida' - 'lida_em' - 'updated_at')
       is distinct from (to_jsonb(old) - 'lida' - 'lida_em' - 'updated_at') then
      raise exception 'Você só pode marcar a notificação como lida.'
        using errcode = '42501';
    end if;
  end if;
  if new.lida and not old.lida then
    new.lida_em := now();
  elsif not new.lida then
    new.lida_em := null;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notifications_proteger on public.notifications;
create trigger trg_notifications_proteger
  before update on public.notifications
  for each row execute function public.proteger_notificacao();

-- ---------- 3.4 updated_at automático ----------
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'animals', 'campaigns', 'adoption_requests', 'sponsorships',
    'donations', 'volunteers', 'news', 'notifications', 'site_settings', 'admin_notes'
  ] loop
    execute format('drop trigger if exists trg_%1$s_updated_at on public.%1$I', t);
    execute format(
      'create trigger trg_%1$s_updated_at before update on public.%1$I
         for each row execute function public.set_updated_at()', t);
  end loop;
end;
$$;

-- ---------- 3.5 Auditoria automática de atos de admin ----------
-- Só registra quando quem agiu é admin ativo. Roda como dono do banco
-- (SECURITY DEFINER) para conseguir gravar em audit_log, que o site não escreve.
create or replace function public.registrar_auditoria()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin uuid := auth.uid();
  v_nome text;
  v_antes jsonb;
  v_depois jsonb;
  v_registro text;
begin
  if v_admin is null or not public.is_admin() then
    return null;
  end if;

  if tg_op = 'INSERT' then
    v_depois := to_jsonb(new);
    v_registro := v_depois ->> 'id';
  elsif tg_op = 'UPDATE' then
    v_antes := to_jsonb(old);
    v_depois := to_jsonb(new);
    v_registro := v_depois ->> 'id';
  else
    v_antes := to_jsonb(old);
    v_registro := v_antes ->> 'id';
  end if;

  select p.nome into v_nome from public.profiles p where p.id = v_admin;

  insert into public.audit_log (admin_id, admin_nome, acao, tabela, registro_id, valores_antes, valores_depois)
  values (
    v_admin,
    v_nome,
    case tg_op when 'INSERT' then 'inserir' when 'UPDATE' then 'atualizar' else 'excluir' end,
    tg_table_name,
    v_registro,
    v_antes,
    v_depois
  );
  return null;
end;
$$;

revoke all on function public.registrar_auditoria() from public, anon, authenticated;

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'animals', 'campaigns', 'adoption_requests', 'sponsorships',
    'donations', 'volunteers', 'news', 'site_settings', 'admin_notes'
  ] loop
    execute format('drop trigger if exists trg_%1$s_auditoria on public.%1$I', t);
    execute format(
      'create trigger trg_%1$s_auditoria after insert or update or delete on public.%1$I
         for each row execute function public.registrar_auditoria()', t);
  end loop;
end;
$$;

-- ---------- 3.6 Etapa 3: histórico de status e notificações automáticas ----------
-- Tudo roda como dono do banco (SECURITY DEFINER), porque o usuário comum não tem
-- permissão de escrever em notifications nem em adoption_request_history.

create or replace function public.rotulo_status(p text)
returns text
language sql
immutable
set search_path = public
as $$
  select case p
    when 'recebida' then 'Recebida'
    when 'em_analise' then 'Em análise'
    when 'contato_realizado' then 'Contato realizado'
    when 'aprovada' then 'Aprovada'
    when 'nao_aprovada' then 'Não aprovada'
    when 'encerrada' then 'Encerrada'
    when 'adocao_concluida' then 'Adoção concluída'
    when 'devolvida' then 'Devolvida'
    when 'aguardando_confirmacao' then 'Aguardando confirmação'
    when 'ativo' then 'Ativo'
    when 'pausado' then 'Pausado'
    when 'cancelado' then 'Cancelado'
    when 'encerrado' then 'Encerrado'
    when 'informada' then 'Informada'
    when 'confirmada' then 'Confirmada'
    when 'recusada' then 'Recusada'
    when 'cancelada' then 'Cancelada'
    else p
  end;
$$;

create or replace function public.formatar_reais(p numeric)
returns text
language sql
immutable
set search_path = public
as $$
  select 'R$ ' || replace(to_char(p, 'FM999999990.00'), '.', ',');
$$;

-- Cria a notificação respeitando as preferências de alerta do usuário
-- (chaves: adocao, doacao, campanhas, noticias; sem chave = ligado).
create or replace function public.criar_notificacao(
  p_user uuid, p_chave text, p_titulo text, p_mensagem text, p_link text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_user is null then
    return;
  end if;
  if exists (
    select 1 from public.profiles
    where id = p_user and coalesce(preferencias_alerta ->> p_chave, 'true') = 'false'
  ) then
    return;
  end if;
  insert into public.notifications (user_id, titulo, mensagem, link)
  values (p_user, left(p_titulo, 150), left(p_mensagem, 1000), p_link);
end;
$$;

revoke all on function public.criar_notificacao(uuid, text, text, text, text) from public, anon, authenticated;

-- Solicitações de adoção: histórico + aviso ao dono.
create or replace function public.adocao_registrar_eventos()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_animal text;
  v_msg text;
begin
  select nome into v_animal from public.animals where id = new.animal_id;
  v_animal := coalesce(v_animal, 'o animal');

  if tg_op = 'INSERT' then
    insert into public.adoption_request_history (request_id, status_anterior, status_novo)
    values (new.id, null, new.status);
    perform public.criar_notificacao(
      new.user_id, 'adocao', 'Solicitação de adoção recebida',
      'Recebemos sua solicitação para adotar ' || v_animal
        || '. Nossa equipe vai analisar e entrar em contato.',
      '/minha-area/adocoes');
  elsif new.status is distinct from old.status then
    insert into public.adoption_request_history (request_id, status_anterior, status_novo)
    values (new.id, old.status, new.status);
    v_msg := 'Sua solicitação de adoção de ' || v_animal || ' agora está: '
             || public.rotulo_status(new.status) || '.';
    if new.status = 'aprovada' then
      v_msg := v_msg || ' Atenção: aprovada ainda não é adoção concluída. A equipe vai combinar os próximos passos com você.';
    end if;
    perform public.criar_notificacao(
      new.user_id, 'adocao', 'Solicitação de adoção atualizada', v_msg, '/minha-area/adocoes');
  end if;
  return null;
end;
$$;

revoke all on function public.adocao_registrar_eventos() from public, anon, authenticated;

drop trigger if exists trg_adoption_requests_eventos on public.adoption_requests;
create trigger trg_adoption_requests_eventos
  after insert or update of status on public.adoption_requests
  for each row execute function public.adocao_registrar_eventos();

-- Apadrinhamentos: aviso ao dono.
create or replace function public.apadrinhamento_registrar_eventos()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_animal text;
  v_msg text;
begin
  select nome into v_animal from public.animals where id = new.animal_id;
  v_animal := coalesce(v_animal, 'o animal');

  if tg_op = 'INSERT' then
    perform public.criar_notificacao(
      new.user_id, 'doacao', 'Apadrinhamento registrado',
      'Registramos seu apadrinhamento de ' || v_animal || ' (' || public.formatar_reais(new.valor)
        || '). Ele só fica ativo depois que a equipe conferir o comprovante.',
      '/minha-area/apadrinhamentos');
  elsif new.status is distinct from old.status then
    v_msg := case new.status
      when 'ativo' then 'Seu apadrinhamento de ' || v_animal || ' foi confirmado e está ativo. Obrigada por ajudar!'
      when 'cancelado' then 'Seu apadrinhamento de ' || v_animal || ' foi cancelado.'
      else 'Seu apadrinhamento de ' || v_animal || ' agora está: ' || public.rotulo_status(new.status) || '.'
    end;
    perform public.criar_notificacao(
      new.user_id, 'doacao', 'Apadrinhamento atualizado', v_msg, '/minha-area/apadrinhamentos');
  end if;
  return null;
end;
$$;

revoke all on function public.apadrinhamento_registrar_eventos() from public, anon, authenticated;

drop trigger if exists trg_sponsorships_eventos on public.sponsorships;
create trigger trg_sponsorships_eventos
  after insert or update of status on public.sponsorships
  for each row execute function public.apadrinhamento_registrar_eventos();

-- Doações: aviso ao dono. A mensagem nunca diz que o pagamento foi feito
-- sozinho: só a equipe confirma.
create or replace function public.doacao_registrar_eventos()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_msg text;
begin
  if tg_op = 'INSERT' then
    v_msg := case new.tipo
      when 'dinheiro' then 'Registramos sua doação de ' || public.formatar_reais(new.valor)
        || '. Ela fica pendente até a equipe conferir o comprovante.'
      else 'Registramos sua doação de produtos. Ela fica pendente até a equipe conferir.'
    end;
    perform public.criar_notificacao(
      new.user_id, 'doacao', 'Doação registrada', v_msg, '/minha-area/doacoes');
  elsif new.status is distinct from old.status then
    v_msg := case new.status
      when 'confirmada' then 'Sua doação foi confirmada pela equipe. Obrigada!'
      when 'recusada' then 'Não foi possível confirmar sua doação. Se tiver dúvidas, fale com a equipe.'
      when 'cancelada' then 'Sua doação foi cancelada.'
      else 'O status da sua doação agora é: ' || public.rotulo_status(new.status) || '.'
    end;
    perform public.criar_notificacao(
      new.user_id, 'doacao', 'Doação atualizada', v_msg, '/minha-area/doacoes');
  end if;
  return null;
end;
$$;

revoke all on function public.doacao_registrar_eventos() from public, anon, authenticated;

drop trigger if exists trg_donations_eventos on public.donations;
create trigger trg_donations_eventos
  after insert or update of status on public.donations
  for each row execute function public.doacao_registrar_eventos();

-- Voluntários que se cadastraram logados: aviso quando a equipe muda a situação.
create or replace function public.voluntario_registrar_eventos()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.user_id is not null and new.status is distinct from old.status then
    perform public.criar_notificacao(
      new.user_id, 'voluntariado', 'Cadastro de voluntário atualizado',
      'Seu cadastro como voluntário agora está: '
        || case new.status
             when 'novo' then 'Novo' when 'em_contato' then 'Em contato'
             when 'ativo' then 'Ativo' when 'inativo' then 'Inativo' else new.status end || '.',
      '/voluntariado');
  end if;
  return null;
end;
$$;

revoke all on function public.voluntario_registrar_eventos() from public, anon, authenticated;

drop trigger if exists trg_volunteers_eventos on public.volunteers;
create trigger trg_volunteers_eventos
  after update of status on public.volunteers
  for each row execute function public.voluntario_registrar_eventos();

-- Quem já tinha solicitações antes desta etapa ganha a linha inicial do histórico.
insert into public.adoption_request_history (request_id, status_anterior, status_novo, created_at)
select r.id, null, r.status, r.created_at
from public.adoption_requests r
where not exists (select 1 from public.adoption_request_history h where h.request_id = r.id);

-- Pedido de cancelamento de apadrinhamento.
-- O usuário NÃO edita a tabela sponsorships (não há política de UPDATE para ele).
-- Esta função é o único caminho: só marca "cancelamento solicitado" no
-- apadrinhamento DELE; a equipe é quem cancela de fato.
create or replace function public.solicitar_cancelamento_apadrinhamento(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
  v_status text;
  v_ja timestamptz;
begin
  if auth.uid() is null then
    raise exception 'Faça login para continuar.';
  end if;

  select user_id, status, cancelamento_solicitado_em
    into v_user, v_status, v_ja
  from public.sponsorships
  where id = p_id;

  if not found or v_user is distinct from auth.uid() then
    raise exception 'Apadrinhamento não encontrado.';
  end if;
  if v_status in ('cancelado', 'encerrado') then
    raise exception 'Este apadrinhamento já foi encerrado.';
  end if;
  if v_ja is not null then
    raise exception 'Você já pediu o cancelamento. Aguarde o contato da equipe.';
  end if;

  update public.sponsorships set cancelamento_solicitado_em = now() where id = p_id;

  perform public.criar_notificacao(
    auth.uid(), 'doacao', 'Pedido de cancelamento recebido',
    'Recebemos seu pedido de cancelamento. A equipe vai confirmar com você.',
    '/minha-area/apadrinhamentos');
end;
$$;

revoke all on function public.solicitar_cancelamento_apadrinhamento(uuid) from public, anon;
grant execute on function public.solicitar_cancelamento_apadrinhamento(uuid) to authenticated;

-- Etapa 5: muda o status de uma solicitação/apadrinhamento/doação/voluntário E grava a
-- observação interna na MESMA operação (ou tudo, ou nada). Só admin: a checagem é feita
-- aqui dentro, no banco; o botão do painel é só conveniência. As mudanças continuam
-- caindo na auditoria (os triggers de auditoria enxergam o admin logado).
create or replace function public.admin_alterar_status(
  p_tabela text, p_id uuid, p_status text, p_nota text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_atual text;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Apenas administradores podem fazer isso.' using errcode = '42501';
  end if;
  if p_tabela not in ('adoption_requests', 'sponsorships', 'donations', 'volunteers') then
    raise exception 'Tabela não permitida.';
  end if;

  execute format('select status from public.%I where id = $1', p_tabela) into v_atual using p_id;
  if v_atual is null then
    raise exception 'Registro não encontrado.';
  end if;

  if p_status is distinct from v_atual then
    -- valores inválidos são recusados pelo CHECK da própria tabela
    execute format('update public.%I set status = $1 where id = $2', p_tabela) using p_status, p_id;
  end if;

  if p_nota is not null and length(trim(p_nota)) > 0 then
    insert into public.admin_notes (entidade, registro_id, nota)
    values (p_tabela, p_id, trim(p_nota));
  end if;
end;
$$;

revoke all on function public.admin_alterar_status(text, uuid, text, text) from public, anon;
grant execute on function public.admin_alterar_status(text, uuid, text, text) to authenticated;


-- =====================================================================
-- 4) ROW LEVEL SECURITY (RLS) — ligado em TODAS as tabelas
-- =====================================================================
alter table public.profiles          enable row level security;
alter table public.animals           enable row level security;
alter table public.campaigns         enable row level security;
alter table public.adoption_requests enable row level security;
alter table public.sponsorships      enable row level security;
alter table public.donations         enable row level security;
alter table public.volunteers        enable row level security;
alter table public.news              enable row level security;
alter table public.notifications     enable row level security;
alter table public.site_settings     enable row level security;
alter table public.audit_log         enable row level security;
alter table public.admin_notes       enable row level security;
alter table public.adoption_request_history enable row level security;

-- ---------- profiles: dono e admin ----------
-- Sem política de INSERT/DELETE: o profile nasce pelo trigger do Auth.
drop policy if exists "profiles_leitura_dono_ou_admin" on public.profiles;
create policy "profiles_leitura_dono_ou_admin" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_edicao_dono_ou_admin" on public.profiles;
create policy "profiles_edicao_dono_ou_admin" on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- ---------- animals: público lê os publicados; só admin escreve ----------
drop policy if exists "animals_leitura" on public.animals;
create policy "animals_leitura" on public.animals
  for select to anon, authenticated
  using (publicado or public.is_admin());

drop policy if exists "animals_admin_escreve" on public.animals;
create policy "animals_admin_escreve" on public.animals
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- campaigns: público lê ativas e encerradas (não rascunhos) ----------
drop policy if exists "campaigns_leitura" on public.campaigns;
create policy "campaigns_leitura" on public.campaigns
  for select to anon, authenticated
  using (status in ('ativa', 'encerrada') or public.is_admin());

drop policy if exists "campaigns_admin_escreve" on public.campaigns;
create policy "campaigns_admin_escreve" on public.campaigns
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- news: público lê as publicadas; só admin escreve ----------
drop policy if exists "news_leitura" on public.news;
create policy "news_leitura" on public.news
  for select to anon, authenticated
  using (publicada or public.is_admin());

drop policy if exists "news_admin_escreve" on public.news;
create policy "news_admin_escreve" on public.news
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- site_settings: todos leem; só admin cria/edita; ninguém apaga ----------
drop policy if exists "site_settings_leitura" on public.site_settings;
create policy "site_settings_leitura" on public.site_settings
  for select to anon, authenticated
  using (true);

drop policy if exists "site_settings_admin_insere" on public.site_settings;
create policy "site_settings_admin_insere" on public.site_settings
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists "site_settings_admin_edita" on public.site_settings;
create policy "site_settings_admin_edita" on public.site_settings
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- adoption_requests: dono lê e cria; admin faz tudo ----------
-- O usuário NÃO edita nem apaga: só admin muda status.
drop policy if exists "adoption_requests_leitura_dono_ou_admin" on public.adoption_requests;
create policy "adoption_requests_leitura_dono_ou_admin" on public.adoption_requests
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "adoption_requests_dono_cria" on public.adoption_requests;
create policy "adoption_requests_dono_cria" on public.adoption_requests
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'recebida'
    and public.usuario_ativo()
    and exists (
      select 1 from public.animals a
      where a.id = animal_id and a.publicado and a.status = 'disponivel'
    )
  );

drop policy if exists "adoption_requests_admin_tudo" on public.adoption_requests;
create policy "adoption_requests_admin_tudo" on public.adoption_requests
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- sponsorships: dono lê e cria; admin faz tudo ----------
drop policy if exists "sponsorships_leitura_dono_ou_admin" on public.sponsorships;
create policy "sponsorships_leitura_dono_ou_admin" on public.sponsorships
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "sponsorships_dono_cria" on public.sponsorships;
create policy "sponsorships_dono_cria" on public.sponsorships
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'aguardando_confirmacao'
    and public.usuario_ativo()
    and exists (
      select 1 from public.animals a
      where a.id = animal_id and a.publicado
    )
  );

drop policy if exists "sponsorships_admin_tudo" on public.sponsorships;
create policy "sponsorships_admin_tudo" on public.sponsorships
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- donations: dono lê e registra; admin confirma ----------
-- O usuário só registra como 'informada' ou 'aguardando_confirmacao'.
-- 'confirmada', 'recusada' e 'cancelada' são exclusivas do admin.
drop policy if exists "donations_leitura_dono_ou_admin" on public.donations;
create policy "donations_leitura_dono_ou_admin" on public.donations
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "donations_dono_registra" on public.donations;
create policy "donations_dono_registra" on public.donations
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and status in ('informada', 'aguardando_confirmacao')
    and public.usuario_ativo()
  );

drop policy if exists "donations_admin_tudo" on public.donations;
create policy "donations_admin_tudo" on public.donations
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- volunteers: qualquer pessoa se cadastra; dono e admin leem ----------
-- Quem cadastra sem login não consegue reler o próprio registro (só o admin lê);
-- no front, use insert sem pedir o registro de volta.
drop policy if exists "volunteers_leitura_dono_ou_admin" on public.volunteers;
create policy "volunteers_leitura_dono_ou_admin" on public.volunteers
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "volunteers_qualquer_um_cadastra" on public.volunteers;
create policy "volunteers_qualquer_um_cadastra" on public.volunteers
  for insert to anon, authenticated
  with check (status = 'novo' and (user_id is null or user_id = auth.uid()));

drop policy if exists "volunteers_admin_tudo" on public.volunteers;
create policy "volunteers_admin_tudo" on public.volunteers
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- notifications: dono lê e marca como lida; admin cria ----------
drop policy if exists "notifications_leitura_dono_ou_admin" on public.notifications;
create policy "notifications_leitura_dono_ou_admin" on public.notifications
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "notifications_dono_marca_lida" on public.notifications;
create policy "notifications_dono_marca_lida" on public.notifications
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "notifications_admin_tudo" on public.notifications;
create policy "notifications_admin_tudo" on public.notifications
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- audit_log: só admin lê; ninguém escreve pela API ----------
-- (o trigger registrar_auditoria grava como dono do banco)
drop policy if exists "audit_log_admin_le" on public.audit_log;
create policy "audit_log_admin_le" on public.audit_log
  for select to authenticated
  using (public.is_admin());

-- ---------- admin_notes: só admin ----------
drop policy if exists "admin_notes_admin_tudo" on public.admin_notes;
create policy "admin_notes_admin_tudo" on public.admin_notes
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- adoption_request_history: dono da solicitação e admin leem ----------
drop policy if exists "adoption_history_dono_ou_admin_le" on public.adoption_request_history;
create policy "adoption_history_dono_ou_admin_le" on public.adoption_request_history
  for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.adoption_requests r
      where r.id = request_id and r.user_id = auth.uid()
    )
  );


-- =====================================================================
-- 5) VIEWS SEGURAS PARA TOTAIS
--    Views rodam com as permissões do dono do banco, por isso conseguem
--    somar doações de todo mundo; elas só devolvem números agregados,
--    nunca dados pessoais. (O alerta "Security Definer View" do Supabase
--    para estas views é esperado e intencional.)
-- =====================================================================

-- Campanhas com o arrecadado: SÓ doações 'confirmada' em dinheiro.
create or replace view public.campanhas_resumo as
select
  c.*,
  coalesce(sum(d.valor), 0)::numeric(12, 2) as arrecadado,
  count(d.id)::integer as total_doacoes_confirmadas,
  case
    when c.meta_financeira > 0
      then least(100, round(coalesce(sum(d.valor), 0) / c.meta_financeira * 100))::integer
    else 0
  end as progresso_percentual
from public.campaigns c
left join public.donations d
  on d.campaign_id = c.id
 and d.status = 'confirmada'
 and d.tipo = 'dinheiro'
where c.status in ('ativa', 'encerrada') or public.is_admin()
group by c.id;

-- Apadrinhamento por animal: SÓ apadrinhamentos 'ativo' (já confirmados pela equipe).
create or replace view public.animais_apadrinhamento_resumo as
select
  a.id as animal_id,
  a.meta_mensal_apadrinhamento,
  coalesce(sum(s.valor) filter (where s.tipo = 'mensal'), 0)::numeric(12, 2) as arrecadado_mensal,
  (count(s.id) filter (where s.tipo = 'mensal'))::integer as padrinhos_ativos
from public.animals a
left join public.sponsorships s
  on s.animal_id = a.id
 and s.status = 'ativo'
where a.publicado or public.is_admin()
group by a.id;

-- Etapa 4: contadores da página inicial. Só números agregados; arrecadado = SÓ confirmadas.
create or replace view public.site_contadores as
select
  (select count(*) from public.animals where publicado and status = 'disponivel')::integer
    as animais_disponiveis,
  (select count(*) from public.animals where publicado and status = 'adotado')::integer
    as animais_adotados,
  (select count(*) from public.campaigns where status = 'ativa')::integer
    as campanhas_ativas,
  (select count(*) from public.sponsorships where status = 'ativo')::integer
    as padrinhos_ativos,
  (select coalesce(sum(valor), 0) from public.donations
     where status = 'confirmada' and tipo = 'dinheiro')::numeric(12, 2)
    as total_arrecadado;

-- Números do dashboard: devolve 0 linhas para quem não é admin.
create or replace view public.admin_resumo_geral as
select
  (select count(*) from public.animals where publicado and status = 'disponivel')::integer
    as animais_disponiveis,
  (select count(*) from public.adoption_requests
     where status in ('recebida', 'em_analise', 'contato_realizado'))::integer
    as adocoes_para_analisar,
  (select count(*) from public.donations
     where status in ('informada', 'aguardando_confirmacao'))::integer
    as doacoes_para_conferir,
  (select count(*) from public.sponsorships
     where status = 'aguardando_confirmacao')::integer
    as apadrinhamentos_pendentes,
  (select coalesce(sum(valor), 0) from public.donations
     where status = 'confirmada' and tipo = 'dinheiro')::numeric(12, 2)
    as total_arrecadado,
  (select count(*) from public.campaigns where status = 'ativa')::integer
    as campanhas_ativas,
  (select count(*) from public.volunteers where status = 'novo')::integer
    as voluntarios_novos,
  -- Etapa 5 (colunas novas ficam no fim, para "create or replace" funcionar):
  (select count(*) from public.animals)::integer
    as total_animais,
  (select count(*) from public.adoption_requests
     where status in ('recebida', 'em_analise', 'contato_realizado', 'aprovada'))::integer
    as adocoes_abertas,
  (select count(*) from public.sponsorships where status = 'ativo')::integer
    as apadrinhamentos_ativos
where public.is_admin();


-- =====================================================================
-- 6) PERMISSÕES (GRANTs) — a base é fechada; só abrimos o necessário.
--    O RLS decide LINHA a LINHA; os grants decidem quem chega na tabela.
-- =====================================================================
revoke all on all tables in schema public from anon;
revoke truncate, references, trigger on all tables in schema public from authenticated;

grant select on public.animals, public.campaigns, public.news, public.site_settings to anon;
grant select on public.campanhas_resumo, public.animais_apadrinhamento_resumo, public.site_contadores to anon;
grant insert on public.volunteers to anon;

grant select on public.campanhas_resumo, public.animais_apadrinhamento_resumo,
                public.site_contadores, public.admin_resumo_geral to authenticated;

-- audit_log: somente leitura para o site (a escrita é do trigger).
revoke insert, update, delete on public.audit_log from authenticated;
-- histórico de adoção: idem (escrita só pelo trigger).
revoke insert, update, delete on public.adoption_request_history from authenticated;


-- =====================================================================
-- 7) STORAGE (arquivos)
--    imagens:      leitura pública, escrita só admin (fotos, capas, logo)
--    comprovantes: PRIVADO. Cada usuário envia na pasta com o próprio id
--                  (ex.: <user_id>/pix-123.pdf); só o dono e admins leem.
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'imagens', 'imagens', true, 5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'comprovantes', 'comprovantes', false, 5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- imagens
drop policy if exists "imagens_leitura_publica" on storage.objects;
create policy "imagens_leitura_publica" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'imagens');

drop policy if exists "imagens_admin_envia" on storage.objects;
create policy "imagens_admin_envia" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'imagens' and public.is_admin());

drop policy if exists "imagens_admin_edita" on storage.objects;
create policy "imagens_admin_edita" on storage.objects
  for update to authenticated
  using (bucket_id = 'imagens' and public.is_admin())
  with check (bucket_id = 'imagens' and public.is_admin());

drop policy if exists "imagens_admin_apaga" on storage.objects;
create policy "imagens_admin_apaga" on storage.objects
  for delete to authenticated
  using (bucket_id = 'imagens' and public.is_admin());

-- comprovantes
drop policy if exists "comprovantes_dono_ou_admin_le" on storage.objects;
create policy "comprovantes_dono_ou_admin_le" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'comprovantes'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

drop policy if exists "comprovantes_dono_envia" on storage.objects;
create policy "comprovantes_dono_envia" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'comprovantes'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.usuario_ativo()
  );

drop policy if exists "comprovantes_admin_apaga" on storage.objects;
create policy "comprovantes_admin_apaga" on storage.objects
  for delete to authenticated
  using (bucket_id = 'comprovantes' and public.is_admin());

-- =====================================================================
-- FIM. Para conferir o RLS, rode:
--   select tablename, rowsecurity from pg_tables
--   where schemaname = 'public' order by tablename;
-- (todas as linhas devem mostrar rowsecurity = true)
-- =====================================================================
