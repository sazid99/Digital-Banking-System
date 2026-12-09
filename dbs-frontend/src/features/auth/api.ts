import { http, type AuthResponse, type RegistrationResponse } from '../../core/api'

export const authApi = {
  // Registration completes after the UI's identity, OTP, and PIN steps.
  register: async (body: {
    full_name: string
    nid_number: string
    date_of_birth: string
    phone_number: string
    account_type: 'savings' | 'current'
    email?: string | null
    otp: string
    pin: string
  }) => (await http.post<RegistrationResponse>('/auth/register', body)).data,
  login: async (body: { identifier: string; pin: string }) =>
    (await http.post<AuthResponse>('/auth/login', body)).data,
}
