// Portal del paciente logueado (rol Patient): todo bajo /api/me. El paciente sale del JWT.
// Los nombres de campo son los de los DTO del back.
import { apiFetch } from './apiClient'
import { toDateKey } from '@/utils/dates'

const ME = '/api/me'

/** PatientProfileDto: { id, firstName, lastName, dateOfBirth, dni, healthInsurance, insuranceNumber, phoneNumber, email } */
export const getMyProfile = () => apiFetch(`${ME}/profile`)

/** dto: { firstName, lastName, dateOfBirth "yyyy-MM-dd", phoneNumber, healthInsurance, insuranceNumber }. DNI y email no se editan. */
export const updateMyProfile = (dto) =>
  apiFetch(`${ME}/profile`, {
    method: 'PUT',
    body: {
      firstName: dto.firstName,
      lastName: dto.lastName,
      dateOfBirth: dto.dateOfBirth,
      phoneNumber: dto.phoneNumber,
      healthInsurance: dto.healthInsurance,
      insuranceNumber: dto.insuranceNumber,
    },
  })

/** PatientConsultationDto[]; opcionalmente filtradas por doctor */
export const getMyConsultations = (doctorId) =>
  apiFetch(`${ME}/consultations${doctorId ? `?doctorId=${encodeURIComponent(doctorId)}` : ''}`)

/** DoctorDto[]: { id, firstName, lastName, ... } (sin especialidad) */
export const getMyDoctors = () => apiFetch(`${ME}/doctors`)

/** MyAppointmentDto[]: { id, date, startTime, endTime, status, doctorId, doctorFirstName, doctorLastName } */
export const getMyAppointments = () => apiFetch(`${ME}/appointments`)

/** [{ date, startTime, endTime, availabilityId }]. from/to "yyyy-MM-dd", máximo 31 días. */
export const getAvailableSlots = (doctorId, from, to) =>
  apiFetch(`${ME}/doctors/${encodeURIComponent(doctorId)}/available-slots?from=${from}&to=${to}`)

/** Rango para buscar horarios: de mañana a +30 días (31 días), en hora local */
export function getSlotRange(now = new Date()) {
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  const to = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 31)
  return { from: toDateKey(from), to: toDateKey(to) }
}

/** 201. 409 = horario ocupado, 404 = doctor inexistente, 400 = dato inválido */
export const bookAppointment = ({ doctorId, date, startTime }) =>
  apiFetch(`${ME}/appointments`, { method: 'POST', body: { doctorId: Number(doctorId), date, startTime } })

/** 204. 409 si no se puede cancelar */
export const cancelMyAppointment = (id) =>
  apiFetch(`${ME}/appointments/${encodeURIComponent(id)}/cancel`, { method: 'PUT' })
