import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getApiErrorMessage } from '../api/client.js'
import { notificationsApi } from '../api/services.js'
import { roles } from '../config/roles.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useSocket } from '../context/SocketContext.jsx'

const TYPE_STYLE = {
  'High Intent': 'bg-amber-100 text-amber-400 border-amber-600/35',
  'Lead Assigned': 'bg-brand-50 text-brand-400 border-brand-200',
  'Task Due Soon': 'bg-amber-100 text-amber-400 border-amber-600/35',
  'Task Overdue': 'bg-rose-100 text-rose-400 border-rose-600/35',
  'Campaign Target Reached': 'bg-emerald-100 text-emerald-400 border-emerald-600/35',
}

function formatDateTime(val) {
  if (!val) return '—'
  return new Date(val).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function NotificationsPage() {
  const { user } = useAuth()
  const { setUnreadCount, latestNotification } = useSocket()
  const canOpenCompanyDetails = user?.role !== roles.MARKETING_MANAGER

  const [notifications, setNotifications] = useState([])
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const loadNotifications = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await notificationsApi.list({
        unreadOnly: unreadOnly ? 'true' : undefined,
        limit: 50,
      })
      setNotifications(res.data?.notifications || [])
      if (res.meta?.unreadCount !== undefined) {
        setUnreadCount(res.meta.unreadCount)
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load notifications.'))
    } finally {
      setLoading(false)
    }
  }, [unreadOnly, setUnreadCount])

  useEffect(() => {
    loadNotifications()
  }, [loadNotifications, latestNotification?._id])

  const handleMarkRead = async (id) => {
    setBusy(true)
    try {
      const res = await notificationsApi.markRead(id)
      if (res.data?.unreadCount !== undefined) {
        setUnreadCount(res.data.unreadCount)
      }
      await loadNotifications()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to mark notification read.'))
    } finally {
      setBusy(false)
    }
  }

  const handleMarkAllRead = async () => {
    setBusy(true)
    try {
      await notificationsApi.markAllRead()
      setUnreadCount(0)
      await loadNotifications()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to mark all notifications read.'))
    } finally {
      setBusy(false)
    }
  }

  const unreadItems = notifications.filter((n) => !n.readAt).length

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-950">Notifications</h1>
          <p className="mt-1 text-xs text-ink-500">
            Real-time Socket.IO alerts for High-Intent accounts, lead assignments, task deadlines, and campaign goals.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setUnreadOnly((prev) => !prev)}
            className={`h-9 rounded-lg border px-3.5 text-xs font-semibold transition ${
              unreadOnly
                ? 'border-brand-600 bg-brand-50 text-brand-400'
                : 'border-line bg-surface text-ink-700 hover:bg-surface-50'
            }`}
          >
            {unreadOnly ? 'Showing Unread Only' : 'Filter: All Notifications'}
          </button>
          <button
            type="button"
            disabled={busy || unreadItems === 0}
            onClick={handleMarkAllRead}
            className="h-9 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            Mark All Read ({unreadItems})
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-600/35 bg-rose-100 px-4 py-3 text-xs font-medium text-rose-400">
          {error}
        </div>
      )}

      <article className="mp-card overflow-hidden">
        {loading ? (
          <div className="flex h-48 items-center justify-center text-xs text-ink-500">
            Loading alerts...
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <p className="text-sm font-semibold text-ink-900">You&apos;re all caught up</p>
            <p className="mt-1 text-xs text-ink-500">
              No {unreadOnly ? 'unread ' : ''}alerts are currently awaiting review.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {notifications.map((n) => {
              const isUnread = !n.readAt
              return (
                <li
                  key={n._id}
                  className={`flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition ${
                    isUnread ? 'bg-brand-50/35' : 'hover:bg-surface-50/70'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${TYPE_STYLE[n.type] || 'bg-surface-100 text-ink-700 border-line'}`}>
                        {n.type}
                      </span>
                      <span className="text-[11px] text-ink-400">{formatDateTime(n.createdAt)}</span>
                      {isUnread && (
                        <span className="h-2 w-2 rounded-full bg-brand-600" title="Unread" />
                      )}
                    </div>
                    <p className="text-xs font-medium text-ink-900">{n.message}</p>
                    <div className="flex flex-wrap gap-3 text-[11px]">
                      {n.companyId && canOpenCompanyDetails && (
                        <Link to={`/companies/${n.companyId._id || n.companyId}`} className="font-semibold text-brand-600 hover:underline">
                          View Company →
                        </Link>
                      )}
                      {n.campaignId && (
                        <Link to={`/campaigns/${n.campaignId._id || n.campaignId}`} className="font-semibold text-brand-600 hover:underline">
                          View Campaign →
                        </Link>
                      )}
                      {n.taskId && (
                        <Link to="/tasks" className="font-semibold text-brand-600 hover:underline">
                          Open Tasks →
                        </Link>
                      )}
                    </div>
                  </div>
                  {isUnread ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleMarkRead(n._id)}
                      className="rounded-lg border border-brand-200 bg-surface px-3 py-1.5 text-[11px] font-semibold text-brand-400 hover:bg-brand-50"
                    >
                      Mark Read
                    </button>
                  ) : (
                    <span className="text-[11px] font-medium text-ink-400">Read</span>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </article>
    </div>
  )
}
