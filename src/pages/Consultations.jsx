import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink } from 'lucide-react'
import api from '../services/api'
import {
  PageHeader, Select, Badge, Pagination, Th, Td, Spinner, EmptyState, ErrorState,
} from '../components/ui'
import { formatDateTime, formatDuration, titleCase } from '../lib/utils'
import { MATCH_STATUS, CONSULTATION_PAYMENT_STATUS } from '../lib/constants'

const resolveParticipants = (item) => {
  const clientId = String(item.consultation?.client || '')
  const userAId = String(item.userA?._id || '')
  if (clientId && clientId === userAId) {
    return { client: item.userA, astrologer: item.userB }
  }
  if (clientId && clientId === String(item.userB?._id || '')) {
    return { client: item.userB, astrologer: item.userA }
  }
  return { client: item.userA, astrologer: item.userB }
}

const Consultations = () => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ page, limit: 15 })
      if (status) params.set('status', status)
      const response = await api.get(`/admin/consultations?${params.toString()}`)
      setData(response)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [page, status])

  useEffect(() => { load() }, [load])

  return (
    <div>
      <PageHeader title="Consultations" subtitle="Paid and free consultation sessions with astrologers" />

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Select label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}>
          <option value="">All</option>
          <option value="accepted">Accepted</option>
          <option value="active">Active</option>
          <option value="ended">Ended</option>
          <option value="pending">Pending</option>
          <option value="rejected">Rejected</option>
        </Select>
      </div>

      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : !data || data.data.length === 0 ? (
        <EmptyState message="No consultations found" />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <Th>Client</Th>
                  <Th>Astrologer</Th>
                  <Th>Channel & Rate</Th>
                  <Th>Duration</Th>
                  <Th>Amount</Th>
                  <Th>Payment</Th>
                  <Th>Status</Th>
                  <Th>Updated</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.data.map((item) => {
                  const { client, astrologer } = resolveParticipants(item)
                  const c = item.consultation || {}
                  return (
                    <tr key={item._id} className="hover:bg-slate-50">
                      <Td>
                        {client?._id ? (
                          <Link to={`/users/${client._id}`} className="font-medium text-indigo-600 hover:underline">
                            {client.name || 'Unknown'}
                          </Link>
                        ) : 'Unknown'}
                        <p className="text-xs text-slate-500">{client?.email}</p>
                      </Td>
                      <Td>
                        {astrologer?._id ? (
                          <Link to={`/users/${astrologer._id}`} className="font-medium text-slate-900 hover:text-indigo-600">
                            {astrologer.name || 'Unknown'}
                          </Link>
                        ) : 'Unknown'}
                        <p className="text-xs text-slate-500">{astrologer?.email}</p>
                      </Td>
                      <Td>
                        <span className="font-medium">{titleCase(c.channel)}</span>
                        <span className="text-xs text-slate-500"> • ₹{c.ratePerMin ?? 0}/min</span>
                      </Td>
                      <Td>
                        <p>{formatDuration(c.durationSec)}</p>
                        {c.freeSecGranted > 0 && (
                          <p className="text-xs text-slate-500">{formatDuration(c.freeSecGranted)} free</p>
                        )}
                      </Td>
                      <Td className="font-semibold">₹{c.amount ?? 0}</Td>
                      <Td>
                        <Badge className={CONSULTATION_PAYMENT_STATUS[c.paymentStatus]?.className || 'bg-slate-100 text-slate-700'}>
                          {c.paymentStatus || 'pending'}
                        </Badge>
                      </Td>
                      <Td>
                        <Badge className={MATCH_STATUS[item.status]?.className || 'bg-slate-100 text-slate-700'}>
                          {item.status}
                        </Badge>
                        {c.endedReason && <p className="mt-0.5 text-[11px] text-slate-400">{titleCase(c.endedReason)}</p>}
                      </Td>
                      <Td>{formatDateTime(item.updatedAt)}</Td>
                      <Td className="text-right">
                        <Link
                          to={`/matches/${item._id}`}
                          className="inline-flex rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                          title="View session & messages"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Link>
                      </Td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-200 px-4 py-3">
            <Pagination page={data.pagination.page} total={data.pagination.total} totalPages={data.pagination.totalPages} onChange={setPage} />
          </div>
        </div>
      )}
    </div>
  )
}

export default Consultations
