/** Só aceita caminhos internos do site ("/algo"), para não virar redirecionamento aberto. */
export function destinoSeguro(valor: unknown, padrao = '/minha-area'): string {
  if (typeof valor === 'string' && valor.startsWith('/') && !valor.startsWith('//') && !valor.includes('\\')) {
    return valor
  }
  return padrao
}

/** O mesmo vale para links de notificações vindos do banco. */
export function ehLinkInterno(valor: string | null | undefined): valor is string {
  return typeof valor === 'string' && valor.startsWith('/') && !valor.startsWith('//')
}
