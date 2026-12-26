import { useCallback, useSyncExternalStore } from 'react'

// A phone, upright or on its side. styles/atlas-phone.css repeats it.
export const PHONE = '(max-width: 768px), (max-height: 500px)'

export function useMediaQuery(query) {
  const subscribe = useCallback(cb => {
    const mq = window.matchMedia(query)
    mq.addEventListener('change', cb)
    return () => mq.removeEventListener('change', cb)
  }, [query])
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches)
}
