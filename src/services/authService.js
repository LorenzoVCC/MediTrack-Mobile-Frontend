// Autenticación (sin token). Ambos devuelven { token, email, fullName, roles[] } (LoginResponseDto).
import { apiFetch } from './apiClient'

export function login(email, password) {
  return apiFetch('/api/auth/login', { method: 'POST', body: { email, password }, auth: false })
}

/** dto: { firstName, lastName, dateOfBirth "yyyy-MM-dd", dni, healthInsurance, insuranceNumber, email, password, phoneNumber } */
export function registerPatient(dto) {
  return apiFetch('/api/auth/patient/register', {
    method: 'POST',
    auth: false,
    body: {
      firstName: dto.firstName,
      lastName: dto.lastName,
      dateOfBirth: dto.dateOfBirth,
      dni: dto.dni,
      healthInsurance: dto.healthInsurance,
      insuranceNumber: dto.insuranceNumber,
      email: dto.email,
      password: dto.password,
      phoneNumber: dto.phoneNumber,
    },
  })
}
