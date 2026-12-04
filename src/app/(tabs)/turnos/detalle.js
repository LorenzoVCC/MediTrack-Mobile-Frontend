import { useEffect, useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import Screen from '@/components/Screen/Screen'
import ScreenTitle from '@/components/ScreenTitle/ScreenTitle'
import InfoBlock from '@/components/InfoBlock/InfoBlock'
import Dropdown from '@/components/Dropdown/Dropdown'
import StatusBadge from '@/components/StatusBadge/StatusBadge'
import BottomBar from '@/components/BottomBar/BottomBar'
import Button from '@/components/Button/Button'
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog'
import Spinner from '@/components/Spinner/Spinner'
import CenteredSpinner from '@/components/CenteredSpinner/CenteredSpinner'
import ErrorState from '@/components/ErrorState/ErrorState'
import { useToast } from '@/components/Toast/Toast'
import useApiData, { invalidateApiData } from '@/hooks/useApiData'
import {
  bookAppointment,
  cancelMyAppointment,
  getAvailableSlots,
  getMyAppointments,
  getMyDoctors,
  getSlotRange,
} from '@/services/patientPortalService'
import { formatLongDate } from '@/utils/dates'
import { POR_CONFIRMAR, doctorFullName, getDisplayStatus, isUpcoming } from '@/utils/appointments'
import { colors, fonts } from '@/theme'

const EMPTY = []
const SLOT_TAKEN_MESSAGE = 'Ese horario ya no está disponible'

const doctorOption = (doctor) => ({
  value: String(doctor.id),
  label: doctorFullName(doctor),
})

const goToList = () => (router.canGoBack() ? router.back() : router.replace('/turnos'))

// Detalle de turno. Un solo componente para los dos modos (parámetro "modo"):
//   crear: viene de "Reservar Turno". Se elige doctor -> fecha -> hora.
//   ver:   viene de tocar una tarjeta. Todo deshabilitado; se puede cancelar si es próximo.
// Al volver, la lista se refresca sola (useRefreshOnFocus).
export default function TurnoDetalleScreen() {
  const { modo, id } = useLocalSearchParams()

  return (
    <Screen>
      {modo === 'ver' ? <VerTurno id={id} /> : <CrearTurno />}
    </Screen>
  )
}

function StatusField({ status }) {
  return (
    <View style={styles.statusField}>
      <Text style={styles.statusLabel}>Estado</Text>
      <StatusBadge status={status} />
    </View>
  )
}

// Barra inferior mientras se envía: solo el Spinner
function SendingBar() {
  return (
    <View style={styles.sending}>
      <Spinner size={56} />
    </View>
  )
}

function CrearTurno() {
  const showToast = useToast()
  const doctorsQuery = useApiData(getMyDoctors)
  const doctors = doctorsQuery.data ?? EMPTY
  const [doctorId, setDoctorId] = useState(null)
  const [date, setDate] = useState(null)
  const [time, setTime] = useState(null)
  const [confirmVisible, setConfirmVisible] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Como la web: con un solo doctor, queda elegido de entrada
  useEffect(() => {
    if (doctors.length === 1) setDoctorId(prev => prev ?? String(doctors[0].id))
  }, [doctors])

  // Horarios libres del doctor elegido, de mañana a +30 días
  const slotsQuery = useApiData(() => {
    if (!doctorId) return Promise.resolve(EMPTY)
    const { from, to } = getSlotRange()
    return getAvailableSlots(doctorId, from, to)
  }, [doctorId])
  const slotsLoading = Boolean(doctorId) && slotsQuery.initialLoading
  const slots = !doctorId || slotsLoading || slotsQuery.error ? EMPTY : slotsQuery.data ?? EMPTY

  const dateOptions = useMemo(
    () => [...new Set(slots.map(s => s.date))].sort().map(d => ({ value: d, label: formatLongDate(d) })),
    [slots],
  )
  const timeOptions = useMemo(
    () =>
      slots
        .filter(s => s.date === date)
        .sort((a, b) => a.startTime.localeCompare(b.startTime))
        .map(s => ({ value: s.startTime, label: `${s.startTime} hs` })),
    [slots, date],
  )

  const canSave = Boolean(doctorId && date && time) && !submitting
  const noSlots = Boolean(doctorId) && !slotsLoading && !slotsQuery.error && dateOptions.length === 0

  // Cambiar el doctor descarta fecha y hora; cambiar la fecha descarta la hora
  const handleDoctorChange = (value) => {
    setDoctorId(value)
    setDate(null)
    setTime(null)
  }
  const handleDateChange = (value) => {
    setDate(value)
    setTime(null)
  }

  const handleSave = async () => {
    if (!canSave) return
    setSubmitting(true)
    try {
      await bookAppointment({ doctorId, date, startTime: time })
      // La lista de turnos refresca al volver aunque la haya pedido hace poco
      invalidateApiData()
      showToast('Turno reservado')
      goToList()
    } catch (e) {
      setSubmitting(false)
      if (e?.status === 409) {
        // Alguien lo reservó antes: se recargan los horarios y se vuelve a elegir fecha y hora
        showToast(SLOT_TAKEN_MESSAGE, { type: 'error' })
        setDate(null)
        setTime(null)
        slotsQuery.retry()
      } else {
        showToast(e?.message || 'No se pudo reservar el turno', { type: 'error' })
      }
    }
  }

  if (doctorsQuery.initialLoading) return <CenteredSpinner />
  if (doctorsQuery.error) return <ErrorState message={doctorsQuery.error.message} onRetry={doctorsQuery.retry} />

  let datePlaceholder = 'Seleccionar fecha'
  if (!doctorId) datePlaceholder = 'Primero elegí un doctor'
  else if (slotsLoading) datePlaceholder = 'Buscando horarios…'
  else if (slotsQuery.error) datePlaceholder = 'No se pudieron cargar los horarios'
  else if (noSlots) datePlaceholder = 'Sin fechas disponibles'

  return (
    <>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenTitle title="Reservar turno" />
        <InfoBlock title="Información del turno">
          <Dropdown
            label="Doctor"
            options={doctors.map(doctorOption)}
            value={doctorId}
            onChange={handleDoctorChange}
            placeholder={doctors.length ? 'Seleccionar doctor' : 'Sin doctores'}
            staticIfSingle
            disabled={submitting}
          />
          <Dropdown
            label="Fecha"
            options={dateOptions}
            value={date}
            onChange={handleDateChange}
            placeholder={datePlaceholder}
            disabled={!doctorId || slotsLoading || noSlots || Boolean(slotsQuery.error) || submitting}
          />
          {slotsQuery.error && doctorId ? (
            <Pressable accessibilityRole="button" onPress={slotsQuery.retry} hitSlop={8} style={styles.retry}>
              <Text style={styles.retryText}>Reintentar</Text>
            </Pressable>
          ) : null}
          <Dropdown
            label="Hora"
            options={timeOptions}
            value={time}
            onChange={setTime}
            placeholder={date ? 'Seleccionar hora' : 'Primero elegí una fecha'}
            disabled={!date || submitting}
          />
          <StatusField status={POR_CONFIRMAR} />
        </InfoBlock>
      </ScrollView>

      {submitting ? (
        <SendingBar />
      ) : (
        <BottomBar>
          <Button label="Cancelar" variant="secondary" onPress={() => setConfirmVisible(true)} />
          <Button label="Guardar" disabled={!canSave} onPress={handleSave} />
        </BottomBar>
      )}

      <ConfirmDialog
        visible={confirmVisible}
        title="¿Desea cancelar el turno?"
        message="Se perderán los datos ingresados"
        leftLabel="Cancelar"
        onLeft={() => {
          setConfirmVisible(false)
          goToList()
        }}
        rightLabel="Conservar Reserva"
        onRight={() => setConfirmVisible(false)}
      />
    </>
  )
}

function VerTurno({ id }) {
  const showToast = useToast()
  const { data, error, initialLoading, retry, reload } = useApiData(getMyAppointments)
  const [confirmVisible, setConfirmVisible] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const appointment = data?.find(a => String(a.id) === String(id))

  const handleCancel = async () => {
    setConfirmVisible(false)
    setCancelling(true)
    try {
      await cancelMyAppointment(id)
      invalidateApiData()
      showToast('Turno cancelado')
      goToList()
    } catch (e) {
      setCancelling(false)
      // 409: el turno ya no se puede cancelar (se recarga para mostrar su estado real)
      showToast(e?.message || 'No se pudo cancelar el turno', { type: 'error' })
      reload()
    }
  }

  if (initialLoading) return <CenteredSpinner />
  if (error) return <ErrorState message={error.message} onRetry={retry} />

  if (!appointment) {
    return (
      <>
        <View style={styles.content}>
          <Text style={styles.empty}>No encontramos este turno.</Text>
        </View>
        <View style={styles.flex} />
        <BottomBar>
          <Button label="Volver" variant="secondary" onPress={goToList} />
        </BottomBar>
      </>
    )
  }

  // Pasado o cancelado: solo "Volver"
  const canCancel = isUpcoming(appointment)

  return (
    <>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenTitle title="Detalle del turno" />
        <InfoBlock title="Información del turno">
          <Dropdown
            label="Doctor"
            options={[{ value: String(appointment.doctorId), label: doctorFullName(appointment) }]}
            value={String(appointment.doctorId)}
            disabled
          />
          <Dropdown
            label="Fecha"
            options={[{ value: appointment.date, label: formatLongDate(appointment.date) }]}
            value={appointment.date}
            disabled
          />
          <Dropdown
            label="Hora"
            options={[{ value: appointment.startTime, label: `${appointment.startTime} hs` }]}
            value={appointment.startTime}
            disabled
          />
          <StatusField status={getDisplayStatus(appointment)} />
        </InfoBlock>
      </ScrollView>

      {cancelling ? (
        <SendingBar />
      ) : (
        <BottomBar>
          {canCancel && <Button label="Cancelar turno" variant="destructive" onPress={() => setConfirmVisible(true)} />}
          <Button label="Volver" variant={canCancel ? 'primary' : 'secondary'} onPress={goToList} />
        </BottomBar>
      )}

      <ConfirmDialog
        visible={confirmVisible}
        title="¿Desea cancelar el turno?"
        message="El horario quedará libre"
        leftLabel="Cancelar turno"
        onLeft={handleCancel}
        rightLabel="Conservar turno"
        onRight={() => setConfirmVisible(false)}
      />
    </>
  )
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 16,
  },
  statusField: {
    gap: 6,
  },
  statusLabel: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.textSecondary,
  },
  retry: {
    alignSelf: 'flex-start',
    marginTop: -6,
  },
  retryText: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.accent,
  },
  sending: {
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  empty: {
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.textSecondary,
  },
})
