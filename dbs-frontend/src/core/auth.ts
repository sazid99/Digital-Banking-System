import { create } from 'zustand'
import type { AuthResponse, BankUser } from './api'

interface AuthState {
  token: string | null
  user: BankUser | null
  signIn: (response: AuthResponse) => void
  signOut: () => void
}

export const useAuth = create<AuthState>((set) => ({
  token: localStorage.getItem('northstar-token'),
  user: (() => {
    const value = localStorage.getItem('northstar-user')
    return value ? JSON.parse(value) as BankUser : null
  })(),
  signIn: (response) => {
    localStorage.setItem('northstar-token', response.access_token)
    localStorage.setItem('northstar-user', JSON.stringify(response.user))
    set({ token: response.access_token, user: response.user })
  },
  signOut: () => {
    localStorage.removeItem('northstar-token')
    localStorage.removeItem('northstar-user')
    set({ token: null, user: null })
  },
}))
