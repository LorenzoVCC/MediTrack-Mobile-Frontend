import { StyleSheet, Text } from 'react-native'
import { colors, fonts } from '@/theme'

// Logo de MediTrack (por ahora texto): grande, centrado, Fraunces SemiBold en el color de acento.
// Se usa en Carga, Login y Registro.
// fontsReady: en la pantalla de carga las fuentes pueden no haber cargado; ahí se usa la del sistema.
export default function Logo({ size = 44, fontsReady = true, style }) {
  return (
    <Text
      style={[styles.logo, fontsReady ? styles.font : styles.systemFont, { fontSize: size, lineHeight: Math.round(size * 1.2) }, style]}
      accessibilityRole="header"
      accessibilityLabel="MediTrack"
    >
      MediTrack
    </Text>
  )
}

const styles = StyleSheet.create({
  logo: {
    color: colors.accent,
    textAlign: 'center',
  },
  font: {
    fontFamily: fonts.title,
  },
  systemFont: {
    fontWeight: '600',
  },
})
