import { useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Heart, ClipboardList, Sparkles, Mail, Smartphone, ToggleLeft, ToggleRight } from 'lucide-react'
import { useFetch } from '../hooks/useFetch'
import { useAuth } from '../context/AuthContext'
import api, { resolveAssetUrl } from '../services/api'
import { PageHeader, Spinner, ErrorState, Badge, EmptyState, Button, Select, Modal, ErrorBanner } from '../components/ui'
import { formatDate, formatDateTime, titleCase } from '../lib/utils'
import { FIELD_LABELS, RELATIONSHIP_GOALS, MATCH_STATUS, USER_ROLE_BADGES } from '../lib/constants'

const Section = ({ title, icon: Icon, children }) => (
  <div className="rounded-xl border border-slate-200 bg-white">
    <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-3">
      <Icon className="h-4 w-4 text-indigo-600" />
      <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
    </div>
    <div className="px-5 py-4">{children}</div>
  </div>
)

const Field = ({ label, value }) => (
  <div>
    <p className="text-xs font-medium text-slate-500">{label}</p>
    <p className="mt-0.5 text-sm text-slate-800">{value || '—'}</p>
  </div>
)

const UserDetail = () => {
  const { userId } = useParams()
  const navigate = useNavigate()
  const { user: currentUser } = useAuth()
  const { data, loading, error, reload } = useFetch(`/admin/users/${userId}`)
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)
  const [roleModalOpen, setRoleModalOpen] = useState(false)
  const [nextRole, setNextRole] = useState('user')
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)

  if (loading) return <Spinner />
  if (error) return <ErrorState message={error} onRetry={reload} />

  const { user, profile, questionnaire, horoscope, matches, messagesSent, deviceTokens } = data.data || {}
  const isSelf = String(user?._id) === String(currentUser?.id || currentUser?._id || '')

  const toggleStatus = async () => {
    setBusy(true)
    setActionError('')
    try {
      await api.patch(`/admin/users/${userId}/status`, { isActive: !user.isActive })
      reload()
    } catch (err) {
      setActionError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const updateRole = async () => {
    setBusy(true)
    setActionError('')
    try {
      await api.patch(`/admin/users/${userId}/role`, { role: nextRole })
      setRoleModalOpen(false)
      reload()
    } catch (err) {
      setActionError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const deleteUser = async () => {
    setBusy(true)
    setActionError('')
    try {
      await api.delete(`/admin/users/${userId}`)
      navigate('/users')
    } catch (err) {
      setActionError(err.message)
      setDeleteModalOpen(false)
    } finally {
      setBusy(false)
    }
  }

  const toggleToken = async (token) => {
    setActionError('')
    try {
      await api.patch(`/admin/device-tokens/${token._id}`, { isActive: !token.isActive })
      reload()
    } catch (err) {
      setActionError(err.message)
    }
  }

  return (
    <div>
      <Link to="/users" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700">
        <ArrowLeft className="h-4 w-4" /> Back to users
      </Link>
      <PageHeader
        title={user?.name}
        subtitle={user?.email}
        actions={
          !isSelf && user ? (
            <>
              <Button variant="outline" disabled={busy} onClick={() => { setNextRole(user.role); setRoleModalOpen(true) }}>
                Change role
              </Button>
              <Button variant={user.isActive ? 'outline' : 'success'} disabled={busy} onClick={toggleStatus}>
                {user.isActive ? 'Deactivate' : 'Activate'}
              </Button>
              <Button variant="danger" disabled={busy} onClick={() => setDeleteModalOpen(true)}>
                Delete user
              </Button>
            </>
          ) : null
        }
      />

      <ErrorBanner message={actionError} onDismiss={() => setActionError('')} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Section title="User Details" icon={Heart}>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Gender" value={titleCase(user?.gender)} />
            <Field label="Role" value={<Badge className={USER_ROLE_BADGES[user?.role] || USER_ROLE_BADGES.user}>{user?.role}</Badge>} />
            <Field label="Status" value={<Badge className={user?.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}>{user?.isActive ? 'Active' : 'Inactive'}</Badge>} />
            <Field label="Joined" value={formatDateTime(user?.createdAt)} />
          </div>
        </Section>

        <Section title="Profile" icon={Heart}>
          {profile ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Field label="Date of Birth" value={formatDate(profile.dateOfBirth)} />
                <Field label="City" value={profile.currentCity} />
                <Field label="Education" value={profile.education} />
                <Field label="Occupation" value={profile.occupation} />
                <Field label="Relationship Goal" value={RELATIONSHIP_GOALS[profile.relationshipGoal] || '—'} />
                <Field label="Completed" value={<Badge className={profile.profileCompleted ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}>{profile.profileCompleted ? 'Completed' : 'Incomplete'}</Badge>} />
                <div className="col-span-2">
                  <Field label="About" value={profile.about} />
                </div>
              </div>
              {profile.photos?.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-medium text-slate-500">Photos ({profile.photos.length})</p>
                  <div className="flex flex-wrap gap-2">
                    {profile.photos.map((photo, idx) => (
                      <a key={idx} href={resolveAssetUrl(photo)} target="_blank" rel="noreferrer">
                        <img
                          src={resolveAssetUrl(photo)}
                          alt={`User photo ${idx + 1}`}
                          className="h-16 w-16 rounded-lg border border-slate-200 object-cover"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <EmptyState message="No profile found" />
          )}
        </Section>

        <Section title="Questionnaire" icon={ClipboardList}>
          {questionnaire ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {Object.keys(FIELD_LABELS).filter((key) => questionnaire[key]).map((key) => (
                <Field key={key} label={FIELD_LABELS[key]} value={questionnaire[key]} />
              ))}
            </div>
          ) : (
            <EmptyState message="No questionnaire submitted" />
          )}
        </Section>

        <Section title="Horoscope" icon={Sparkles}>
          {horoscope ? (
            <div className="grid grid-cols-2 gap-4">
              <Field label="Date of Birth" value={formatDate(horoscope.dateOfBirth)} />
              <Field label="Time of Birth" value={horoscope.timeOfBirth} />
              <Field label="Place of Birth" value={horoscope.placeOfBirth} />
              <Field label="Tropical Sun" value={horoscope.sunSign} />
              <Field label="Tropical Moon" value={horoscope.moonSign} />
              <Field label="Vedic Ascendant" value={horoscope.vedicChart?.ascendant?.rashi} />
              <Field label="Vedic Moon Rashi" value={horoscope.vedicChart?.planets?.Moon?.rashi} />
              <Field label="Nakshatra" value={horoscope.nakshatra} />
              <Field label="Vedic position basis" value={horoscope.vedicChart?.positionReference} />
              <Field label="Timezone" value={horoscope.timeZoneId || (Number.isFinite(horoscope.timeZoneOffsetMinutes) ? `UTC${horoscope.timeZoneOffsetMinutes >= 0 ? '+' : ''}${(horoscope.timeZoneOffsetMinutes / 60).toFixed(1)}h` : '—')} />
            </div>
          ) : (
            <EmptyState message="No horoscope data" />
          )}
        </Section>

        <Section title={`Matches & Consultations (${matches?.length || 0})`} icon={Heart}>
          {matches?.length ? (
            <div className="space-y-2">
              {matches.map((match) => (
                <Link
                  key={match._id}
                  to={`/matches/${match._id}`}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-2.5 hover:bg-slate-50"
                >
                  <div>
                    <span className="text-sm font-medium text-slate-700">
                      {match.matchType === 'consultation' ? 'Consultation' : 'Match'} #{match._id.slice(-6)}
                    </span>
                    <p className="text-xs text-slate-400">
                      {match.matchType === 'consultation'
                        ? `${titleCase(match.consultation?.channel)} • ₹${match.consultation?.amount ?? 0}`
                        : `Score: ${Math.round(match.score || 0)}%`}
                    </p>
                  </div>
                  <Badge className={MATCH_STATUS[match.status]?.className || 'bg-slate-100 text-slate-700'}>{match.status}</Badge>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState message="No matches" />
          )}
        </Section>

        <div className="space-y-5">
          <Section title="Messages Sent" icon={Mail}>
            <p className="text-3xl font-bold text-slate-900">{messagesSent ?? '—'}</p>
          </Section>
          <Section title={`Device Tokens (${deviceTokens?.length || 0})`} icon={Smartphone}>
            {deviceTokens?.length ? (
              <div className="space-y-2">
                {deviceTokens.map((token) => (
                  <div key={token._id} className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">{token.platform} · {formatDateTime(token.lastUsedAt)}</span>
                    <div className="flex items-center gap-2">
                      <Badge className={token.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}>
                        {token.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                      <button
                        type="button"
                        onClick={() => toggleToken(token)}
                        className="rounded p-1 text-slate-500 hover:bg-slate-100"
                        title={token.isActive ? 'Deactivate token' : 'Activate token'}
                      >
                        {token.isActive ? <ToggleRight className="h-4 w-4 text-emerald-600" /> : <ToggleLeft className="h-4 w-4 text-slate-400" />}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState message="No device tokens" />
            )}
          </Section>
        </div>
      </div>

      <Modal open={roleModalOpen} title="Update User Role" onClose={() => setRoleModalOpen(false)}>
        <Select label="Role" value={nextRole} onChange={(e) => setNextRole(e.target.value)}>
          <option value="user">User</option>
          <option value="astrologer">Astrologer</option>
          <option value="admin">Admin</option>
        </Select>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setRoleModalOpen(false)}>Cancel</Button>
          <Button disabled={busy || nextRole === user?.role} onClick={updateRole}>
            {busy ? 'Saving…' : 'Update role'}
          </Button>
        </div>
      </Modal>

      <Modal open={deleteModalOpen} title="Delete user" onClose={() => setDeleteModalOpen(false)}>
        <p className="text-sm text-slate-600">
          Are you sure you want to permanently delete <span className="font-semibold text-slate-900">{user?.name}</span> and all related records?
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>Cancel</Button>
          <Button variant="danger" disabled={busy} onClick={deleteUser}>
            {busy ? 'Deleting…' : 'Delete'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}

export default UserDetail