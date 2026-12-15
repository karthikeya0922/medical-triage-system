import { useEffect, useRef, useState } from 'react'
import { authAPI, getErrorMessage } from '../services/api'
import { useAuth, ROLE_LABELS } from '../context/AuthContext'
import { formatWhen } from '../lib/triage'
import { Notice } from './ui'

const ROLES = ['nurse', 'doctor', 'admin']

const EMPTY_FORM = { username: '', full_name: '', password: '', role: 'nurse' }

const UserManagement = () => {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState(EMPTY_FORM)
  const [creating, setCreating] = useState(false)
  const [message, setMessage] = useState(null)
  const [resetTarget, setResetTarget] = useState(null)
  const [newPassword, setNewPassword] = useState('')
  const dialogRef = useRef(null)

  const loadUsers = async () => {
    try {
      const response = await authAPI.listUsers()
      setUsers(response.data)
    } catch (error) {
      setMessage({ type: 'error', text: getErrorMessage(error, 'Failed to load users') })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUsers()
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    setCreating(true)
    setMessage(null)
    try {
      await authAPI.createUser({ ...form, username: form.username.trim() })
      setMessage({
        type: 'success',
        text: `Created ${ROLE_LABELS[form.role].toLowerCase()} account "${form.username.trim()}"`,
      })
      setForm(EMPTY_FORM)
      await loadUsers()
    } catch (error) {
      setMessage({ type: 'error', text: getErrorMessage(error, 'Failed to create user') })
    } finally {
      setCreating(false)
    }
  }

  const updateUser = async (target, changes, successText) => {
    setMessage(null)
    try {
      await authAPI.updateUser(target.id, changes)
      setMessage({ type: 'success', text: successText })
      await loadUsers()
    } catch (error) {
      setMessage({ type: 'error', text: getErrorMessage(error, 'Failed to update user') })
    }
  }

  const openReset = (target) => {
    setResetTarget(target)
    setNewPassword('')
    dialogRef.current.showModal()
  }

  const handleResetPassword = (e) => {
    e.preventDefault()
    dialogRef.current.close()
    updateUser(resetTarget, { password: newPassword }, `Password reset for ${resetTarget.full_name}.`)
    setNewPassword('')
  }

  return (
    <div className="space-y-6">
      <h1>Staff accounts</h1>

      {message && <Notice type={message.type} onClose={() => setMessage(null)}>{message.text}</Notice>}

      <section className="sheet">
        <h2 className="mb-4">Add an account</h2>
        <form onSubmit={handleCreate} className="grid items-end gap-4 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_9rem_auto]">
          <div>
            <label htmlFor="new-username" className="label">Username</label>
            <input
              id="new-username"
              className="field"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              pattern="[a-zA-Z0-9_.\-]{3,50}"
              title="3-50 characters: letters, numbers, dot, dash, underscore"
              required
            />
          </div>
          <div>
            <label htmlFor="new-full-name" className="label">Full name</label>
            <input
              id="new-full-name"
              className="field"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              required
            />
          </div>
          <div>
            <label htmlFor="new-password" className="label">Password</label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              className="field"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              minLength={8}
              maxLength={72}
              required
            />
          </div>
          <div>
            <label htmlFor="new-role" className="label">Role</label>
            <select
              id="new-role"
              className="field"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              {ROLES.map((role) => (
                <option key={role} value={role}>{ROLE_LABELS[role]}</option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={creating}
            className="btn btn-primary"
          >
            {creating ? 'Creating…' : 'Create account'}
          </button>
        </form>
      </section>

      <section className="sheet">
        <h2 className="mb-2">Current accounts</h2>
        {loading ? (
          <p className="text-ink-soft">Loading…</p>
        ) : (
          <ul className="divide-y divide-line">
            {users.map((u) => {
              const isSelf = u.id === currentUser.id
              return (
                <li key={u.id} className="grid gap-x-5 gap-y-3 py-4 md:grid-cols-[1fr_9rem_13rem] md:items-center xl:grid-cols-[1fr_12rem_9rem_15rem]">
                  <div className="min-w-0">
                    <div className="font-semibold break-words">
                      {u.full_name}
                      {isSelf && ' (you)'}
                    </div>
                    <div className="break-words text-ink-soft">
                      {u.username}
                      {!u.is_active && <strong className="ml-2 text-ink">Disabled</strong>}
                    </div>
                  </div>
                  <div className="text-sm text-ink-soft md:hidden xl:block">
                    {u.last_login ? `Last login: ${formatWhen(u.last_login)}` : 'Never logged in'}
                  </div>
                  <select
                    aria-label={`Role for ${u.full_name}`}
                    value={u.role}
                    disabled={isSelf}
                    onChange={(e) =>
                      updateUser(u, { role: e.target.value }, `${u.full_name} is now ${ROLE_LABELS[e.target.value].toLowerCase()}.`)
                    }
                    className="field disabled:opacity-60"
                  >
                    {ROLES.map((role) => (
                      <option key={role} value={role}>{ROLE_LABELS[role]}</option>
                    ))}
                  </select>
                  <div className="flex flex-wrap md:justify-end">
                    <button type="button" onClick={() => openReset(u)} className="btn btn-quiet">Reset password</button>
                    {!isSelf && (
                      <button
                        type="button"
                        onClick={() =>
                          updateUser(u, { is_active: !u.is_active }, `${u.full_name} is ${u.is_active ? 'disabled' : 'enabled'}.`)
                        }
                        className="btn btn-quiet"
                      >
                        {u.is_active ? 'Disable' : 'Enable'}
                      </button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <dialog
        ref={dialogRef}
        aria-labelledby="reset-title"
        className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-xl p-6 text-ink"
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          <h2 id="reset-title">Reset password for {resetTarget?.full_name}</h2>
          <div>
            <label htmlFor="reset-password" className="label">New password</label>
            <input
              id="reset-password"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={8}
              maxLength={72}
              required
              className="field"
            />
            <p className="mt-2 text-sm text-ink-soft">At least 8 characters.</p>
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => dialogRef.current.close()} className="btn btn-secondary">Cancel</button>
            <button type="submit" className="btn btn-primary">Reset password</button>
          </div>
        </form>
      </dialog>
    </div>
  )
}

export default UserManagement
