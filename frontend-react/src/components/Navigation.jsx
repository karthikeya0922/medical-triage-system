import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { LayoutDashboard, ListOrdered, LogOut, Menu, Mic, PlayCircle, UserPlus, Users, X } from 'lucide-react'
import { useAuth, ROLE_LABELS } from '../context/AuthContext'
import Brand from './Brand'

const Navigation = () => {
  const { user, logout, hasRole } = useAuth()
  const [open, setOpen] = useState(false)

  const navItems = [
    { path: '/', name: 'Overview', icon: LayoutDashboard },
    { path: '/queue', name: 'Queue', icon: ListOrdered },
    { path: '/voice-intake', name: 'Voice intake', icon: Mic },
    { path: '/demo', name: 'Demo scenarios', icon: PlayCircle },
    // Only admins see user management
    ...(hasRole('admin') ? [{ path: '/users', name: 'Staff accounts', icon: Users }] : []),
  ]
  const close = () => setOpen(false)

  return (
    <header className="px-4 pt-4 lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:overflow-y-auto lg:py-6 lg:pr-0 lg:pl-6">
      <div className="flex items-center justify-between">
        <Link to="/" onClick={close} className="rounded"><Brand /></Link>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="main-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          className="inline-flex size-11 items-center justify-center rounded-lg hover:bg-ceil-deep lg:hidden"
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>

      <div id="main-menu" className={`${open ? 'flex' : 'hidden'} flex-1 flex-col pt-4 lg:flex lg:pt-8`}>
        <Link to="/intake" onClick={close} className="btn btn-primary mb-4">
          <UserPlus size={18} aria-hidden="true" />
          Register patient
        </Link>

        <nav aria-label="Main" className="space-y-1">
          {navItems.map(({ path, name, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end
              onClick={close}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded-lg px-3 ${isActive ? 'bg-white font-bold' : 'hover:bg-ceil-deep'}`
              }
            >
              <Icon size={20} aria-hidden="true" />
              {name}
            </NavLink>
          ))}
        </nav>

        {user && (
          <div className="mt-6 flex items-center justify-between gap-2 border-t border-line pt-4 lg:mt-auto">
            <div className="min-w-0">
              <div className="truncate font-semibold">{user.full_name}</div>
              <div className="text-sm text-ink-soft">{ROLE_LABELS[user.role]}</div>
            </div>
            <button
              type="button"
              onClick={logout}
              aria-label="Log out"
              title="Log out"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-ceil-deep"
            >
              <LogOut size={20} />
            </button>
          </div>
        )}
      </div>
    </header>
  )
}

export default Navigation
