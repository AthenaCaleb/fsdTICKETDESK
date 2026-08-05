import { useEffect, useState } from 'react';
import * as notificationService from '../services/notificationService';
import { onNotification } from '../sockets/socketClient';

export default function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    async function load() {
      const result = await notificationService.listNotifications({ page: 1, limit: 10 });
      setNotifications(result.items);
      setUnreadCount(result.unreadCount);
    }
    load();

    // New notifications arrive over the same socket connection used for
    // chat, but on a separate event channel - the bell updates live
    // without any polling.
    const unsubscribe = onNotification((notification) => {
      setNotifications((prev) => [notification, ...prev]);
      setUnreadCount((prev) => prev + 1);
    });

    return unsubscribe;
  }, []);

  async function handleMarkRead(notification) {
    if (notification.read) return;
    await notificationService.markNotificationRead(notification.id || notification._id);
    setNotifications((prev) =>
      prev.map((n) => ((n.id || n._id) === (notification.id || notification._id) ? { ...n, read: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
  }

  return (
    <div className="notification-bell">
      <button type="button" className="bell-button" onClick={() => setOpen((o) => !o)}>
        Notifications
        {unreadCount > 0 && <span className="bell-badge">{unreadCount}</span>}
      </button>

      {open && (
        <div className="bell-dropdown">
          {notifications.length === 0 && <p className="bell-empty">No notifications yet</p>}
          {notifications.map((n) => (
            <button
              key={n.id || n._id}
              type="button"
              className={`bell-item ${n.read ? 'read' : 'unread'}`}
              onClick={() => handleMarkRead(n)}
            >
              {n.message}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
