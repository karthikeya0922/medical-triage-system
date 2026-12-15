import { useState } from 'react'
import { Link } from 'react-router-dom'
import { UserPlus } from 'lucide-react'
import { triageAPI, getErrorMessage } from '../services/api'
import { usePolling } from '../lib/usePolling'
import { ESI, ESI_LEVELS, formatMinutes, formatWhen, isPastTarget, targetText } from '../lib/triage'
import { EsiTag, Notice, StaleNotice } from './ui'

// The target line sits three quarters along the track, leaving room to show lateness
const TARGET_AT = 75

const WaitRow = ({ patient }) => {
  const { target, bar } = ESI[patient.esi_level]
  const ratio = target === 0 ? Infinity : patient.wait_time_minutes / target
  const width = Math.max(2, Math.min(100, ratio * TARGET_AT))

  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 py-2 md:grid-cols-[10rem_1fr_7.5rem]">
      <div className="min-w-0">
        <div className="truncate font-semibold">{patient.patient_name}</div>
        <div className="truncate text-sm text-ink-soft">{patient.chief_complaint}</div>
      </div>
      <div className="relative order-last col-span-2 h-4 rounded-sm bg-ceil md:order-none md:col-span-1" aria-hidden="true">
        <div className={`h-full rounded-sm transition-[width] duration-500 ${bar}`} style={{ width: `${width}%` }} />
        <div className="absolute -top-1 -bottom-1 w-0.5 bg-ink" style={{ left: `${TARGET_AT}%` }} />
      </div>
      <div className="text-right">
        <div className="font-semibold">{formatMinutes(patient.wait_time_minutes)}</div>
        {isPastTarget(patient) && (
          <div className="text-sm font-semibold">{target === 0 ? 'Needs care now' : 'Past target'}</div>
        )}
      </div>
    </li>
  )
}

const WaitBoard = ({ waiting }) => (
  <section className="sheet" aria-labelledby="board-title">
    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
      <h2 id="board-title">Waiting by urgency</h2>
      <p className="flex items-center gap-2 text-sm text-ink-soft">
        <span className="inline-block h-4 w-0.5 bg-ink" aria-hidden="true" />
        Target wait
      </p>
    </div>
    <div className="divide-y divide-line">
      {ESI_LEVELS.map((level) => {
        const patients = waiting.filter((p) => p.esi_level === level)
        return (
          <div key={level} className="gap-4 py-3 sm:grid sm:grid-cols-[9rem_1fr]">
            <div className="flex flex-wrap items-center gap-x-3 sm:block">
              <EsiTag level={level} showName />
              <div className="text-sm text-ink-soft sm:mt-1">{targetText(level)}</div>
            </div>
            {patients.length ? (
              <ul>{patients.map((p) => <WaitRow key={p.patient_id} patient={p} />)}</ul>
            ) : (
              <p className="self-center text-ink-soft">No one</p>
            )}
          </div>
        )
      })}
    </div>
  </section>
)

const Alerts = ({ alerts, onChange }) => {
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState('')

  const acknowledge = async (id) => {
    setBusy(id)
    setError('')
    try {
      await triageAPI.acknowledgeAlert(id)
      await onChange()
    } catch (err) {
      setError(getErrorMessage(err, 'Could not acknowledge the alert. Try again.'))
    } finally {
      setBusy(null)
    }
  }

  return (
    <section className="sheet" aria-labelledby="alerts-title">
      <h2 id="alerts-title">Alerts{alerts.length > 0 && ` (${alerts.length})`}</h2>
      {error && <div className="mt-3"><Notice onClose={() => setError('')}>{error}</Notice></div>}
      {alerts.length === 0 ? (
        <p className="mt-2 text-ink-soft">
          Nothing to acknowledge. Critical patients appear here when they are registered.
        </p>
      ) : (
        <ul className="mt-2 max-h-[36rem] divide-y divide-line overflow-y-auto">
          {alerts.map((alert) => (
            <li key={alert.id} className="py-3 pr-2">
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate font-semibold">{alert.patient_name}</span>
                <span className="shrink-0 text-sm text-ink-soft">{formatWhen(alert.created_at)}</span>
              </div>
              <p>{alert.message}</p>
              <button
                type="button"
                onClick={() => acknowledge(alert.id)}
                disabled={busy === alert.id}
                aria-label={`Acknowledge alert for ${alert.patient_name}`}
                className="btn btn-quiet -ml-2"
              >
                {busy === alert.id ? 'Acknowledging…' : 'Acknowledge'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

const Figure = ({ label, value }) => (
  <div className="flex flex-row-reverse items-baseline gap-2">
    <dt className="text-ink-soft">{label}</dt>
    <dd className="text-xl font-bold">{value}</dd>
  </div>
)

const Dashboard = () => {
  const { data, error, updatedAt, refresh } = usePolling(async () => {
    const [queue, alerts] = await Promise.all([triageAPI.getQueue(), triageAPI.getAlerts()])
    return { queue: queue.data, alerts: alerts.data }
  })

  if (!data) {
    return error ? <StaleNotice error={error} /> : <p className="py-20 text-center text-ink-soft">Loading…</p>
  }

  const waiting = data.queue.filter((p) => p.status === 'waiting')
  const late = waiting.filter(isPastTarget).length
  const critical = waiting.filter((p) => p.esi_level <= 2).length
  const averageWait = waiting.reduce((sum, p) => sum + p.wait_time_minutes, 0) / (waiting.length || 1)

  const headline =
    waiting.length === 0
      ? 'No one is waiting'
      : `${waiting.length} waiting, ${late === 0 ? 'all within target' : `${late} past target`}`

  return (
    <div className="space-y-6">
      <div>
        <h1>{headline}</h1>
        <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-1">
          {waiting.length > 0 && <Figure label="critical (ESI 1 or 2)" value={critical} />}
          {waiting.length > 0 && <Figure label="average wait" value={formatMinutes(averageWait)} />}
          <Figure label="in treatment" value={data.queue.filter((p) => p.status === 'in_treatment').length} />
        </dl>
      </div>

      <StaleNotice error={error} updatedAt={updatedAt} />

      <div className="grid items-start gap-6 xl:grid-cols-[1fr_20rem]">
        {waiting.length > 0 ? (
          <WaitBoard waiting={waiting} />
        ) : (
          <section className="sheet flex flex-col items-start gap-4 sm:py-10">
            <p className="max-w-prose">
              Patients appear here as soon as they are registered, grouped by urgency and measured against their target wait.
            </p>
            <Link to="/intake" className="btn btn-primary">
              <UserPlus size={18} aria-hidden="true" />
              Register patient
            </Link>
          </section>
        )}
        <Alerts alerts={data.alerts} onChange={refresh} />
      </div>
    </div>
  )
}

export default Dashboard
