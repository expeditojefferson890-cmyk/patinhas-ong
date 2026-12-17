-- =====================================================================
-- Patinhas — VIEWS DO GRÁFICO DO DASHBOARD (painel administrativo)
--
-- Rode DEPOIS do schema.sql, no SQL Editor do Supabase. É seguro rodar de novo.
--
-- Cada view devolve UMA LINHA POR DIA dos últimos 181 dias (hoje e os 180 dias
-- anteriores, no horário de Fortaleza), com 0 nos dias sem registro. 181 dias =
-- 90 do período atual + 90 do anterior (para calcular a variação) + hoje.
--
-- SEGURANÇA: só administradores veem linhas.
--  1) as views só têm "where public.is_admin()": para qualquer outra pessoa
--     (usuário comum, visitante) elas devolvem 0 linhas;
--  2) além disso, o acesso é tirado de anon e dado só a authenticated.
-- As views rodam com as permissões do dono do banco (por isso conseguem somar
-- doações de todo mundo) e só devolvem números agregados, nunca dados pessoais.
-- =====================================================================

-- ---------- Dinheiro: doações em dinheiro CONFIRMADAS, somadas por dia ----------
-- O dia é o da data do registro da doação (created_at), no fuso de Fortaleza.
create or replace view public.admin_kpi_dinheiro_diario as
with dias as (
  select d::date as dia
  from generate_series(
    (now() at time zone 'America/Fortaleza')::date - 180,
    (now() at time zone 'America/Fortaleza')::date,
    interval '1 day'
  ) as d
),
doacoes as (
  select (created_at at time zone 'America/Fortaleza')::date as dia,
         sum(valor) as valor
  from public.donations
  where status = 'confirmada' and tipo = 'dinheiro'
  group by 1
)
select d.dia, coalesce(o.valor, 0)::numeric(12, 2) as valor
from dias d
left join doacoes o on o.dia = d.dia
where public.is_admin()
order by d.dia;

-- ---------- Alimentos: doações de PRODUTOS confirmadas, quantidade por dia ----------
-- O banco guarda a descrição dos produtos em texto livre (sem quilos/unidades),
-- então a "quantidade" é o número de doações de produtos confirmadas no dia.
create or replace view public.admin_kpi_alimentos_diario as
with dias as (
  select d::date as dia
  from generate_series(
    (now() at time zone 'America/Fortaleza')::date - 180,
    (now() at time zone 'America/Fortaleza')::date,
    interval '1 day'
  ) as d
),
doacoes as (
  select (created_at at time zone 'America/Fortaleza')::date as dia,
         count(*) as quantidade
  from public.donations
  where status = 'confirmada' and tipo = 'produtos'
  group by 1
)
select d.dia, coalesce(o.quantidade, 0)::integer as quantidade
from dias d
left join doacoes o on o.dia = d.dia
where public.is_admin()
order by d.dia;

-- ---------- Animais: resgates (entradas) e adoções concluídas (saídas) ----------
--  resgates: animais pela data_resgate (animais sem essa data não entram);
--  adocoes : solicitações que viraram "adocao_concluida", pelo dia em que a
--            equipe mudou o status (vem do histórico, que ninguém edita).
create or replace view public.admin_kpi_animais_diario as
with dias as (
  select d::date as dia
  from generate_series(
    (now() at time zone 'America/Fortaleza')::date - 180,
    (now() at time zone 'America/Fortaleza')::date,
    interval '1 day'
  ) as d
),
resgates as (
  select data_resgate as dia, count(*) as total
  from public.animals
  where data_resgate is not null
  group by 1
),
adocoes as (
  select (created_at at time zone 'America/Fortaleza')::date as dia,
         count(distinct request_id) as total
  from public.adoption_request_history
  where status_novo = 'adocao_concluida'
  group by 1
)
select d.dia,
       coalesce(r.total, 0)::integer as resgates,
       coalesce(a.total, 0)::integer as adocoes
from dias d
left join resgates r on r.dia = d.dia
left join adocoes a on a.dia = d.dia
where public.is_admin()
order by d.dia;

-- ---------- Permissões ----------
revoke all on public.admin_kpi_dinheiro_diario, public.admin_kpi_alimentos_diario,
              public.admin_kpi_animais_diario from public, anon;
grant select on public.admin_kpi_dinheiro_diario, public.admin_kpi_alimentos_diario,
                public.admin_kpi_animais_diario to authenticated;
