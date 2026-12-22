import React, { useEffect, useState, useCallback } from 'react';
import { Button, Empty, Spin, Tag, App } from 'antd';
import { Bell, CheckCheck } from 'lucide-react';
import { api, extractErrorMessage } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { formatDateTime } from '../../utils/format';

export function NotificationsPanel() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const socketCtx = useSocket();
  const { message } = App.useApp();

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications');
      setItems(data.notifications || []);
      socketCtx?.setUnreadNotifications?.(data.unreadCount || 0);
    } catch (err) {
      message.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setItems((prev) => prev.map((i) => ({ ...i, isRead: true })));
      socketCtx?.setUnreadNotifications?.(0);
      message.success('All notifications marked as read.');
    } catch (err) {
      message.error(extractErrorMessage(err));
    }
  };

  const markOneRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    setItems((prev) => prev.map((i) => (i._id === id ? { ...i, isRead: true } : i)));
    socketCtx?.setUnreadNotifications?.((c) => Math.max(0, c - 1));
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
      <div className="flex items-center justify-between gap-4 mb-5">
        <h3 className="font-display font-bold text-lg text-[#0f2942] flex items-center gap-2">
          <Bell size={18} className="text-teal-600" />
          Notifications
        </h3>
        {items.some((i) => !i.isRead) && (
          <Button size="small" icon={<CheckCheck size={14} />} onClick={markAllRead}>
            Mark all read
          </Button>
        )}
      </div>

      {loading ? (
        <div className="py-12 text-center"><Spin /></div>
      ) : items.length === 0 ? (
        <Empty description="You're all caught up!" />
      ) : (
        <div className="divide-y divide-slate-100">
          {items.map((n) => (
            <div
              key={n._id}
              onClick={() => !n.isRead && markOneRead(n._id)}
              className={`py-3.5 px-3 rounded-lg transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                n.isRead ? 'bg-white' : 'bg-teal-50/50 hover:bg-teal-50'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-[#0f2942]">{n.title}</span>
                  {!n.isRead && <Tag color="cyan">New</Tag>}
                </div>
                <p className="text-sm text-slate-600 mt-0.5">{n.message}</p>
              </div>
              <span className="text-[11px] text-slate-400 whitespace-nowrap">
                {formatDateTime(n.createdAt)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
