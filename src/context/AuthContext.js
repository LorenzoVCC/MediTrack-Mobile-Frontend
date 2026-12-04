import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { setAuthToken, setUnauthorizedHandler } from '@/services/apiClient'
import { clearSession, isTokenExpired, readSession, saveSession } from '@/services/tokenStorage'

// Sesión del paciente.
//   status: 'loading' (leyendo la sesión guardada) | 'authenticated' | 'unauthenticated'
//   user:   { email, fullName, roles }
//   signIn(authResponse): recibe { token, email, fullName, roles } de login o registro
//   signOut(): borra el token y vuelve al Login
// Solo pueden entrar usuarios con el rol "Patient".

export const PATIENT_ONLY_MESSAGE = 'Esta app es solo para pacientes'

// Solo para pruebas: demora la pantalla de carga inicial (EXPO_PUBLIC_LOADING_DELAY_MS en .env).
// Sin la variable, o con 0, no espera nada.
const LOADING_DELAY_MS = Number(process.env.EXPO_PUBLIC_LOADING_DELAY_MS) || 0
const wait = (ms) => (ms > 0 ? new Promise(resolve => setTimeout(resolve, ms)) : Promise.resolve())

const isPatient = (roles) => Array.isArray(roles) && roles.includes('Patient')

const AuthContext = createContext(null)

export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [status, setStatus] = useState('loading')
  const [user, setUser] = useState(null)

  const signOut = useCallback(async () => {
    setAuthToken(null)
    setUser(null)
    setStatus('unauthenticated')
    await clearSession()
  }, [])

  // Al abrir la app: restaurar la sesión guardada si el token sigue vigente
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const { token, user: savedUser } = await readSession()
      if (LOADING_DELAY_MS) await wait(LOADING_DELAY_MS)
      if (cancelled) return
      if (!token || !savedUser || isTokenExpired(token) || !isPatient(savedUser.roles)) {
        await clearSession()
        if (!cancelled) setStatus('unauthenticated')
        return
      }
      // El token va al apiClient ANTES de pasar a 'authenticated': ningún pedido sale sin Authorization
      setAuthToken(token)
      setUser(savedUser)
      setStatus('authenticated')
    })()
    return () => {
      cancelled = true
    }
  }, [])

  // Un 401 en una ruta autenticada cierra la sesión
  useEffect(() => {
    setUnauthorizedHandler(() => {
      signOut()
    })
    return () => setUnauthorizedHandler(null)
  }, [signOut])

  const signIn = useCallback(async (authResponse) => {
    const { token, email, fullName, roles } = authResponse ?? {}
    if (!token) throw { status: 0, message: 'No se pudo iniciar sesión' }
    if (!isPatient(roles)) throw { status: 403, message: PATIENT_ONLY_MESSAGE }
    const nextUser = { email, fullName, roles }
    await saveSession(token, nextUser)
    setAuthToken(token)
    setUser(nextUser)
    setStatus('authenticated')
  }, [])

  const value = useMemo(() => ({ status, user, signIn, signOut }), [status, user, signIn, signOut])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
