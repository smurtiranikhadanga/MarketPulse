import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { analyticsApi, notificationsApi, tasksApi } from '../api/services.js'
import { getApiErrorMessage } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useSocket } from '../context/SocketContext.jsx'
import { DashboardPage } from './DashboardPage.jsx'

export function ConnectedDashboardPage() {
  const { user } = useAuth()
  const { latestNotification } = useSocket()
  const [rangeDays, setRangeDays] = useState('30')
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
      if (rangeDays !== 'all') {
        const days = Number(rangeDays)
        const end = new Date()
        const start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000)
        params.startDate = start.toISOString()
        params.endDate = end.toISOString()
      }

      const [analyticsRes, tasksRes, notifRes] = await Promise.allSettled([
        analyticsApi.getDashboard(params),
        canViewTasks ? tasksApi.list({ limit: 5 }) : Promise.resolve(null),
        notificationsApi.list({ limit: 5 }),
      ])

      if (analyticsRes.status === 'fulfilled') {
        setAnalytics(analyticsRes.value ?? {})
        setState('success')
      } else {
        setState('error')
        setErrorMessage(getApiErrorMessage(analyticsRes.reason, 'Failed to load dashboard analytics.'))
      }

      if (tasksRes.status === 'fulfilled' && tasksRes.value) {
        setTasks(tasksRes.value?.data?.tasks ?? [])
      }
      if (notifRes.status === 'fulfilled' && notifRes.value) {
        setNotifications(notifRes.value?.data?.notifications ?? [])
      }
    } catch (err) {
      setState('error')
      setErrorMessage(getApiErrorMessage(err, 'Failed to load dashboard analytics.'))
    }
  }, [rangeDays, canViewTasks])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  useEffect(() => {
    if (latestNotification) {
      setNotifications((prev) => [latestNotification, ...prev.filter((n) => n._id !== latestNotification._id)].slice(0, 5))
    }
  }, [latestNotification])

  const firstName = (user?.name || 'there').trim().split(/\s+/)[0]
  const m = analytics.metrics ?? {}

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-950 sm:text-[26px]">
            Welcome back, {firstName}!
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            Here&apos;s what&apos;s happening with your sales intelligence today.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <label className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink-700 shadow-2xs">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-4 text-ink-500">
              <rect x="3" y="4" width="18" height="17" rx="2" />
              <path d="M16 2v4M8 2v4M3 10h18" />
            </svg>
            <select
              aria-label="Date range"
              value={rangeDays}
              onChange={(e) => setRangeDays(e.target.value)}
              className="bg-transparent font-semibold text-ink-950 focus:outline-none"
            >
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
              <option value="all">All time</option>
            </select>
          </label>
        </div>
      </header>

      <DashboardPage
        analytics={analytics}
        state={state}
        errorMessage={errorMessage}
        userRole={user?.role}
      />

      {state === 'success' && (
        <section aria-label="Additional pipeline metrics" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="mp-card p-4">
            <p className="text-xs font-medium text-ink-500">Active Campaigns</p>
            <p className="mt-1 text-xl font-bold text-ink-950">{m.activeCampaigns?.value ?? 0}</p>
          </div>
          <div className="mp-card p-4">
            <p className="text-xs font-medium text-ink-500">Converted Leads</p>
            <p className="mt-1 text-xl font-bold text-emerald-600">{m.convertedLeads?.value ?? 0}</p>
          </div>
          <div className="mp-card p-4">
            <p className="text-xs font-medium text-ink-500">Conversion Rate</p>
            <p className="mt-1 text-xl font-bold text-brand-600">{m.conversionRate?.value ?? 0}%</p>
          </div>
          <div className="mp-card p-4">
            <p className="text-xs font-medium text-ink-500">Revenue Pipeline</p>
            <p className="mt-1 text-xl font-bold text-ink-950">
              {user?.role === 'Marketing Manager' ? 'Restricted' : `$${Number(m.revenuePipeline?.value ?? 0).toLocaleString()}`}
            </p>
          </div>
        </section>
      )}

      <section aria-label="Tasks and notifications overview" className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {canViewTasks && (
          <article className="mp-card flex flex-col">
            <header className="flex items-center justify-between border-b border-line px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span aria-hidden="true" className="h-4 w-1 rounded-full bg-brand-600" />
                <div>
                  <h2 className="text-[15px] font-bold text-ink-950">Tasks Overview</h2>
                  <p className="text-xs text-ink-500">Upcoming &amp; derived overdue follow-ups</p>
                </div>
              </div>
              <Link to="/tasks" className="text-xs font-semibold text-brand-600 hover:text-brand-700">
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
                            ? 'bg-rose-100 text-rose-600'
                            : task.displayStatus === 'Completed'
                              ? 'bg-emerald-100 text-emerald-600'
                              : 'bg-amber-100 text-amber-600'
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

        <article className={`mp-card flex flex-col ${canViewTasks ? '' : 'lg:col-span-2'}`}>
          <header className="flex items-center justify-between border-b border-line px-5 py-4">
            <div className="flex items-center gap-2.5">
              <span aria-hidden="true" className="h-4 w-1 rounded-full bg-azure-600" />
              <div>
                <h2 className="text-[15px] font-bold text-ink-950">Recent Notifications</h2>
                <p className="text-xs text-ink-500">Real-time account &amp; workflow alerts</p>
              </div>
            </div>
            <Link to="/notifications" className="text-xs font-semibold text-brand-600 hover:text-brand-700">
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
