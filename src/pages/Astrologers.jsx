import { useCallback, useEffect, useState } from 'react'
import { Eye, Trash2 } from 'lucide-react'
import api, { resolveAssetUrl } from '../services/api'
import {
  PageHeader, Button, Input, Select, Badge, Pagination, Th, Td, Spinner, EmptyState, ErrorState, Modal, ErrorBanner,
} from '../components/ui'
import { formatDateTime } from '../lib/utils'

const emptyForm = {
  name: '', email: '', password: '', gender: 'other',
  displayName: '', photo: '', bio: '', expertise: '', languages: '',
  experienceYears: 0, rateChatPerMin: 20, rateCallPerMin: 30,
  freeMinutesEnabled: true, freeMinutesLimitMin: 10, isVerified: true, isOnline: false,
}

const Astrologers = () => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [online, setOnline] = useState('')
  const [verified, setVerified] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [viewing, setViewing] = useState(null)
  const [reviews, setReviews] = useState([])
  const [reviewsLoading, setReviewsLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ page, limit: 15 })
      if (search) params.set('search', search)
      if (online) params.set('online', online)
      if (verified) params.set('verified', verified)
      const response = await api.get(`/admin/astrologers?${params.toString()}`)
      setData(response)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [page, search, online, verified])

  useEffect(() => { load() }, [load])

  const set = (key) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value
    setForm((f) => ({ ...f, [key]: value }))
  }

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setFormError('')
    setShowForm(true)
  }

  const openEdit = (profile) => {
    setEditing(profile)
    setFormError('')
    setForm({
      ...emptyForm,
      displayName: profile.displayName || '',
      photo: profile.photo || '',
      bio: profile.bio || '',
      expertise: (profile.expertise || []).join(', '),
      languages: (profile.languages || []).join(', '),
      experienceYears: profile.experienceYears || 0,
      rateChatPerMin: profile.rateChatPerMin ?? 20,
      rateCallPerMin: profile.rateCallPerMin ?? 30,
      freeMinutesEnabled: profile.freeMinutesEnabled ?? true,
      freeMinutesLimitMin: profile.freeMinutesLimitMin ?? 10,
      isVerified: Boolean(profile.isVerified),
      isOnline: Boolean(profile.isOnline),
    })
    setShowForm(true)
  }

  const submit = async () => {
    setFormError('')
    if (!editing && (!form.name.trim() || !form.email.trim() || form.password.length < 6)) {
      setFormError('Name, valid email, and password (min 6 characters) are required.')
      return
    }
    setSaving(true)
    try {
      const profilePayload = {
        displayName: form.displayName.trim() || form.name.trim(),
        photo: form.photo.trim() || null,
        bio: form.bio,
        expertise: form.expertise.split(',').map((s) => s.trim()).filter(Boolean),
        languages: form.languages.split(',').map((s) => s.trim()).filter(Boolean),
        experienceYears: Number(form.experienceYears) || 0,
        rateChatPerMin: Number(form.rateChatPerMin) || 0,
        rateCallPerMin: Number(form.rateCallPerMin) || 0,
        freeMinutesEnabled: Boolean(form.freeMinutesEnabled),
        freeMinutesLimitMin: Number(form.freeMinutesLimitMin) || 0,
        isVerified: Boolean(form.isVerified),
      }
      if (editing) {
        await api.patch(`/admin/astrologers/${editing.user?._id || editing.user}`, {
          ...profilePayload,
          isOnline: Boolean(form.isOnline),
        })
      } else {
        await api.post('/admin/astrologers', {
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          gender: form.gender,
          profile: profilePayload,
        })
      }
      setShowForm(false)
      setEditing(null)
      setForm(emptyForm)
      load()
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (profile) => {
    setActionError('')
    try {
      const userId = profile.user?._id || profile.user
      await api.patch(`/admin/users/${userId}/status`, { isActive: !profile.user?.isActive })
      load()
    } catch (err) {
      setActionError(err.message)
    }
  }

  const toggleOnline = async (profile) => {
    setActionError('')
    try {
      const userId = profile.user?._id || profile.user
      await api.patch(`/admin/astrologers/${userId}`, { isOnline: !profile.isOnline })
      load()
    } catch (err) {
      setActionError(err.message)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    setActionError('')
    try {
      const userId = deleteTarget.user?._id || deleteTarget.user
      await api.delete(`/admin/users/${userId}`)
      setDeleteTarget(null)
      load()
    } catch (err) {
      setActionError(err.message)
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  const openView = async (profile) => {
    setViewing(profile)
    setReviews([])
    setReviewsLoading(true)
    try {
      const userId = profile.user?._id || profile.user
      const res = await api.get(`/astrologers/${userId}/reviews?limit=20`)
      setReviews(res.data || [])
    } catch {
      setReviews([])
    } finally {
      setReviewsLoading(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Astrologers"
        subtitle="Add astrologers, manage rates, online availability, verification and free minutes"
        actions={<Button onClick={openCreate}>Add astrologer</Button>}
      />

      <ErrorBanner message={actionError} onDismiss={() => setActionError('')} />

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div className="min-w-[220px] flex-1">
          <Input label="Search" placeholder="Name or email…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
        </div>
        <Select label="Online" value={online} onChange={(e) => { setOnline(e.target.value); setPage(1) }}>
          <option value="">All</option>
          <option value="true">Online</option>
          <option value="false">Offline</option>
        </Select>
        <Select label="Verification" value={verified} onChange={(e) => { setVerified(e.target.value); setPage(1) }}>
          <option value="">All</option>
          <option value="true">Verified</option>
          <option value="false">Unverified</option>
        </Select>
      </div>

      {loading ? <Spinner /> : error ? <ErrorState message={error} onRetry={load} /> : !data || data.data.length === 0 ? <EmptyState message="No astrologers found" /> : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <Th>Astrologer</Th>
                  <Th>Rates (chat/call)</Th>
                  <Th>Free trial</Th>
                  <Th>Rating</Th>
                  <Th>Status</Th>
                  <Th>Sessions</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.data.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50">
                    <Td>
                      <div className="flex items-center gap-3">
                        {p.photo ? (
                          <img src={resolveAssetUrl(p.photo)} alt={p.displayName} className="h-9 w-9 rounded-full object-cover" />
                        ) : (
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                            {p.displayName?.[0]?.toUpperCase() || 'A'}
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-slate-900">{p.displayName}</p>
                          <p className="text-xs text-slate-500">{p.user?.email} • {(p.expertise || []).join(', ') || '—'}</p>
                        </div>
                      </div>
                    </Td>
                    <Td>₹{p.rateChatPerMin}/min • ₹{p.rateCallPerMin}/min</Td>
                    <Td>{p.freeMinutesEnabled ? `${p.freeMinutesLimitMin ?? 0} min` : 'Disabled'}</Td>
                    <Td>{(p.ratingAvg ?? 0).toFixed(1)} ({p.ratingCount ?? 0})</Td>
                    <Td>
                      <div className="flex flex-wrap gap-1">
                        <Badge className={p.isOnline ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}>{p.isOnline ? 'Online' : 'Offline'}</Badge>
                        <Badge className={p.isVerified ? 'bg-indigo-100 text-indigo-700' : 'bg-amber-100 text-amber-700'}>{p.isVerified ? 'Verified' : 'Unverified'}</Badge>
                        {!p.user?.isActive && <Badge className="bg-rose-100 text-rose-700">Inactive</Badge>}
                      </div>
                    </Td>
                    <Td>{p.totalConsultations ?? 0} • ₹{p.totalEarnings ?? 0}</Td>
                    <Td className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openView(p)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                          title="View profile & reviews"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <Button variant="outline" onClick={() => toggleOnline(p)}>
                          {p.isOnline ? 'Set Offline' : 'Set Online'}
                        </Button>
                        <Button variant="outline" onClick={() => openEdit(p)}>Edit</Button>
                        <Button variant={p.user?.isActive ? 'outline' : 'success'} onClick={() => toggleActive(p)}>
                          {p.user?.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete astrologer"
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
            <Pagination page={data.pagination.page} total={data.pagination.total} totalPages={data.pagination.totalPages} onChange={setPage} />
          </div>
        </div>
      )}

      <Modal open={showForm} title={editing ? 'Edit astrologer' : 'Add astrologer'} onClose={() => { setShowForm(false); setEditing(null) }} wide>
        <ErrorBanner message={formError} onDismiss={() => setFormError('')} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {!editing && (
            <>
              <Input label="Name" value={form.name} onChange={set('name')} />
              <Input label="Email" type="email" value={form.email} onChange={set('email')} />
              <Input label="Password" type="password" value={form.password} onChange={set('password')} />
              <Select label="Gender" value={form.gender} onChange={set('gender')}>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </Select>
            </>
          )}
          <Input label="Display name" value={form.displayName} onChange={set('displayName')} />
          <Input label="Photo URL" placeholder="https://..." value={form.photo} onChange={set('photo')} />
          <Input label="Experience (years)" type="number" min={0} value={form.experienceYears} onChange={set('experienceYears')} />
          <Input label="Expertise (comma separated)" value={form.expertise} onChange={set('expertise')} />
          <Input label="Languages (comma separated)" value={form.languages} onChange={set('languages')} />
          <Input label="Rate chat/min (₹)" type="number" min={0} value={form.rateChatPerMin} onChange={set('rateChatPerMin')} />
          <Input label="Rate call/min (₹)" type="number" min={0} value={form.rateCallPerMin} onChange={set('rateCallPerMin')} />
          <Input label="Free minutes (per user)" type="number" min={0} max={60} value={form.freeMinutesLimitMin} onChange={set('freeMinutesLimitMin')} />
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={form.freeMinutesEnabled} onChange={set('freeMinutesEnabled')} /> Free trial enabled
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={form.isVerified} onChange={set('isVerified')} /> Verified
            </label>
            {editing && (
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={form.isOnline} onChange={set('isOnline')} /> Online
              </label>
            )}
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-600">Bio</label>
            <textarea className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" rows={3} value={form.bio} onChange={set('bio')} />
          </div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => { setShowForm(false); setEditing(null) }}>Cancel</Button>
          <Button disabled={saving} onClick={submit}>{saving ? 'Saving…' : editing ? 'Save' : 'Create'}</Button>
        </div>
      </Modal>

      <Modal open={!!viewing} title={`Astrologer — ${viewing?.displayName || ''}`} onClose={() => setViewing(null)} wide>
        {viewing && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div><p className="text-xs text-slate-500">Email</p><p className="text-sm font-medium">{viewing.user?.email || '—'}</p></div>
              <div><p className="text-xs text-slate-500">Experience</p><p className="text-sm font-medium">{viewing.experienceYears || 0} yrs</p></div>
              <div><p className="text-xs text-slate-500">Languages</p><p className="text-sm font-medium">{(viewing.languages || []).join(', ') || '—'}</p></div>
              <div><p className="text-xs text-slate-500">Expertise</p><p className="text-sm font-medium">{(viewing.expertise || []).join(', ') || '—'}</p></div>
              <div><p className="text-xs text-slate-500">Free Minutes Given</p><p className="text-sm font-medium">{viewing.totalFreeMinutesGiven ?? 0} min</p></div>
              <div><p className="text-xs text-slate-500">Total Earnings</p><p className="text-sm font-medium">₹{viewing.totalEarnings ?? 0}</p></div>
              <div className="col-span-2 sm:col-span-3"><p className="text-xs text-slate-500">Bio</p><p className="text-sm text-slate-700">{viewing.bio || '—'}</p></div>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Recent Client Reviews</h4>
              {reviewsLoading ? (
                <Spinner className="h-5 w-5" />
              ) : reviews.length === 0 ? (
                <p className="text-sm text-slate-500">No reviews yet.</p>
              ) : (
                <div className="space-y-2">
                  {reviews.map((r) => (
                    <div key={r._id} className="rounded-lg border border-slate-200 p-3">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="font-semibold text-slate-800">{r.client?.name || 'Client'} · ★ {r.rating}/5</span>
                        <span>{formatDateTime(r.createdAt)}</span>
                      </div>
                      {r.comment && <p className="mt-1 text-sm text-slate-700">{r.comment}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!deleteTarget} title="Delete astrologer" onClose={() => setDeleteTarget(null)}>
        <p className="text-sm text-slate-600">
          Are you sure you want to permanently delete <span className="font-semibold text-slate-900">{deleteTarget?.displayName}</span>?
          This deletes their user account, astrologer profile, wallet, reviews, and consultation records.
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

export default Astrologers
