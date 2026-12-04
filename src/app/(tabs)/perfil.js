import { useEffect, useRef, useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native'
import { router } from 'expo-router'
import Screen from '@/components/Screen/Screen'
import ScreenTitle from '@/components/ScreenTitle/ScreenTitle'
import InfoBlock from '@/components/InfoBlock/InfoBlock'
import FormField from '@/components/FormField/FormField'
import BottomBar from '@/components/BottomBar/BottomBar'
import Button from '@/components/Button/Button'
import Spinner from '@/components/Spinner/Spinner'
import CenteredSpinner from '@/components/CenteredSpinner/CenteredSpinner'
import ErrorState from '@/components/ErrorState/ErrorState'
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog'
import LogoutIcon from '@/components/LogoutIcon/LogoutIcon'
import { useToast } from '@/components/Toast/Toast'
import { useAuth } from '@/context/AuthContext'
import useApiData, { invalidateApiData } from '@/hooks/useApiData'
import useRefreshOnFocus from '@/hooks/useRefreshOnFocus'
import { getMyProfile, updateMyProfile } from '@/services/patientPortalService'
import { formatShortDate, maskShortDate, parseShortDate } from '@/utils/dates'
import { validatePersonFields } from '@/utils/validation'
import { colors } from '@/theme'

// Perfil del paciente: GET y PUT /api/me/profile.
// DNI y correo se muestran pero no se editan: el back no los permite (UpdateMyProfileDto no los tiene).
const FIELDS = ['firstName', 'lastName', 'dateOfBirth', 'phoneNumber', 'healthInsurance', 'insuranceNumber']

const toForm = (profile) => ({
  firstName: profile?.firstName ?? '',
  lastName: profile?.lastName ?? '',
  dateOfBirth: formatShortDate(profile?.dateOfBirth), // "dd/mm/aaaa"
  phoneNumber: profile?.phoneNumber ?? '',
  healthInsurance: profile?.healthInsurance ?? '',
  insuranceNumber: profile?.insuranceNumber ?? '',
})

const sameForm = (a, b) => FIELDS.every(f => a[f] === b[f])

const logoutIcon = color => <LogoutIcon color={color} />

export default function PerfilScreen() {
  const showToast = useToast()
  const { signOut } = useAuth()
  const { data: profile, setData: setProfile, error, initialLoading, refreshIfStale, retry } = useApiData(getMyProfile)
  useRefreshOnFocus(refreshIfStale)

  const original = profile ? toForm(profile) : null
  const [form, setForm] = useState(() => toForm(null))
  const [submitting, setSubmitting] = useState(false)
  const [logoutVisible, setLogoutVisible] = useState(false)

  // Cuando llegan datos nuevos del back (primera carga o refresco), se cargan en el formulario
  // solo si el usuario no tiene cambios sin guardar
  const lastOriginal = useRef(null)
  useEffect(() => {
    if (!profile) return
    const next = toForm(profile)
    // Se lee la ref ANTES: el updater corre más tarde, cuando lastOriginal ya apunta a `next`
    const previous = lastOriginal.current
    // Los datos recibidos no cambiaron: no hace falta tocar el formulario (evita un render)
    if (previous && sameForm(next, previous)) return
    setForm(prev => (!previous || sameForm(prev, previous) ? next : prev))
    lastOriginal.current = next
  }, [profile])

  const hasChanges = original ? !sameForm(form, original) : false
  const errors = validatePersonFields(form)
  const isValid = Object.keys(errors).length === 0

  const setField = (field) => (value) => setForm(prev => ({ ...prev, [field]: value }))

  const handleCancel = () => {
    if (original) setForm(original)
    router.navigate('/turnos')
  }

  const handleSave = async () => {
    if (!hasChanges || !isValid || submitting) return
    setSubmitting(true)
    const dto = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      dateOfBirth: parseShortDate(form.dateOfBirth), // "yyyy-MM-dd"
      phoneNumber: form.phoneNumber.trim(),
      healthInsurance: form.healthInsurance.trim(),
      insuranceNumber: form.insuranceNumber.trim(),
    }
    try {
      const updated = await updateMyProfile(dto)
      const nextProfile = updated ?? { ...profile, ...dto }
      // Los valores guardados pasan a ser los nuevos originales
      lastOriginal.current = toForm(nextProfile)
      setForm(toForm(nextProfile))
      setProfile(nextProfile)
      invalidateApiData()
      showToast('Datos guardados')
      router.navigate('/turnos')
    } catch (e) {
      showToast(e?.message || 'No se pudieron guardar los datos', { type: 'error' })
    } finally {
      setSubmitting(false)
    }
  }

  if (initialLoading || error) {
    return (
      <Screen>
        {initialLoading ? <CenteredSpinner /> : <ErrorState message={error.message} onRetry={retry} />}
      </Screen>
    )
  }

  const editable = !submitting

  return (
    <Screen>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <ScreenTitle title="Mi perfil" subtitle="Datos personales del paciente" />
          <InfoBlock title="Datos personales">
            <FormField
              label="Nombre"
              value={form.firstName}
              onChangeText={setField('firstName')}
              error={errors.firstName}
              placeholder="Tu nombre"
              autoCapitalize="words"
              autoComplete="given-name"
              returnKeyType="next"
              editable={editable}
            />
            <FormField
              label="Apellido"
              value={form.lastName}
              onChangeText={setField('lastName')}
              error={errors.lastName}
              placeholder="Tu apellido"
              autoCapitalize="words"
              autoComplete="family-name"
              returnKeyType="next"
              editable={editable}
            />
            <FormField
              label="Fecha de nacimiento"
              value={form.dateOfBirth}
              onChangeText={text => setField('dateOfBirth')(maskShortDate(text))}
              error={form.dateOfBirth.length === 10 || !form.dateOfBirth ? errors.dateOfBirth : undefined}
              placeholder="dd/mm/aaaa"
              keyboardType="number-pad"
              maxLength={10}
              editable={editable}
            />
            <FormField label="DNI" value={profile?.dni} readOnly />
            <FormField
              label="Teléfono"
              value={form.phoneNumber}
              onChangeText={setField('phoneNumber')}
              error={errors.phoneNumber}
              placeholder="Ej: 3511234567"
              keyboardType="phone-pad"
              autoComplete="tel"
              editable={editable}
            />
          </InfoBlock>

          <InfoBlock title="Cobertura">
            <FormField
              label="Obra social"
              value={form.healthInsurance}
              onChangeText={setField('healthInsurance')}
              placeholder="Ej: OSDE"
              autoCapitalize="words"
              editable={editable}
            />
            <FormField
              label="Número de afiliado"
              value={form.insuranceNumber}
              onChangeText={setField('insuranceNumber')}
              placeholder="Número de afiliado"
              autoCapitalize="none"
              editable={editable}
            />
          </InfoBlock>

          <InfoBlock title="Cuenta">
            <FormField label="Correo" value={profile?.email} readOnly hint="El correo no se puede modificar" />
          </InfoBlock>

          <View style={styles.logout}>
            <Button
              label="Cerrar sesión"
              icon={logoutIcon}
              disabled={submitting}
              onPress={() => setLogoutVisible(true)}
            />
          </View>
        </ScrollView>

        {submitting ? (
          <View style={styles.sending}>
            <Spinner size={56} />
          </View>
        ) : (
          <BottomBar>
            <Button label="Cancelar" variant="secondary" onPress={handleCancel} />
            <Button label="Guardar" disabled={!hasChanges || !isValid} onPress={handleSave} />
          </BottomBar>
        )}
      </KeyboardAvoidingView>

      <ConfirmDialog
        visible={logoutVisible}
        title="¿Desea cerrar sesión?"
        message="Vas a tener que volver a ingresar con tu correo y clave"
        leftLabel="Cancelar"
        leftVariant="secondary"
        onLeft={() => setLogoutVisible(false)}
        rightLabel="Cerrar sesión"
        onRight={() => {
          setLogoutVisible(false)
          signOut()
        }}
        // Tocar afuera o "atrás" cierra el diálogo sin cerrar sesión
        onDismiss={() => setLogoutVisible(false)}
      />
    </Screen>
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
  logout: {
    flexDirection: 'row',
    marginTop: 8,
  },
  sending: {
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
})
