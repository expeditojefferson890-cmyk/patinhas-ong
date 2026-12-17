/**
 * Assistente virtual da Patinhas — SEM IA externa e sem custo.
 * Responde por regras (palavras-chave) e busca simples nos textos que a própria ONG
 * cadastrou: configurações (FAQ, regras, Pix, contatos), animais disponíveis e campanhas.
 * É uma função pura: recebe a pergunta e os dados e devolve a resposta (fácil de testar).
 */
import type { Faq } from '@/types/publico'

export interface AnimalAssistente {
  id: string
  nome: string
  especie: 'cao' | 'gato'
  raca: string | null
  idade_aproximada: string | null
  fase: 'filhote' | 'adulto' | 'idoso'
  sexo: 'macho' | 'femea'
  porte: 'pequeno' | 'medio' | 'grande'
  cidade: string
  resumo: string | null
  precisa_padrinho: boolean
}

export interface CampanhaAssistente {
  id: string
  titulo: string
  meta_financeira: number | null
  arrecadado: number
  progresso_percentual: number
}

export interface ConfigAssistente {
  nome_ong: string
  email_contato: string | null
  telefone: string | null
  whatsapp: string | null
  endereco: string | null
  cidade: string | null
  estado: string | null
  instagram: string | null
  chave_pix: string | null
  nome_recebedor: string | null
  regras_adocao: string | null
  regras_apadrinhamento: string | null
  faq: Faq[] | null
}

export interface ContextoAssistente {
  config: ConfigAssistente | null
  animais: AnimalAssistente[]
  campanhas: CampanhaAssistente[]
}

export interface LinkResposta {
  rotulo: string
  /** Caminho interno do site (ex.: /animais). */
  to?: string
  /** Endereço externo (só https). */
  href?: string
}

export interface Resposta {
  texto: string
  links: LinkResposta[]
}

export const AVISO = 'Sou uma assistente automática e não substituo o atendimento humano.'

