import { useCallback, useRef } from 'react'
import { useFocusEffect } from 'expo-router'
import { TAB_SLIDE } from '@/components/TabBar/TabBar'

// Margen para arrancar recién cuando terminó el deslizamiento de la pestaña
const AFTER_TRANSITION_MS = 80

// Vuelve a pedir los datos cada vez que la pantalla gana el foco (las pestañas quedan montadas).
// No corre en el primer foco (ya está la carga inicial) y se difiere hasta que termina la
// transición de pestaña, para no trabar la animación con el render de los datos nuevos.
// InteractionManager ya no existe en react-native 0.88: después del timeout se usa
// requestIdleCallback si está disponible, o se llama directo.
export default function useRefreshOnFocus(refresh) {
  const refreshRef = useRef(refresh)
  refreshRef.current = refresh
  const firstFocus = useRef(true)

  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false
        return undefined
      }
      let idleId = null
      const timer = setTimeout(() => {
        if (typeof requestIdleCallback === 'function') {
          idleId = requestIdleCallback(() => {
            idleId = null
            refreshRef.current?.()
          })
        } else {
          refreshRef.current?.()
        }
      }, TAB_SLIDE.duration + AFTER_TRANSITION_MS)
      return () => {
        clearTimeout(timer)
        if (idleId !== null && typeof cancelIdleCallback === 'function') cancelIdleCallback(idleId)
      }
    }, []),
  )
}
