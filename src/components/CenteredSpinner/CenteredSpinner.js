import { StyleSheet, View } from 'react-native'
import Spinner from '../Spinner/Spinner'

// Spinner centrado en el área de contenido (primera carga de una pantalla)
export default function CenteredSpinner() {
  return (
    <View style={styles.root}>
      <Spinner />
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
