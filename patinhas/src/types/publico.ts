export interface Faq {
  pergunta: string
  resposta: string
}

export interface Config {
  nome_ong: string
  slogan: string | null
  sobre: string | null
  logo_url: string | null
  email_contato: string | null
  telefone: string | null
  whatsapp: string | null
  endereco: string | null
  cidade: string | null
  estado: string | null
  instagram: string | null
  chave_pix: string | null
  tipo_chave_pix: string | null
  nome_recebedor: string | null
  qr_code_pix_url: string | null
  instrucoes_doacao: string | null
  regras_adocao: string | null
  regras_apadrinhamento: string | null
  faq: Faq[] | null
}

export interface AnimalPublico {
  id: string
  nome: string
  especie: 'cao' | 'gato'
  raca: string | null
  idade_aproximada: string | null
  fase: 'filhote' | 'adulto' | 'idoso'
  sexo: 'macho' | 'femea'
  porte: 'pequeno' | 'medio' | 'grande'
  cidade: string
  status: 'disponivel' | 'em_tratamento' | 'reservado' | 'adotado'
  resumo: string | null
  historia: string | null
  personalidade: string | null
  saude: string | null
  recomendacoes: string | null
  precisa_padrinho: boolean
  necessidades_especiais: string | null
  vacinado: boolean
  castrado: boolean
  imagem_url: string | null
  meta_mensal_apadrinhamento: number | null
}

export interface AtualizacaoCampanha {
  data?: string
  texto?: string
}

export interface CampanhaPublica {
  id: string
  titulo: string
  categoria: string | null
  meta_financeira: number | null
  meta_produtos: number | null
  inicio: string | null
  fim: string | null
  status: 'ativa' | 'encerrada' | 'rascunho'
  descricao: string | null
  objetivo: string | null
  itens_necessarios: string[] | null
  informacoes_entrega: string | null
  atualizacoes: AtualizacaoCampanha[] | null
  prestacao_contas: string | null
  imagem_url: string | null
  arrecadado: number
  progresso_percentual: number
}

export interface Noticia {
  id: string
  titulo: string
  slug: string
  resumo: string | null
  conteudo: string | null
  imagem_url: string | null
  publicada_em: string | null
  created_at: string
}

export interface Contadores {
  animais_disponiveis: number
  animais_adotados: number
  campanhas_ativas: number
  padrinhos_ativos: number
  total_arrecadado: number
}
