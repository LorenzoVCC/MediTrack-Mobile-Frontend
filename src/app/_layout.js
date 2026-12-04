import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { useFonts } from 'expo-font'
// Se importa cada peso por separado para no sumar al bundle las variantes que no se usan
import { Fraunces_500Medium } from '@expo-google-fonts/fraunces/500Medium'
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold'
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular'
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium'
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold'
import { ToastProvider } from '@/components/Toast/Toast'
import LoadingScreen from '@/components/LoadingScreen/LoadingScreen'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import { colors } from '@/theme'

const screenOptions = {
  headerShown: false,
  animation: 'fade',
  contentStyle: { backgroundColor: colors.background },
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ToastProvider>
        <AuthProvider>
          <StatusBar style="dark" />
          <RootNavigator />
        </AuthProvider>
      </ToastProvider>
    </SafeAreaProvider>
  )
}

// Rutas protegidas: (auth) sin sesión, (tabs) con sesión.
// "index" (ruta "/") queda fuera de los guards y redirige a /turnos o a /login según la sesión.
function RootNavigator() {
  const { status } = useAuth()
  const [fontsLoaded, fontError] = useFonts({
    Fraunces_500Medium,
    Fraunces_600SemiBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  })

  // Si las fuentes fallan, se sigue con las del sistema
  const fontsReady = fontsLoaded || Boolean(fontError)
  if (!fontsReady || status === 'loading') return <LoadingScreen fontsReady={fontsLoaded} />

  const isAuthenticated = status === 'authenticated'

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" />
      {/* redirectTo: al ingresar o registrarse se cae en Turnos (no en la primera pestaña); al salir, en el Login */}
      <Stack.Protected guard={!isAuthenticated} redirectTo="/turnos">
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={isAuthenticated} redirectTo="/login">
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>
    </Stack>
  )
}
