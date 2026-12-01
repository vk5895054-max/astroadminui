import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Users,
  UserPlus,
  FileText,
  Heart,
  HeartHandshake,
  CalendarDays,
  MessageSquare,
  Bot,
  Star,
  PhoneCall,
  Activity,
} from 'lucide-react'
import { useFetch } from '../hooks/useFetch'
import api from '../services/api'
import { PageHeader, StatCard, Spinner, ErrorState, Badge, Button } from '../components/ui'
import { formatNumber } from '../lib/utils'

const Dashboard = () => {
  const { data, loading, error, reload } = useFetch('/admin/stats')
  const { data: healthData } = useFetch('/health')
  const [aiHealth, setAiHealth] = useState(null)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState('')

  const checkAiHealth = async () => {
    setAiLoading(true)
    setAiError('')
    try {
      const res = await api.get('/health/ai')
      setAiHealth(res)
    } catch (err) {
      setAiError(err.message)
    } finally {
      setAiLoading(false)
    }
  }

  if (loading) return <Spinner className="h-10 w-10" />
  if (error) return <ErrorState message={error} onRetry={reload} />

  const stats = data?.data || {}
  const maxDay = Math.max(
    1,
    ...(stats.last7Days || []).flatMap((day) => [day.registrations || 0, day.messages || 0])
  )

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Overview of your astrology matchmaking platform"
        actions={
          <div className="flex items-center gap-2">
            {healthData?.success && (
              <Badge className="bg-emerald-100 text-emerald-700">API Online</Badge>
            )}
            <Button variant="outline" onClick={reload}>Refresh</Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/users" className="block transition-transform hover:-translate-y-0.5">
          <StatCard icon={Users} label="Total Users" value={formatNumber(stats.totalUsers)} sublabel={`${formatNumber(stats.activeUsers)} active`} tone="indigo" />
        </Link>
        <Link to="/users" className="block transition-transform hover:-translate-y-0.5">
          <StatCard icon={UserPlus} label="New Users (7d)" value={formatNumber(stats.newUsersWeek)} sublabel={`${formatNumber(stats.newUsersToday)} today`} tone="emerald" />
        </Link>
        <Link to="/profiles" className="block transition-transform hover:-translate-y-0.5">
          <StatCard icon={FileText} label="Completed Profiles" value={formatNumber(stats.completedProfiles)} tone="sky" />
        </Link>
        <Link to="/matches" className="block transition-transform hover:-translate-y-0.5">
          <StatCard icon={Heart} label="Total Matches" value={formatNumber(stats.totalMatches)} sublabel={`${formatNumber(stats.pendingMatches)} pending`} tone="rose" />
        </Link>
        <Link to="/matches?status=accepted" className="block transition-transform hover:-translate-y-0.5">
          <StatCard icon={HeartHandshake} label="Accepted Matches" value={formatNumber(stats.acceptedMatches)} tone="emerald" />
        </Link>
        <Link to="/messages" className="block transition-transform hover:-translate-y-0.5">
          <StatCard icon={MessageSquare} label="Messages" value={formatNumber(stats.totalMessages)} sublabel={`${formatNumber(stats.totalChats)} chats • ${formatNumber(stats.mediaMessages)} media`} tone="sky" />
        </Link>
        <Link to="/astro-conversations" className="block transition-transform hover:-translate-y-0.5">
          <StatCard icon={Bot} label="AI Astro Q&A" value={formatNumber(stats.astroConversations)} sublabel="Conversations logged" tone="violet" />
        </Link>
        <Link to="/astrologers" className="block transition-transform hover:-translate-y-0.5">
          <StatCard icon={Star} label="Astrologers" value={formatNumber(stats.totalAstrologers)} sublabel={`${formatNumber(stats.onlineAstrologers)} online`} tone="amber" />
        </Link>
        <Link to="/consultations" className="block transition-transform hover:-translate-y-0.5">
          <StatCard icon={PhoneCall} label="Consultations" value={formatNumber(stats.totalConsultations)} sublabel={`₹${formatNumber(stats.consultationRevenue)} revenue`} tone="indigo" />
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-900">
            <CalendarDays className="h-4 w-4 text-indigo-600" />
            Activity — Last 7 Days
          </h2>
          {stats.last7Days && stats.last7Days.length > 0 ? (
            <div className="flex items-end gap-4 overflow-x-auto pb-2">
              {stats.last7Days.map((day) => (
                <div key={day.date} className="flex min-w-[76px] flex-1 flex-col items-center gap-1">
                  <div className="flex h-40 items-end gap-1.5">
                    <div
                      className="w-4 rounded-t bg-indigo-500"
                      style={{ height: `${Math.max(4, ((day.registrations || 0) / maxDay) * 100)}%` }}
                      title={`${day.registrations || 0} registrations`}
                    />
                    <div
                      className="w-4 rounded-t bg-sky-400"
                      style={{ height: `${Math.max(4, ((day.messages || 0) / maxDay) * 100)}%` }}
                      title={`${day.messages || 0} messages`}
                    />
                  </div>
                  <p className="text-xs font-medium text-slate-600">{day.date.slice(5)}</p>
                  <p className="text-[11px] text-slate-400">{day.registrations || 0}u · {day.messages || 0}m</p>
                </div>
              ))}
            </div>
          ) : null}
          <div className="mt-3 flex gap-4 text-xs text-slate-500">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-indigo-500" /> Registrations</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-sky-400" /> Messages</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <Activity className="h-4 w-4 text-indigo-600" />
              AI Provider Health
            </h2>
            <Button variant="outline" disabled={aiLoading} onClick={checkAiHealth}>
              {aiLoading ? 'Checking…' : 'Check'}
            </Button>
          </div>
          {aiError && <p className="mb-2 text-xs text-rose-600">{aiError}</p>}
          {aiHealth ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Overall status</span>
                <Badge className={aiHealth.status === 'healthy' ? 'bg-emerald-100 text-emerald-700' : aiHealth.status === 'degraded' ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700'}>
                  {aiHealth.status} ({aiHealth.summary?.healthy}/{aiHealth.summary?.total})
                </Badge>
              </div>
              <div className="space-y-2">
                {(aiHealth.providers || []).map((p) => (
                  <div key={p.provider} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs">
                    <div>
                      <p className="font-medium text-slate-800">{p.provider}</p>
                      {p.model && <p className="text-slate-400">{p.model}</p>}
                    </div>
                    <Badge className={p.healthy ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}>
                      {p.healthy ? 'Healthy' : 'Down'}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Click Check to probe configured LLM providers for Astro Q&A and Kundli AI.</p>
          )}
        </div>
      </div>
    </div>
  )
}

export default Dashboard