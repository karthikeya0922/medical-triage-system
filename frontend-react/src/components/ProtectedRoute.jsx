import { Navigate, useLocation } from 'react-router-dom'
import { useAuth, ROLE_LABELS } from '../context/AuthContext'

// Requires login; pass roles={['admin']} to also restrict by role
const ProtectedRoute = ({ children, roles }) => {
  const { user, loading, hasRole } = useAuth()
  const location = useLocation()

  if (loading) {
    return <div className="py-20 text-center text-ink-soft">Loading…</div>
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (roles && !hasRole(...roles)) {
    return (
      <div className="sheet mx-auto mt-16 max-w-md">
        <h1 className="mb-2">You can't open this page</h1>
        <p>
          It is only for {roles.map((r) => ROLE_LABELS[r].toLowerCase()).join(' and ')} accounts, and you are logged in as{' '}
          {ROLE_LABELS[user.role].toLowerCase()}. Ask an administrator if you need access.
        </p>
      </div>
    )
  }

  return children
}

export default ProtectedRoute
