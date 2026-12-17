-- =====================================================================
-- PATINHAS — dados de TESTE para duas contas (opcional, Etapa 3)
--
-- Para quê: criar solicitações, apadrinhamentos, doações e notificações nas
-- suas DUAS contas de teste e conferir, na tela, que uma conta não enxerga
-- os dados da outra.
--
-- Como usar:
--   1) Crie duas contas pelo site (/cadastro) e confirme os e-mails.
--   2) Troque os dois e-mails logo abaixo (v_email_a e v_email_b).
--   3) Rode o schema.sql e o seed.sql antes (precisa dos animais de exemplo).
--   4) Cole este arquivo no SQL Editor e clique em Run.
--
-- Pode rodar de novo: ele apaga os registros de teste anteriores (marcados
-- com TESTE-ETAPA3) e as notificações dessas duas contas, e recria tudo.
-- Use SÓ com contas de teste.
--
-- Para limpar sem recriar, apague os registros marcados:
--   delete from public.adoption_requests where motivo = 'TESTE-ETAPA3';
--   delete from public.sponsorships      where observacoes = 'TESTE-ETAPA3';
--   delete from public.donations         where observacoes = 'TESTE-ETAPA3';
-- =====================================================================
do $$
declare
  v_email_a text := 'conta-a@exemplo.com';   -- <<< TROQUE
  v_email_b text := 'conta-b@exemplo.com';   -- <<< TROQUE
  v_a uuid;
  v_b uuid;
  v_req uuid;
  v_doa uuid;
begin
  select id into v_a from public.profiles where email = v_email_a;
  select id into v_b from public.profiles where email = v_email_b;
  if v_a is null or v_b is null then
    raise exception 'Não achei as duas contas. Confira os e-mails no topo do script e se as contas já foram criadas.';
  end if;
  if v_a = v_b then
    raise exception 'Use duas contas diferentes.';
  end if;
  if (select count(*) from public.animals where id::text like 'a0000000-%') < 6 then
    raise exception 'Rode o supabase/seed.sql antes (faltam os animais de exemplo).';
  end if;

  -- limpa testes anteriores
  delete from public.adoption_requests where motivo = 'TESTE-ETAPA3';
  delete from public.sponsorships where observacoes = 'TESTE-ETAPA3';
  delete from public.donations where observacoes = 'TESTE-ETAPA3';
  delete from public.notifications where user_id in (v_a, v_b);

  -- ---------- CONTA A ----------
  insert into public.adoption_requests
    (user_id, animal_id, nome, email, telefone, idade, cidade, tipo_residencia, espaco_externo, motivo, aceite_termo)
  values
    (v_a, 'a0000000-0000-4000-8000-000000000001', 'Conta A', v_email_a, '(85) 90000-0001', 30, 'Fortaleza', 'casa', true, 'TESTE-ETAPA3', true);

  insert into public.adoption_requests
    (user_id, animal_id, nome, email, telefone, idade, cidade, tipo_residencia, espaco_externo, motivo, aceite_termo)
  values
    (v_a, 'a0000000-0000-4000-8000-000000000002', 'Conta A', v_email_a, '(85) 90000-0001', 30, 'Fortaleza', 'apartamento', false, 'TESTE-ETAPA3', true)
  returning id into v_req;
  -- a equipe avança o status duas vezes (gera histórico e notificações)
  update public.adoption_requests set status = 'em_analise' where id = v_req;
  update public.adoption_requests set status = 'aprovada' where id = v_req;

  insert into public.sponsorships (user_id, animal_id, tipo, valor, frequencia, status, observacoes)
  values (v_a, 'a0000000-0000-4000-8000-000000000005', 'mensal', 50.00, 'mensal', 'ativo', 'TESTE-ETAPA3');

  insert into public.donations (user_id, tipo, valor, campaign_id, nome_doador, email_doador, status, observacoes)
  values (v_a, 'dinheiro', 100.00, 'c0000000-0000-4000-8000-000000000001', 'Conta A', v_email_a, 'aguardando_confirmacao', 'TESTE-ETAPA3')
  returning id into v_doa;
  update public.donations set status = 'confirmada' where id = v_doa;

  insert into public.donations (user_id, tipo, descricao_produtos, campaign_id, nome_doador, email_doador, status, observacoes)
  values (v_a, 'produtos', '10 kg de ração para filhotes', 'c0000000-0000-4000-8000-000000000002', 'Conta A', v_email_a, 'aguardando_confirmacao', 'TESTE-ETAPA3');

  -- ---------- CONTA B ----------
  insert into public.adoption_requests
    (user_id, animal_id, nome, email, telefone, idade, cidade, tipo_residencia, espaco_externo, motivo, aceite_termo)
  values
    (v_b, 'a0000000-0000-4000-8000-000000000004', 'Conta B', v_email_b, '(85) 90000-0002', 41, 'Caucaia', 'casa', true, 'TESTE-ETAPA3', true);

  insert into public.sponsorships (user_id, animal_id, tipo, valor, frequencia, status, observacoes)
  values (v_b, 'a0000000-0000-4000-8000-000000000006', 'mensal', 30.00, 'mensal', 'aguardando_confirmacao', 'TESTE-ETAPA3');

  insert into public.donations (user_id, tipo, valor, nome_doador, email_doador, status, observacoes)
  values (v_b, 'dinheiro', 30.00, 'Conta B', v_email_b, 'aguardando_confirmacao', 'TESTE-ETAPA3');

  raise notice 'Pronto. Conta A: 2 solicitações, 1 apadrinhamento, 2 doações. Conta B: 1 solicitação, 1 apadrinhamento, 1 doação.';
end;
$$;
