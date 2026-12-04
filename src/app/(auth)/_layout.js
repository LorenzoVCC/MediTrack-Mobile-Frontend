import { Stack } from 'expo-router'
import { colors } from '@/theme'

// Login y Registro (sin sesión). Registro entra desde la derecha.
const screenOptions = {
  headerShown: false,
  animation: 'slide_from_right',
  contentStyle: { backgroundColor: colors.background },
}

export default function AuthLayout() {
  return <Stack screenOptions={screenOptions} />
}

export const unstable_settings = {
  initialRouteName: 'login',
}
