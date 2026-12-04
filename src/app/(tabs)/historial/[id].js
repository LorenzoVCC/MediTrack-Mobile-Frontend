import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import Screen from '@/components/Screen/Screen'
import ScreenTitle from '@/components/ScreenTitle/ScreenTitle'
import InfoBlock from '@/components/InfoBlock/InfoBlock'
import FormField from '@/components/FormField/FormField'
import BottomBar from '@/components/BottomBar/BottomBar'
import Button from '@/components/Button/Button'
import CenteredSpinner from '@/components/CenteredSpinner/CenteredSpinner'
import ErrorState from '@/components/ErrorState/ErrorState'
import useApiData from '@/hooks/useApiData'
import { getMyConsultations } from '@/services/patientPortalService'
import { formatLongDate } from '@/utils/dates'
import { doctorFullName } from '@/utils/appointments'
import { getMeasurementRows } from '@/utils/measurement'
import { colors, fonts } from '@/theme'

// Detalle de una consulta, solo lectura.
// El back no tiene un GET por id para el paciente: se busca en GET /api/me/consultations.
export default function ConsultaDetalleScreen() {
  const { id } = useLocalSearchParams()
  const { data, error, initialLoading, retry } = useApiData(getMyConsultations)
  const consultation = data?.find(c => String(c.id) === String(id))
  const measurements = getMeasurementRows(consultation?.measurement)

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/historial'))

  return (
    <Screen>
      {initialLoading ? (
        <CenteredSpinner />
      ) : error ? (
        <ErrorState message={error.message} onRetry={retry} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <ScreenTitle title="Detalle de la consulta" />

          {!consultation && <Text style={styles.empty}>No encontramos esta consulta.</Text>}

          {consultation && (
            <InfoBlock title="Información de la consulta">
              <FormField label="Motivo" value={consultation.reason} readOnly />
              <FormField label="Descripción" value={consultation.description} readOnly collapsible />
              <FormField label="Fecha" value={formatLongDate(consultation.date)} readOnly />
              <FormField label="Doctor" value={doctorFullName(consultation)} readOnly />
            </InfoBlock>
          )}

          {measurements.length > 0 && (
            <InfoBlock title="Mediciones">
              <View style={styles.grid}>
                {measurements.map(m => (
                  <FormField key={m.key} label={m.unit ? `${m.label} (${m.unit})` : m.label} value={m.value} readOnly style={styles.cell} />
                ))}
              </View>
            </InfoBlock>
          )}
        </ScrollView>
      )}

      <BottomBar>
        <Button label="Volver" variant="secondary" onPress={goBack} />
      </BottomBar>
    </Screen>
  )
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    gap: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  cell: {
    flexGrow: 1,
    flexBasis: '45%',
  },
  empty: {
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.textSecondary,
  },
})
