'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { FiBell, FiCheck, FiCalendar, FiCreditCard, FiStar, FiShield } from 'react-icons/fi';
import { format } from 'date-fns';

const typeIcons = { event: FiCalendar, wallet: FiCreditCard, kyc: FiShield, loyalty: FiStar, lottery: FiStar, system: FiBell };

export default function NotificationsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [data, setData] = useState({ notifications: [], unread_count: 0 });
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      setData(res.data.data || { notifications: [], unread_count: 0 });
    } catch { /* ignore */ }
    finally { setLoading(false); }
  };

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    fetchNotifications();
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const markRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setData(prev => ({
        ...prev,
        notifications: prev.notifications.map(n => n._id === id ? { ...n, is_read: true } : n),
        unread_count: Math.max(0, prev.unread_count - 1),
      }));
    } catch { /* ignore */ }
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setData(prev => ({ ...prev, notifications: prev.notifications.map(n => ({ ...n, is_read: true })), unread_count: 0 }));
    } catch { /* ignore */ }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Notifications</h1>
          {data.unread_count > 0 && <p className="text-sm text-muted">{data.unread_count} unread</p>}
        </div>
        {data.unread_count > 0 && (
          <button onClick={markAllRead} className="px-4 py-2 text-sm font-medium text-primary hover:bg-primary/5 rounded-xl flex items-center gap-1"><FiCheck size={14} /> Mark all read</button>
        )}
      </div>

      <div className="bg-card-bg rounded-2xl border border-border overflow-hidden">
        {loading ? (
          <div className="p-4 space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="h-16 skeleton rounded-xl" />)}</div>
        ) : data.notifications.length === 0 ? (
          <div className="p-12 text-center text-muted"><FiBell className="mx-auto mb-2" size={32} /><p>No notifications yet</p></div>
        ) : (
          <div className="divide-y divide-border">
            {data.notifications.map(n => {
              const Icon = typeIcons[n.type] || FiBell;
              return (
                <div key={n._id} onClick={() => !n.is_read && markRead(n._id)} className={`flex items-start gap-4 p-4 cursor-pointer hover:bg-primary/5 transition-colors ${!n.is_read ? 'bg-primary/5' : ''}`}>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${!n.is_read ? 'bg-primary/10' : 'bg-background'}`}>
                    <Icon className={!n.is_read ? 'text-primary' : 'text-muted'} size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm ${!n.is_read ? 'font-semibold text-foreground' : 'text-foreground'}`}>{n.title}</p>
                    <p className="text-sm text-muted mt-0.5 line-clamp-2">{n.message}</p>
                    <p className="text-xs text-muted mt-1">{format(new Date(n.created_at), 'MMM d, h:mm a')}</p>
                  </div>
                  {!n.is_read && <div className="w-2 h-2 rounded-full bg-primary mt-2 shrink-0" />}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
