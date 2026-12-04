import { useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { router } from 'expo-router'
import Screen from '@/components/Screen/Screen'
import Logo from '@/components/Logo/Logo'
import FormField from '@/components/FormField/FormField'
import Button from '@/components/Button/Button'
import Spinner from '@/components/Spinner/Spinner'
import { useAuth } from '@/context/AuthContext'
import { login } from '@/services/authService'
import { colors, fonts } from '@/theme'

const errorMessage = (e) => (e?.status === 401 ? 'Correo o clave incorrectos' : e?.message || 'No se pudo ingresar')

// Login (diseño de Excalidraw): sin barra de cabecera ni tarjeta, todo centrado.
// Logo, "Ingresar", Correo, Clave, botón, "¿Has olvidado la clave?" y "¿Eres nuevo? Regístrate".
export default function LoginScreen() {
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  const canSubmit = email.trim() !== '' && password !== '' && !submitting

  const handleLogin = async () => {
    if (!canSubmit) return
    setSubmitting(true)
    setError(null)
    try {
      const response = await login(email.trim(), password)
      // Con la sesión iniciada, el guard de _layout.js lleva a Turnos
      await signIn(response)
    } catch (e) {
      setError(errorMessage(e))
      setSubmitting(false)
    }
  }

  const clearError = (setter) => (value) => {
    setter(value)
    if (error) setError(null)
  }

  return (
    <Screen header={false}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={styles.column}>
            <Logo style={styles.logo} />
            <Text style={styles.title} accessibilityRole="header">Ingresar</Text>

            <View style={styles.fields}>
              <FormField
                label="Correo"
                value={email}
                onChangeText={clearError(setEmail)}
                placeholder="nombre@correo.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
                returnKeyType="next"
                editable={!submitting}
              />
              <FormField
                label="Clave"
                value={password}
                onChangeText={clearError(setPassword)}
                placeholder="Tu clave"
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="current-password"
                textContentType="password"
                returnKeyType="go"
                onSubmitEditing={handleLogin}
                editable={!submitting}
              />
            </View>

            {error ? <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text> : null}

            <View style={styles.action}>
              {submitting ? (
                <Spinner size={72} />
              ) : (
                <View style={styles.row}>
                  <Button label="Ingresar" disabled={!canSubmit} onPress={handleLogin} />
                </View>
              )}
            </View>

            {/* No está implementado en el back: visible pero deshabilitado */}
            <Pressable disabled accessibilityRole="button" accessibilityState={{ disabled: true }}>
              <Text style={[styles.link, styles.linkDisabled]}>¿Has olvidado la clave?</Text>
            </Pressable>

            <View style={styles.register}>
              <Text style={styles.registerText}>¿Eres nuevo?</Text>
              <Pressable
                accessibilityRole="button"
                disabled={submitting}
                onPress={() => router.push('/register')}
                hitSlop={8}
              >
                <Text style={[styles.link, submitting && styles.linkDisabled]}>Regístrate</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  column: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    alignItems: 'center',
    gap: 16,
  },
  logo: {
    marginBottom: 12,
  },
  // Mismo estilo que ScreenTitle, centrado
  title: {
    fontFamily: fonts.title,
    fontSize: 24,
    color: colors.text,
    textAlign: 'center',
  },
  fields: {
    alignSelf: 'stretch',
    gap: 16,
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.accent,
    textAlign: 'center',
  },
  action: {
    alignSelf: 'stretch',
    minHeight: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignSelf: 'stretch',
  },
  link: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.accent,
  },
  linkDisabled: {
    color: colors.textMuted,
    opacity: 0.7,
  },
  register: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  registerText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.textSecondary,
  },
})
