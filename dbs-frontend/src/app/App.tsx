import { useMemo, useState } from 'react'
import {
  ArrowDownLeft, ArrowLeftRight, ArrowUpRight, BadgeCheck, Banknote, Bell,
  Calculator, Check, CircleHelp, Clock3, Copy, CreditCard, Download, FileText,
  Eye, LayoutDashboard, LogOut, Menu, Plus, Search, Send, Smartphone, Trash2,
  ShieldCheck, Snowflake, Users, Wallet, X,
} from 'lucide-react'
import {
  Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate,
} from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { isStaffUser, type BankTransaction, type RegistrationResponse } from '../core/api'
import { useAuth } from '../core/auth'
import { api } from '../features/api'
import { StaffLoginPage } from '../features/admin/StaffLoginPage'
import { authApi } from '../features/auth/api'
import { PinInput } from '../features/auth/PinInput'

const money = (value: number | string | null | undefined) =>
  `৳${new Intl.NumberFormat('en-BD', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value ?? 0))}`

const dateLabel = (value: string) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

function Protected({ children, admin = false }: { children: React.ReactNode; admin?: boolean }) {
  const { token, user } = useAuth()
  if (!token) return <Navigate to="/login" replace />
  if (admin && !isStaffUser(user)) return <AdminAccessDenied />
  return <>{children}</>
}

function AdminAccessDenied() {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  return (
    <section className="panel form-panel">
      <span className="eyebrow">ADMIN ACCESS</span>
      <h2>Administrator access required</h2>
      <p className="muted">This account does not have permission to open the admin panel.</p>
      <button
        className="button button-outline"
        onClick={() => {
          signOut()
          navigate('/admin', { replace: true })
        }}
      >
        Sign out and switch account
      </button>
    </section>
  )
}

const DEMO_OTP = '482910'
const DEMO_MODE = import.meta.env.DEV || import.meta.env.VITE_DEMO_MODE === 'true'

function AuthPage({ register = false }: { register?: boolean }) {
  return (
    <main className={`auth-page auth-center${register ? ' auth-register' : ''}`}>
      <section className="auth-intro">
        <Link className="brand brand-light" to="/"><span className="brand-mark"><Wallet size={19} /></span> Webebank</Link>
        <div className="auth-message">
          <span className="eyebrow">BANKING FOR EVERYDAY LIFE</span>
          <h1>Your finances,<br /><em>in good hands.</em></h1>
          <p>Move money, manage your accounts, and plan what comes next — all in one place.</p>
          <div className="auth-proof"><span>Accounts, transfers, and insights in one place.</span></div>
        </div>
        <div className="auth-foot"><ShieldCheck size={16} /> Account access protected with PIN security</div>
      </section>
      <section className="auth-form-wrap">
        <div className="auth-mobile-brand"><Link className="brand" to="/"><span className="brand-mark"><Wallet size={19} /></span> Webebank</Link></div>
        {register ? <RegistrationFlow /> : <LoginForm />}
        {!register && <Link className="guest-entry-link" to="/guest"><Eye size={17} /> Explore Webebank as guest <ArrowUpRight size={15} /></Link>}
        <div className="auth-legal">
          © {new Date().getFullYear()} Webebank · <a href="#privacy">Privacy</a> · <a href="#terms">Terms</a>
          {DEMO_MODE && <small className="service-disclaimer">Illustrative service · No real funds are moved.</small>}
        </div>
      </section>
    </main>
  )
}

const GUEST_SECTIONS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, title: 'Your banking overview', subtitle: 'A quick look at the kind of information available in a Webebank account.' },
  { id: 'payments', label: 'Payments', icon: ArrowLeftRight, title: 'Payments and requests', subtitle: 'See how account holders can move money and submit service requests.' },
  { id: 'activity', label: 'Transactions', icon: FileText, title: 'Transactions and statements', subtitle: 'Review a sample activity feed and learn what statements include.' },
  { id: 'planning', label: 'Savings tools', icon: Calculator, title: 'Plan with savings tools', subtitle: 'Explore the calculators available after signing in.' },
  { id: 'account', label: 'Account details', icon: CreditCard, title: 'Account and security', subtitle: 'A preview of account details and sign-in protections.' },
] as const
type GuestSection = (typeof GUEST_SECTIONS)[number]['id']

const GUEST_TRANSACTIONS = [
  { date: 'Dec 04, 2026', title: 'Incoming transfer', detail: 'Sample transaction', amount: 5000, incoming: true, status: 'Completed' },
  { date: 'Dec 02, 2026', title: 'Deposit request', detail: 'Sample request', amount: 2000, incoming: true, status: 'Pending' },
  { date: 'Nov 29, 2026', title: 'Utility payment', detail: 'Sample transaction', amount: 1250, incoming: false, status: 'Completed' },
]

function GuestPreviewPage() {
  const [activeSection, setActiveSection] = useState<GuestSection>('overview')
  const section = GUEST_SECTIONS.find((item) => item.id === activeSection) ?? GUEST_SECTIONS[0]
  return (
    <div className="guest-shell">
      <header className="guest-topbar">
        <Link className="brand" to="/login"><span className="brand-mark"><Wallet size={19} /></span> Webebank</Link>
        <span className="guest-topbar-note"><Eye size={16} /> Read-only guest preview</span>
        <div className="guest-topbar-actions"><Link to="/login" className="guest-signin">Sign in</Link><Link to="/register" className="button button-primary">Open an account</Link></div>
      </header>
      <div className="guest-layout">
        <aside className="guest-sidebar">
          <div className="guest-side-profile"><span className="guest-avatar">G</span><span><b>Guest view</b><small>Explore Webebank</small></span></div>
          <nav aria-label="Guest preview sections">
            {GUEST_SECTIONS.map(({ id, label, icon: Icon }) => <button key={id} className={activeSection === id ? 'active' : ''} aria-current={activeSection === id ? 'page' : undefined} onClick={() => setActiveSection(id)}><Icon size={18} /><span>{label}</span></button>)}
          </nav>
          <div className="guest-side-note"><ShieldCheck size={17} /><span>Sample data only.<br />No banking actions are enabled.</span></div>
        </aside>
        <main className="guest-main">
          <div className="guest-disclosure" role="note"><span className="guest-disclosure-icon"><ShieldCheck size={18} /></span><span><b>Guest preview · Read only</b><small>All account details and activity below are fictional examples. No real account or funds are connected.</small></span><span className="sample-tag">SAMPLE DATA</span></div>
          <PageHeader eyebrow="WEBEBANK PREVIEW" title={section.title} subtitle={section.subtitle} />
          <GuestSectionContent section={activeSection} onSelect={setActiveSection} />
        </main>
      </div>
      <footer className="guest-footer"><span>© {new Date().getFullYear()} Webebank</span><span>Illustrative service · No real funds are moved</span></footer>
    </div>
  )
}

