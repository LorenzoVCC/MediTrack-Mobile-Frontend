import { useCallback, useEffect, useRef } from 'react'
import { useFocusEffect } from 'expo-router'
import { Easing, ReduceMotion, useSharedValue, withTiming } from 'react-native-reanimated'
import { ENTRANCE_TOTAL_MS } from '@/components/ListEntryItem/ListEntryItem'

// Entrada escalonada de una lista, la primera vez que la pantalla se MUESTRA (primer foco), no al montarse:
// las pestañas se precargan ocultas, y así la animación no se gasta mientras nadie la ve.
// ready: la lista ya tiene datos (con datos del back, la animación espera a que termine la primera carga).
// Devuelve un único shared value (0 -> 1) que corre en el hilo de UI; cada tarjeta (ListEntryItem) calcula
// su propio tramo. No vuelve a animar al hacer scroll ni al volver a la pestaña.
// Con "reducir movimiento" activado en el sistema, las tarjetas aparecen directo.
export default function useListEntrance(ready = true) {
  const progress = useSharedValue(0)
  const started = useRef(false)
  const focused = useRef(false)
  const readyRef = useRef(ready)
  readyRef.current = ready

  const tryStart = useCallback(() => {
    if (started.current || !focused.current || !readyRef.current) return
    started.current = true
    progress.value = withTiming(1, {
      duration: ENTRANCE_TOTAL_MS,
      easing: Easing.linear,
      reduceMotion: ReduceMotion.System,
    })
  }, [progress])

  useFocusEffect(
    useCallback(() => {
      focused.current = true
      tryStart()
      return () => {
        focused.current = false
      }
    }, [tryStart]),
  )

  useEffect(() => {
    if (ready) tryStart()
  }, [ready, tryStart])

  return progress
}
