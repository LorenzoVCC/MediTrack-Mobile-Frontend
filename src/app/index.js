import { Redirect } from 'expo-router'
import { useAuth } from '@/context/AuthContext'

// Ruta raíz "/": con sesión va a Turnos, sin sesión al Login.
// Al ingresar o cerrar sesión, los guards de _layout.js redirigen solos (redirectTo).
export default function Index() {
  const { status } = useAuth()
  return <Redirect href={status === 'authenticated' ? '/turnos' : '/login'} />
}
