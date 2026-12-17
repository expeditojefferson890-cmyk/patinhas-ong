import { useEffect, useState } from 'react';
import { Bell, HeartHandshake } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { AnimatedList } from '@/components/ui/animated-list';

interface Notification {
  id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export function NotificationBell({ userId }: { userId: string }) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  useEffect(() => {
    if (!userId) return;

    const fetchNotifications = async () => {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(10);

      if (data) setNotifications(data);
    };

    fetchNotifications();

    const channel = supabase
      .channel('realtime-notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          setNotifications((prev) => [payload.new as Notification, ...prev]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const markAsRead = async (id: string) => {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-zinc-300 hover:text-white rounded-full hover:bg-zinc-800 transition"
        aria-label="Notificações"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white animate-pulse">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-zinc-950/95 backdrop-blur-md border border-zinc-800 shadow-2xl z-50 p-3">
          <div className="pb-2 mb-2 border-b border-zinc-800 flex justify-between items-center px-1">
            <span className="text-sm font-semibold text-white">Notificações</span>
            <span className="text-xs text-amber-400 font-medium">
              {unreadCount} não lidas
            </span>
          </div>

          <div className="max-h-80 overflow-y-auto pr-1">
            {notifications.length === 0 ? (
              <p className="py-6 text-center text-sm text-zinc-500">
                Nenhuma notificação por enquanto.
              </p>
            ) : (
              <AnimatedList delay={150}>
                {notifications.map((notif) => (
                  <div
                    key={notif.id}
                    onClick={() => !notif.is_read && markAsRead(notif.id)}
                    className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                      notif.is_read
                        ? 'bg-zinc-900/40 border-zinc-800/50 opacity-60'
                        : 'bg-zinc-900 border-zinc-700/80 hover:bg-zinc-800 shadow-md'
                    }`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-400">
                      <HeartHandshake className="w-5 h-5" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-white truncate">
                          {notif.title}
                        </p>
                        {!notif.is_read && (
                          <span className="h-2 w-2 rounded-full bg-amber-500 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-zinc-400 line-clamp-2 mt-0.5">
                        {notif.message}
                      </p>
                    </div>
                  </div>
                ))}
              </AnimatedList>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