function GuestSectionContent({ section, onSelect }: { section: GuestSection; onSelect: (section: GuestSection) => void }) {
  if (section === 'overview') {
    return (
      <div className="guest-overview">
        <div className="guest-overview-top">
          <section className="guest-balance-card">
            <div className="guest-balance-head"><span>EXAMPLE SAVINGS ACCOUNT</span><span className="guest-sample-pill">SAMPLE</span></div>
            <p>Available balance</p>
            <div className="guest-balance-amount">{money(25400)} <span>BDT</span></div>
            <div className="guest-account-meta"><span>Account number<b>•••• •••• 4821</b></span><span>Account type<b>Savings</b></span><span>Status<b>Active · sample</b></span></div>
          </section>
          <section className="guest-next-step">
            <span className="guest-next-icon"><CreditCard size={19} /></span>
            <span className="eyebrow">YOUR ACCOUNT, YOUR WAY</span>
            <h2>Everyday banking in one place.</h2>
            <p>Open an account to view your own balance, manage payments, and keep track of activity.</p>
            <Link to="/register" className="guest-inline-link">See how to get started <ArrowUpRight size={15} /></Link>
          </section>
        </div>
        <section className="panel guest-services">
          <div className="section-title"><div><h2>Explore banking services</h2><p>Choose a section to see what’s available after sign-in.</p></div><span className="sample-tag">PREVIEW</span></div>
          <div className="guest-service-grid">
            {GUEST_SECTIONS.filter((item) => item.id !== 'overview').map(({ id, label, icon: Icon }, index) => <button key={id} className="guest-service-tile" onClick={() => onSelect(id)}><span className={`action-icon action-tone-${index + 1}`}><Icon size={20} /></span><b>{label}</b><span>View preview <ArrowUpRight size={14} /></span></button>)}
          </div>
        </section>
        <section className="panel guest-activity">
          <div className="section-title"><div><h2>Recent activity</h2><p>Fictional examples of account activity.</p></div><button className="text-link guest-view-link" onClick={() => onSelect('activity')}>View activity <ArrowUpRight size={15} /></button></div>
          <GuestTransactionList compact />
        </section>
      </div>
    )
  }
  if (section === 'payments') {
    return (
      <div className="guest-feature-grid">
        <GuestFeatureCard icon={<Send size={20} />} title="Bank transfers" description="Send money to another account using a saved beneficiary or a 10-digit account number." steps={['Choose a recipient', 'Enter amount and note', 'Review and confirm securely']} />
        <GuestFeatureCard icon={<ArrowDownLeft size={20} />} title="Deposit and withdrawal requests" description="Submit a request and track its status from your account activity." steps={['Select deposit or withdrawal', 'Enter an amount and description', 'Follow the request status']} />
        <GuestFeatureCard icon={<Users size={20} />} title="Saved beneficiaries" description="Keep frequently used recipients handy and manage your saved list." steps={['Save a recipient with a nickname', 'Select them for a future transfer', 'Remove saved recipients when needed']} />
        <GuestActionPanel />
      </div>
    )
  }
  if (section === 'activity') {
    return <section className="panel guest-full-activity"><div className="section-title"><div><h2>Example transactions</h2><p>Customer accounts include searchable, filterable activity and printable statements.</p></div><span className="sample-tag">SAMPLE DATA</span></div><GuestTransactionList /></section>
  }
  if (section === 'planning') {
    return (
      <div className="guest-feature-grid guest-planning-grid">
        <GuestFeatureCard icon={<Calculator size={20} />} title="Loan EMI calculator" description="Estimate an example monthly payment by adjusting the loan amount, term, and rate." steps={['Set a loan amount', 'Choose a repayment period', 'Review the estimated monthly instalment']} />
        <GuestFeatureCard icon={<Banknote size={20} />} title="DPS savings calculator" description="Explore how regular monthly savings can add up over a selected savings period." steps={['Choose a monthly contribution', 'Select a savings period', 'See an illustrative savings estimate']} />
        <GuestActionPanel />
      </div>
    )
  }
  return (
    <div className="guest-feature-grid guest-account-grid">
      <section className="panel guest-detail-panel"><div className="section-title"><div><h2>Example account details</h2><p>These are placeholders, not a real customer profile.</p></div><span className="sample-tag">SAMPLE</span></div><dl className="guest-details"><div><dt>Account holder</dt><dd>Sample Webebank Member</dd></div><div><dt>Customer ID</dt><dd>Created after registration</dd></div><div><dt>Account number</dt><dd>•••• •••• 4821</dd></div><div><dt>Account type</dt><dd>Savings or current</dd></div><div><dt>Account status</dt><dd>Shown in your account overview</dd></div></dl></section>
      <GuestFeatureCard icon={<ShieldCheck size={20} />} title="Secure account access" description="Registration includes identity details, mobile verification, and a personal banking PIN." steps={['Complete account details', 'Verify the registered mobile number', 'Create a six-digit sign-in PIN']} />
      <GuestActionPanel />
    </div>
  )
}

function GuestFeatureCard({ icon, title, description, steps }: { icon: React.ReactNode; title: string; description: string; steps: string[] }) {
  return <section className="panel guest-feature-card"><span className="guest-feature-icon">{icon}</span><h2>{title}</h2><p>{description}</p><ol>{steps.map((step) => <li key={step}>{step}</li>)}</ol><Link to="/login" className="guest-inline-link">Sign in to use this feature <ArrowUpRight size={15} /></Link></section>
}

function GuestActionPanel() {
  return <section className="guest-action-panel"><span className="guest-feature-icon"><Wallet size={20} /></span><div><span className="eyebrow">READY WHEN YOU ARE</span><h2>Start with your own account.</h2><p>Register to see your personal account details and use Webebank services.</p><Link to="/register" className="button button-primary">Open an account <ArrowUpRight size={16} /></Link></div></section>
}

function GuestTransactionList({ compact = false }: { compact?: boolean }) {
  return <div className={`guest-transaction-list ${compact ? 'compact' : ''}`}>{GUEST_TRANSACTIONS.map((transaction) => <div className="guest-transaction-row" key={transaction.title}><span className={`guest-transaction-icon ${transaction.incoming ? 'incoming' : ''}`}>{transaction.incoming ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}</span><span className="guest-transaction-description"><b>{transaction.title}</b><small>{transaction.detail} · {transaction.date}</small></span><span className={`guest-transaction-status ${transaction.status === 'Pending' ? 'pending' : ''}`}>{transaction.status}</span><b className={`guest-transaction-amount ${transaction.incoming ? 'incoming' : ''}`}>{transaction.incoming ? '+' : '−'}{money(transaction.amount)}</b></div>)}</div>
}

