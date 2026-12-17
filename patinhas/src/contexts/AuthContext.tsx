import { ReactNode, createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { traduzirErro } from '@/lib/erros'
import type { Profile } from '@/types/db'

const COLUNAS_PERFIL = 'id, nome, email, telefone, cidade, papel, status, preferencias_alerta'

export interface DadosCadastro {
  nome: string
  email: string
  senha: string
  telefone?: string
  cidade?: string
}

type CamposEditaveis = Partial<Pick<Profile, 'nome' | 'telefone' | 'cidade' | 'preferencias_alerta'>>

interface AuthContextValue {
  session: Session | null
  user: User | null
  /** Perfil lido do banco (inclui o papel). Nunca vem de campos que o usuário controla. */
  profile: Profile | null
  /** true enquanto descobre se há sessão e carrega o perfil. */
  carregando: boolean
  erroPerfil: string | null
  entrar: (email: string, senha: string) => Promise<void>
  cadastrar: (dados: DadosCadastro) => Promise<{ precisaConfirmarEmail: boolean }>
  sair: () => Promise<void>
  enviarLinkRecuperacao: (email: string) => Promise<void>
  trocarSenha: (novaSenha: string) => Promise<void>
  atualizarPerfil: (campos: CamposEditaveis) => Promise<void>
  recarregarPerfil: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [iniciando, setIniciando] = useState(true)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [perfilDe, setPerfilDe] = useState<string | null>(null)
  const [erroPerfil, setErroPerfil] = useState<string | null>(null)
  const [tentativa, setTentativa] = useState(0)

  // 1) Sessão. O callback só guarda a sessão: chamar outras funções do Supabase
  //    aqui dentro pode travar o cliente, por isso o perfil é buscado em outro efeito.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_evento, nova) => {
      setSession(nova)
      setIniciando(false)
    })
    supabase.auth
      .getSession()
      .then(({ data: atual }) => {
        setSession((anterior) => anterior ?? atual.session)
        setIniciando(false)
      })
      .catch(() => setIniciando(false))
    return () => data.subscription.unsubscribe()
  }, [])

  // 2) Perfil (e papel) vêm SEMPRE do banco, protegidos por RLS.
  const uid = session?.user.id ?? null
  useEffect(() => {
    if (!uid) {
      setProfile(null)
      setPerfilDe(null)
      setErroPerfil(null)
      return
    }
    let ativo = true
    setErroPerfil(null)
    ;(async () => {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select(COLUNAS_PERFIL)
          .eq('id', uid)
          .maybeSingle()
        if (!ativo) return
        if (error) {
          setProfile(null)
          setErroPerfil(traduzirErro(error))
        } else if (!data) {
          setProfile(null)
          setErroPerfil('Não encontramos o seu perfil. Saia e entre de novo; se continuar, fale com a equipe.')
        } else {
          setProfile(data as Profile)
        }
      } catch (erro) {
        if (!ativo) return
        setProfile(null)
        setErroPerfil(traduzirErro(erro))
      } finally {
        if (ativo) setPerfilDe(uid)
      }
    })()
    return () => {
      ativo = false
    }
  }, [uid, tentativa])

  const entrar = useCallback(async (email: string, senha: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
    if (error) throw error
  }, [])

  const cadastrar = useCallback(async (d: DadosCadastro) => {
    const { data, error } = await supabase.auth.signUp({
      email: d.email,
      password: d.senha,
      options: {
        // O trigger do banco copia estes campos para o perfil. O papel NÃO é lido daqui:
        // o banco sempre cria como 'user'.
        data: { nome: d.nome, telefone: d.telefone ?? '', cidade: d.cidade ?? '' },
        emailRedirectTo: `${window.location.origin}/entrar`,
      },
    })
    if (error) throw error
    return { precisaConfirmarEmail: !data.session }
  }, [])

  const sair = useCallback(async () => {
    // scope "local": sai só neste aparelho.
    await supabase.auth.signOut({ scope: 'local' })
  }, [])

  const enviarLinkRecuperacao = useCallback(async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/redefinir-senha`,
    })
    if (error) throw error
  }, [])

  const trocarSenha = useCallback(async (novaSenha: string) => {
    const { error } = await supabase.auth.updateUser({ password: novaSenha })
    if (error) throw error
  }, [])

  const atualizarPerfil = useCallback(
    async (campos: CamposEditaveis) => {
      if (!uid) throw new Error('Faça login para continuar.')
      const { data, error } = await supabase
        .from('profiles')
        .update(campos)
        .eq('id', uid)
        .select(COLUNAS_PERFIL)
        .single()
      if (error) throw error
      setProfile(data as Profile)
    },
    [uid],
  )

  const recarregarPerfil = useCallback(() => {
    setPerfilDe(null)
    setTentativa((t) => t + 1)
  }, [])

  const carregando = iniciando || (uid !== null && perfilDe !== uid)

  const valor = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      carregando,
      erroPerfil,
      entrar,
      cadastrar,
      sair,
      enviarLinkRecuperacao,
      trocarSenha,
      atualizarPerfil,
      recarregarPerfil,
    }),
    [session, profile, carregando, erroPerfil, entrar, cadastrar, sair, enviarLinkRecuperacao, trocarSenha, atualizarPerfil, recarregarPerfil],
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth deve ser usado dentro de <AuthProvider>')
  return ctx
}

/** Para telas dentro de <RequireAuth>: usuário e perfil garantidos. */
export function useUsuarioLogado(): AuthContextValue & { user: User; profile: Profile } {
  const ctx = useAuth()
  if (!ctx.user || !ctx.profile) throw new Error('useUsuarioLogado só funciona em telas protegidas.')
  return ctx as AuthContextValue & { user: User; profile: Profile }
}
