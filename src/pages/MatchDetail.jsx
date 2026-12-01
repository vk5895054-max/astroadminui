import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Trash2, MessageSquare } from 'lucide-react'
import { useFetch } from '../hooks/useFetch'
import { PageHeader, Spinner, ErrorState, Badge, EmptyState, ErrorBanner, Modal, Button } from '../components/ui'
import { formatDateTime, formatDuration, titleCase } from '../lib/utils'
import { MATCH_STATUS, MESSAGE_TYPES, CONSULTATION_PAYMENT_STATUS } from '../lib/constants'
import api, { resolveAssetUrl } from '../services/api'

const MatchDetail = () => {
  const { matchId } = useParams()
  const { data, loading, error, reload } = useFetch(`/admin/matches/${matchId}`)
  const [updating, setUpdating] = useState(false)
  const [actionError, setActionError] = useState('')
  const [deleteMsg, setDeleteMsg] = useState(null)
  const [deletingMsg, setDeletingMsg] = useState(false)

  if (loading) return <Spinner />
  if (error) return <ErrorState message={error} onRetry={reload} />

  const match = data?.data
  if (!match) return <EmptyState message="Match not found" />

  const setStatus = async (status) => {
    setUpdating(true)
    setActionError('')
    try {
      await api.patch(`/admin/matches/${matchId}/status`, { status })
      reload()
    } catch (err) {
      setActionError(err.message)
    } finally {
      setUpdating(false)
    }
  }

  const confirmDeleteMessage = async () => {
    if (!deleteMsg) return
    setDeletingMsg(true)
    setActionError('')
    try {
      await api.delete(`/admin/messages/${deleteMsg._id}`)
      setDeleteMsg(null)
      reload()
    } catch (err) {
      setActionError(err.message)
      setDeleteMsg(null)
    } finally {
      setDeletingMsg(false)
    }
  }

  const categories = [
    ['personality', 'Personality'],
    ['emotional', 'Emotional'],
    ['communication', 'Communication'],
    ['trustAndCommitment', 'Trust & Commitment'],
    ['maturity', 'Maturity'],
    ['understanding', 'Understanding'],
    ['lifestyle', 'Lifestyle'],
    ['familyValues', 'Family Values'],
    ['careerAndFinance', 'Career & Finance'],
    ['relationshipExpectations', 'Relationship Expectations'],
    ['longTermPotential', 'Long Term Potential'],
  ].filter(([key]) => match[key])

  return (
    <div>
      <Link to="/matches" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700">
        <ArrowLeft className="h-4 w-4" /> Back to matches
      </Link>
      <PageHeader
        title={match.matchType === 'consultation' ? 'Consultation Detail' : 'Match Detail'}
        subtitle={`${titleCase(match.matchType || 'matchmaking')} #${matchId.slice(-6)}`}
      />

      <ErrorBanner message={actionError} onDismiss={() => setActionError('')} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-3">
            <h2 className="text-sm font-semibold text-slate-900">Overview</h2>
          </div>
          <div className="space-y-4 px-5 py-4">
            <div className="flex items-center justify-between gap-2">
              <Link to={`/users/${match.userA?._id}`} className="font-medium text-indigo-600 hover:underline">
                {match.userA?.name || 'Unknown'}
              </Link>
              <span className="text-slate-400">×</span>
              <Link to={`/users/${match.userB?._id}`} className="font-medium text-indigo-600 hover:underline">
                {match.userB?.name || 'Unknown'}
              </Link>
            </div>
            {match.matchType === 'consultation' && match.consultation ? (
              <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                <div className="flex justify-between"><span className="text-slate-500">Channel</span><span className="font-medium">{titleCase(match.consultation.channel)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Rate</span><span className="font-medium">₹{match.consultation.ratePerMin || 0}/min</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Duration</span><span className="font-medium">{formatDuration(match.consultation.durationSec)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Free granted</span><span className="font-medium">{formatDuration(match.consultation.freeSecGranted)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Billed amount</span><span className="font-semibold">₹{match.consultation.amount || 0}</span></div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Payment</span>
                  <Badge className={CONSULTATION_PAYMENT_STATUS[match.consultation.paymentStatus]?.className || 'bg-slate-100 text-slate-700'}>
                    {match.consultation.paymentStatus}
                  </Badge>
                </div>
                {match.consultation.endedReason && (
                  <div className="flex justify-between"><span className="text-slate-500">Ended reason</span><span className="font-medium">{titleCase(match.consultation.endedReason)}</span></div>
                )}
              </div>
            ) : (
              <div className="text-center">
                <p className="text-4xl font-bold text-indigo-600">{Math.round(match.score || 0)}%</p>
                <p className="mt-1 text-sm text-slate-500">{match.overallLabel}</p>
              </div>
            )}
            <div className="flex justify-center">
              <Badge className={MATCH_STATUS[match.status]?.className || 'bg-slate-100 text-slate-700'}>{match.status}</Badge>
            </div>
            <p className="text-xs text-slate-500">Updated {formatDateTime(match.updatedAt)}</p>
            {match.status !== 'pending' && (
              <button
                type="button"
                disabled={updating}
                onClick={() => setStatus('pending')}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Reset to pending
              </button>
            )}
            {match.status !== 'accepted' && (
              <button
                type="button"
                disabled={updating}
                onClick={() => setStatus('accepted')}
                className="w-full rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                Accept match
              </button>
            )}
            {match.status !== 'rejected' && (
              <button
                type="button"
                disabled={updating}
                onClick={() => setStatus('rejected')}
                className="w-full rounded-lg bg-rose-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
              >
                Reject match
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-5">
          {categories.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-5 py-3">
                <h2 className="text-sm font-semibold text-slate-900">Compatibility Breakdown</h2>
              </div>
              <div className="px-5 py-4 space-y-4">
                {match.overallConclusion && (
                  <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{match.overallConclusion}</p>
                )}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {categories.map(([key, label]) => {
                    const category = match[key]
                    return (
                      <div key={key} className="rounded-lg border border-slate-200 p-3">
                        <div className="mb-1 flex items-center justify-between">
                          <p className="text-sm font-medium text-slate-700">{label}</p>
                          <Badge className={category?.level === 'High' ? 'bg-emerald-100 text-emerald-700' : category?.level === 'Medium' ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700'}>
                            {category?.level}
                          </Badge>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-indigo-500"
                            style={{ width: `${Math.round((category?.score || 0) * 100)}%` }}
                          />
                        </div>
                        <p className="mt-1.5 text-xs text-slate-500">{category?.description}</p>
                      </div>
                    )
                  })}
                </div>
                {match.astrology && (
                  <div className="rounded-lg border border-violet-200 bg-violet-50 p-3">
                    <p className="text-sm font-semibold text-violet-700">Astrology: {match.astrology.level} ({Math.round((match.astrology.score || 0) * 100)}%)</p>
                    <p className="mt-1 text-xs text-violet-600">{match.astrology.description}</p>
                  </div>
                )}
                {match.vedic?.available && match.vedic?.gunaMilan && (
                  <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-3">
                    <p className="text-sm font-semibold text-indigo-800">
                      Vedic Guna Milan: {match.vedic.gunaMilan.totalPoints ?? match.vedic.gunaMilan.total ?? '—'} / 36
                    </p>
                    {match.vedic.gunaMilan.verdict && (
                      <p className="mt-1 text-xs text-indigo-700">{match.vedic.gunaMilan.verdict}</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <MessageSquare className="h-4 w-4 text-indigo-600" />
                Messages ({match.messages?.length || 0})
              </h2>
            </div>
            <div className="px-5 py-4">
              {!match.messages || match.messages.length === 0 ? (
                <EmptyState message="No messages in this conversation" />
              ) : (
                <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
                  {match.messages.map((msg) => (
                    <div key={msg._id} className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 p-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-semibold text-slate-800">{msg.sender?.name || 'Unknown'}</span>
                          <span>→</span>
                          <span>{msg.recipient?.name || 'Unknown'}</span>
                          <Badge className={MESSAGE_TYPES[msg.type]?.className || 'bg-slate-100 text-slate-700'}>{msg.type}</Badge>
                          <span>{formatDateTime(msg.createdAt)}</span>
                          {msg.deletedForAll && <Badge className="bg-rose-100 text-rose-700">Deleted</Badge>}
                        </div>
                        {msg.text && <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-800">{msg.text}</p>}
                        {msg.mediaUrl && (
                          <a href={resolveAssetUrl(msg.mediaUrl)} target="_blank" rel="noreferrer" className="mt-1.5 inline-block text-xs font-medium text-indigo-600 hover:underline">
                            View {msg.mediaType || 'media'} attachment
                          </a>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setDeleteMsg(msg)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete message"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <Modal open={!!deleteMsg} title="Delete message" onClose={() => setDeleteMsg(null)}>
        <p className="text-sm text-slate-600">
          Are you sure you want to permanently delete this message from <span className="font-semibold text-slate-900">{deleteMsg?.sender?.name}</span>?
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleteMsg(null)}>Cancel</Button>
          <Button variant="danger" disabled={deletingMsg} onClick={confirmDeleteMessage}>
            {deletingMsg ? 'Deleting…' : 'Delete'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}

export default MatchDetail