// Validaciones de formularios (Registro y Perfil). Devuelven { campo: 'mensaje' } solo con los errores.
import { parseShortDate, toDateKey } from './dates'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const isValidEmail = (email) => EMAIL_RE.test(String(email ?? '').trim())

export const onlyDigits = (text) => String(text ?? '').replace(/\D/g, '')

/** Teléfono: dígitos con espacios, guiones, paréntesis o "+" opcionales; entre 6 y 20 dígitos */
export const isValidPhone = (phone) => {
  const value = String(phone ?? '').trim()
  const digits = onlyDigits(value)
  return /^[+\d\s()-]+$/.test(value) && digits.length >= 6 && digits.length <= 20
}

/** Campos comunes de Registro y Perfil: nombre, apellido, fecha de nacimiento (dd/mm/aaaa) y teléfono */
export function validatePersonFields(form, now = new Date()) {
  const errors = {}
  if (!form.firstName.trim()) errors.firstName = 'Completá el nombre'
  if (!form.lastName.trim()) errors.lastName = 'Completá el apellido'
  const dob = parseShortDate(form.dateOfBirth)
  if (!dob) errors.dateOfBirth = 'Ingresá una fecha válida (dd/mm/aaaa)'
  else if (dob > toDateKey(now)) errors.dateOfBirth = 'La fecha no puede ser futura'
  if (!form.phoneNumber.trim()) errors.phoneNumber = 'Completá el teléfono'
  else if (!isValidPhone(form.phoneNumber)) errors.phoneNumber = 'Ingresá un teléfono válido'
  return errors
}
