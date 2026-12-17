import { supabase } from '@/lib/supabase';

export async function enviarNotificacao({
  paraUsuarioId,
  titulo,
  mensagem,
}: {
  paraUsuarioId: string;
  titulo: string;
  mensagem: string;
}) {
  const { error } = await supabase.from('notifications').insert({
    user_id: paraUsuarioId,
    title: titulo,
    message: mensagem,
    is_read: false,
  });

  if (error) console.error('Erro ao notificar:', error.message);
}
