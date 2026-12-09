import axios from 'axios'
import { ArrowUpRight, BadgeCheck, Eye, EyeOff, ShieldCheck, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'

import { isStaffUser } from '../../core/api'
import { useAuth } from '../../core/auth'
import { adminApi } from './api'

export function StaffLoginPage() {
  const { token, user, signOut } = useAuth()

  if (token && isStaffUser(user)) return <Navigate to="/admin" replace />

  if (token) {
    return (
      <main className="auth-page">
        <section className="auth-intro">
          <Link className="brand brand-light" to="/"><span className="brand-mark"><Wallet size={19} /></span> Webebank</Link>
          <div className="auth-message">
            <span className="eyebrow">STAFF PORTAL</span>
            <h1>Secure access<br /><em>for our team.</em></h1>
            <p>This portal is reserved for authorized Webebank staff.</p>
          </div>
          <div className="auth-foot"><ShieldCheck size={16} /> Protected staff access</div>
        </section>
        <section className="auth-form-wrap">
          <div className="auth-form">
            <span className="eyebrow">ACCOUNT SWITCH</span>
            <h2>Staff sign-in required</h2>
            <p className="muted">You are currently signed in with a customer account. Sign out before using staff credentials.</p>
            <button className="button button-primary auth-submit" onClick={signOut}>Sign out and continue <ArrowUpRight size={17} /></button>
            <p className="auth-switch">Looking for personal banking? <Link to="/login">Customer sign in</Link></p>
          </div>
          <div className="auth-legal">© {new Date().getFullYear()} Webebank · Staff access</div>
        </section>
      </main>
    )
  }

  return <StaffLoginForm />
}

function StaffLoginForm() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [staffId, setStaffId] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const response = await adminApi.login({ staff_id: staffId.trim(), password })
      signIn(response.access_token, response.staff)
      navigate('/admin', { replace: true })
    } catch (reason) {
      const detail = axios.isAxiosError(reason) ? reason.response?.data?.detail : undefined
      if (typeof detail === 'string') {
        setError(detail)
      } else if (axios.isAxiosError(reason) && !reason.response) {
        setError('Cannot reach Webebank. The banking service may be starting; wait a moment and try again.')
      } else {
        setError('We could not sign you in. Check your Staff ID and password.')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-intro">
        <Link className="brand brand-light" to="/"><span className="brand-mark"><Wallet size={19} /></span> Webebank</Link>
        <div className="auth-message">
          <span className="eyebrow">STAFF PORTAL</span>
          <h1>Secure access<br /><em>for our team.</em></h1>
          <p>Sign in with your individual staff credentials to manage Webebank operations.</p>
        </div>
        <div className="auth-foot"><ShieldCheck size={16} /> Protected staff access</div>
      </section>
      <section className="auth-form-wrap">
        <form className="auth-form" onSubmit={submit}>
          <span className="eyebrow">AUTHORIZED PERSONNEL</span>
          <h2>Staff sign in</h2>
          <p className="muted">Use your assigned Staff ID and password.</p>
          <label>Staff ID
            <input autoComplete="username" value={staffId} onChange={(event) => setStaffId(event.target.value)} placeholder="Enter your Staff ID" required />
          </label>
          <label>Password
            <div className="password-field">
              <input
                id="staff-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={12}
                required
              />
              <button
                type="button"
                className="icon-btn"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-controls="staff-password"
                aria-pressed={showPassword}
                onClick={() => setShowPassword((visible) => !visible)}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </label>
          {error && <div className="form-error" role="alert">{error}</div>}
          <button className="button button-primary auth-submit" disabled={busy}>
            {busy ? 'Signing in…' : 'Secure staff sign in'}<ArrowUpRight size={17} />
          </button>
          {import.meta.env.DEV && <p className="demo-hint"><BadgeCheck size={16} /> Local development access: Staff ID 10000001 · password LocalOnly-Admin-456</p>}
          <p className="auth-switch">Customer? <Link to="/login">Go to customer sign in</Link></p>
        </form>
        <div className="auth-legal">© {new Date().getFullYear()} Webebank · Staff access</div>
      </section>
    </main>
  )
}
