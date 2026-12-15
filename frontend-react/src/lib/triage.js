// Emergency Severity Index levels. Target is the longest a patient should wait, in minutes.
export const ESI = {
  1: { name: 'Resuscitation', target: 0, tag: 'bg-esi-1 text-white', bar: 'bg-esi-1', meaning: 'Needs life-saving care now' },
  2: { name: 'Emergent', target: 10, tag: 'bg-esi-2 text-ink', bar: 'bg-esi-2', meaning: 'High risk, time-critical' },
  3: { name: 'Urgent', target: 30, tag: 'bg-esi-3 text-ink', bar: 'bg-esi-3', meaning: 'Stable, needs timely care' },
  4: { name: 'Less urgent', target: 60, tag: 'bg-esi-4 text-white', bar: 'bg-esi-4', meaning: 'Stable, can wait' },
  5: { name: 'Non-urgent', target: 120, tag: 'bg-esi-5 text-white', bar: 'bg-esi-5', meaning: 'Minor issue' },
}

export const ESI_LEVELS = [1, 2, 3, 4, 5]

export const targetText = (level) =>
  ESI[level].target === 0 ? 'See immediately' : `See within ${ESI[level].target} min`

export const isPastTarget = (patient) => patient.wait_time_minutes >= ESI[patient.esi_level].target

export const formatMinutes = (total) => {
  const minutes = Math.max(0, Math.round(total))
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return minutes % 60 ? `${hours} h ${minutes % 60} min` : `${hours} h`
  const days = Math.floor(hours / 24)
  return `${days} ${days === 1 ? 'day' : 'days'}`
}

// The API returns UTC timestamps without a timezone suffix
export const parseUtc = (value) => new Date(/Z|[+-]\d\d:\d\d$/.test(value) ? value : `${value}Z`)

export const formatWhen = (value) => {
  const date = parseUtc(value)
  const minutes = (Date.now() - date) / 60000
  if (minutes < 1) return 'Just now'
  if (minutes < 24 * 60) return `${formatMinutes(minutes)} ago`
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}
