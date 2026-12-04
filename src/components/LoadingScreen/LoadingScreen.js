import { StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Logo from '../Logo/Logo'
import Spinner from '../Spinner/Spinner'
import { colors, fonts } from '@/theme'

// Pantalla de carga al abrir la app, mientras se validan las credenciales guardadas.
// Todo centrado: logo, "Bienvenido", los mensajes y el Spinner. Sin la barra rosa de cabecera.
// fontsReady: si las fuentes todavía no cargaron se usan las del sistema.
export default function LoadingScreen({ fontsReady = true }) {
  const title = fontsReady ? { fontFamily: fonts.title } : styles.systemBold
  const body = fontsReady ? { fontFamily: fonts.regular } : null
  const medium = fontsReady ? { fontFamily: fonts.medium } : null

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.content}>
        <Logo size={52} fontsReady={fontsReady} />
        <Text style={[styles.welcome, title]}>Bienvenido</Text>
        <View style={styles.messages}>
          <Text style={[styles.text, medium]}>Aguarde un instante</Text>
          <Text style={[styles.hint, body]}>Estamos validando sus credenciales</Text>
        </View>
        <Spinner />
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 20,
  },
  welcome: {
    fontSize: 28,
    color: colors.text,
    textAlign: 'center',
  },
  messages: {
    alignItems: 'center',
    gap: 4,
  },
  text: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  hint: {
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
  },
  systemBold: {
    fontWeight: '600',
  },
})
