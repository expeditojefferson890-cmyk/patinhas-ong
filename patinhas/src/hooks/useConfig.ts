import { useConsulta } from '@/hooks/useConsulta'
import { dados } from '@/lib/consultas'
import { supabase } from '@/lib/supabase'
import type { Config } from '@/types/publico'

/** Configurações públicas da ONG (site_settings). Pode ser null se a equipe ainda não preencheu. */
export function useConfig() {
  return useConsulta<{ config: Config | null }>(async () => {
    const r = await supabase.from('site_settings').select('*').limit(1).maybeSingle()
    return { config: dados(r) as Config | null }
  }, [])
}
