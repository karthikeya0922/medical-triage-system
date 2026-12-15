import { CircleAlert, CircleCheck, X } from 'lucide-react'
import { ESI } from '../lib/triage'

export const EsiTag = ({ level, showName = false, large = false }) => (
  <span className="inline-flex items-center gap-2 font-semibold">
    <span
      className={`${ESI[level].tag} ${large ? 'size-14 rounded-lg text-3xl' : 'size-7 rounded'} inline-flex shrink-0 items-center justify-center font-bold`}
    >
      <span className="sr-only">ESI level </span>
      {level}
    </span>
    {showName && ESI[level].name}
  </span>
)

export const Notice = ({ type = 'error', children, onClose }) => {
  const Icon = type === 'error' ? CircleAlert : CircleCheck
  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`flex items-center gap-3 rounded-lg border-2 bg-white px-4 py-3 ${type === 'error' ? 'border-esi-1' : 'border-ink'}`}
    >
      <Icon size={20} className={`shrink-0 ${type === 'error' ? 'text-esi-1' : ''}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss"
          className="-my-2 -mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-ceil"
        >
          <X size={18} />
        </button>
      )}
    </div>
  )
}

export const StaleNotice = ({ error, updatedAt }) =>
  error ? (
    <Notice>
      {error}{' '}
      {updatedAt
        ? `Showing information from ${updatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`
        : 'Check that the backend is running.'}
    </Notice>
  ) : null
