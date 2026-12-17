export type PapelUsuario = 'user' | 'admin'
export type StatusUsuario = 'ativo' | 'suspenso'

export interface PreferenciasAlerta {
  adocao: boolean
  doacao: boolean
  campanhas: boolean
  noticias: boolean
}

export interface Profile {
  id: string
  nome: string
  email: string | null
  telefone: string | null
  cidade: string | null
  papel: PapelUsuario
  status: StatusUsuario
  preferencias_alerta: Partial<PreferenciasAlerta>
}

export interface Notificacao {
  id: string
  titulo: string
  mensagem: string
  link: string | null
  lida: boolean
  created_at: string
}
