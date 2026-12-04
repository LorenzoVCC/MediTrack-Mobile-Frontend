import { StyleSheet, Text, View } from 'react-native'
import PressableScale from '../PressableScale/PressableScale'
import { colors, fonts } from '@/theme'

// variant: 'primary' (relleno acento) | 'secondary' (borde neutro) | 'destructive' (borde y texto acento)
// Al tocar se achica levemente (PressableScale) y baja un poco la opacidad.
// icon (opcional): función (color) => elemento, se dibuja a la izquierda de la etiqueta con su color.
export default function Button({ label, onPress, variant = 'primary', disabled = false, icon, style }) {
  const labelStyle = [styles.label, styles[`${variant}Label`]]
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {icon ? (
        <View style={styles.row}>
          {icon(StyleSheet.flatten(labelStyle).color)}
          <Text style={labelStyle} numberOfLines={2}>{label}</Text>
        </View>
      ) : (
        <Text style={labelStyle} numberOfLines={2}>{label}</Text>
      )}
    </PressableScale>
  )
}

const styles = StyleSheet.create({
  base: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  secondary: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  destructive: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accentBorder,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pressed: {
    opacity: 0.8,
  },
  disabled: {
    opacity: 0.45,
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    textAlign: 'center',
  },
  primaryLabel: {
    color: colors.surface,
  },
  secondaryLabel: {
    color: colors.textSecondary,
  },
  destructiveLabel: {
    color: colors.accent,
  },
})