function LoginForm() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [identifier, setIdentifier] = useState('')
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    const result = z.object({
      identifier: z.string().regex(/^(?:\d{8}|01[3-9]\d{8})$/),
      pin: z.string().regex(/^\d{6}$/),
    }).safeParse({ identifier, pin })
    if (!result.success) {
      setError('Enter an 8-digit Customer ID or 11-digit mobile number and your 6-digit PIN.')
      return
    }
    setBusy(true)
    try {
      const response = await authApi.login(result.data)
      signIn(response.access_token, response.user)
      navigate('/')
    } catch (reason) {
      setError(apiError(reason, 'We could not sign you in. Check your Customer ID or phone number and PIN.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="auth-form" onSubmit={submit}>
      <span className="eyebrow">WELCOME BACK</span>
      <h2>Sign in to Webebank</h2>
      <p className="muted">Use your Customer ID or registered mobile number.</p>
      <label>Customer ID or mobile number
        <input
          autoComplete="username"
          inputMode="numeric"
          maxLength={11}
          placeholder="8-digit ID or 01XXXXXXXXX"
          value={identifier}
          onChange={(event) => setIdentifier(event.target.value.replace(/\D/g, '').slice(0, 11))}
        />
      </label>
      <label>6-digit banking PIN</label>
      <PinInput label="Banking PIN" value={pin} onChange={setPin} autoFocus />
      {error && <div className="form-error" role="alert">{error}</div>}
      <button className="button button-primary auth-submit" disabled={busy}>
        {busy ? 'Signing in…' : 'Secure sign in'}<ArrowUpRight size={17} />
      </button>
      <p className="auth-switch">New to Webebank? <Link to="/register">Open a digital account</Link></p>
    </form>
  )
}

interface IdentityForm {
  full_name: string
  nid_number: string
  date_of_birth: string
  phone_number: string
  account_type: 'savings' | 'current'
  email: string
}

function RegistrationFlow() {
  const [step, setStep] = useState(1)
  const [form, setForm] = useState<IdentityForm>({
    full_name: '',
    nid_number: '',
    date_of_birth: '',
    phone_number: '',
    account_type: 'savings',
    email: '',
  })
  const [otp, setOtp] = useState('')
  const [pin, setPin] = useState('')
  const [pinConfirmation, setPinConfirmation] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [openedAccount, setOpenedAccount] = useState<RegistrationResponse | null>(null)
  const [copied, setCopied] = useState('')

  const validateIdentity = (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    const today = new Date().toISOString().slice(0, 10)
    const result = z.object({
      full_name: z.string().trim().min(2),
      nid_number: z.string().regex(/^(?:\d{10}|\d{17})$/),
      date_of_birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => value < today),
      phone_number: z.string().regex(/^01[3-9]\d{8}$/),
      account_type: z.enum(['savings', 'current']),
      email: z.union([z.string().email(), z.literal('')]),
    }).safeParse(form)
    if (!result.success) {
    setError('Check your name, identity number, date of birth, mobile number, and optional email.')
      return
    }
    setForm({ ...form, full_name: result.data.full_name })
    setStep(2)
  }

  const verifyOtp = (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    if (!/^\d{6}$/.test(otp) || otp !== DEMO_OTP) {
      setError('That verification code is incorrect. Check the code shown above.')
      return
    }
    setStep(3)
  }

  // The backend verifies the demo OTP again when it atomically creates the customer and account.
  const openAccount = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    if (!/^\d{6}$/.test(pin) || pin !== pinConfirmation) {
      setError('Enter matching 6-digit PINs.')
      return
    }
    setBusy(true)
    try {
      const response = await authApi.register({
        ...form,
        email: form.email || null,
        otp,
        pin,
      })
      setOpenedAccount(response)
    } catch (reason) {
      setError(apiError(reason, 'We could not open your account. Review your details and try again.'))
    } finally {
      setBusy(false)
    }
  }

  const copyIdentifier = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(label)
      window.setTimeout(() => setCopied(''), 1800)
    } catch {
      setError('Clipboard access is unavailable. Select the number to copy it manually.')
    }
  }

  if (openedAccount) {
    return (
      <section className="auth-form account-opened">
        <span className="opened-check"><Check size={25} /></span>
        <span className="eyebrow">ACCOUNT OPENED</span>
        <h2>Welcome to Webebank</h2>
        <p className="muted">Your digital account is ready. Save your Customer ID to sign in.</p>
        <div className="credential-card customer-id-card">
          <span>CUSTOMER ID</span>
          <strong>{openedAccount.user.customer_id}</strong>
          <button className="copy-credential" onClick={() => copyIdentifier(openedAccount.user.customer_id, 'customer')} aria-label="Copy Customer ID">
            {copied === 'customer' ? <Check size={16} /> : <Copy size={16} />} {copied === 'customer' ? 'Copied' : 'Copy ID'}
          </button>
        </div>
        <div className="credential-card account-number-card">
          <span>ACCOUNT NUMBER · {capitalize(openedAccount.account.account_type)}</span>
          <strong>{openedAccount.account.account_number}</strong>
          <button className="copy-credential" onClick={() => copyIdentifier(openedAccount.account.account_number, 'account')} aria-label="Copy account number">
            {copied === 'account' ? <Check size={16} /> : <Copy size={16} />} {copied === 'account' ? 'Copied' : 'Copy number'}
          </button>
        </div>
        <p className="kyc-note"><ShieldCheck size={15} /> {DEMO_MODE ? `Identity details are not verified. Starting balance is simulated: ${money(openedAccount.account.balance)}.` : `e-KYC status: ${capitalize(openedAccount.user.kyc_status)}. Your welcome balance is ${money(openedAccount.account.balance)}.`}</p>
        <Link className="button button-primary auth-submit" to="/login">Continue to sign in <ArrowUpRight size={17} /></Link>
      </section>
    )
  }

  return (
    <section className="auth-form ekyc-form">
      <span className="eyebrow">DIGITAL ONBOARDING</span>
      <h2>Open a digital account</h2>
      <p className="muted">A few secure steps and you’re ready to bank.</p>
      <div className="ekyc-stepper" aria-label="Account opening steps">
        {['Identity', 'Mobile OTP', 'Set PIN'].map((label, index) => {
          const number = index + 1
          return <div key={label} className={`stepper-item ${step === number ? 'active' : ''} ${step > number ? 'complete' : ''}`}><span>{step > number ? <Check size={14} /> : number}</span><small>{label}</small></div>
        })}
      </div>
      {step === 1 && <form onSubmit={validateIdentity}>
        <label>Full name<input autoComplete={DEMO_MODE ? 'off' : 'name'} placeholder={DEMO_MODE ? 'Enter account holder name' : 'As shown on your NID'} value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} /></label>
        <label>National ID number<input inputMode="numeric" maxLength={17} autoComplete={DEMO_MODE ? 'off' : undefined} placeholder={DEMO_MODE ? '10 or 17 digit number' : '10 or 17 digit NID'} value={form.nid_number} onChange={(event) => setForm({ ...form, nid_number: event.target.value.replace(/\D/g, '').slice(0, 17) })} /></label>
        <div className="field-pair">
          <label>Date of birth<input type="date" autoComplete={DEMO_MODE ? 'off' : 'bday'} value={form.date_of_birth} onChange={(event) => setForm({ ...form, date_of_birth: event.target.value })} /></label>
          <label>Mobile number<input type="tel" inputMode="numeric" autoComplete={DEMO_MODE ? 'off' : 'tel'} maxLength={11} placeholder="017XXXXXXXX" value={form.phone_number} onChange={(event) => setForm({ ...form, phone_number: event.target.value.replace(/\D/g, '').slice(0, 11) })} /></label>
        </div>
        <label>Account type<select value={form.account_type} onChange={(event) => setForm({ ...form, account_type: event.target.value === 'current' ? 'current' : 'savings' })}><option value="savings">Savings account</option><option value="current">Current account</option></select></label>
        {!DEMO_MODE && <label>Email for e-statements <span className="optional">(optional)</span><input type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>}
        {error && <div className="form-error" role="alert">{error}</div>}
        <button className="button button-primary auth-submit">Continue to mobile verification <ArrowUpRight size={17} /></button>
      </form>}
      {step === 2 && <form onSubmit={verifyOtp}>
        <div className="step-explainer">        <span className="step-icon"><Smartphone size={18} /></span><div><b>Verify your mobile</b><small>{DEMO_MODE ? 'SMS delivery is unavailable in this environment.' : 'Enter the one-time code to confirm your number.'}</small></div></div>
        {DEMO_MODE && <div className="otp-demo-banner"><BadgeCheck size={16} /> Verification code: <strong>{DEMO_OTP}</strong> · SMS unavailable</div>}
        <label className="pin-label">6-digit verification code</label>
        <PinInput label="Mobile verification OTP" value={otp} onChange={setOtp} autoFocus />
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="step-actions"><button type="button" className="button button-outline" onClick={() => { setError(''); setStep(1) }}>Back</button><button className="button button-primary" disabled={otp.length !== 6}>Verify and continue <ArrowUpRight size={16} /></button></div>
      </form>}
      {step === 3 && <form onSubmit={openAccount}>
        <div className="step-explainer"><span className="step-icon"><ShieldCheck size={18} /></span><div><b>Create your secure PIN</b><small>Use this 6-digit PIN for future banking sign-ins.</small></div></div>
        <label className="pin-label">Create PIN</label>
        <PinInput label="Create six digit PIN" value={pin} onChange={setPin} autoFocus />
        <label className="pin-label">Confirm PIN</label>
        <PinInput label="Confirm six digit PIN" value={pinConfirmation} onChange={setPinConfirmation} />
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="step-actions"><button type="button" className="button button-outline" onClick={() => { setError(''); setStep(2) }}>Back</button><button className="button button-primary" disabled={busy || pin.length !== 6 || pinConfirmation.length !== 6}>{busy ? 'Opening account…' : 'Open digital account'} <ArrowUpRight size={16} /></button></div>
      </form>}
      <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
    </section>
  )
}

