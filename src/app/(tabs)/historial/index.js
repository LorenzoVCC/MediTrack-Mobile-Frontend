import { memo, useCallback, useMemo } from 'react'
import { FlatList, StyleSheet, Text } from 'react-native'
import { router } from 'expo-router'
import Screen from '@/components/Screen/Screen'
import ScreenTitle from '@/components/ScreenTitle/ScreenTitle'
import ConsultaCard from '@/components/ConsultaCard/ConsultaCard'
import CenteredSpinner from '@/components/CenteredSpinner/CenteredSpinner'
import ErrorState from '@/components/ErrorState/ErrorState'
import useApiData from '@/hooks/useApiData'
import useRefreshOnFocus from '@/hooks/useRefreshOnFocus'
import { getMyConsultations } from '@/services/patientPortalService'
import { formatLongDate, parseLocalDate } from '@/utils/dates'
import { doctorFullName } from '@/utils/appointments'
import ListEntryItem from '@/components/ListEntryItem/ListEntryItem'
import useListEntrance from '@/hooks/useListEntrance'
import { colors, fonts } from '@/theme'

const EMPTY = []
// La más reciente primero
const byDateDesc = (a, b) => (parseLocalDate(b.date)?.getTime() ?? 0) - (parseLocalDate(a.date)?.getTime() ?? 0)

const keyExtractor = c => String(c.id)
const openConsulta = id => router.push(`/historial/${id}`)

// Fila memoizada: con la misma consulta (misma referencia) no se vuelve a renderizar
const ConsultaRow = memo(function ConsultaRow({ item, index, progress }) {
  return (
    <ListEntryItem index={index} progress={progress}>
      <ConsultaCard
        id={item.id}
        date={formatLongDate(item.date)}
        reason={item.reason}
        doctorName={doctorFullName(item)}
        onPress={openConsulta}
      />
    </ListEntryItem>
  )
})

export default function HistorialScreen() {
  const { data, error, initialLoading, refreshIfStale, retry } = useApiData(getMyConsultations)
  // Al volver a la pestaña, refresca sin spinner (después de la transición) si los datos no son recientes
  useRefreshOnFocus(refreshIfStale)
  const consultations = useMemo(() => (data ? [...data].sort(byDateDesc) : EMPTY), [data])
  const count = consultations.length === 1 ? '1 consulta' : `${consultations.length} consultas`
  const entrance = useListEntrance(!initialLoading && !error)

  const renderItem = useCallback(
    ({ item, index }) => <ConsultaRow item={item} index={index} progress={entrance} />,
    [entrance],
  )

  if (initialLoading) {
    return (
      <Screen>
        <CenteredSpinner />
      </Screen>
    )
  }

  if (error) {
    return (
      <Screen>
        <ErrorState message={error.message} onRetry={retry} />
      </Screen>
    )
  }

  return (
    <Screen>
      <FlatList
        data={consultations}
        keyExtractor={keyExtractor}
        // Pocas tarjetas en el primer render: menos trabajo de JS al montar la pantalla
        initialNumToRender={6}
        contentContainerStyle={styles.list}
        ListHeaderComponent={<ScreenTitle title="Historial de consultas" subtitle={consultations.length ? count : null} />}
        ListEmptyComponent={<Text style={styles.empty}>Todavía no hay consultas registradas.</Text>}
        renderItem={renderItem}
      />
    </Screen>
  )
}

const styles = StyleSheet.create({
  list: {
    padding: 16,
    gap: 12,
  },
  empty: {
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.textSecondary,
  },
})
