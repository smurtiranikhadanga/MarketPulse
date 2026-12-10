import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiClient, getApiErrorMessage } from '../api/client.js'
import { useSocket } from '../context/SocketContext.jsx'

export function NotificationsPage() {
  const { latestNotification, setUnreadCount } = useSocket()
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setLocalUnread] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadNotifications = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await apiClient.get('/notifications', { params: { limit: 50 } })
      setNotifications(res.data?.data?.notifications ?? [])
      const count = res.data?.data?.unreadCount ?? 0
      setLocalUnread(count)
      setUnreadCount(count)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load notifications.'))
    } finally {
      setLoading(false)
    }
  }, [setUnreadCount])

  useEffect(() => {
    loadNotifications()
  }, [loadNotifications])

  useEffect(() => {
    if (latestNotification) {
      setNotifications((prev) => [latestNotification, ...prev.filter((n) => n._id !== latestNotification._id)])
      setLocalUnread((c) => c + 1)
    }
  }, [latestNotification])

  async function handleMarkRead(id) {
    try {
      await apiClient.patch(`/notifications/${id}/read`)
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, readAt: new Date().toISOString() } : n)))
      setLocalUnread((c) => Math.max(0, c - 1))
      setUnreadCount((c) => Math.max(0, c - 1))
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to mark notification as read.'))
    }
  }

  async function handleMarkAllRead() {
    try {
      await apiClient.patch('/notifications/read-all')
      const now = new Date().toISOString()
      setNotifications((prev) => prev.map((n) => ({ ...n, readAt: n.readAt || now })))
      setLocalUnread(0)
      setUnreadCount(0)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to mark all as read.'))
    }
  }

  return (
    <section aria-labelledby="notifications-title" className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-700">Real-Time Alerts</p>
          <h1 id="notifications-title" className="mt-1 text-2xl font-bold tracking-tight text-ink-950">Notifications</h1>
          <p className="mt-1 text-sm text-ink-500">Persisted account and workflow alerts delivered via Socket.IO ({unreadCount} unread).</p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="h-9 rounded-lg border border-line-strong bg-white px-3.5 text-xs font-semibold text-ink-700 hover:border-brand-500/40 hover:text-brand-700"
          >
            Mark all read
          </button>
        )}
      </header>

      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">{error}</div>}

      {loading ? (
        <div className="rounded-xl border border-line bg-white p-8 text-center text-sm text-ink-500">Loading notifications...</div>
      ) : notifications.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line-strong bg-white p-8 text-center text-sm text-ink-500">
          No notifications yet.
        </div>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-xl border border-line bg-white shadow-2xs">
          {notifications.map((n) => (
            <li key={n._id} className={`flex flex-wrap items-center justify-between gap-4 px-5 py-4 ${n.readAt ? '' : 'bg-brand-50/40'}`}>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-brand-100 px-2 py-0.5 text-[11px] font-semibold text-brand-700">{n.type}</span>
                  {!n.readAt && <span className="text-[11px] font-semibold text-brand-700">Unread</span>}
                </div>
                <p className="mt-1.5 text-sm font-medium text-ink-950">{n.message}</p>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-ink-500">
                  <span>{new Date(n.createdAt).toLocaleString()}</span>
                  {n.companyId && (
                    <Link to={`/companies/${n.companyId._id || n.companyId}`} className="font-semibold text-brand-700 hover:underline">
                      View Company
                    </Link>
                  )}
                  {n.campaignId && (
                    <Link to={`/campaigns/${n.campaignId._id || n.campaignId}`} className="font-semibold text-brand-700 hover:underline">
                      View Campaign
                    </Link>
                  )}
                </div>
              </div>

              {!n.readAt && (
                <button
                  type="button"
                  onClick={() => handleMarkRead(n._id)}
                  className="h-8 rounded-lg border border-line-strong bg-white px-3 text-xs font-semibold text-ink-700 hover:text-brand-700"
                >
                  Mark read
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
