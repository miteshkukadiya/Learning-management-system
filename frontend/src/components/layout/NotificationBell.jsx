import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiBell, FiCheck } from 'react-icons/fi';
import { io } from 'socket.io-client';
import { useNavigate } from 'react-router-dom';
import { notificationService } from '../../services/notificationService';
import { tokenStorage } from '../../utils/tokenStorage';

const socketUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/api\/?$/, '');

function notificationTime(value) {
  return new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
}

export default function NotificationBell({ user }) {
  const [notifications, setNotifications] = useState([]);
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [unreadCount, setUnreadCount] = useState(0);
  const menuRef = useRef(null);
  const navigate = useNavigate();
  const userId = user?._id;

  useEffect(() => {
    let active = true;
    const token = tokenStorage.get();
    if (!userId || !token) {
      setNotifications([]);
      return undefined;
    }

    notificationService.getNotifications({ page: 1, limit: 20 })
      .then((data) => {
        if (active) {
          setNotifications(data.notifications || []);
          setPages(data.pages || 1);
          setPage(1);
          setUnreadCount(data.unreadCount || 0);
        }
      })
      .catch(() => {});

    const socket = io(socketUrl, {
      auth: { token },
      reconnection: true,
      reconnectionAttempts: Infinity,
    });

    socket.on('notification:new', (notification) => {
      if (!active) return;
      setNotifications((current) => [
        notification,
        ...current.filter((item) => item._id !== notification._id && item.eventKey !== notification.eventKey),
      ]);
      setUnreadCount((count) => count + 1);
    });

    return () => {
      active = false;
      socket.disconnect();
    };
  }, [userId]);

  useEffect(() => {
    const onClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const loadMore = async () => {
    if (page >= pages) return;
    const nextPage = page + 1;
    try {
      const data = await notificationService.getNotifications({ page: nextPage, limit: 20 });
      setNotifications((current) => {
        const existingIds = new Set(current.map((item) => item._id));
        return [...current, ...(data.notifications || []).filter((item) => !existingIds.has(item._id))];
      });
      setPage(nextPage);
      setPages(data.pages || pages);
    } catch {
      // Keep existing notifications if loading another page fails.
    }
  };


  const markRead = async (notification) => {
    if (notification.readAt) return notification;
    try {
      const updated = await notificationService.markAsRead(notification._id);
      setNotifications((current) => current.map((item) => (item._id === updated._id ? updated : item)));
      setUnreadCount((count) => Math.max(0, count - 1));
      return updated;
    } catch {
      return notification;
    }
  };

  const openNotification = async (notification) => {
    await markRead(notification);
    setOpen(false);
    const courseId = notification.course?._id || notification.course;
    navigate(`/learn/${courseId}?lesson=${notification.lesson}#lesson-qa`);
  };

  const markAllRead = async () => {
    if (!unreadCount) return;
    try {
      await notificationService.markAllAsRead();
      setNotifications((current) => current.map((item) => ({ ...item, readAt: item.readAt || new Date().toISOString() })));
      setUnreadCount(0);
    } catch {
      // Keep the current unread state if the request fails.
    }
  };

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setOpen((value) => !value)}
        className="relative flex h-10 w-10 items-center justify-center rounded-full text-ink-900/60 hover:bg-ink-900/5 hover:text-ink-900"
        aria-label="Notifications"
        aria-expanded={open}
      >
        <FiBell size={19} />
        {unreadCount > 0 && (
          <span className="absolute right-0.5 top-0.5 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-ink-900/8 bg-white shadow-cardHover"
          >
            <div className="flex items-center justify-between border-b border-ink-900/8 px-4 py-3">
              <p className="text-sm font-semibold text-ink-900">Notifications</p>
              <button onClick={markAllRead} disabled={!unreadCount} className="text-xs font-semibold text-cobalt-600 disabled:text-ink-900/30">
                Mark all as read
              </button>
            </div>
            <div className="max-h-[min(28rem,70vh)] overflow-y-auto">
              {notifications.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-ink-900/50">No notifications yet.</p>
              ) : notifications.map((notification) => (
                <button
                  key={notification._id}
                  onClick={() => openNotification(notification)}
                  className={`w-full border-b border-ink-900/6 px-4 py-3 text-left hover:bg-ink-900/[0.03] ${notification.readAt ? '' : 'bg-cobalt-50/50'}`}
                >
                  <div className="flex gap-3">
                    <span className={`mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${notification.readAt ? 'bg-ink-900/5 text-ink-900/40' : 'bg-cobalt-100 text-cobalt-600'}`}>
                      {notification.readAt ? <FiCheck size={14} /> : <FiBell size={14} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm leading-snug text-ink-900">{notification.message}</span>
                      <span className="mt-1 block text-xs text-ink-900/45">{notification.sender?.name || 'LearnHub user'} · {notificationTime(notification.createdAt)}</span>
                    </span>
                    {!notification.readAt && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-cobalt-500" />}
                  </div>
                </button>
              ))}
              {page < pages && (
                <button onClick={loadMore} className="w-full px-4 py-3 text-xs font-semibold text-cobalt-600 hover:bg-ink-900/[0.03]">
                  Load more notifications
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}