import { useEffect, useState } from 'react';
import * as notificationService from '../services/notificationService';
import { onNotification } from '../sockets/socketClient';

export default function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // TODO(STUDENT): Add the dropdown open/close state (a simple boolean
  // useState works, e.g. `const [open, setOpen] = useState(false);`), and
  // click-outside-to-close handling so the dropdown closes when the user
  // clicks anywhere else on the page, not just when they click the bell
  // again.
  // Build: for click-outside, you need a ref on the outermost
  // `.notification-bell` div (`useRef`), and a `useEffect` that adds a
  // `document.addEventListener('mousedown', handler)` on mount - the
  // handler checks `!ref.current.contains(event.target)` to decide
  // whether the click landed outside, and calls `setOpen(false)` if so -
  // then removes that listener on cleanup (the returned function from
  // useEffect), the same "add on mount, remove on unmount" shape used a
  // few lines below for the `onNotification` socket subscription.
  // Pattern to follow: this file's existing `useEffect(() => { ...; return
  // unsubscribe; }, [])` below is the exact "subscribe then return a
  // cleanup function" shape you need for the document click listener too.
  // Test it: click the bell - a dropdown should open. Click anywhere
  // else on the page - it should close. Right now there's no dropdown
  // state at all, so clicking the bell does nothing.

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
      <button type="button" className="bell-button">
        Notifications
        {unreadCount > 0 && <span className="bell-badge">{unreadCount}</span>}
      </button>

      {/*
        TODO(STUDENT): Once `open` state exists above, gate this dropdown
        behind it (`{open && (...)}`) the same way it was before, and wire
        the bell button's onClick to toggle it
        (`onClick={() => setOpen((o) => !o)}`).
      */}
      <div className="bell-dropdown" style={{ display: 'none' }}>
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
    </div>
  );
}