function AppLayout() {
  const { user, signOut } = useAuth()
  const [mobileNav, setMobileNav] = useState(false)
  const location = useLocation()
  const pageName = titleForPath(location.pathname)
  const staffUser = isStaffUser(user)
  if (staffUser && location.pathname !== '/admin') return <Navigate to="/admin" replace />
  const links = staffUser
    ? [{ to: '/admin', label: 'Administration', icon: ShieldCheck }]
    : [
        { to: '/', label: 'Overview', icon: LayoutDashboard },
        { to: '/transfer', label: 'Send money', icon: ArrowLeftRight },
        { to: '/requests', label: 'Deposit & withdraw', icon: Banknote },
        { to: '/history', label: 'Transactions', icon: FileText },
        { to: '/calculator', label: 'Calculators', icon: Calculator },
      ]
  const profileDetail = user
    ? staffUser ? `Staff ID ${user.staff_id}` : user.phone_number || `Customer ID ${user.customer_id}`
    : ''
  return (
    <div className="app-shell">
      {mobileNav && <button className="mobile-backdrop" onClick={() => setMobileNav(false)} aria-label="Close navigation" />}
      <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
        <Link className="brand" to="/"><span className="brand-mark"><Wallet size={19} /></span> Webebank</Link>
        <span className="nav-caption">{staffUser ? 'STAFF WORKSPACE' : 'YOUR BANK'}</span>
        <nav className="side-nav">{links.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} end={to === '/'} onClick={() => setMobileNav(false)}><Icon size={18} /><span>{label}</span>{label === 'Administration' && <span className="nav-admin">ADMIN</span>}</NavLink>)}</nav>
        <div className="sidebar-bottom">
          <div className="help-card"><span className="help-icon"><CircleHelp size={17} /></span><div><b>Need a hand?</b><small>Our team is here for you.</small></div><ArrowUpRight size={15} /></div>
          <button className="profile-button" onClick={signOut}><span className="avatar">{initials(user?.full_name)}</span><span className="profile-name"><b>{user?.full_name || 'Member'}</b><small>{profileDetail}</small></span><LogOut size={17} /></button>
        </div>
      </aside>
      <div className="main-column">
        <header className="topbar"><button className="menu-toggle icon-btn" onClick={() => setMobileNav(!mobileNav)} aria-label="Toggle menu">{mobileNav ? <X size={20} /> : <Menu size={20} />}</button><div className="breadcrumb">Workspace <span>/</span> <b>{pageName}</b></div><div className="topbar-actions"><span className="secure-label"><ShieldCheck size={15} /> Secure session</span><button className="icon-btn notification-btn" aria-label="Notifications"><Bell size={18} /><i /></button><span className="avatar avatar-small">{initials(user?.full_name)}</span></div></header>
        <main className="page-content">{staffUser ? <Protected admin><AdminPage /></Protected> : <Routes>
          <Route path="/" element={staffUser ? <Navigate to="/admin" replace /> : <Dashboard />} />
          <Route path="/transfer" element={<TransferPage />} />
          <Route path="/requests" element={<RequestPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/calculator" element={<CalculatorPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>}</main>
        <footer className="app-footer"><span>© {new Date().getFullYear()} Webebank</span><span><ShieldCheck size={14} /> {DEMO_MODE ? 'Illustrative service · No real funds are moved' : 'Account security'}</span><a href="#support">Support</a></footer>
      </div>
    </div>
  )
}

function AdminEntry() {
  const { token, user } = useAuth()
  if (!token || !isStaffUser(user)) return <StaffLoginPage />
  return <AppLayout />
}

