// Cliente HTTP del back .NET. La URL base sale de EXPO_PUBLIC_API_URL (.env), ej. http://192.168.0.10:5072
// Todos los errores se lanzan como { status, message }:
//   - status 0: no se pudo llegar al servidor
//   - el resto: el status HTTP, con el `message` que manda el back si lo hay (ej. 409)

const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '')

const NETWORK_ERROR = 'No se pudo conectar con el servidor'
const GENERIC_ERROR = 'Ocurrió un error. Intentá de nuevo.'

// El token vive en memoria; lo setea el AuthContext al iniciar o restaurar la sesión
let authToken = null
let onUnauthorized = null

export const setAuthToken = (token) => {
  authToken = token || null
}

/** El AuthContext registra acá qué hacer con un 401 en una ruta autenticada (cerrar la sesión) */
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler
}

const apiError = (status, message) => ({ status, message })

async function readMessage(response) {
  try {
    const body = await response.json()
    if (typeof body?.message === 'string' && body.message) return body.message
    if (typeof body?.title === 'string' && body.title) return body.title // ProblemDetails de .NET
  } catch {
    // Sin cuerpo JSON: queda el mensaje genérico
  }
  return null
}

/**
 * apiFetch('/api/me/profile')
 * apiFetch('/api/auth/login', { method: 'POST', body: {...}, auth: false })
 */
export async function apiFetch(path, { method = 'GET', body, auth = true } = {}) {
  if (!API_URL) throw apiError(0, NETWORK_ERROR)

  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' }
  if (auth && authToken) headers.Authorization = `Bearer ${authToken}`

  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw apiError(0, NETWORK_ERROR)
  }

  if (response.status === 401 && auth) {
    onUnauthorized?.()
    throw apiError(401, 'Tu sesión expiró. Volvé a ingresar.')
  }

  if (!response.ok) {
    const message = await readMessage(response)
    throw apiError(response.status, message ?? GENERIC_ERROR)
  }

  if (response.status === 204) return null
  const text = await response.text()
  return text ? JSON.parse(text) : null
}
