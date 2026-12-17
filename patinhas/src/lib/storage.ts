import { supabase } from '@/lib/supabase'

/** Erro de validação do arquivo (mensagem já em português, pode ser mostrada direto). */
export class ErroImagem extends Error {}

const TIPOS_OK = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const LIMITE = 5 * 1024 * 1024 // 5 MB (o bucket também recusa acima disso)

const EXTENSAO: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

/**
 * Envia uma imagem para o bucket público "imagens" e devolve o endereço público.
 * Só administradores conseguem gravar nesse bucket (regra do banco, não do front).
 */
export async function enviarImagem(arquivo: File, pasta: string): Promise<string> {
  if (!TIPOS_OK.includes(arquivo.type)) {
    throw new ErroImagem('Use uma imagem JPG, PNG, WEBP ou GIF.')
  }
  if (arquivo.size > LIMITE) {
    throw new ErroImagem('A imagem é grande demais. O limite é 5 MB.')
  }
  const nome = `${pasta}/${crypto.randomUUID()}.${EXTENSAO[arquivo.type]}`
  const { error } = await supabase.storage.from('imagens').upload(nome, arquivo, {
    contentType: arquivo.type,
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) throw error
  return supabase.storage.from('imagens').getPublicUrl(nome).data.publicUrl
}

const TIPOS_COMPROVANTE = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
const EXT_COMPROVANTE: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
}

/**
 * Envia o comprovante para o bucket PRIVADO "comprovantes", dentro da pasta do próprio
 * usuário (o banco só deixa gravar em <id do usuário>/...). Devolve o caminho a guardar.
 */
export async function enviarComprovante(arquivo: File, userId: string): Promise<string> {
  if (!TIPOS_COMPROVANTE.includes(arquivo.type)) {
    throw new ErroImagem('Anexe uma imagem (JPG, PNG, WEBP) ou um PDF.')
  }
  if (arquivo.size > LIMITE) {
    throw new ErroImagem('O arquivo é grande demais. O limite é 5 MB.')
  }
  const caminho = `${userId}/${crypto.randomUUID()}.${EXT_COMPROVANTE[arquivo.type]}`
  const { error } = await supabase.storage.from('comprovantes').upload(caminho, arquivo, {
    contentType: arquivo.type,
    upsert: false,
  })
  if (error) throw error
  return caminho
}
