import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiClient, getApiErrorMessage } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useSocket } from '../context/SocketContext.jsx'
import { DashboardPage } from './DashboardPage.jsx'

export function ConnectedDashboardPage() {
  const { user } = useAuth()
  const { latestNotification } = useSocket()
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [analytics, setAnalytics] = useState({})
  const [tasks, setTasks] = useState([])
  const [notifications, setNotifications] = useState([])
  const [state, setState] = useState('loading')
  const [errorMessage, setErrorMessage] = useState('')

  const canViewTasks = ['Admin', 'Sales Manager', 'Sales Representative'].includes(user?.role)

  const loadDashboard = useCallback(async () => {
    setState('loading')
    setErrorMessage('')
    try {
      const params = {}
      if (startDate) params.startDate = startDate
      if (endDate) params.endDate = endDate

      const [analyticsRes, tasksRes, notifRes] = await Promise.allSettled([
        apiClient.get('/analytics/dashboard', { params }),
        canViewTasks ? apiClient.get('/tasks', { params: { limit: 5 } }) : Promise.resolve(null),
        apiClient.get('/notifications', { params: { limit: 5 } }),
      ])

      if (analyticsRes.status === 'fulfilled') {
        setAnalytics(analyticsRes.value.data?.data ?? {})
        setState('success')
      } else {
        setState('error')
        setErrorMessage(getApiErrorMessage(analyticsRes.reason, 'Failed to load dashboard analytics.'))
      }

      if (tasksRes.status === 'fulfilled' && tasksRes.value) {
        setTasks(tasksRes.value.data?.data?.tasks ?? [])
      }
      if (notifRes.status === 'fulfilled' && notifRes.value) {
        setNotifications(notifRes.value.data?.data?.notifications ?? [])
      }
    } catch (err) {
      setState('error')
      setErrorMessage(getApiErrorMessage(err, 'Failed to load dashboard analytics.'))
    }
  }, [startDate, endDate, canViewTasks])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  useEffect(() => {
    if (latestNotification) {
      setNotifications((prev) => [latestNotification, ...prev.filter((n) => n._id !== latestNotification._id)].slice(0, 5))
    }
  }, [latestNotification])

  function applyPreset(days) {
    if (!days) {
      setStartDate('')
      setEndDate('')
      return
    }
    const end = new Date()
    const start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000)
    setStartDate(start.toISOString().slice(0, 10))
    setEndDate(end.toISOString().slice(0, 10))
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-ink-700">Lead Date Range:</span>
          <button
            type="button"
            onClick={() => applyPreset(0)}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium ${!startDate && !endDate ? 'bg-brand-600 text-white' : 'bg-slate-100 text-ink-700 hover:bg-slate-200'}`}
          >
            All time
          </button>
          <button
            type="button"
            onClick={() => applyPreset(30)}
            className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-ink-700 hover:bg-slate-200"
          >
            Last 30d
          </button>
          <button
            type="button"
            onClick={() => applyPreset(90)}
            className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-ink-700 hover:bg-slate-200"
          >
            Last 90d
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="flex items-center gap-1.5 text-ink-500">
            <span>From</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-8 rounded-lg border border-line-strong bg-white px-2 text-ink-950"
            />
          </label>
          <label className="flex items-center gap-1.5 text-ink-500">
            <span>To</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-8 rounded-lg border border-line-strong bg-white px-2 text-ink-950"
            />
          </label>
        </div>
      </div>

      <DashboardPage analytics={analytics} state={state} errorMessage={errorMessage} />

      <section aria-label="Tasks and notifications overview" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {canViewTasks && (
          <article className="flex flex-col rounded-xl border border-line bg-white shadow-2xs">
            <header className="flex items-center justify-between border-b border-line px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span aria-hidden="true" className="h-4 w-1 rounded-full bg-brand-600" />
                <div>
                  <h2 className="text-[15px] font-bold text-ink-950">Tasks Overview</h2>
                  <p className="text-xs text-ink-500">Upcoming &amp; overdue follow-up tasks</p>
                </div>
              </div>
              <Link to="/tasks" className="text-xs font-semibold text-brand-700 hover:text-brand-600">
                Manage Tasks →
              </Link>
            </header>
            <div className="p-5">
              {tasks.length === 0 ? (
                <p className="text-xs text-ink-500">No follow-up tasks scheduled.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {tasks.map((task) => (
                    <li key={task._id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-ink-950">{task.title}</p>
                        <p className="mt-0.5 text-xs text-ink-500">
                          {task.companyId?.companyName || 'Lead task'} · Due {new Date(task.dueAt).toLocaleDateString()}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          task.displayStatus === 'Overdue'
                            ? 'bg-rose-100 text-rose-700'
                            : task.displayStatus === 'Completed'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {task.displayStatus}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </article>
        )}

        <article className={`flex flex-col rounded-xl border border-line bg-white shadow-2xs ${canViewTasks ? '' : 'lg:col-span-2'}`}>
          <header className="flex items-center justify-between border-b border-line px-5 py-4">
            <div className="flex items-center gap-2.5">
              <span aria-hidden="true" className="h-4 w-1 rounded-full bg-azure-600" />
              <div>
                <h2 className="text-[15px] font-bold text-ink-950">Recent Notifications</h2>
                <p className="text-xs text-ink-500">Real-time account &amp; workflow alerts</p>
              </div>
            </div>
            <Link to="/notifications" className="text-xs font-semibold text-brand-700 hover:text-brand-600">
              View All →
            </Link>
          </header>
          <div className="p-5">
            {notifications.length === 0 ? (
              <p className="text-xs text-ink-500">No notifications yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {notifications.map((notif) => (
                  <li key={notif._id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-ink-950">{notif.message}</p>
                      <p className="mt-0.5 text-[11px] text-ink-500">
                        {notif.type} · {new Date(notif.createdAt).toLocaleString()}
                      </p>
                    </div>
                    {!notif.readAt && (
                      <span className="mt-1 size-2 shrink-0 rounded-full bg-brand-600" title="Unread" />
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </article>
      </section>
    </div>
  )
}