function Dashboard() {
  const { user } = useAuth()
  const [copied, setCopied] = useState(false)
  const accountQuery = useQuery({ queryKey: ['account'], queryFn: api.account })
  const historyQuery = useQuery({ queryKey: ['history'], queryFn: () => api.history() })
  const account = accountQuery.data
  const transactions = historyQuery.data ?? []
  const quickServices = [
    { to: '/transfer', label: 'Bank transfer', detail: 'Send money', icon: Send },
    { to: '/requests?type=deposit', label: 'Add money', detail: 'Deposit request', icon: ArrowDownLeft },
    { to: '/requests?type=withdraw', label: 'Withdraw', detail: 'Cash out', icon: ArrowUpRight },
    { to: '/history', label: 'Transactions', detail: 'View activity', icon: FileText },
    { to: '/calculator', label: 'Plan & save', detail: 'Savings tools', icon: Calculator },
  ]
  const copyNumber = async () => {
    if (!account?.account_number) return
    await navigator.clipboard.writeText(account.account_number)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }
  return (
    <>
      <div className="page-heading"><div><span className="eyebrow">PERSONAL BANKING</span><h1>Welcome back, {user?.full_name?.split(' ')[0] || 'there'} <span className="wave">✦</span></h1><p>Here’s your account overview for today.</p></div><button className="button button-outline" onClick={() => window.print()}><Download size={16} /> Download overview</button></div>
      {accountQuery.isError && <InlineError message={apiError(accountQuery.error, 'Could not load your account. Verify the API is running.')} />}
      {historyQuery.isError && <InlineError message={apiError(historyQuery.error, 'Could not load recent activity.')} />}
      <div className="dashboard-grid">
        <section className="balance-card">
          <div className="balance-top"><span><span className="live-dot" /> AVAILABLE BALANCE</span><button className="balance-menu"><span>•••</span></button></div>
          <div className="balance-amount">{money(account?.balance)}<span>BDT</span></div>
          <div className="balance-meta"><span>Everyday {account?.account_type || 'savings'} account</span><span className="balance-status"><i /> {account?.status || 'Active'}</span></div>
          <div className="balance-divider" />
          <div className="account-number-label">YOUR ACCOUNT NUMBER</div>
          <button className="account-copy" onClick={copyNumber}><b>{account?.account_number || (accountQuery.isLoading ? 'Loading account…' : 'Account unavailable')}</b>{copied ? <Check size={16} /> : <Copy size={15} />}{copied && <span>Copied</span>}</button>
          <div className="card-watermark"><Wallet size={130} /></div>
        </section>
        <section className="quick-card panel"><div className="section-title"><div><h2>Quick banking</h2><p>Everyday services, right at your fingertips.</p></div><span className="title-icon"><ArrowUpRight size={17} /></span></div><div className="quick-actions">{quickServices.map(({ to, label, detail, icon: Icon }, index) => <Link key={to} to={to} className="quick-action"><span className={`action-icon action-tone-${index + 1}`}><Icon size={19} /></span><b>{label}</b><small>{detail}</small></Link>)}</div></section>
        <section className="transactions-panel panel"><div className="section-title"><div><h2>Recent activity</h2><p>Your latest account movements</p></div><Link className="text-link" to="/history">View all <ArrowUpRight size={15} /></Link></div><TransactionTable transactions={transactions.slice(0, 5)} loading={historyQuery.isLoading} accountId={account?.id} /></section>
        <section className="insight-card"><span className="insight-orb"><SparkleIcon /></span><span className="eyebrow">A LITTLE MORE CLARITY</span><h2>Make your next move<br />a confident one.</h2><p>Explore your savings potential with our simple calculators.</p><Link to="/calculator" className="insight-link">Explore calculators <ArrowUpRight size={15} /></Link><div className="insight-lines" /></section>
      </div>
    </>
  )
}

function TransferPage() {
  const queryClient = useQueryClient()
  const beneficiariesQuery = useQuery({ queryKey: ['beneficiaries'], queryFn: api.beneficiaries })
  const [form, setForm] = useState({ receiver_account_number: '', amount: '', description: '' })
  const [nickname, setNickname] = useState('')
  const [message, setMessage] = useState('')
  const [otpOpen, setOtpOpen] = useState(false)
  const [otp, setOtp] = useState('')
  const [otpError, setOtpError] = useState('')
  const mutation = useMutation({
    mutationFn: () => api.transfer({ receiver_account_number: form.receiver_account_number, amount: Number(form.amount), description: form.description, otp }),
    onSuccess: () => {
      setMessage('Transfer completed successfully.')
      setForm({ receiver_account_number: '', amount: '', description: '' })
      setOtpOpen(false)
      setOtp('')
      queryClient.invalidateQueries({ queryKey: ['account'] })
      queryClient.invalidateQueries({ queryKey: ['history'] })
    },
    onError: (reason) => {
      const error = apiError(reason, 'Transfer could not be completed.')
      setMessage(error)
      setOtpError(error)
    },
  })
  const beneficiaryMutation = useMutation({
    mutationFn: () => api.addBeneficiary({ beneficiary_account_number: form.receiver_account_number, nickname: nickname.trim() }),
    onSuccess: () => { setNickname(''); queryClient.invalidateQueries({ queryKey: ['beneficiaries'] }) },
    onError: (reason) => setMessage(apiError(reason, 'Could not save this recipient.')),
  })
  const deleteBeneficiaryMutation = useMutation({
    mutationFn: (id: number) => api.deleteBeneficiary(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['beneficiaries'] }),
    onError: (reason) => setMessage(apiError(reason, 'Could not remove this recipient.')),
  })
  const confirmTransfer = () => {
    setOtpError('')
    if (otp !== DEMO_OTP) {
      setOtpError('That verification code is incorrect. Check the code shown and try again.')
      return
    }
    setMessage('')
    mutation.mutate()
  }

  return (
    <>
      <PageHeader eyebrow="MOVE MONEY" title="Send money" subtitle="Fast, secure transfers to any Webebank account." />
      <div className="form-layout">
        <section className="panel form-panel">
          <h2>Transfer details</h2>
          <p className="muted">Transfers are sent after one-time verification.</p>
          {beneficiariesQuery.isError && <InlineError message={apiError(beneficiariesQuery.error, 'Could not load saved recipients.')} />}
          {deleteBeneficiaryMutation.isError && <InlineError message={apiError(deleteBeneficiaryMutation.error, 'Could not remove this recipient.')} />}
          {message && <div className={mutation.isError || beneficiaryMutation.isError ? 'form-error' : 'success-message'}>{message}</div>}
          <label>Recipient account number
            <div className="input-with-icon"><CreditCard size={17} /><input inputMode="numeric" maxLength={10} placeholder="Enter 10-digit account number" value={form.receiver_account_number} onChange={(event) => setForm({ ...form, receiver_account_number: event.target.value.replace(/\D/g, '').slice(0, 10) })} /></div>
          </label>
          {beneficiariesQuery.data && beneficiariesQuery.data.length > 0 && <div className="beneficiary-list">
            <span className="field-caption">SAVED RECIPIENTS</span>
            {beneficiariesQuery.data.map((item) => <span key={item.id} className="beneficiary-option">
              <button className="beneficiary-chip" onClick={() => setForm({ ...form, receiver_account_number: item.beneficiary_account_number })}><span className="avatar avatar-small">{initials(item.nickname)}</span><span>{item.nickname}<small>{item.beneficiary_account_number}</small></span></button>
              <button className="beneficiary-delete" title={`Remove ${item.nickname}`} aria-label={`Remove ${item.nickname}`} onClick={() => deleteBeneficiaryMutation.mutate(item.id)}><Trash2 size={13} /></button>
            </span>)}
          </div>}
          {form.receiver_account_number.length === 10 && !beneficiariesQuery.data?.some((item) => item.beneficiary_account_number === form.receiver_account_number) && <div className="save-beneficiary">
            <input aria-label="Recipient nickname" placeholder="Save recipient with a nickname (optional)" value={nickname} maxLength={40} onChange={(event) => setNickname(event.target.value)} />
            <button type="button" className="button button-outline" disabled={!nickname.trim() || beneficiaryMutation.isPending} onClick={() => beneficiaryMutation.mutate()}>{beneficiaryMutation.isPending ? 'Saving…' : 'Save recipient'}</button>
          </div>}
          <label>Amount
            <div className="amount-field"><span>৳</span><input type="number" min="0.01" step="0.01" placeholder="0.00" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} /><span>BDT</span></div>
          </label>
          <label>Note <span className="optional">(optional)</span><textarea rows={3} maxLength={140} placeholder="What’s this transfer for?" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
          <div className="transfer-summary"><span><ShieldCheck size={16} /> Secure, instant transfer</span><span>Fee <b>{money(0)}</b></span></div>
          <button type="button" className="button button-primary full-button" disabled={mutation.isPending || form.receiver_account_number.length !== 10 || Number(form.amount) <= 0} onClick={() => { setMessage(''); setOtp(''); setOtpError(''); setOtpOpen(true) }}>Review and send <ArrowUpRight size={17} /></button>
        </section>
        <aside className="transfer-aside">
          <div className="info-card"><div className="info-icon"><ShieldCheck size={19} /></div><h3>Your money is in safe hands</h3><p>Transfers between Webebank accounts are encrypted and require a verification code.</p><div className="info-feature"><Check size={15} /> No transfer fees</div><div className="info-feature"><Check size={15} /> 24/7 account protection</div></div>
          <div className="support-note"><CircleHelp size={17} /><span>Sending to the wrong account?<br /><a href="#support">Contact support</a> before confirming.</span></div>
        </aside>
      </div>
      {otpOpen && <TransactionOtpModal otp={otp} onChange={setOtp} error={otpError} busy={mutation.isPending} onCancel={() => setOtpOpen(false)} onConfirm={confirmTransfer} />}
    </>
  )
}

