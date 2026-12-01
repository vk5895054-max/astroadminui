import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye } from 'lucide-react'
import api from '../services/api'
import {
  PageHeader, Input, Badge, Pagination, Th, Td, Spinner, EmptyState, ErrorState, Modal,
} from '../components/ui'
import { formatDateTime, truncate } from '../lib/utils'

const AstroConversations = () => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [viewing, setViewing] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ page, limit: 15 })
      if (search) params.set('search', search)
      const response = await api.get(`/admin/astro-conversations?${params.toString()}`)
      setData(response)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [page, search])

  useEffect(() => { load() }, [load])

  return (
    <div>
      <PageHeader title="AI Astro Q&A" subtitle="Questions asked to the Vedic astrology AI assistant" />

      <div className="mb-4 max-w-md">
        <Input
          label="Search question"
          placeholder="Search by question text…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
        />
      </div>

      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : !data || data.data.length === 0 ? (
        <EmptyState message="No Astro Q&A conversations found" />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <Th>User</Th>
                  <Th>Partner</Th>
                  <Th>Question</Th>
                  <Th>Answer</Th>
                  <Th>Sources</Th>
                  <Th>Asked</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.data.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-50">
                    <Td>
                      {item.user?._id ? (
                        <Link to={`/users/${item.user._id}`} className="font-medium text-indigo-600 hover:underline">
                          {item.user.name}
                        </Link>
                      ) : 'Unknown'}
                      <p className="text-xs text-slate-500">{item.user?.email}</p>
                    </Td>
                    <Td>
                      {item.partner?._id ? (
                        <Link to={`/users/${item.partner._id}`} className="font-medium text-slate-800 hover:text-indigo-600">
                          {item.partner.name}
                        </Link>
                      ) : '—'}
                    </Td>
                    <Td className="max-w-xs whitespace-normal">{truncate(item.question, 70)}</Td>
                    <Td className="max-w-xs whitespace-normal text-slate-500">{truncate(item.answer, 70)}</Td>
                    <Td>
                      <Badge className="bg-slate-100 text-slate-700">{item.sources?.length || 0}</Badge>
                    </Td>
                    <Td>{formatDateTime(item.createdAt)}</Td>
                    <Td className="text-right">
                      <button
                        type="button"
                        onClick={() => setViewing(item)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                        title="View full Q&A"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-200 px-4 py-3">
            <Pagination page={data.pagination.page} total={data.pagination.total} totalPages={data.pagination.totalPages} onChange={setPage} />
          </div>
        </div>
      )}

      <Modal open={!!viewing} title="Astro Q&A Detail" onClose={() => setViewing(null)} wide>
        {viewing && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-4 text-xs text-slate-500">
              <span>User: <strong className="text-slate-800">{viewing.user?.name || 'Unknown'}</strong> ({viewing.user?.email})</span>
              {viewing.partner && <span>Partner: <strong className="text-slate-800">{viewing.partner.name}</strong></span>}
              <span>Asked: {formatDateTime(viewing.createdAt)}</span>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Question</p>
              <p className="whitespace-pre-wrap text-sm text-slate-900">{viewing.question}</p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">AI Answer</p>
              <p className="whitespace-pre-wrap text-sm text-slate-800">{viewing.answer}</p>
            </div>
            {viewing.sources?.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Sources ({viewing.sources.length})</p>
                <div className="space-y-2">
                  {viewing.sources.map((src, i) => (
                    <div key={i} className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-xs text-slate-600">
                      {typeof src === 'string' ? src : (
                        <>
                          {src.title && <p className="font-semibold text-slate-800">{src.title}</p>}
                          {src.source && <p className="text-slate-500">{src.source}</p>}
                          {src.excerpt && <p className="mt-1">{src.excerpt}</p>}
                          {!src.title && !src.source && !src.excerpt && <pre className="overflow-x-auto">{JSON.stringify(src, null, 2)}</pre>}
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}

export default AstroConversations
