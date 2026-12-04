// Sesión guardada en expo-secure-store: el token y el usuario ({ email, fullName, roles }).
// El usuario se guarda aparte porque los roles del JWT van bajo el claim largo de .NET.
// Cada lectura/escritura va en try/catch: si el almacenamiento falla, la app sigue (sin sesión).
import * as SecureStore from 'expo-secure-store'

const TOKEN_KEY = 'meditrack.token'
const USER_KEY = 'meditrack.user'

export async function readSession() {
  try {
    const token = await SecureStore.getItemAsync(TOKEN_KEY)
    const rawUser = await SecureStore.getItemAsync(USER_KEY)
    return { token, user: rawUser ? JSON.parse(rawUser) : null }
  } catch {
    return { token: null, user: null }
  }
}

export async function saveSession(token, user) {
  try {
    await SecureStore.setItemAsync(TOKEN_KEY, token)
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user))
  } catch {
    // Si no se puede guardar, la sesión dura mientras la app esté abierta
  }
}

export async function clearSession() {
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY)
  } catch {
    // nada
  }
  try {
    await SecureStore.deleteItemAsync(USER_KEY)
  } catch {
    // nada
  }
}

// --- JWT: solo se lee el `exp` (segundos desde 1970), sin librerías ---

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

/** base64url -> texto (UTF-8) */
function decodeBase64Url(input) {
  const b64 = input.replace(/-/g, '+').replace(/_/g, '/')
  const bytes = []
  let buffer = 0
  let bits = 0
  for (const char of b64) {
    const value = B64.indexOf(char)
    if (value === -1) continue // padding u otros
    buffer = (buffer << 6) | value
    bits += 6
    if (bits >= 8) {
      bits -= 8
      bytes.push((buffer >> bits) & 0xff)
    }
  }
  // UTF-8 -> string
  return decodeURIComponent(bytes.map(b => `%${b.toString(16).padStart(2, '0')}`).join(''))
}

/** exp del JWT en milisegundos, o null si no se puede leer */
export function getJwtExp(token) {
  try {
    const payload = JSON.parse(decodeBase64Url(String(token).split('.')[1] ?? ''))
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null
  } catch {
    return null
  }
}

/** Sin exp legible se considera vencido */
export function isTokenExpired(token, now = Date.now()) {
  const exp = getJwtExp(token)
  return !exp || exp <= now
}
