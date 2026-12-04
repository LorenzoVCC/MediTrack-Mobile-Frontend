import { memo, useCallback, useMemo } from 'react'
import { FlatList, StyleSheet, Text } from 'react-native'
import { router } from 'expo-router'
import Screen from '@/components/Screen/Screen'
import ScreenTitle from '@/components/ScreenTitle/ScreenTitle'
import TurnoCard from '@/components/TurnoCard/TurnoCard'
import BottomBar from '@/components/BottomBar/BottomBar'
import Button from '@/components/Button/Button'
import CenteredSpinner from '@/components/CenteredSpinner/CenteredSpinner'
import ErrorState from '@/components/ErrorState/ErrorState'
import useApiData from '@/hooks/useApiData'
import useRefreshOnFocus from '@/hooks/useRefreshOnFocus'
import { getMyAppointments } from '@/services/patientPortalService'
import { formatLongDate } from '@/utils/dates'
import { doctorFullName, getDisplayStatus, isUpcoming, sortAppointments } from '@/utils/appointments'
import ListEntryItem from '@/components/ListEntryItem/ListEntryItem'
import useListEntrance from '@/hooks/useListEntrance'
import { colors, fonts } from '@/theme'

const EMPTY = []
const keyExtractor = a => String(a.id)
const openTurno = id => router.push({ pathname: '/turnos/detalle', params: { modo: 'ver', id } })

// Fila memoizada: con el mismo turno (misma referencia) no se vuelve a renderizar
const TurnoRow = memo(function TurnoRow({ item, index, progress }) {
  return (
    <ListEntryItem index={index} progress={progress}>
      <TurnoCard
        id={item.id}
        date={formatLongDate(item.date)}
        time={`${item.startTime} hs`}
        doctorName={doctorFullName(item)}
        status={getDisplayStatus(item)}
        muted={!isUpcoming(item)}
        onPress={openTurno}
      />
    </ListEntryItem>
  )
})

// Lista de turnos (GET /api/me/appointments). Se refresca al volver a la pestaña o desde un detalle
// (después de reservar o cancelar), sin spinner a pantalla completa.
export default function TurnosScreen() {
  const { data, error, initialLoading, refreshIfStale, retry } = useApiData(getMyAppointments)
  useRefreshOnFocus(refreshIfStale)
  const appointments = useMemo(() => (data ? sortAppointments(data) : EMPTY), [data])
  const upcomingCount = appointments.filter(a => isUpcoming(a)).length
  const subtitle = upcomingCount === 1 ? '1 turno próximo' : `${upcomingCount} turnos próximos`
  const entrance = useListEntrance(!initialLoading && !error)

  const renderItem = useCallback(
    ({ item, index }) => <TurnoRow item={item} index={index} progress={entrance} />,
    [entrance],
  )

  const openNewTurno = () => router.push({ pathname: '/turnos/detalle', params: { modo: 'crear' } })

  if (initialLoading || error) {
    return (
      <Screen>
        {initialLoading ? <CenteredSpinner /> : <ErrorState message={error.message} onRetry={retry} />}
      </Screen>
    )
  }

  return (
    <Screen>
      <FlatList
        data={appointments}
        keyExtractor={keyExtractor}
        // Pocas tarjetas en el primer render: menos trabajo de JS al montar la pantalla
        initialNumToRender={6}
        contentContainerStyle={styles.list}
        ListHeaderComponent={<ScreenTitle title="Mis turnos" subtitle={subtitle} />}
        ListEmptyComponent={<Text style={styles.empty}>Todavía no tenés turnos.</Text>}
        renderItem={renderItem}
      />

      <BottomBar>
        <Button label="Reservar Turno" onPress={openNewTurno} />
      </BottomBar>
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