function TransactionOtpModal({ otp, onChange, error, busy, onCancel, onConfirm }: {
  otp: string
  onChange: (value: string) => void
  error: string
  busy: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <div className="modal-backdrop" role="presentation">
      <section className="otp-modal" role="dialog" aria-modal="true" aria-labelledby="transaction-otp-title">
        <button type="button" className="modal-close icon-btn" onClick={onCancel} aria-label="Close verification"><X size={19} /></button>
        <span className="modal-shield"><ShieldCheck size={21} /></span>
        <span className="eyebrow">TRANSACTION SECURITY</span>
        <h2 id="transaction-otp-title">Verify this transfer</h2>
        <p>Enter the one-time code to authorize this payment.</p>
        {DEMO_MODE && <div className="otp-demo-banner"><BadgeCheck size={16} /> Verification code: <strong>{DEMO_OTP}</strong> · SMS unavailable</div>}
        <PinInput label="Transaction verification OTP" value={otp} onChange={onChange} autoFocus disabled={busy} />
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="modal-actions"><button type="button" className="button button-outline" onClick={onCancel} disabled={busy}>Cancel</button><button type="button" className="button button-primary" onClick={onConfirm} disabled={busy || otp.length !== 6}>{busy ? 'Authorizing…' : 'Authorize transfer'} <ArrowUpRight size={16} /></button></div>
      </section>
    </div>
  )
}

function RequestPage() {
  const queryClient = useQueryClient()
  const [kind, setKind] = useState<'deposit' | 'withdraw'>((new URLSearchParams(window.location.search).get('type') === 'withdraw' ? 'withdraw' : 'deposit'))
  const [amount, setAmount] = useState('')
  const [message, setMessage] = useState('')
  const historyQuery = useQuery({ queryKey: ['history'], queryFn: () => api.history() })
  const mutation = useMutation({
    mutationFn: () => api.request({ transaction_type: kind, amount: Number(amount), description: `${kind === 'deposit' ? 'Deposit' : 'Withdrawal'} request` }),
    onSuccess: () => { setMessage('Request submitted. It will appear below while our team reviews it.'); setAmount(''); queryClient.invalidateQueries({ queryKey: ['history'] }) },
    onError: (reason) => setMessage(apiError(reason, 'Could not submit your request.')),
  })
  const requests = (historyQuery.data ?? []).filter((item) => item.transaction_type === 'deposit' || item.transaction_type === 'withdraw')
  return <><PageHeader eyebrow="ACCOUNT SERVICES" title="Deposit & withdraw" subtitle="Move money in and out of your account with ease." /><div className="request-layout"><section className="panel request-form"><div className="segmented-control"><button className={kind === 'deposit' ? 'selected' : ''} onClick={() => setKind('deposit')}><ArrowDownLeft size={17} /> Deposit</button><button className={kind === 'withdraw' ? 'selected' : ''} onClick={() => setKind('withdraw')}><ArrowUpRight size={17} /> Withdraw</button></div><h2>{kind === 'deposit' ? 'Add money to your account' : 'Withdraw from your account'}</h2><p className="muted">{kind === 'deposit' ? 'Request a deposit and track its approval below.' : 'Request a withdrawal from your available balance.'}</p>{message && <div className={mutation.isError ? 'form-error' : 'success-message'}>{message}</div>}<label>Amount<div className="amount-field"><span>৳</span><input type="number" min="0.01" step="0.01" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} /><span>BDT</span></div></label><div className="request-notice"><Clock3 size={17} /><span>Requests are reviewed by our banking team. You’ll see status updates here.</span></div><button className="button button-primary full-button" disabled={mutation.isPending || Number(amount) <= 0} onClick={() => { setMessage(''); mutation.mutate() }}>{mutation.isPending ? 'Submitting…' : 'Submit request'} <ArrowUpRight size={17} /></button></section>
    <section className="panel request-history"><div className="section-title"><div><h2>Your requests</h2><p>Track deposits and withdrawals</p></div><span className="request-count">{requests.length}</span></div>{historyQuery.isError && <InlineError message={apiError(historyQuery.error, 'Could not load your requests.')} />}{requests.length ? <div className="request-list">{requests.slice(0, 6).map((item) => <div className="request-row" key={item.id}><span className={`table-icon ${item.transaction_type}`} >{item.transaction_type === 'deposit' ? <ArrowDownLeft size={17} /> : <ArrowUpRight size={17} />}</span><div className="request-description"><b>{capitalize(item.transaction_type)}</b><small>{dateLabel(item.created_at)}</small></div><b className="request-value">{money(item.amount)}</b><StatusPill status={item.status} /></div>)}</div> : !historyQuery.isError && <EmptyState title="No requests yet" description="Your deposit and withdrawal requests will show up here." icon={<Clock3 size={20} />} />}</section></div></>
}

