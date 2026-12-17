-- 
-- ---------- 6 animais ----------
insert into public.animals (
  id, nome, especie, raca, idade_aproximada, fase, sexo, porte, cidade, status,
  data_resgate, meta_mensal_apadrinhamento, resumo, historia, personalidade, saude,
  recomendacoes, precisa_padrinho, necessidades_especiais, vacinado, castrado, publicado
) values
(
  'a0000000-0000-4000-8000-000000000001', 'Caramelo', 'cao', 'SRD (vira-lata)', '2 anos',
  'adulto', 'macho', 'medio', 'Fortaleza', 'disponivel', '2026-03-14', null,
  'Brincalhão e muito carinhoso. Já se dá bem com crianças.',
  'Foi resgatado na Beira-Mar, magrinho e assustado. Hoje é o primeiro a receber os voluntários no portão.',
  'Brincalhão, sociável e adora passeios. Aprende comandos rápido.',
  'Vacinas em dia, castrado e vermifugado. Sem doenças conhecidas.',
  'Precisa de passeios diários e de um quintal ou rotina de caminhadas.',
  false, null, true, true, true
),
(
  'a0000000-0000-4000-8000-000000000002', 'Luna', 'gato', 'SRD', '8 meses',
  'filhote', 'femea', 'pequeno', 'Fortaleza', 'disponivel', '2026-04-02', null,
  'Curiosa e dorminhoca. Procura um lar tranquilo com janelas teladas.',
  'Encontrada com os irmãos em uma caixa de papelão na porta de uma padaria.',
  'Curiosa, calma e dócil. Adora caixas e cestinhos.',
  'Vacinada. Ainda não castrada (agendada para os próximos meses).',
  'Casa com janelas e varandas teladas. Castração obrigatória após a adoção.',
  false, null, true, false, true
),
(
  'a0000000-0000-4000-8000-000000000003', 'Thor', 'cao', 'Pastor misto', '4 anos',
  'adulto', 'macho', 'grande', 'Fortaleza', 'reservado', '2025-11-20', null,
  'Grandalhão e tranquilo. Já tem uma família em processo de adoção.',
  'Vivia amarrado em um terreno baldio. Chegou desconfiado e hoje é um doce.',
  'Protetor, obediente e muito energético.',
  'Vacinas em dia e castrado.',
  'Precisa de espaço e de tutores que gostem de atividade física.',
  false, null, true, true, true
),
(
  'a0000000-0000-4000-8000-000000000004', 'Mel', 'cao', 'Poodle misto', '1 ano',
  'adulto', 'femea', 'pequeno', 'Fortaleza', 'disponivel', '2026-06-08', null,
  'Pequena e cheia de energia. Adora colo e correr atrás de bolinhas.',
  'Foi entregue por uma família que se mudou e não pôde levá-la.',
  'Animada, carinhosa e muito apegada às pessoas.',
  'Vacinada e castrada.',
  'Não gosta de ficar sozinha por muitas horas.',
  false, null, true, true, true
),
(
  'a0000000-0000-4000-8000-000000000005', 'Bolinha', 'cao', 'SRD', '10 anos',
  'idoso', 'macho', 'pequeno', 'Fortaleza', 'disponivel', '2024-09-30', 200.00,
  'Idoso e sossegado, ideal para quem busca companhia calma. Também aceita padrinhos.',
  'Morava com um senhor que faleceu, e ficou sem ninguém. Está no abrigo desde então.',
  'Tranquilo, companheiro e muito dócil.',
  'Vacinado e castrado. Tem artrose leve e usa medicação diária.',
  'Precisa de piso antiderrapante e de consultas veterinárias regulares.',
  true, 'Medicação diária para artrose e consultas de rotina.', true, true, true
),
(
  'a0000000-0000-4000-8000-000000000006', 'Pipoca', 'cao', 'SRD', '5 meses',
  'filhote', 'femea', 'medio', 'Fortaleza', 'em_tratamento', '2026-10-15', 150.00,
  'Filhote esperta e dorminhoca, em recuperação de uma sarna.',
  'Foi encontrada na rua com a pele machucada. Está se recuperando bem com os cuidados da equipe.',
  'Esperta, sociável e brincalhona.',
  'Em tratamento dermatológico. Primeiras vacinas aplicadas.',
  'Só ficará disponível para adoção após a alta veterinária.',
  true, 'Tratamento dermatológico por mais algumas semanas.', true, false, true
)
on conflict (id) do nothing;

-- ---------- 2 campanhas ----------
insert into public.campaigns (
  id, titulo, categoria, meta_financeira, meta_produtos, inicio, fim, status, responsavel,
  descricao, objetivo, itens_necessarios, informacoes_entrega, atualizacoes, prestacao_contas
) values
(
  'c0000000-0000-4000-8000-000000000001', 'Mutirão de castração', 'Saúde', 15000.00, null,
  '2026-11-01', '2027-02-28', 'ativa', 'Equipe Patinhas',
  'Castrar 100 animais de rua e de famílias de baixa renda para reduzir o abandono.',
  'Realizar 100 castrações até fevereiro de 2027, em parceria com clínicas veterinárias de Fortaleza.',
  array['Doações em dinheiro para custear cirurgias e medicação'],
  null,
  '[{"data": "2026-11-20", "texto": "Fechamos parceria com duas clínicas para o mutirão de janeiro."}]'::jsonb,
  'Prestação de contas será publicada ao fim da campanha.'
),
(
  'c0000000-0000-4000-8000-000000000002', 'Ração para o abrigo', 'Alimentação', 6000.00, 400,
  '2026-11-01', '2026-12-31', 'ativa', 'Equipe Patinhas',
  'Garantir ração e areia para os animais acolhidos pelos próximos meses.',
  'Arrecadar R$ 6.000,00 ou 400 kg de ração até o fim de dezembro.',
  array['Ração para cães adultos (kg)', 'Ração para filhotes (kg)', 'Areia higiênica para gatos'],
  'Entregas no abrigo, de segunda a sábado, das 9h às 17h. Combine antes pelo contato.',
  '[]'::jsonb,
  'Prestação de contas será publicada ao fim da campanha.'
)
on conflict (id) do nothing;

