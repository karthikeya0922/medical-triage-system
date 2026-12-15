import { useCallback, useEffect, useRef, useState } from 'react'
import { getErrorMessage } from '../services/api'

// Loads data now and every `interval` ms. After a failed refresh the last good data stays on screen.
export function usePolling(load, interval = 10000, enabled = true) {
  const loadRef = useRef(load)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [updatedAt, setUpdatedAt] = useState(null)

  useEffect(() => {
    loadRef.current = load
  })

  const refresh = useCallback(async () => {
    try {
      setData(await loadRef.current())
      setError('')
      setUpdatedAt(new Date())
    } catch (err) {
      setError(err.response ? getErrorMessage(err) : 'The server is not responding.')
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  useEffect(() => {
    if (!enabled) return
    const timer = setInterval(refresh, interval)
    return () => clearInterval(timer)
  }, [refresh, interval, enabled])

  return { data, error, updatedAt, refresh }
}
