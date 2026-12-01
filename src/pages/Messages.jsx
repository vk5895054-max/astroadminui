import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink, Trash2 } from 'lucide-react'
import api, { resolveAssetUrl } from '../services/api'
import {
  PageHeader, Input, Select, Badge, Pagination, Th, Td, Spinner, EmptyState, ErrorState, Modal, Button, ErrorBanner,
} from '../components/ui'
import { formatDateTime, truncate, titleCase } from '../lib/utils'
import { MATCH_STATUS, MESSAGE_TYPES } from '../lib/constants'

const Messages = () => {
  const [tab, setTab] = useState('conversations')
  const [conversations, setConversations] = useState(null)
  const [messages, setMessages] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [page, setPage] = useState(1)
  const [type, setType] = useState('')
  const [mediaType, setMediaType] = useState('')
  const [search, setSearch] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ page, limit: 15 })
      if (tab === 'conversations') {
        setConversations(await api.get(`/admin/conversations?${params.toString()}`))
      } else {
        if (type) params.set('type', type)
        if (mediaType) params.set('mediaType', mediaType)
        if (search) params.set('search', search)
        setMessages(await api.get(`/admin/messages?${params.toString()}`))
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [tab, page, type, mediaType, search])

  useEffect(() => { load() }, [load])

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    setActionError('')
    try {
      await api.delete(`/admin/messages/${deleteTarget._id}`)
      setDeleteTarget(null)
      load()
    } catch (err) {
      setActionError(err.message)
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <PageHeader title="Messages & Conversations" subtitle="Monitor chat conversations and moderate messages" />

      <ErrorBanner message={actionError} onDismiss={() => setActionError('')} />

      <div className="mb-4 flex gap-2">
        {[
          ['conversations', 'Conversations'],
          ['messages', 'All Messages'],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => { setTab(key); setPage(1) }}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${tab === key ? 'bg-indigo-600 text-white' : 'border border-slate-300 text-slate-700 hover:bg-slate-50'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'messages' && (
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <Input
              label="Search text"
              placeholder="Search message text…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            />
          </div>
          <Select label="Type" value={type} onChange={(e) => { setType(e.target.value); setPage(1) }}>
            <option value="">All</option>
            <option value="text">Text</option>
            <option value="sticker">Sticker</option>
            <option value="media">Media</option>
          </Select>
          <Select label="Media type" value={mediaType} onChange={(e) => { setMediaType(e.target.value); setPage(1) }}>
            <option value="">All</option>
            <option value="image">Image</option>
            <option value="video">Video</option>
          </Select>
        </div>
      )}

      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : tab === 'conversations' ? (
        !conversations?.data?.length ? (
          <EmptyState message="No conversations found" />
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-slate-200 bg-slate-50">
                  <tr>
                    <Th>Participants</Th>
                    <Th>Type</Th>
                    <Th>Status</Th>
                    <Th>Messages</Th>
                    <Th>Media</Th>
                    <Th>Last Message</Th>
                    <Th className="text-right">Actions</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {conversations.data.map((conv, idx) => (
                    <tr key={conv.match?._id || idx} className="hover:bg-slate-50">
                      <Td>
                        {conv.match ? (
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-slate-900">{conv.match.userA?.name || 'Unknown'}</span>
                            <span className="text-slate-400">×</span>
                            <span className="font-medium text-slate-900">{conv.match.userB?.name || 'Unknown'}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400">Deleted match</span>
                        )}
                      </Td>
                      <Td>
                        <Badge className={conv.match?.matchType === 'consultation' ? 'bg-violet-100 text-violet-700' : 'bg-slate-100 text-slate-700'}>
                          {titleCase(conv.match?.matchType || 'matchmaking')}
                        </Badge>
                      </Td>
                      <Td>
                        {conv.match?.status ? (
                          <Badge className={MATCH_STATUS[conv.match.status]?.className || 'bg-slate-100 text-slate-700'}>
                            {conv.match.status}
                          </Badge>
                        ) : '—'}
                      </Td>
                      <Td>{conv.messageCount}</Td>
                      <Td>{conv.mediaCount}</Td>
                      <Td>{formatDateTime(conv.lastMessageAt)}</Td>
                      <Td className="text-right">
                        {conv.match?._id && (
                          <Link
                            to={`/matches/${conv.match._id}`}
                            className="inline-flex rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                            title="View conversation"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Link>
                        )}
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-slate-200 px-4 py-3">
              <Pagination
                page={conversations.pagination.page}
                total={conversations.pagination.total}
                totalPages={conversations.pagination.totalPages}
                onChange={setPage}
              />
            </div>
          </div>
        )
      ) : !messages?.data?.length ? (
        <EmptyState message="No messages found" />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <Th>Sender</Th>
                  <Th>Recipient</Th>
                  <Th>Type</Th>
                  <Th>Content</Th>
                  <Th>Sent</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {messages.data.map((msg) => (
                  <tr key={msg._id} className="hover:bg-slate-50">
                    <Td>
                      {msg.sender?._id ? (
                        <Link to={`/users/${msg.sender._id}`} className="font-medium text-indigo-600 hover:underline">
                          {msg.sender.name}
                        </Link>
                      ) : 'Unknown'}
                    </Td>
                    <Td>
                      {msg.recipient?._id ? (
                        <Link to={`/users/${msg.recipient._id}`} className="font-medium text-slate-800 hover:text-indigo-600">
                          {msg.recipient.name}
                        </Link>
                      ) : 'Unknown'}
                    </Td>
                    <Td>
                      <Badge className={MESSAGE_TYPES[msg.type]?.className || 'bg-slate-100 text-slate-700'}>
                        {msg.type}{msg.mediaType ? ` (${msg.mediaType})` : ''}
                      </Badge>
                    </Td>
                    <Td className="max-w-xs whitespace-normal">
                      {msg.text ? <p className="text-sm text-slate-800">{truncate(msg.text, 80)}</p> : null}
                      {msg.mediaUrl ? (
                        <a href={resolveAssetUrl(msg.mediaUrl)} target="_blank" rel="noreferrer" className="text-xs font-medium text-indigo-600 hover:underline">
                          Open media
                        </a>
                      ) : null}
                      {!msg.text && !msg.mediaUrl && '—'}
                    </Td>
                    <Td>{formatDateTime(msg.createdAt)}</Td>
                    <Td className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {msg.match?._id && (
                          <Link
                            to={`/matches/${msg.match._id}`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                            title="Open thread"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(msg)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete message"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-200 px-4 py-3">
            <Pagination
              page={messages.pagination.page}
              total={messages.pagination.total}
              totalPages={messages.pagination.totalPages}
              onChange={setPage}
            />
          </div>
        </div>
      )}

      <Modal open={!!deleteTarget} title="Delete message" onClose={() => setDeleteTarget(null)}>
        <p className="text-sm text-slate-600">
          Are you sure you want to permanently delete this message from <span className="font-semibold text-slate-900">{deleteTarget?.sender?.name}</span>?
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" disabled={deleting} onClick={confirmDelete}>
            {deleting ? 'Deleting…' : 'Delete'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}

export default Messages
