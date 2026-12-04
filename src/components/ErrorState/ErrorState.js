import { StyleSheet, Text, View } from 'react-native'
import Button from '../Button/Button'
import { colors, fonts } from '@/theme'

// Error al cargar una pantalla, con el botón "Reintentar"
export default function ErrorState({ message, onRetry }) {
  return (
    <View style={styles.root}>
      <Text style={styles.title}>No pudimos cargar los datos</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {onRetry ? (
        <View style={styles.action}>
          <Button label="Reintentar" variant="secondary" onPress={onRetry} />
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
  },
  title: {
    fontFamily: fonts.title,
    fontSize: 20,
    color: colors.text,
    textAlign: 'center',
  },
  message: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 21,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  action: {
    flexDirection: 'row',
    width: 200,
    marginTop: 12,
  },
})
