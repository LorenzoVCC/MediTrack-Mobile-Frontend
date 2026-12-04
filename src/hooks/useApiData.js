import { useCallback, useEffect, useRef, useState } from 'react'

// Tiempo durante el que los datos se consideran recientes: refreshIfStale() no vuelve a pedirlos
export const REFRESH_STALE_MS = 30 * 1000

// Versión global de los datos: invalidateApiData() la sube después de reservar, cancelar o guardar,
// para que la próxima vez que una pantalla gane el foco refresque aunque sus datos sean recientes.
let dataVersion = 0
export const invalidateApiData = () => {
  dataVersion += 1
}

// Igualdad simple entre la respuesta nueva y la actual (las respuestas del back son JSON)
const toJson = (value) => {
  try {
    return JSON.stringify(value)
  } catch {
    return null
  }
}

// Carga datos de un service.
//   initialLoading: solo la primera carga (o al reintentar después de un error) -> Spinner a pantalla completa
//   reload(): vuelve a pedir siempre, sin spinner a pantalla completa (después de guardar, reload manual, etc.)
//   refreshIfStale(): como reload, pero solo si el último fetch tiene más de REFRESH_STALE_MS o si hubo
//     cambios desde entonces (invalidateApiData). Es el que usa el refresco al volver a una pestaña.
//   retry(): como reload, pero muestra el spinner (botón "Reintentar")
// Si la respuesta es igual a los datos actuales no se llama a setData (evita re-renders).
// Si cambian los deps, se pide de nuevo. Las respuestas de pedidos viejos se descartan.
export default function useApiData(fetcher, deps = []) {
  const [data, setDataState] = useState(null)
  const [error, setError] = useState(null)
  const [initialLoading, setInitialLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher
  const requestId = useRef(0)
  const mounted = useRef(true)
  const hasData = useRef(false)
  const lastJson = useRef(null)
  // Momento y versión del último fetch exitoso
  const lastFetchAt = useRef(0)
  const lastVersion = useRef(dataVersion)

  // Guarda los datos solo si cambiaron. También lo usan las pantallas (ej. Perfil después de guardar).
  const setData = useCallback((next) => {
    const json = toJson(next)
    if (json !== null && json === lastJson.current) return
    lastJson.current = json
    setDataState(next)
  }, [])

  const run = useCallback(async ({ showSpinner }) => {
    const id = ++requestId.current
    const versionAtStart = dataVersion
    if (showSpinner) setInitialLoading(true)
    else setRefreshing(true)
    try {
      const result = await fetcherRef.current()
      if (!mounted.current || id !== requestId.current) return
      setData(result)
      setError(null)
      hasData.current = true
      lastFetchAt.current = Date.now()
      lastVersion.current = versionAtStart
    } catch (e) {
      if (!mounted.current || id !== requestId.current) return
      // En un refresco silencioso que falla se conservan los datos que ya se veían
      if (showSpinner || !hasData.current) setError(e)
    } finally {
      if (mounted.current && id === requestId.current) {
        setInitialLoading(false)
        setRefreshing(false)
      }
    }
  }, [setData])

  useEffect(() => {
    mounted.current = true
    hasData.current = false
    lastJson.current = null
    lastFetchAt.current = 0
    run({ showSpinner: true })
    return () => {
      mounted.current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  const reload = useCallback(() => run({ showSpinner: false }), [run])
  const retry = useCallback(() => run({ showSpinner: true }), [run])
  const refreshIfStale = useCallback(() => {
    const fresh = Date.now() - lastFetchAt.current < REFRESH_STALE_MS
    if (fresh && lastVersion.current === dataVersion) return
    run({ showSpinner: false })
  }, [run])

  return { data, setData, error, initialLoading, refreshing, reload, refreshIfStale, retry }
}
