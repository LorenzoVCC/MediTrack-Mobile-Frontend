import LottieView from 'lottie-react-native'
import spinner from '../../../assets/spinner/spinner.json'

// Aro rojo MediTrack (Lottie, lienzo cuadrado de 320x320). Se usa en todas las cargas y envíos.
export default function Spinner({ size = 96, style }) {
  return (
    <LottieView
      source={spinner}
      autoPlay
      loop
      style={[{ width: size, height: size }, style]}
      accessibilityRole="progressbar"
      accessibilityLabel="Cargando"
    />
  )
}
