import { useCallback, useEffect, useState } from 'react'

/** Runs an async loader when its key changes; exposes loading/error state and a retry. */
export default function useQuery(key, loader) {
  const [state, setState] = useState({ key: null, data: undefined, error: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    loader()
      .then((data) => !cancelled && setState({ key, data, error: null }))
      .catch((error) => !cancelled && setState({ key, data: undefined, error }))
    return () => {
      cancelled = true
    }
  }, [key, attempt, loader])

  const retry = useCallback(() => {
    setState({ key: null })
    setAttempt((n) => n + 1)
  }, [])
  const current = state.key === key
  return { data: current ? state.data : undefined, error: current ? state.error : null, loading: !current, retry }
}