function HistoryPage() {
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const historyQuery = useQuery({ queryKey: ['history'], queryFn: () => api.history() })
  const accountQuery = useQuery({ queryKey: ['account'], queryFn: api.account })
  const transactions = useMemo(() => (historyQuery.data ?? []).filter((transaction) => {
    const date = transaction.created_at.slice(0, 10)
    return (filter === 'all' || transaction.transaction_type === filter) &&
      (!fromDate || date >= fromDate) && (!toDate || date <= toDate) &&
      `${transaction.description ?? ''} ${transaction.transaction_type} ${transaction.status}`.toLowerCase().includes(search.toLowerCase())
  }), [historyQuery.data, filter, fromDate, toDate, search])
  return <><PageHeader eyebrow="YOUR MONEY, IN MOTION" title="Transactions" subtitle="A clear view of everything happening in your account." actions={<button className="button button-outline print-button" onClick={() => window.print()}><Download size={16} /> Print / download statement</button>} /><section className="panel history-panel">{historyQuery.isError && <InlineError message={apiError(historyQuery.error, 'Could not load transaction history.')} />}<div className="history-toolbar"><div className="filter-tabs">{['all', 'transfer', 'deposit', 'withdraw'].map((type) => <button key={type} className={filter === type ? 'active' : ''} onClick={() => setFilter(type)}>{capitalize(type === 'all' ? 'All activity' : type)}</button>)}</div><div className="history-filters"><label className="date-filter">From<input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} /></label><label className="date-filter">To<input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} /></label><label className="search-field"><Search size={16} /><input placeholder="Search transactions" value={search} onChange={(e) => setSearch(e.target.value)} /></label></div></div><TransactionTable transactions={transactions} loading={historyQuery.isLoading} accountId={accountQuery.data?.id} /></section></>
}

function CalculatorPage() {
  const [tab, setTab] = useState<'loan' | 'savings'>('loan')
  const [principal, setPrincipal] = useState(25000)
  const [rate, setRate] = useState(7.5)
  const [years, setYears] = useState(5)
  const [monthly, setMonthly] = useState(500)
  const loanMonthly = useMemo(() => { const count = years * 12; const monthlyRate = rate / 100 / 12; return monthlyRate === 0 ? principal / count : principal * monthlyRate * ((1 + monthlyRate) ** count) / (((1 + monthlyRate) ** count) - 1) }, [principal, rate, years])
  const savingsTotal = useMemo(() => monthly * 12 * years, [monthly, years])
  return <><PageHeader eyebrow="PLAN WITH CONFIDENCE" title="Money calculators" subtitle="Small plans today can make a big difference tomorrow." /><div className="calculator-layout"><section className="panel calculator-panel"><div className="calculator-tabs"><button className={tab === 'loan' ? 'selected' : ''} onClick={() => setTab('loan')}><CreditCard size={17} /> Loan / EMI</button><button className={tab === 'savings' ? 'selected' : ''} onClick={() => setTab('savings')}><Wallet size={17} /> Savings / DPS</button></div><div className="calculator-inputs">{tab === 'loan' ? <><RangeInput label="Loan amount" value={principal} min={1000} max={250000} step={1000} formatted={money(principal)} onChange={setPrincipal} /><RangeInput label="Annual interest rate" value={rate} min={0} max={25} step={0.1} formatted={`${rate.toFixed(1)}%`} onChange={setRate} /><RangeInput label="Loan term" value={years} min={1} max={30} step={1} formatted={`${years} years`} onChange={setYears} /></> : <><RangeInput label="Monthly contribution" value={monthly} min={25} max={5000} step={25} formatted={money(monthly)} onChange={setMonthly} /><RangeInput label="Annual interest rate" value={rate} min={0} max={15} step={0.1} formatted={`${rate.toFixed(1)}%`} onChange={setRate} /><RangeInput label="Savings period" value={years} min={1} max={30} step={1} formatted={`${years} years`} onChange={setYears} /></>}</div></section><aside className="calculator-result"><span className="result-label">{tab === 'loan' ? 'ESTIMATED MONTHLY PAYMENT' : 'ESTIMATED SAVINGS'}</span><strong>{money(tab === 'loan' ? loanMonthly : savingsTotal * (1 + rate / 100 / 2))}</strong><p>{tab === 'loan' ? `Over ${years} years at ${rate.toFixed(1)}% APR` : `Contributing ${money(monthly)} per month for ${years} years`}</p><div className="result-divider" /><div className="result-detail"><span>{tab === 'loan' ? 'Loan amount' : 'Your contributions'}</span><b>{money(tab === 'loan' ? principal : savingsTotal)}</b></div><div className="result-detail"><span>{tab === 'loan' ? 'Estimated interest' : 'Potential interest earned'}</span><b>{money(tab === 'loan' ? loanMonthly * years * 12 - principal : savingsTotal * rate / 100 / 2)}</b></div><span className="disclaimer">Illustration only. Actual rates, terms, and returns may vary.</span></aside></div></>
}

