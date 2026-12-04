import { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native'
import { router } from 'expo-router'
import Screen from '@/components/Screen/Screen'
import Logo from '@/components/Logo/Logo'
import FormField from '@/components/FormField/FormField'
import BottomBar from '@/components/BottomBar/BottomBar'
import Button from '@/components/Button/Button'
import Spinner from '@/components/Spinner/Spinner'
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog'
import { useToast } from '@/components/Toast/Toast'
import { useAuth } from '@/context/AuthContext'
import { registerPatient } from '@/services/authService'
import { maskShortDate, parseShortDate } from '@/utils/dates'
import { isValidEmail, onlyDigits, validatePersonFields } from '@/utils/validation'
import { colors, fonts } from '@/theme'

const EMPTY_FORM = {
  firstName: '',
  lastName: '',
  dateOfBirth: '',
  dni: '',
  phoneNumber: '',
  healthInsurance: '',
  insuranceNumber: '',
  email: '',
  password: '',
  confirmPassword: '',
}

function validate(form) {
  const errors = validatePersonFields(form)
  if (!form.dni) errors.dni = 'Completá el DNI'
  else if (form.dni.length < 6) errors.dni = 'Ingresá un DNI válido'
  if (!form.email.trim()) errors.email = 'Completá el correo'
  else if (!isValidEmail(form.email)) errors.email = 'Ingresá un correo válido'
  if (form.password.length < 6) errors.password = 'La clave debe tener al menos 6 caracteres'
  if (!form.confirmPassword) errors.confirmPassword = 'Repetí la clave'
  else if (form.confirmPassword !== form.password) errors.confirmPassword = 'Las claves no coinciden'
  return errors
}

// Grupo de campos sin recuadro: subtítulo chico y los campos debajo
function FieldGroup({ title, children }) {
  return (
    <View style={styles.group}>
      <Text style={styles.groupTitle}>{title}</Text>
      {children}
    </View>
  )
}

const goToLogin = () => (router.canGoBack() ? router.back() : router.replace('/login'))

export default function RegisterScreen() {
  const { signIn } = useAuth()
  const showToast = useToast()
  const [form, setForm] = useState(EMPTY_FORM)
  // Los errores de un campo se muestran recién cuando se lo tocó (o al intentar guardar)
  const [touched, setTouched] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState(null)
  const [confirmVisible, setConfirmVisible] = useState(false)

  const errors = validate(form)
  const isValid = Object.keys(errors).length === 0
  const isEmpty = Object.values(form).every(v => v === '')

  const setField = (field, transform) => (value) => {
    setForm(prev => ({ ...prev, [field]: transform ? transform(value) : value }))
    if (serverError) setServerError(null)
  }
  const touch = (field) => () => setTouched(prev => (prev[field] ? prev : { ...prev, [field]: true }))
  const errorFor = (field) => (touched[field] ? errors[field] : undefined)

  // Props comunes de cada campo editable
  const field = (name, extra = {}) => ({
    value: form[name],
    onChangeText: setField(name, extra.transform),
    onBlur: touch(name),
    error: errorFor(name),
    editable: !submitting,
  })

  const handleCancel = () => {
    if (isEmpty) goToLogin()
    else setConfirmVisible(true)
  }

  const handleSave = async () => {
    if (!isValid || submitting) {
      setTouched(Object.fromEntries(Object.keys(EMPTY_FORM).map(k => [k, true])))
      return
    }
    setSubmitting(true)
    setServerError(null)
    try {
      const response = await registerPatient({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        dateOfBirth: parseShortDate(form.dateOfBirth), // "yyyy-MM-dd"
        dni: form.dni,
        phoneNumber: form.phoneNumber.trim(),
        healthInsurance: form.healthInsurance.trim(),
        insuranceNumber: form.insuranceNumber.trim(),
        email: form.email.trim(),
        password: form.password,
      })
      // Queda logueado: el guard de _layout.js lleva a Turnos
      await signIn(response)
    } catch (e) {
      // 409: el back avisa que ya existe una cuenta con ese correo o DNI
      const message = e?.message || 'No se pudo completar el registro'
      setServerError(message)
      showToast(message, { type: 'error' })
      setSubmitting(false)
    }
  }

  return (
    <Screen header={false}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={styles.heading}>
            <Logo />
            <Text style={styles.title} accessibilityRole="header">Registrarse</Text>
          </View>

          <FieldGroup title="Datos personales">
            <FormField label="Nombre" {...field('firstName')} placeholder="Tu nombre" autoCapitalize="words" autoComplete="given-name" />
            <FormField label="Apellido" {...field('lastName')} placeholder="Tu apellido" autoCapitalize="words" autoComplete="family-name" />
            <FormField
              label="Fecha de nacimiento"
              {...field('dateOfBirth', { transform: maskShortDate })}
              placeholder="dd/mm/aaaa"
              keyboardType="number-pad"
              maxLength={10}
            />
            <FormField
              label="DNI"
              {...field('dni', { transform: text => onlyDigits(text).slice(0, 10) })}
              placeholder="Sin puntos"
              keyboardType="number-pad"
              maxLength={10}
            />
            <FormField label="Teléfono" {...field('phoneNumber')} placeholder="Ej: 3511234567" keyboardType="phone-pad" autoComplete="tel" />
          </FieldGroup>

          <FieldGroup title="Cobertura (opcional)">
            <FormField label="Obra social" {...field('healthInsurance')} placeholder="Ej: OSDE" autoCapitalize="words" />
            <FormField label="Número de afiliado" {...field('insuranceNumber')} placeholder="Número de afiliado" autoCapitalize="none" />
          </FieldGroup>

          <FieldGroup title="Cuenta">
            <FormField
              label="Correo"
              {...field('email')}
              placeholder="nombre@correo.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
            />
            <FormField
              label="Clave"
              {...field('password')}
              placeholder="Mínimo 6 caracteres"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              hint="Mínimo 6 caracteres"
            />
            <FormField
              label="Repetir clave"
              {...field('confirmPassword')}
              placeholder="Repetí tu clave"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
            />
          </FieldGroup>

          {serverError ? <Text style={styles.error} accessibilityLiveRegion="polite">{serverError}</Text> : null}
        </ScrollView>

        <View style={styles.bottom}>
          {submitting ? (
            <View style={styles.sending}>
              <Spinner size={56} />
            </View>
          ) : (
            <BottomBar>
              <Button label="Cancelar" variant="secondary" onPress={handleCancel} />
              <Button label="Guardar" disabled={!isValid} onPress={handleSave} />
            </BottomBar>
          )}
        </View>
      </KeyboardAvoidingView>

      <ConfirmDialog
        visible={confirmVisible}
        title="¿Seguro que desea cancelar?"
        message="Se perderán los datos ingresados"
        leftLabel="Cancelar"
        onLeft={() => {
          setConfirmVisible(false)
          goToLogin()
        }}
        rightLabel="Seguir registro"
        onRight={() => setConfirmVisible(false)}
      />
    </Screen>
  )
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 24,
    gap: 24,
  },
  heading: {
    alignItems: 'center',
    gap: 12,
  },
  // Mismo estilo que ScreenTitle, centrado
  title: {
    fontFamily: fonts.title,
    fontSize: 24,
    color: colors.text,
    textAlign: 'center',
  },
  group: {
    gap: 16,
  },
  groupTitle: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.accent,
    textAlign: 'center',
  },
  bottom: {
    backgroundColor: colors.surface,
  },
  sending: {
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
})