/** Minúsculas, sem acentos e sem pontuação. */
export function normalizar(t: string): string {
  return t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function linkWhatsapp(numero: string | null | undefined): string | null {
  if (!numero) return null
  const d = numero.replace(/\D/g, '')
  if (d.length < 10 || d.length > 13) return null
  return `https://wa.me/${d.length <= 11 ? `55${d}` : d}`
}

const PARADAS = new Set(
  'a o as os um uma uns umas de do da dos das em no na nos nas por para com sem e ou que qual quais como quando onde quem eu voce vocês voces meu minha seu sua se ao aos tem ter ha foi ser sao esta estao posso pode podem quero queria gostaria sobre mais muito já ja la aqui isso isto esse essa'.split(' '),
)

function tokens(t: string): string[] {
  return normalizar(t)
    .split(' ')
    .filter((p) => p.length > 2 && !PARADAS.has(p))
}

/** Duas palavras "combinam" se uma começa com o início da outra (adotar ~ adocao ~ adotado). */
function combina(a: string, b: string): boolean {
  if (a === b) return true
  const n = Math.min(a.length, b.length, 5)
  return n >= 4 && a.slice(0, n) === b.slice(0, n)
}

function melhorFaq(pergunta: string, faq: Faq[]): { item: Faq; pontos: number } | null {
  const alvo = tokens(pergunta)
  if (alvo.length === 0) return null
  let melhor: { item: Faq; pontos: number } | null = null
  for (const item of faq) {
    const pergT = tokens(item.pergunta)
    const respT = tokens(item.resposta)
    let pontos = 0
    for (const t of alvo) {
      if (pergT.some((p) => combina(t, p))) pontos += 2 // acerto na pergunta vale mais
      else if (respT.some((p) => combina(t, p))) pontos += 1
    }
    if (!melhor || pontos > melhor.pontos) melhor = { item, pontos }
  }
  return melhor && melhor.pontos > 0 ? melhor : null
}

const ROTULO = {
  especie: { cao: 'cão', gato: 'gato' },
  sexo: { macho: 'macho', femea: 'fêmea' },
  porte: { pequeno: 'pequeno', medio: 'médio', grande: 'grande' },
  fase: { filhote: 'filhote', adulto: 'adulto', idoso: 'idoso' },
} as const

function descreverAnimal(a: AnimalAssistente): string {
  return `${a.nome} (${ROTULO.especie[a.especie]}, ${ROTULO.sexo[a.sexo]}, porte ${ROTULO.porte[a.porte]}, ${ROTULO.fase[a.fase]}${a.idade_aproximada ? `, ${a.idade_aproximada}` : ''})`
}

function reais(n: number): string {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function r(texto: string, links: LinkResposta[] = []): Resposta {
  return { texto, links }
}

function linksContato(cfg: ConfigAssistente | null): LinkResposta[] {
  const wa = linkWhatsapp(cfg?.whatsapp)
  return [...(wa ? [{ rotulo: 'Falar no WhatsApp', href: wa }] : []), { rotulo: 'Página de contato', to: '/contato' }]
}

export const SUGESTOES = [
  'Como adotar?',
  'Quais animais estão disponíveis?',
  'Como doar?',
  'Como apadrinhar?',
  'Campanhas ativas',
  'Quero ser voluntário',
  'Falar com a equipe',
]

export function responder(pergunta: string, ctx: ContextoAssistente): Resposta {
  const q = normalizar(pergunta)
  const cfg = ctx.config
  const faq = cfg?.faq ?? []
  const tem = (...palavras: string[]) => palavras.some((p) => new RegExp(`\\b${p}`).test(q))

  if (q === '') return r('Escreva sua pergunta ou escolha uma das sugestões.')

  // 1) Saudação curta
  if (q.split(' ').length <= 3 && tem('oi', 'ola', 'bom dia', 'boa tarde', 'boa noite', 'e ai')) {
    return r('Oi! Posso ajudar com adoção, apadrinhamento, doações, campanhas e voluntariado. O que você quer saber?')
  }

  // 2) Pergunta sobre um animal pelo nome
  const porNome = ctx.animais.find((a) => {
    const n = normalizar(a.nome)
    return n.length >= 3 && new RegExp(`\\b${n}\\b`).test(q)
  })
  if (porNome) {
    const extra = porNome.resumo ? ` ${porNome.resumo}` : ''
    return r(`${descreverAnimal(porNome)}, em ${porNome.cidade}.${extra}`, [
      { rotulo: `Conhecer ${porNome.nome}`, to: `/animais/${porNome.id}` },
    ])
  }

  // 3) Dados da ONG: Pix, contato
  if (tem('pix', 'chave')) {
    if (!cfg?.chave_pix) return r('A chave Pix ainda não foi cadastrada. Fale com a equipe para receber os dados.', linksContato(cfg))
    return r(
      `A chave Pix é ${cfg.chave_pix}${cfg.nome_recebedor ? ` (favorecido: ${cfg.nome_recebedor})` : ''}. Depois de pagar, registre a doação no site: ela só é confirmada depois que a equipe conferir o comprovante.`,
      [{ rotulo: 'Registrar doação', to: '/doacoes' }],
    )
  }
  if (tem('whatsapp', 'zap', 'telefone', 'contato', 'email', 'falar com', 'atendente', 'atendimento', 'humano', 'endereco', 'onde fica', 'instagram', 'equipe')) {
    const linhas = [
      cfg?.email_contato && `E-mail: ${cfg.email_contato}`,
      cfg?.whatsapp && `WhatsApp: ${cfg.whatsapp}`,
      cfg?.telefone && `Telefone: ${cfg.telefone}`,
      cfg?.instagram && `Instagram: ${cfg.instagram}`,
      cfg?.endereco && `Endereço: ${cfg.endereco}`,
    ].filter(Boolean)
    return r(
      linhas.length > 0 ? `Nossos canais:\n${linhas.join('\n')}` : 'Fale com a equipe pela página de contato.',
      linksContato(cfg),
    )
  }

  // 4) Animais disponíveis (lista com filtros simples)
  const falaDeProcesso = /\bcomo\b.*\b(adot|apadrinh|doa|ajud|particip)/.test(q)
  const pedeLista =
    !falaDeProcesso &&
    (tem('disponiv', 'cachorr', 'cao', 'caes', 'gat', 'filhote', 'idoso', 'adulto', 'pequen', 'medio', 'grande') ||
      (tem('quais', 'tem', 'ver', 'mostra') && tem('animais', 'bichinhos', 'pets')))
  if (pedeLista) {
    let lista = ctx.animais
    const filtros: string[] = []
    if (tem('cachorr', 'cao', 'caes')) { lista = lista.filter((a) => a.especie === 'cao'); filtros.push('cães') }
    else if (tem('gat')) { lista = lista.filter((a) => a.especie === 'gato'); filtros.push('gatos') }
    if (tem('filhote')) { lista = lista.filter((a) => a.fase === 'filhote'); filtros.push('filhotes') }
    else if (tem('idoso')) { lista = lista.filter((a) => a.fase === 'idoso'); filtros.push('idosos') }
    if (tem('pequen')) { lista = lista.filter((a) => a.porte === 'pequeno'); filtros.push('de porte pequeno') }
    else if (tem('medio')) { lista = lista.filter((a) => a.porte === 'medio'); filtros.push('de porte médio') }
    else if (tem('grande')) { lista = lista.filter((a) => a.porte === 'grande'); filtros.push('de porte grande') }

    const quais = filtros.length > 0 ? ` (${filtros.join(', ')})` : ''
    if (lista.length === 0) {
      return r(`No momento não há animais disponíveis${quais}. A lista muda sempre, vale conferir de novo em breve.`, [{ rotulo: 'Ver todos os animais', to: '/animais' }])
    }
    const mostrar = lista.slice(0, 5)
    const resto = lista.length - mostrar.length
    return r(
      `Animais disponíveis${quais}: ${lista.length}.\n${mostrar.map((a) => `• ${descreverAnimal(a)}`).join('\n')}${resto > 0 ? `\nE mais ${resto}.` : ''}`,
      [...mostrar.map((a) => ({ rotulo: a.nome, to: `/animais/${a.id}` })), { rotulo: 'Ver todos e filtrar', to: '/animais' }],
    )
  }

  // 5) Campanhas
  if (tem('campanha', 'arrecad', 'meta')) {
    if (ctx.campanhas.length === 0) return r('Não há campanhas ativas agora. Você ainda pode doar pela página de doações.', [{ rotulo: 'Doações', to: '/doacoes' }])
    return r(
      `Campanhas ativas:\n${ctx.campanhas
        .map((c) => `• ${c.titulo}${Number(c.meta_financeira) > 0 ? ` — ${reais(Number(c.arrecadado))} confirmados de ${reais(Number(c.meta_financeira))} (${c.progresso_percentual}%)` : ''}`)
        .join('\n')}\nO valor conta só doações já confirmadas pela equipe.`,
      [...ctx.campanhas.slice(0, 4).map((c) => ({ rotulo: c.titulo, to: `/campanhas/${c.id}` })), { rotulo: 'Todas as campanhas', to: '/campanhas' }],
    )
  }

  // 6) FAQ cadastrada pela ONG (acerto forte)
  const fq = faq.length > 0 ? melhorFaq(pergunta, faq) : null
  if (fq && fq.pontos >= 3) return r(fq.item.resposta, [{ rotulo: 'Mais dúvidas', to: '/contato' }])

  // 7) Processos
  if (tem('apadrinh', 'padrinho', 'madrinha')) {
    const precisam = ctx.animais.filter((a) => a.precisa_padrinho).slice(0, 3)
    return r(
      `Apadrinhar é ajudar nos cuidados de um animal que continua com a ONG. Você escolhe o animal, faz o Pix, registra o apadrinhamento no site e ele fica ativo depois que a equipe conferir o comprovante.${cfg?.regras_apadrinhamento ? `\n\nRegras: ${cfg.regras_apadrinhamento}` : ''}${precisam.length > 0 ? `\n\nPrecisam de padrinho: ${precisam.map((a) => a.nome).join(', ')}.` : ''}`,
      [...precisam.map((a) => ({ rotulo: a.nome, to: `/animais/${a.id}` })), { rotulo: 'Ver animais', to: '/animais' }],
    )
  }
  if (tem('adot', 'adocao', 'adotar')) {
    return r(
      `Para adotar: escolha um animal disponível, entre na sua conta e envie a solicitação (“Quero adotar”). A equipe analisa e entra em contato. Atenção: solicitação aprovada ainda não é adoção concluída; ela só termina depois da entrega do animal e do termo.${cfg?.regras_adocao ? `\n\nRegras: ${cfg.regras_adocao}` : ''}`,
      [{ rotulo: 'Ver animais disponíveis', to: '/animais' }],
    )
  }
  if (tem('doa', 'doacao', 'doar', 'contribu', 'racao', 'ajudar', 'ajuda')) {
    return r(
      'Você pode doar dinheiro por Pix ou entregar produtos (ração, remédios, cobertores). Faça o Pix no app do seu banco e registre a doação no site. Ela só é confirmada depois que a equipe conferir o comprovante e, até lá, aparece como pendente.',
      [{ rotulo: 'Doar agora', to: '/doacoes' }],
    )
  }
  if (tem('voluntari', 'trabalhar', 'participar')) {
    return r('Para ser voluntário, preencha o formulário com sua área de interesse e disponibilidade. A equipe entra em contato.', [{ rotulo: 'Quero ser voluntário', to: '/voluntariado' }])
  }
  if (tem('noticia', 'novidade')) {
    return r('As novidades da ONG ficam na página de notícias.', [{ rotulo: 'Ver notícias', to: '/noticias' }])
  }
  if (tem('entrar', 'login', 'senha', 'cadastro', 'conta')) {
    return r('Para adotar, apadrinhar ou registrar doações você precisa de uma conta. Crie uma em poucos minutos ou entre; se esqueceu a senha, use “Esqueci minha senha”.', [
      { rotulo: 'Criar conta', to: '/cadastro' },
      { rotulo: 'Entrar', to: '/entrar' },
    ])
  }

  // 8) FAQ com acerto fraco
  if (fq && fq.pontos >= 2) return r(fq.item.resposta, [{ rotulo: 'Mais dúvidas', to: '/contato' }])

  // 9) Não entendi
  return r('Não encontrei uma resposta para isso. Tente perguntar sobre adoção, apadrinhamento, doações, campanhas, animais disponíveis ou voluntariado — ou fale com a equipe.', linksContato(cfg))
}
