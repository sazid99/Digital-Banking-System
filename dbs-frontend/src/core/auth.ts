import { create } from 'zustand'
import type { AuthPrincipal } from './api'

interface AuthState {
  token: string | null
  user: AuthPrincipal | null
  signIn: (token: string, user: AuthPrincipal) => void
  signOut: () => void
}

export const useAuth = create<AuthState>((set) => ({
  token: localStorage.getItem('northstar-token'),
  user: (() => {
    const value = localStorage.getItem('northstar-user')
    return value ? JSON.parse(value) as AuthPrincipal : null
  })(),
  signIn: (token, user) => {
    localStorage.setItem('northstar-token', token)
    localStorage.setItem('northstar-user', JSON.stringify(user))
    set({ token, user })
  },
  signOut: () => {
    localStorage.removeItem('northstar-token')
    localStorage.removeItem('northstar-user')
    set({ token: null, user: null })
  },
}))
