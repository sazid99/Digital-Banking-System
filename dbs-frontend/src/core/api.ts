import axios from 'axios'

export interface BankUser {
  id: number
  customer_id: string
  full_name: string
  phone_number: string
  // Email is optional and used only for e-statements, not authentication.
  email: string | null
  role: string
  is_active?: boolean
  kyc_status: string
  account?: Account | null
}
export interface StaffUser {
  id: number
  staff_id: string
  full_name: string
  email: string | null
  role: 'owner' | 'admin'
  is_active: boolean
}
export type AuthPrincipal = BankUser | StaffUser
export const isStaffUser = (user: AuthPrincipal | null): user is StaffUser =>
  user !== null && 'staff_id' in user
export interface Account { id: number; user_id: number; account_number: string; account_type: string; balance: number | string; status: string }
export interface BankTransaction { id: number; sender_account_id?: number | null; receiver_account_id?: number | null; transaction_type: string; status: string; description?: string | null; amount: number | string; created_at: string; account_number?: string }
export interface Beneficiary { id: number; beneficiary_account_number: string; nickname: string }
export interface AuthResponse { access_token: string; token_type: string; user: BankUser }
export interface StaffAuthResponse { access_token: string; token_type: string; staff: StaffUser }
export interface RegistrationResponse { user: BankUser; account: Account }

const defaultApiUrl = import.meta.env.PROD
  ? 'https://digital-banking-system-82rz.onrender.com/api'
  : 'http://localhost:8000/api'

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || defaultApiUrl,
})
http.interceptors.request.use((config) => {
  const token = localStorage.getItem('northstar-token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export const listFrom = <T>(value: T[] | { items?: T[]; users?: T[]; transactions?: T[]; beneficiaries?: T[] }): T[] => {
  if (Array.isArray(value)) return value
  return value.items ?? value.users ?? value.transactions ?? value.beneficiaries ?? []
}
