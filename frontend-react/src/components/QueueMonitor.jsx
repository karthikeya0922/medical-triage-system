import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'
import { triageAPI, getErrorMessage } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { usePolling } from '../lib/usePolling'
import { ESI, ESI_LEVELS, formatMinutes, isPastTarget, targetText } from '../lib/triage'
import { EsiTag, Notice, StaleNotice } from './ui'

const TABS = [
  { status: 'waiting', name: 'Waiting', empty: 'No one is waiting.' },
  { status: 'in_treatment', name: 'In treatment', empty: 'No one is in treatment. Start treatment from the Waiting list.' },
  { status: 'completed', name: 'Ready for discharge', empty: 'No one is ready for discharge.' },
]

const QueueMonitor = () => {
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [tab, setTab] = useState('waiting')
  const [busyId, setBusyId] = useState(null)
  const [message, setMessage] = useState(null)
  const [toDischarge, setToDischarge] = useState(null)
  const dialogRef = useRef(null)
  const { hasRole } = useAuth()
  // Completing treatment and discharging are clinical decisions for doctors and admins
  const canFinishTreatment = hasRole('admin', 'doctor')

  const { data, error, updatedAt, refresh } = usePolling(
    async () => (await triageAPI.getQueue()).data,
    10000,
    autoRefresh
  )
  const queue = data || []
  const patients = queue.filter((p) => p.status === tab)

  const run = async (patient, action, done, failed) => {
    setBusyId(patient.patient_id)
    setMessage(null)
    try {
      await action(patient.patient_id)
      await refresh()
      setMessage({ type: 'success', text: done })
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err, failed) })
    } finally {
      setBusyId(null)
    }
  }

  const start = (p) =>
    run(p, triageAPI.startTreatment, `Treatment started for ${p.patient_name}.`, 'Could not start treatment. Try again.')
  const complete = (p) =>
    run(p, triageAPI.completeTreatment, `Treatment completed for ${p.patient_name}.`, 'Could not complete treatment. Try again.')

  const askDischarge = (p) => {
    setToDischarge(p)
    dialogRef.current.showModal()
  }
  const confirmDischarge = () => {
    dialogRef.current.close()
    run(toDischarge, triageAPI.dischargePatient, `${toDischarge.patient_name} discharged.`, 'Could not discharge the patient. Try again.')
  }

  const renderActions = (p) => {
    const disabled = busyId === p.patient_id
    return (
      <div className="flex flex-wrap items-center gap-2 md:justify-end">
        {canFinishTreatment && (
          <button
            type="button"
            onClick={() => askDischarge(p)}
            disabled={disabled}
            className={`btn ${p.status === 'completed' ? 'btn-primary' : 'btn-quiet order-last md:order-none'}`}
          >
            Discharge
          </button>
        )}
        {p.status === 'waiting' && (
          <button type="button" onClick={() => start(p)} disabled={disabled} className="btn btn-primary">
            Start treatment
          </button>
        )}
        {canFinishTreatment && p.status === 'in_treatment' && (
          <button type="button" onClick={() => complete(p)} disabled={disabled} className="btn btn-primary">
            Complete treatment
          </button>
        )}
      </div>
    )
  }

  const renderWait = (p) => {
    if (p.status !== 'waiting') {
      return <span className="text-ink-soft">Waited {formatMinutes(p.wait_time_minutes)}</span>
    }
    const late = isPastTarget(p)
    const lateText = p.esi_level === 1 ? 'Needs care now' : 'Past target'
    return (
      <>
        <div className="font-semibold">{formatMinutes(p.wait_time_minutes)}</div>
        <div className={`text-sm ${late ? 'font-semibold' : 'text-ink-soft'}`}>
          {late ? lateText : `Target ${ESI[p.esi_level].target} min`}
        </div>
      </>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1>Queue</h1>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <label className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="size-5 accent-ink"
            />
            Update every 10 seconds
          </label>
          <button type="button" onClick={refresh} className="btn btn-secondary">
            <RefreshCw size={16} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      <StaleNotice error={error} updatedAt={updatedAt} />
      {message && <Notice type={message.type} onClose={() => setMessage(null)}>{message.text}</Notice>}

      <section className="sheet">
        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Show patients">
          {TABS.map(({ status, name }) => (
            <button
              key={status}
              type="button"
              aria-pressed={tab === status}
              onClick={() => setTab(status)}
              className={`min-h-11 rounded-lg px-4 font-semibold ${tab === status ? 'bg-ceil-deep' : 'text-ink-soft hover:bg-ceil'}`}
            >
              {name} ({queue.filter((p) => p.status === status).length})
            </button>
          ))}
        </div>

        {!data && !error && <p className="py-8 text-ink-soft">Loading…</p>}

        {data && patients.length === 0 && (
          <div className="space-y-4 py-8">
            <p className="text-ink-soft">{TABS.find((t) => t.status === tab).empty}</p>
            {tab === 'waiting' && <Link to="/intake" className="btn btn-primary">Register patient</Link>}
          </div>
        )}

        {patients.length > 0 && (
          <ul className="divide-y divide-line border-t border-line">
            {patients.map((p) => (
              <li
                key={p.patient_id}
                className="grid gap-x-5 gap-y-3 py-4 md:grid-cols-[9rem_1fr_8rem_auto] md:items-center"
              >
                <EsiTag level={p.esi_level} showName />
                <div className="min-w-0">
                  <div className="font-semibold break-words">{p.patient_name}</div>
                  <div className="break-words text-ink-soft">{p.chief_complaint}</div>
                </div>
                <div>{renderWait(p)}</div>
                {renderActions(p)}
              </li>
            ))}
          </ul>
        )}
      </section>

      <details className="sheet">
        <summary className="font-semibold">What the ESI levels mean</summary>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {ESI_LEVELS.map((level) => (
            <li key={level}>
              <EsiTag level={level} showName />
              <p className="ml-9 text-ink-soft">{ESI[level].meaning}. {targetText(level)}.</p>
            </li>
          ))}
        </ul>
      </details>

      <dialog
        ref={dialogRef}
        aria-labelledby="discharge-title"
        className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-xl p-6 text-ink"
      >
        <h2 id="discharge-title">Discharge {toDischarge?.patient_name}?</h2>
        <p className="mt-2">
          {toDischarge?.status === 'completed'
            ? 'They will be removed from the queue.'
            : 'Their treatment is not marked complete. They will still be removed from the queue.'}
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={() => dialogRef.current.close()} className="btn btn-secondary">Keep in queue</button>
          <button type="button" onClick={confirmDischarge} className="btn btn-primary">Discharge</button>
        </div>
      </dialog>
    </div>
  )
}

export default QueueMonitor