function AdminPage() {
  const queryClient = useQueryClient()
  const usersQuery = useQuery({ queryKey: ['admin-users'], queryFn: api.users })
  const pendingQuery = useQuery({ queryKey: ['pending'], queryFn: api.pending })
  const statusMutation = useMutation({ mutationFn: ({ id, status }: { id: number; status: string }) => api.setAccountStatus(id, status), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-users'] }) })
  const reviewMutation = useMutation({ mutationFn: ({ id, approve }: { id: number; approve: boolean }) => api.review(id, approve), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['pending'] }); queryClient.invalidateQueries({ queryKey: ['admin-users'] }) } })
  const users = usersQuery.data ?? []
  const pending = pendingQuery.data ?? []
  return (
    <>
      <PageHeader eyebrow="NORTHSTAR OPERATIONS" title="Administration" subtitle="Manage members, account access, and pending requests." />
      {statusMutation.isError && <InlineError message={apiError(statusMutation.error, 'Could not update account status.')} />}
      {reviewMutation.isError && <InlineError message={apiError(reviewMutation.error, 'Could not review this request.')} />}
      <div className="admin-stats">
        <StatCard icon={<Users size={18} />} label="Total members" value={String(users.length)} />
        <StatCard icon={<CreditCard size={18} />} label="Active accounts" value={String(users.filter((item) => item.account?.status === 'active').length)} />
        <StatCard icon={<Clock3 size={18} />} label="Pending requests" value={String(pending.length)} />
        <StatCard icon={<Snowflake size={18} />} label="Frozen accounts" value={String(users.filter((item) => item.account?.status === 'frozen').length)} />
      </div>
      <div className="admin-grid">
        <section className="panel admin-table">
          <div className="section-title"><div><h2>Members & accounts</h2><p>Manage account status and member access</p></div><span className="table-count">{users.length} members</span></div>
          {usersQuery.isError && <InlineError message={apiError(usersQuery.error, 'Could not load members.')} />}
          <div className="table-scroll">
            <table>
              <thead><tr><th>MEMBER</th><th>MOBILE</th><th>KYC</th><th>ACCOUNT</th><th>TYPE</th><th>BALANCE</th><th>STATUS</th><th /></tr></thead>
              <tbody>{users.map((item) => <tr key={item.id}>
                <td><div className="table-member"><span className="avatar avatar-small">{initials(item.full_name)}</span><span><b>{item.full_name}</b><small>ID {item.customer_id}</small></span></div></td>
                <td>{item.phone_number}<small className="table-subtext">{item.email || 'No e-statement email'}</small></td>
                <td><StatusPill status={item.kyc_status} /></td>
                <td>{item.account?.account_number ?? '—'}</td>
                <td>{capitalize(item.account?.account_type ?? '—')}</td>
                <td>{money(item.account?.balance)}</td>
                <td><StatusPill status={item.account?.status ?? 'unknown'} /></td>
                <td><button className="button button-xs button-outline" disabled={!item.account || statusMutation.isPending} onClick={() => item.account && statusMutation.mutate({ id: item.account.id, status: item.account.status === 'active' ? 'frozen' : 'active' })}>{item.account?.status === 'active' ? 'Freeze' : 'Unfreeze'}</button></td>
              </tr>)}</tbody>
            </table>
          </div>
          {!usersQuery.isLoading && !users.length && <EmptyState title="No members found" description="New members will appear here." icon={<Users size={20} />} />}
        </section>
        <section className="panel admin-pending">
          <div className="section-title"><div><h2>Pending requests</h2><p>Review deposits and withdrawals</p></div><span className="request-count">{pending.length}</span></div>
          {pendingQuery.isError && <InlineError message={apiError(pendingQuery.error, 'Could not load pending requests.')} />}
          {pending.length ? pending.map((item) => <div className="pending-item" key={item.id}>
            <div className="pending-info"><span className={`table-icon ${item.transaction_type}`}>{item.transaction_type === 'deposit' ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}</span><div><b>{capitalize(item.transaction_type)} request</b><small>{dateLabel(item.created_at)} · {item.description || 'No note'}</small></div></div>
            <b className="pending-amount">{money(item.amount)}</b>
            <div className="pending-actions"><button title="Approve request" className="approve-btn" disabled={reviewMutation.isPending} onClick={() => reviewMutation.mutate({ id: item.id, approve: true })}><Check size={16} /></button><button title="Reject request" className="reject-btn" disabled={reviewMutation.isPending} onClick={() => reviewMutation.mutate({ id: item.id, approve: false })}><X size={16} /></button></div>
          </div>) : !pendingQuery.isLoading && !pendingQuery.isError && <EmptyState title="All caught up" description="There are no pending requests to review." icon={<Check size={20} />} />}
        </section>
      </div>
    </>
  )
}

function RangeInput({ label, value, min, max, step, formatted, onChange }: { label: string; value: number; min: number; max: number; step: number; formatted: string; onChange: (value: number) => void }) {
  return <label className="range-field"><span><b>{label}</b><strong>{formatted}</strong></span><input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} /></label>
}

function TransactionTable({ transactions, loading, accountId }: { transactions: BankTransaction[]; loading: boolean; accountId?: number }) {
  return <div className="table-scroll"><table className="transactions-table"><thead><tr><th>TRANSACTION</th><th>DATE</th><th>ACCOUNT</th><th>STATUS</th><th className="align-right">AMOUNT</th></tr></thead><tbody>{transactions.map((item) => { const incoming = item.transaction_type === 'deposit' || (item.transaction_type === 'transfer' && item.receiver_account_id === accountId); return <tr key={item.id}><td><div className="transaction-cell"><span className={`table-icon ${item.transaction_type}`}>{incoming ? <ArrowDownLeft size={17} /> : item.transaction_type === 'withdraw' ? <ArrowUpRight size={17} /> : <ArrowLeftRight size={17} />}</span><span><b>{capitalize(item.transaction_type)}</b><small>{item.description || `${capitalize(item.transaction_type)} transaction`}</small></span></div></td><td>{dateLabel(item.created_at)}</td><td>{item.account_number || 'Webebank account'}</td><td><StatusPill status={item.status} /></td><td className={`align-right transaction-amount ${incoming ? 'positive' : ''}`}>{incoming ? '+' : '−'}{money(item.amount)}</td></tr> })}</tbody></table>{loading && <div className="table-empty">Loading transactions…</div>}{!loading && !transactions.length && <EmptyState title="No transactions yet" description="Your account activity will appear here." icon={<ArrowLeftRight size={20} />} />}</div>
}

function PageHeader({ eyebrow, title, subtitle, actions }: { eyebrow: string; title: string; subtitle: string; actions?: React.ReactNode }) {
  return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{subtitle}</p></div>{actions && <div className="page-heading-actions">{actions}</div>}</div>
}
function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) { return <div className="panel stat-card"><span className="stat-icon">{icon}</span><span className="stat-label">{label}</span><b>{value}</b></div> }
function StatusPill({ status }: { status: string }) { return <span className={`status-pill status-${status.toLowerCase()}`}>{status === 'active' ? 'Active' : capitalize(status)}</span> }
function EmptyState({ title, description, icon }: { title: string; description: string; icon: React.ReactNode }) { return <div className="empty-state"><span>{icon}</span><b>{title}</b><p>{description}</p></div> }
function InlineError({ message }: { message: string }) { return <div className="form-error inline-error" role="alert">{message}</div> }
function SparkleIcon() { return <Plus size={22} /> }
function capitalize(value: string) { return value ? value[0].toUpperCase() + value.slice(1) : value }
function initials(value?: string) { return value?.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'NS' }
function titleForPath(path: string) { return ({ '/': 'Overview', '/transfer': 'Send money', '/requests': 'Deposit & withdraw', '/history': 'Transactions', '/calculator': 'Calculators', '/admin': 'Administration' } as Record<string, string>)[path] || 'Overview' }
function apiError(error: unknown, fallback: string) { if (typeof error === 'object' && error && 'response' in error) { const data = (error as { response?: { data?: { detail?: string } } }).response?.data; if (typeof data?.detail === 'string') return data.detail } return fallback }

export default function App() {
  const { token } = useAuth()
  return (
    <Routes>
      <Route path="/guest" element={<GuestPreviewPage />} />
      <Route path="/login" element={token ? <Navigate to="/" replace /> : <AuthPage />} />
      <Route path="/register" element={token ? <Navigate to="/" replace /> : <AuthPage register />} />
      <Route path="/admin/*" element={<AdminEntry />} />
      <Route path="/*" element={<Protected><AppLayout /></Protected>} />
    </Routes>
  )
}
